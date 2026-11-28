/**
 * The character sheet: a portable copy of a hero that can be saved anywhere
 * (as a short code or a .json file) and brought into this or any later version
 * of the game. It carries the hero, what they've learned, and which chapters
 * they've finished, but not the world (map position, chests), so it stays valid
 * as the game changes. Format: docs/character-sheet.md.
 *
 *   { format: 'runewise-hero', version: 1, ... }    code: "RWH1-<base64url>-<checksum>"
 *
 * Future versions: add a step to CARD_MIGRATIONS and bump CARD_VERSION. Never
 * change what an existing field means. Unknown gear, items, powers and skills are
 * kept (a newer game may know them) and ignored where this game doesn't.
 */
import type { Hero } from '../hero/hero';
import { newHero } from '../hero/hero';
import type { LearnerState, SkillState } from '../learning/learner';
import { newLearnerState, newSkillState } from '../learning/learner';
import { STATS, type StatId } from '../learning/skills';
import { GAME_ID, SAVE_VERSION, type SaveFile } from './schema';

export const CARD_FORMAT = 'runewise-hero';
export const CARD_VERSION = 1;

export interface HeroCard {
  format: typeof CARD_FORMAT;
  version: number;
  exportedAt: string;
  /** Game build that wrote it, for support. */
  writtenBy: string;
  hero: Omit<Hero, 'hp'>;
  /** Learner model: per-skill tier and mastery, so riddles start at the right level. */
  learning: { skills: Record<string, Pick<SkillState, 'tier' | 'mastery' | 'attempts' | 'correct' | 'hintsUsed'>>; recoveries: number };
  progress: {
    /** Chapter ids finished (ch1, ch2...). */
    chapters: string[];
    /** Lessons finished, so a new game can skip what's done if the player wants. */
    lessons: string[];
    playMinutes: number;
    /** Report tallies (riddles, first tries, wins...). */
    counters: Record<string, number>;
  };
}

