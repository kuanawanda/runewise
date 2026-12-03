/**
 * Turns whatever was on disk (or in an imported file) into a current SaveFile.
 *
 * MIGRATIONS[v] upgrades a version-v save to version v+1. Example for later:
 *   1: old => ({ ...old, version: 2, hero: { ...old.hero, gold: 0 } }),
 * Never edit a step once it has shipped; add a new one instead.
 */
import { newHero, type Hero, type ItemId } from '../hero/hero';
import { newLearnerState, newSkillState, type LearnerState } from '../learning/learner';
import { SKILL_IDS, STATS, type StatId } from '../learning/skills';
import { GAME_ID, SAVE_VERSION, type Checkpoint, type LessonRecord, type SaveFile, type WorldState } from './schema';

type Json = Record<string, unknown>;
export type Migration = (old: Json) => Json;

export const MIGRATIONS: Record<number, Migration> = {};

export class SaveError extends Error {
  constructor(
    message: string,
    readonly reason: 'notASave' | 'tooNew' | 'corrupt',
  ) {
    super(message);
    this.name = 'SaveError';
  }
}

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

export function migrate(raw: unknown, steps: Record<number, Migration> = MIGRATIONS, target = SAVE_VERSION): SaveFile {
  if (!isObj(raw) || raw.game !== GAME_ID) throw new SaveError('This is not a Runewise save.', 'notASave');
  let v = raw.version;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) throw new SaveError('The save has no valid version.', 'corrupt');
  if (v > target) throw new SaveError('This save is from a newer version of the game. Update the game to load it.', 'tooNew');
  let data: Json = raw;
  while (v < target) {
    const step = steps[v];
    if (!step) throw new SaveError(`No upgrade path from save version ${v}.`, 'corrupt');
    data = step(data);
    v++;
    data.version = v;
  }
  return normalize(data);
}

/** Checks the required shape and fills in defaults for anything added since the save was made. */
export function normalize(data: Json): SaveFile {
  const hero = data.hero, world = data.world, learner = data.learner;
  if (!isObj(hero) || typeof hero.name !== 'string') throw new SaveError('The save is missing its hero.', 'corrupt');
  if (!isObj(world) || typeof world.map !== 'string') throw new SaveError('The save is missing its world.', 'corrupt');

  const l = (isObj(learner) ? { ...newLearnerState(), ...learner } : newLearnerState()) as LearnerState;
  l.skills = { ...(isObj(learner) && isObj(learner.skills) ? learner.skills : {}) } as LearnerState['skills'];
  for (const id of SKILL_IDS) l.skills[id] = { ...newSkillState(), ...(l.skills[id] ?? {}) };
  if (typeof l.recoveries !== 'number') l.recoveries = 0;

  const now = new Date().toISOString();
  return {
    game: GAME_ID,
    version: SAVE_VERSION,
    slot: typeof data.slot === 'number' ? data.slot : 0,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : now,
    savedAt: typeof data.savedAt === 'string' ? data.savedAt : now,
    playTimeMs: typeof data.playTimeMs === 'number' ? data.playTimeMs : 0,
    hero: normalizeHero(hero as Json & { name: string }),
    world: normalizeWorld(world as Json & { map: string }),
    learner: l,
    checkpoint: normalizeCheckpoint(data.checkpoint),
    lessons: isObj(data.lessons) ? normalizeLessons(data.lessons) : {},
  };
}

function normalizeHero(hero: Json & { name: string }): Hero {
  const base = newHero(hero.name);
  const h = { ...base, ...hero } as Hero;
  h.stats = { ...base.stats, ...(isObj(hero.stats) ? hero.stats : {}) } as Record<StatId, number>;
  h.items = { ...base.items, ...(isObj(hero.items) ? hero.items : {}) } as Record<ItemId, number>;
  h.gear = { ...base.gear, ...(isObj(hero.gear) ? hero.gear : {}) } as Hero['gear'];
  for (const s of Object.keys(STATS) as StatId[]) if (typeof h.stats[s] !== 'number') h.stats[s] = 1;
  if (!Array.isArray(h.powers)) h.powers = base.powers;
  if (!Array.isArray(h.owned)) h.owned = base.owned;
  if (!Array.isArray(h.talents)) h.talents = base.talents;
  // Saves from before outfits and held items: wear the starting outfit and staff, and own whatever is worn.
  for (const id of Object.values(h.gear)) if (id && !h.owned.includes(id)) h.owned.push(id);
  h.look = { ...base.look, ...(isObj(hero.look) ? (hero.look as Partial<Hero['look']>) : {}) };
  return h;
}

function normalizeWorld(world: Json & { map: string }): WorldState {
  return {
    map: world.map,
    x: typeof world.x === 'number' ? world.x : 0,
    y: typeof world.y === 'number' ? world.y : 0,
    dir: world.dir === 'up' || world.dir === 'left' || world.dir === 'right' ? world.dir : 'down',
    flags: isObj(world.flags) ? (world.flags as Record<string, boolean>) : {},
    defeated: Array.isArray(world.defeated) ? (world.defeated as string[]) : [],
    quest: typeof world.quest === 'string' ? world.quest : '',
    counters: isObj(world.counters) ? (world.counters as Record<string, number>) : {},
    quests: isObj(world.quests) ? (world.quests as WorldState['quests']) : {},
    checks: isObj(world.checks) ? (world.checks as WorldState['checks']) : {},
    notes: isObj(world.notes) ? Object.fromEntries(Object.entries(world.notes).filter((entry): entry is [string, string] => typeof entry[1] === 'string').map(([key, value]) => [key, value.slice(0, 2000)])) : {},
  };
}

/** A broken checkpoint is dropped rather than failing the whole save. */
function normalizeCheckpoint(c: unknown): Checkpoint | null {
  if (!isObj(c) || typeof c.id !== 'string' || !isObj(c.hero) || typeof c.hero.name !== 'string' || !isObj(c.world) || typeof c.world.map !== 'string') return null;
  const world = normalizeWorld(c.world as Json & { map: string });
  return { id: c.id, label: typeof c.label === 'string' ? c.label : c.id, at: typeof c.at === 'string' ? c.at : new Date().toISOString(), hero: normalizeHero(c.hero as Json & { name: string }), world };
}

function normalizeLessons(raw: Json): Record<string, LessonRecord> {
  const out: Record<string, LessonRecord> = {};
  for (const [id, r] of Object.entries(raw)) {
    if (!isObj(r)) continue;
    out[id] = { seen: Array.isArray(r.seen) ? r.seen.filter((k): k is string => typeof k === 'string') : [], done: typeof r.done === 'number' ? r.done : 0 };
  }
  return out;
}
