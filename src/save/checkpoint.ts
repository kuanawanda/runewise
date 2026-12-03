import { emergencyHp } from '../hero/balance';
/**
 * Lesson checkpoints. A lesson snapshots the hero and world as it begins, with
 * the hero standing in front of it. Losing a battle rewinds to that snapshot,
 * so the player walks back through the lesson (a different variant) before
 * trying again.
 *
 * The rule kids and parents see: defeat rewinds the adventure, never the
 * learning. So the rewind keeps the learner model and log (stored outside
 * hero/world anyway), the hero's stats (they're proof of mastery), the lesson
 * history, and the learning tallies used by the report.
 */
import type { Checkpoint, SaveFile } from './schema';

/** Tallies that describe learning, kept through a rewind. Everything else in counters rewinds. */
export const LEARNING_COUNTERS = ['riddles', 'firstTry', 'hints', 'perfects', 'defeats', 'lessons'] as const;

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function makeCheckpoint(save: SaveFile, id: string, label: string): Checkpoint {
  return { id, label, at: new Date().toISOString(), hero: clone(save.hero), world: clone(save.world) };
}

/** Rewinds the save to its checkpoint in place. Returns false if there is none. */
export function rewind(save: SaveFile): boolean {
  const cp = save.checkpoint;
  if (!cp) return false;
  const stats = { ...save.hero.stats };
  const keep: Record<string, number> = {};
  for (const k of LEARNING_COUNTERS) if (save.world.counters[k] !== undefined) keep[k] = save.world.counters[k]!;
  save.hero = clone(cp.hero);
  save.world = clone(cp.world);
  for (const [k, v] of Object.entries(stats)) save.hero.stats[k as keyof typeof stats] = Math.max(v, save.hero.stats[k as keyof typeof stats] ?? 0);
  Object.assign(save.world.counters, keep);
  save.hero.hp = emergencyHp(save.hero);
  return true;
}

/**
 * Picks the next variant: one never seen if any, otherwise the one seen
 * longest ago, and never the one played last time.
 */
export function pickVariant(keys: string[], seen: string[], rand: () => number = Math.random): string {
  if (!keys.length) throw new Error('no variants');
  const unseen = keys.filter(k => !seen.includes(k));
  if (unseen.length) return unseen[Math.floor(rand() * unseen.length)]!;
  const last = seen[seen.length - 1];
  const lastSeenAt = (k: string): number => seen.lastIndexOf(k);
  const options = keys.filter(k => k !== last || keys.length === 1).sort((a, b) => lastSeenAt(a) - lastSeenAt(b));
  return options[0]!;
}