export class CardError extends Error {
  constructor(message: string) { super(message); this.name = 'CardError'; }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Builds a card from a save. `chapters` lists which chapters are complete. */
export function makeCard(save: SaveFile, chapters: string[], writtenBy = 'runewise'): HeroCard {
  const { hp: _hp, ...hero } = save.hero;
  void _hp;
  const skills: HeroCard['learning']['skills'] = {};
  for (const [id, s] of Object.entries(save.learner.skills)) if (s.attempts > 0 || s.tier > 1) skills[id] = { tier: s.tier, mastery: Math.round(s.mastery * 1000) / 1000, attempts: s.attempts, correct: s.correct, hintsUsed: s.hintsUsed };
  const lessons = Object.keys(save.world.flags).filter(f => f.startsWith('lesson:') && save.world.flags[f]).map(f => f.slice(7));
  return {
    format: CARD_FORMAT, version: CARD_VERSION, exportedAt: new Date().toISOString(), writtenBy,
    hero: JSON.parse(JSON.stringify(hero)) as HeroCard['hero'],
    learning: { skills, recoveries: save.learner.recoveries },
    progress: { chapters: [...chapters], lessons, playMinutes: Math.round(save.playTimeMs / 60000), counters: { ...save.world.counters } },
  };
}

/** Upgrades older card versions. CARD_MIGRATIONS[v] turns a version-v card into v+1. */
export const CARD_MIGRATIONS: Record<number, (c: Record<string, unknown>) => Record<string, unknown>> = {};

/** Checks and fills in a card from anywhere (a pasted code, a file, a newer version's export). */
export function readCard(raw: unknown): HeroCard {
  if (!isObj(raw) || raw.format !== CARD_FORMAT) throw new CardError('That isn’t a Runewise character sheet.');
  let v = num(raw.version, 0);
  if (v < 1) throw new CardError('The character sheet has no version.');
  if (v > CARD_VERSION) throw new CardError('This character sheet is from a newer version of Runewise. Update the game to bring this hero in.');
  let c: Record<string, unknown> = raw;
  while (v < CARD_VERSION) { const step = CARD_MIGRATIONS[v]; if (!step) throw new CardError(`Can’t upgrade a version ${v} sheet.`); c = step(c); v++; }
  const h = c.hero;
  if (!isObj(h) || typeof h.name !== 'string' || !h.name.trim()) throw new CardError('The character sheet is missing its hero.');
  const base = newHero(h.name.slice(0, 16));
  const stats = { ...base.stats };
  for (const s of Object.keys(STATS) as StatId[]) if (isObj(h.stats)) stats[s] = Math.max(1, Math.min(30, Math.round(num(h.stats[s], 1))));
  const hero: HeroCard['hero'] = {
    ...base,
    level: Math.max(1, Math.min(99, Math.round(num(h.level, 1)))), xp: Math.max(0, num(h.xp)), maxHp: num(h.maxHp, base.maxHp), stats,
    powers: strs(h.powers).length ? strs(h.powers) : base.powers,
    items: { ...base.items, ...(isObj(h.items) ? Object.fromEntries(Object.entries(h.items).filter(([, n]) => typeof n === 'number' && n >= 0).map(([k, n]) => [k, Math.floor(n as number)])) : {}) },
    glimmer: Math.max(0, Math.floor(num(h.glimmer))), inspiration: Math.max(0, Math.min(3, Math.floor(num(h.inspiration)))), perfectsTowardInspiration: num(h.perfectsTowardInspiration),
    gear: { ...base.gear, ...(isObj(h.gear) ? Object.fromEntries(Object.entries(h.gear).filter(([, g]) => g === null || typeof g === 'string')) : {}) } as Hero['gear'],
    owned: [...new Set([...base.owned, ...strs(h.owned)])],
    talents: strs(h.talents) as Hero['talents'], talentPicks: Math.max(0, Math.floor(num(h.talentPicks))),
    look: { ...base.look, ...(isObj(h.look) ? (h.look as Partial<Hero['look']>) : {}) },
  };
  const L = isObj(c.learning) ? c.learning : {};
  const skills: HeroCard['learning']['skills'] = {};
  if (isObj(L.skills)) for (const [id, s] of Object.entries(L.skills)) if (isObj(s)) skills[id] = { tier: Math.max(1, Math.min(3, Math.round(num(s.tier, 1)))) as SkillState['tier'], mastery: Math.max(0, Math.min(1, num(s.mastery, 0.15))), attempts: num(s.attempts), correct: num(s.correct), hintsUsed: num(s.hintsUsed) };
  const P = isObj(c.progress) ? c.progress : {};
  return {
    format: CARD_FORMAT, version: CARD_VERSION, exportedAt: typeof c.exportedAt === 'string' ? c.exportedAt : '', writtenBy: typeof c.writtenBy === 'string' ? c.writtenBy : '',
    hero, learning: { skills, recoveries: num(L.recoveries) },
    progress: { chapters: strs(P.chapters), lessons: strs(P.lessons), playMinutes: num(P.playMinutes), counters: isObj(P.counters) ? Object.fromEntries(Object.entries(P.counters).filter(([, n]) => typeof n === 'number')) as Record<string, number> : {} },
  };
}

/* ---------- the code: RWH1-<base64url of the JSON>-<checksum> ---------- */
const b64url = (s: string): string => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string): string => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)));
/** FNV-1a, to catch a code that got cut off or mistyped. */
export function checksum(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36).padStart(6, '0').slice(-6);
}
export function cardToCode(card: HeroCard): string {
  const body = b64url(JSON.stringify(card));
  return `RWH1-${body}-${checksum(body)}`;
}
export function codeToCard(code: string): HeroCard {
  const t = code.trim().replace(/\s+/g, '');
  if (t.startsWith('{')) { try { return readCard(JSON.parse(t)); } catch (e) { if (e instanceof CardError) throw e; throw new CardError('That file isn’t valid JSON.'); } }
  const m = t.match(/^RWH(\d+)-([A-Za-z0-9_-]+)-([a-z0-9]{6})$/);
  if (!m) throw new CardError('That doesn’t look like a hero code. It should start with RWH1-.');
  if (checksum(m[2]!) !== m[3]) throw new CardError('Part of the code is missing or changed. Copy the whole code and try again.');
  let raw: unknown;
  try { raw = JSON.parse(unb64url(m[2]!)); } catch { throw new CardError('The code couldn’t be read.'); }
  return readCard(raw);
}

/**
 * A new save from a card: the hero and their learning come in; the world starts
 * fresh at the home town, with finished chapters marked done so the player can
 * travel on (the game decides which flags mean "done" through `chapterFlags`).
 */
export function saveFromCard(card: HeroCard, slot: number, chapterFlags: (chapterId: string) => Record<string, boolean>, start: { map: string; x: number; y: number; dir: SaveFile['world']['dir'] }): SaveFile {
  const now = new Date().toISOString();
  const learner: LearnerState = newLearnerState();
  for (const [id, s] of Object.entries(card.learning.skills)) learner.skills[id as keyof LearnerState['skills']] = { ...newSkillState(), ...s };
  learner.recoveries = card.learning.recoveries;
  const flags: Record<string, boolean> = {};
  for (const ch of card.progress.chapters) Object.assign(flags, chapterFlags(ch));
  for (const l of card.progress.lessons) flags[`lesson:${l}`] = true;
  const hero = { ...card.hero, hp: card.hero.maxHp } as Hero;
  return {
    game: GAME_ID, version: SAVE_VERSION, slot, createdAt: now, savedAt: now, playTimeMs: card.progress.playMinutes * 60000,
    hero, learner,
    world: { map: start.map, x: start.x, y: start.y, dir: start.dir, flags, defeated: [], quest: '', counters: { ...card.progress.counters }, quests: {}, checks: {} },
    checkpoint: null, lessons: {},
  };
}
