/**
 * Save file format. Bump SAVE_VERSION whenever a field changes meaning or moves,
 * and add a step to MIGRATIONS in migrations.ts so older saves keep loading.
 * Adding a brand-new skill, stat or item does NOT need a version bump:
 * normalize() fills in defaults for anything missing.
 */
import type { Hero } from '../hero/hero';
import type { LearnerState } from '../learning/learner';

export const GAME_ID = 'runewise';
export const SAVE_VERSION = 1;

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface WorldState {
  map: string;
  x: number;
  y: number;
  dir: Dir;
  /** Story flags: metWren, trialDone, chestOpened, ... */
  flags: Record<string, boolean>;
  /** Foes beaten for good, by id (e.g. "forest:e2"). */
  defeated: string[];
  /** Current quest line shown in the HUD. */
  quest: string;
  /** Tallies for bounties and reports: wins, perfects, firstTry, checksPassed... */
  counters: Record<string, number>;
  /** Quest progress by quest id. */
  quests: Record<string, QuestState>;
  /** Dice checks by id: passed, or failed and waiting for a retry. */
  checks: Record<string, CheckState>;
}

export interface QuestState {
  status: 'active' | 'done';
  /** Index of the current step (main quests) or 0. */
  step: number;
  /** Counter value when a bounty was accepted, so progress counts from then. */
  base?: number;
}

export interface CheckState {
  done: boolean;
  /** Retry allowed once counters.wins reaches this. */
  retryAtWins?: number;
  crit?: boolean;
}

export interface SaveFile {
  game: typeof GAME_ID;
  version: typeof SAVE_VERSION;
  slot: number;
  createdAt: string;
  savedAt: string;
  playTimeMs: number;
  hero: Hero;
  world: WorldState;
  learner: LearnerState;
}

/** What the "Continue" menu shows, without loading the whole log. */
export interface SlotSummary {
  slot: number;
  name: string;
  level: number;
  map: string;
  savedAt: string;
  playTimeMs: number;
}

export const summarize = (s: SaveFile): SlotSummary => ({
  slot: s.slot, name: s.hero.name, level: s.hero.level, map: s.world.map, savedAt: s.savedAt, playTimeMs: s.playTimeMs,
});
