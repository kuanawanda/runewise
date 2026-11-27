/**
 * The learning log: one entry per riddle attempt. This is the most valuable data
 * in the game. Stats, the parent/teacher report and (later) the AI tutor are all
 * derived from it, so entries are only ever appended, never edited.
 */
import type { Frac } from './fraction';
import type { Mistake, RiddleKind } from './riddles';
import type { SkillId, Tier } from './skills';
import type { Outcome } from './learner';

export interface Attempt {
  /** Unique id so logs from two devices can be merged without duplicates. */
  id: string;
  /** ISO timestamp. */
  at: string;
  skill: SkillId;
  kind: RiddleKind;
  tier: Tier;
  /** The fractions in the question. */
  parts: Frac[];
  /** What the player typed, one entry per submit (misses included). */
  entries: Frac[][];
  outcome: Outcome;
  hintsUsed: number;
  usedLens: boolean;
  /** Misconceptions shown on the way to the final answer. */
  mistakes: Mistake[];
  /** Time from opening the riddle to the final submit. */
  ms: number;
  /** Where it happened, e.g. "battle:e2" or "npc:wren". */
  context: string;
}

export function newAttemptId(): string {
  const c = globalThis.crypto;
  if (c && 'randomUUID' in c) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Union of two logs by id, sorted by time. Safe to call with overlapping logs. */
export function mergeLogs(a: readonly Attempt[], b: readonly Attempt[]): Attempt[] {
  const byId = new Map<string, Attempt>();
  for (const x of [...a, ...b]) if (!byId.has(x.id)) byId.set(x.id, x);
  return [...byId.values()].sort((x, y) => x.at.localeCompare(y.at));
}
