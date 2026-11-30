/**
 * The learning log: one entry per riddle attempt. This is the most valuable data
 * in the game. Stats, the parent/teacher report and (later) the AI tutor are all
 * derived from it, so entries are only ever appended, never edited.
 */
import type { SkillId, Tier } from './skills';
import type { Outcome } from './learner';

export interface Attempt {
  /** Unique id so logs from two devices can be merged without duplicates. */
  id: string;
  /** ISO timestamp. */
  at: string;
  skill: SkillId;
  /** Item format, e.g. "simplify", "equation", "evidence", "timeline". */
  kind: string;
  tier: Tier;
  /** The question as plain JSON (numbers, an item id, an equation...), enough to re-check or show it later. */
  item: unknown;
  /** Everything the player submitted, in order (misses included). */
  responses: unknown[];
  outcome: Outcome;
  /** Explicit evidence fields; absent on legacy log entries. */
  solved?: boolean;
  firstAttemptCorrect?: boolean;
  independent?: boolean;
  wrongCount?: number;
  workedExampleShown?: boolean;
  hintsUsed: number;
  usedLens: boolean;
  /** Misconception tags shown on the way to the final answer (subject-specific, e.g. "addedDenominators", "signError", "bceDirection"). */
  mistakes: string[];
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
