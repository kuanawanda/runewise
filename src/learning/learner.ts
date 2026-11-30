/**
 * A small, explainable learner model. For each skill it tracks an estimated
 * independent practice performance (a heuristic, not a mastery assessment) and a difficulty tier:
 *   - 3 right in a row (no help)  → tier up
 *   - 2 misses                    → tier down, and Echo offers a hint next time
 *   - a miss followed by a success → one "recovery" (two recoveries = +1 Grit)
 *
 * Everything here is plain data and pure-ish functions so it can run in the
 * game, in tests, and later on the server to recompute progress from the log.
 */
import { SKILLS, SKILL_IDS, type SkillId, type Tier } from './skills';

/** ok = independently solved, hint = solved with support/retry, bad = not solved. */
export type Outcome = 'ok' | 'hint' | 'bad';

export interface SkillState {
  attempts: number;
  correct: number;
  hintsUsed: number;
  /** Breakdown recorded by current versions; legacy saves start these at zero. */
  independentCorrect: number;
  assistedCorrect: number;
  /** Most recent outcomes, oldest first, capped at HISTORY_LEN. */
  history: Outcome[];
  streak: number;
  misses: number;
  tier: Tier;
  /** 0..1 */
  mastery: number;
  /** A miss is waiting to be recovered from. */
  pendingRecovery: boolean;
  /** Echo should offer a hint at the start of the next riddle. */
  offerHint: boolean;
}

export interface LearnerState {
  skills: Record<SkillId, SkillState>;
  /** Total recoveries after a miss, across skills. Drives Grit. */
  recoveries: number;
}

export type LearnerEvent =
  | { type: 'mastery'; skill: SkillId; outcome: Outcome; from: number; to: number }
  | { type: 'tierUp'; skill: SkillId; tier: Tier }
  | { type: 'tierDown'; skill: SkillId; tier: Tier }
  | { type: 'offerHint'; skill: SkillId }
  | { type: 'recovery'; skill: SkillId; total: number }
  | { type: 'gritUp' };

export const HISTORY_LEN = 8;
export const START_MASTERY = 0.15;
const GAIN_OK = 0.22;
const DECAY_BAD = 0.85;
const STREAK_TO_TIER_UP = 3;
const MISSES_TO_TIER_DOWN = 2;
const RECOVERIES_PER_GRIT = 2;

export function newSkillState(): SkillState {
  return {
    attempts: 0, correct: 0, hintsUsed: 0, independentCorrect: 0, assistedCorrect: 0, history: [], streak: 0, misses: 0,
    tier: 1, mastery: START_MASTERY, pendingRecovery: false, offerHint: false,
  };
}

export function newLearnerState(): LearnerState {
  const skills = {} as Record<SkillId, SkillState>;
  for (const id of SKILL_IDS) skills[id] = newSkillState();
  return { skills, recoveries: 0 };
}

/** Updates `state` in place with one riddle result and returns what changed. */
export function record(state: LearnerState, skill: SkillId, outcome: Outcome, details: { hintsUsed?: number } = {}): LearnerEvent[] {
  const s = state.skills[skill];
  const events: LearnerEvent[] = [];
  const from = s.mastery;

  s.attempts++;
  if (outcome !== 'bad') s.correct++;
  if (outcome === 'ok') s.independentCorrect++;
  if (outcome === 'hint') s.assistedCorrect++;
  s.hintsUsed += details.hintsUsed ?? 0;
  s.history.push(outcome);
  if (s.history.length > HISTORY_LEN) s.history.shift();

  if (outcome === 'ok') {
    s.mastery += (1 - s.mastery) * GAIN_OK;
    s.streak++;
    s.misses = 0;
  } else if (outcome === 'hint') {
    // Assisted completion is valuable practice, but not new evidence of independence.
    s.streak = 0;
    s.misses = 0;
  } else {
    s.mastery *= DECAY_BAD;
    s.streak = 0;
    s.misses++;
  }
  events.push({ type: 'mastery', skill, outcome, from, to: s.mastery });

  if (s.streak >= STREAK_TO_TIER_UP && s.tier < 3) {
    s.tier = (s.tier + 1) as Tier;
    s.streak = 0;
    events.push({ type: 'tierUp', skill, tier: s.tier });
  }
  if (s.misses >= MISSES_TO_TIER_DOWN) {
    s.misses = 0;
    s.offerHint = true;
    if (s.tier > 1) {
      s.tier = (s.tier - 1) as Tier;
      events.push({ type: 'tierDown', skill, tier: s.tier });
    }
    events.push({ type: 'offerHint', skill });
  }

  if (outcome === 'bad') s.pendingRecovery = true;
  else if (s.pendingRecovery) {
    s.pendingRecovery = false;
    events.push(...recover(state, skill));
  }
  return events;
}

/**
 * Credits a recovery directly. Used when a riddle outside battle is missed and
 * then solved in the same sitting (the miss and the fix count as one recovery).
 */
export function recover(state: LearnerState, skill: SkillId): LearnerEvent[] {
  state.skills[skill].pendingRecovery = false;
  state.recoveries++;
  const events: LearnerEvent[] = [{ type: 'recovery', skill, total: state.recoveries }];
  if (state.recoveries % RECOVERIES_PER_GRIT === 0) events.push({ type: 'gritUp' });
  return events;
}

/** Takes the pending hint offer, if any (so it's shown once). */
export function takeHintOffer(state: LearnerState, skill: SkillId): boolean {
  const s = state.skills[skill];
  const had = s.offerHint;
  s.offerHint = false;
  return had;
}

/** Plain-language line for the brain view / parent report. */
export function describe(e: LearnerEvent): string {
  switch (e.type) {
    case 'mastery': {
      const what = e.outcome === 'ok' ? 'solved independently' : e.outcome === 'hint' ? 'solved with support or a retry' : 'not solved yet';
      return `${SKILLS[e.skill].label}: ${what} · practice estimate ${pct(e.from)}% → ${pct(e.to)}%`;
    }
    case 'tierUp':
      return `${SKILLS[e.skill].label}: 3 in a row → Tier ${e.tier} (${SKILLS[e.skill].tiers[e.tier - 1]})`;
    case 'tierDown':
      return `${SKILLS[e.skill].label}: 2 misses → Tier ${e.tier}`;
    case 'offerHint':
      return `${SKILLS[e.skill].label}: Echo will offer a hint next time`;
    case 'recovery':
      return `Kept going after a miss (${e.total} so far)`;
    case 'gritUp':
      return 'Grit +1 for not giving up';
  }
}

const pct = (m: number): number => Math.round(m * 100);
