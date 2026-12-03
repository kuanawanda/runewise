/**
 * The hero: level, XP, stats, abilities, items, gear, talents and currency.
 * Pure rules, no engine code.
 *
 * Two tracks, on purpose:
 *   - Level and XP grow with play and effort (every attempt earns something).
 *   - Stats grow only through learning (mastery trials, Grit after misses).
 * Gear and talents add small bonuses to dice checks and comfort in battle, never
 * to how hard the questions are, so they can level the field between friends
 * without replacing learning.
 */
import { STATS, type StatId } from '../learning/skills';
import { DEFAULT_LOOK, type Appearance, type BaseLook, type WearLook } from './appearance';
import type { Outcome } from '../learning/learner';

export type BaseItemId = 'bun' | 'lens' | 'feather' | 'dust' | 'glowcap';
/** Chapter 1's items, plus any a chapter adds with defineItem (quest items, collectibles). */
export type ItemId = BaseItemId | (string & {});
/** Battle abilities. Chapters add theirs with definePower. */
export type PowerId = 'Rune Combo' | 'True Sight' | 'Twin Strike' | (string & {});
/** Equipment slots. head, body, cape and hand change how the hero looks; charm and boots are trinkets. */
export type GearSlot = 'head' | 'body' | 'hand' | 'cape' | 'charm' | 'boots';
export const GEAR_SLOTS: GearSlot[] = ['head', 'body', 'hand', 'cape', 'charm', 'boots'];
/** Built-in gear ids, plus any a chapter or mod pack adds with defineGear. */
export type GearId = string;
export type TalentId = 'lucky' | 'patience' | 'hearty' | 'glimmerSense' | 'keenEye' | 'bargain' | 'lanternKeeper' | 'marginGuard' | 'threadkeeper';
export const STORY_TALENTS: TalentId[] = ['lanternKeeper', 'marginGuard', 'threadkeeper'];

export const ITEMS: Record<string, ItemDef> = {
  'lantern-oil': { name: 'Lantern Oil', desc: 'Refills 3 Word Lantern charges', price: 2 },
  bun: { name: 'Honey Bun', desc: 'Restores 15 HP', price: 10, healing: 15 },
  'honey-cake': { name: 'Honey Cake', desc: 'Restores 35 HP', price: 20, healing: 35, minLevel: 6 },
  lens: { name: 'Lens of Clues', desc: 'Gain 1 Inspiration from battle Items without spending a turn', price: 15 },
  feather: { name: 'Phoenix Feather', desc: 'Retry a missed battle riddle without losing your turn', price: 40 },
  dust: { name: 'Shard Dust', desc: 'Dropped by Perfect Strikes. Fennick collects it.' },
  glowcap: { name: 'Glowcap', desc: 'A glowing mushroom. Wren wants three.' },
};

export interface ItemDef { name: string; desc: string; price?: number; healing?: number; minLevel?: number }
export const defineItem = (id: string, def: ItemDef): void => { ITEMS[id] = def; };
/** An item's definition, with a plain fallback for ids from mods or newer saves. */
export const itemDef = (id: string): ItemDef => ITEMS[id] ?? { name: id, desc: '' };
export const definePower = (name: string, desc: string): void => { POWERS[name] = desc; };
export const POWERS: Record<string, string> = {
  'Rune Combo': 'Add two runes with the same slice size.',
  'True Sight': 'Name a fraction’s simplest form to strip a disguise.',
  'Twin Strike': 'Join your rune with Echo’s. Re-slice to add them.',
};

/** What each stat lets you do outside battle (dice checks). */
export const FIELD_VERBS: Record<StatId, { verb: string; desc: string }> = {
  Logic: { verb: 'Unlock', desc: 'Rune locks, number puzzles, traps with a pattern' },
  Eloquence: { verb: 'Persuade', desc: 'Talk people into deals, decode old writing' },
  Insight: { verb: 'Identify', desc: 'Plants, potions, creatures, weather' },
  Lore: { verb: 'Recall', desc: 'Legends and history that reveal secrets' },
  Artifice: { verb: 'Tinker', desc: 'Fix bridges, gears and gadgets' },
  Grit: { verb: 'Endure', desc: 'Push through thorns, cold and long climbs' },
};

export interface GearDef {
  name: string;
  slot: GearSlot;
  desc: string;
  price: number;
  /** Bonuses to dice checks (never to riddles: gear is the equalizer, not a shortcut). */
  checks?: Partial<Record<StatId, number>>;
  hp?: number;
  /** How it looks on the hero (head, body, cape and hand slots). */
  look?: WearLook;
  /** Where it came from: 'base', a chapter id, or a mod pack id. */
  source?: string;
}
export const defineGear = (id: string, def: GearDef): void => { GEAR[id] = def; };
/** A gear definition, or a plain stand-in for ids this version doesn't know (from a mod or a newer game). */
export const gearDef = (id: string): GearDef => GEAR[id] ?? { name: id, slot: 'charm', desc: 'From a mod or a newer version of the game.', price: 0 };
const cape = (name: string, desc: string, price: number, colors: [string, string]): GearDef => ({ name, slot: 'cape', desc, price, look: { slot: 'cape', colors } });
export const GEAR: Record<string, GearDef> = {
  'sunbound-grimoire': { name: 'Sunbound Grimoire', slot: 'hand', desc: '+4 max HP · +1 Eloquence and Lore checks. A gilded book freed from the Margin Mimic.', price: 0, hp: 4, checks: { Eloquence: 1, Lore: 1 }, look: { slot: 'hand', style: 'book', colors: ['#315ba5', '#172d66'], gem: '#ffdb72' } },
  abacus: { name: 'Copper Abacus', slot: 'charm', desc: '+1 to Logic checks', price: 60, checks: { Logic: 1 } },
  quill: { name: 'Owl Quill', slot: 'charm', desc: '+1 to Eloquence and Lore checks', price: 60, checks: { Eloquence: 1, Lore: 1 } },
  pebble: { name: 'Lucky Pebble', slot: 'charm', desc: '+1 to every check', price: 0, checks: { Logic: 1, Eloquence: 1, Insight: 1, Lore: 1, Artifice: 1, Grit: 1 } },
  boots: { name: 'Explorer’s Boots', slot: 'boots', desc: '+1 to Grit and Insight checks, +5 max HP', price: 50, checks: { Grit: 1, Insight: 1 }, hp: 5 },
  'cape-ember': cape('Ember Cape', 'Looks great. Red as a hearth.', 0, ['#d94a4a', '#922a35']),
  'cape-tide': cape('Tide Cape', 'Looks great. Blue as a river.', 20, ['#3aa0c8', '#246a8a']),
  'cape-royal': cape('Royal Cape', 'Looks great. Violet as dusk.', 20, ['#8a52cf', '#56307f']),
  'cape-sun': cape('Sun Cape', 'Looks great. Gold as morning.', 20, ['#f2b23c', '#b87a1e']),
  // outfits
  'outfit-tunic': { name: 'Traveler’s Tunic', slot: 'body', desc: 'Sturdy and comfy. Your first outfit.', price: 0, look: { slot: 'body', style: 'tunic', colors: ['#2fa595', '#1b6b63'], bottom: ['#3a3f7a', '#232552'] } },
  'outfit-robe': { name: 'Starweave Robe', slot: 'body', desc: 'Stitched with tiny stars. +1 Lore checks.', price: 45, checks: { Lore: 1 }, look: { slot: 'body', style: 'robe', colors: ['#3a4aa8', '#262f78'], pattern: 'stars', trim: '#f5c451' } },
  'outfit-coat': { name: 'Deckhand’s Coat', slot: 'body', desc: 'Warm and weatherproof. +1 Grit checks.', price: 45, checks: { Grit: 1 }, look: { slot: 'body', style: 'coat', colors: ['#c0603a', '#8a3f22'], bottom: ['#4a3a2a', '#2e2418'], trim: '#f1e2c0' } },
  'outfit-vest': { name: 'Tinker’s Vest', slot: 'body', desc: 'Pockets for every gadget. +1 Artifice checks.', price: 45, checks: { Artifice: 1 }, look: { slot: 'body', style: 'vest', colors: ['#6a8a3a', '#4a6a2a'], bottom: ['#5a4a3a', '#3a2e24'], trim: '#c9a46a' } },
  // hats
  'hat-wizard': { name: 'Wizard Hat', slot: 'head', desc: 'Pointy, starry, very wise-looking. +1 Insight checks.', price: 35, checks: { Insight: 1 }, look: { slot: 'head', style: 'wizard', colors: ['#5a4ab8', '#3a2f86'], trim: '#f5c451' } },
  'hat-cap': { name: 'Explorer’s Cap', slot: 'head', desc: 'Keeps the sun out of your eyes.', price: 15, look: { slot: 'head', style: 'cap', colors: ['#e0a03a', '#a8702a'] } },
  'hat-hood': { name: 'Leaf Hood', slot: 'head', desc: 'Woven from forest leaves. +1 Insight checks.', price: 30, checks: { Insight: 1 }, look: { slot: 'head', style: 'hood', colors: ['#4fae4f', '#2f7a3a'] } },
  'hat-flowers': { name: 'Flower Crown', slot: 'head', desc: 'Fresh from Emberfall’s meadow.', price: 10, look: { slot: 'head', style: 'flowers', colors: ['#ff9fb6', '#c9b8f0'] } },
  'hat-crown': { name: 'Lumen Circlet', slot: 'head', desc: 'A gift for restoring a Lumen. +1 Eloquence checks.', price: 0, checks: { Eloquence: 1 }, look: { slot: 'head', style: 'crown', colors: ['#f5c451', '#b8862a'], trim: '#7ff0e6' } },
  // in hand
  'staff-crystal': { name: 'Crystal Staff', slot: 'hand', desc: 'Your trusty staff. Riddles are your real power.', price: 0, look: { slot: 'hand', style: 'staff', colors: ['#9a6a3c', '#62401f'], gem: '#7ff0e6' } },
  'wand-star': { name: 'Star Wand', slot: 'hand', desc: 'It sparkles when you get a Perfect Strike. +1 Logic checks.', price: 50, checks: { Logic: 1 }, look: { slot: 'hand', style: 'wand', colors: ['#f5c451', '#b8862a'], gem: '#fff6dd' } },
  'sword-wood': { name: 'Practice Sword', slot: 'hand', desc: 'Wooden, safe, and surprisingly heroic. +1 Grit checks.', price: 40, checks: { Grit: 1 }, look: { slot: 'hand', style: 'sword', colors: ['#c99a5a', '#8a5a2e'] } },
  slingshot: { name: 'Slingshot', slot: 'hand', desc: 'For knocking down far-off levers. +1 Artifice checks.', price: 35, checks: { Artifice: 1 }, look: { slot: 'hand', style: 'slingshot', colors: ['#9a6a3c', '#62401f'] } },
  lantern: { name: 'Glow Lantern', slot: 'hand', desc: 'A Lumen spark in a jar. +1 Insight checks.', price: 40, checks: { Insight: 1 }, look: { slot: 'hand', style: 'lantern', colors: ['#b0a491', '#7a6e5e'], gem: '#ffe08a' } },
  book: { name: 'Riddle Book', slot: 'hand', desc: 'Full of notes in your own handwriting. +1 Lore checks.', price: 40, checks: { Lore: 1 }, look: { slot: 'hand', style: 'book', colors: ['#c0504d', '#8a2f2d'] } },
};
for (const g of Object.values(GEAR)) g.source ??= 'base';

export const TALENTS: Record<TalentId, { name: string; desc: string }> = {
  lanternKeeper: { name: 'Lantern Keeper', desc: 'Your first new Word Lantern definition in each battle is free.' },
  marginGuard: { name: 'Margin Guard', desc: 'Take 1 less damage from your first missed parry in each Story Road battle.' },
  threadkeeper: { name: 'Threadkeeper', desc: 'Recover 1 clue after your first failed Thread Link in each battle.' },
  lucky: { name: 'Lucky Star', desc: '+1 to every dice check' },
  patience: { name: 'Owl’s Patience', desc: 'One free retry after a missed battle riddle, once per battle' },
  hearty: { name: 'Hearty', desc: '+8 max HP' },
  glimmerSense: { name: 'Glimmer Sense', desc: '+50% Glimmer from battles' },
  keenEye: { name: 'Keen Eye', desc: 'Every Perfect Strike grants Inspiration (normally every second one)' },
  bargain: { name: 'Bargainer', desc: 'Shop prices 20% lower' },
};

/** Total XP needed to reach level i+1 (levels keep going across grades). */
export const LEVEL_XP: number[] = (() => {
  const xs = [0, 60, 140, 240, 360, 520, 720, 960];
  while (xs.length < 30) xs.push(xs[xs.length - 1]! + 240 + 40 * (xs.length - 7));
  return xs;
})();
export const BASE_HP = 30;
export const HP_PER_LEVEL = 6;
export const MAX_INSPIRATION = 3;

export interface Hero {
  name: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  stats: Record<StatId, number>;
  powers: PowerId[];
  items: Record<BaseItemId, number> & Record<string, number | undefined>;
  /** In-game currency. Earned by playing; there is no way to buy it. */
  glimmer: number;
  /** D&D-style Inspiration: spend one for advantage on a dice check. */
  inspiration: number;
  /** Perfect Strikes counted toward the next Inspiration. */
  perfectsTowardInspiration: number;
  gear: Record<GearSlot, GearId | null>;
  owned: GearId[];
  talents: TalentId[];
  /** Talent picks earned by leveling up but not yet chosen. */
  talentPicks: number;
  /** Skin, hair and eyes, chosen when the hero is made (clothes come from gear). */
  look: BaseLook;
}

export type HeroEvent =
  | { type: 'xp'; amount: number }
  | { type: 'levelUp'; level: number; maxHp: number }
  | { type: 'statUp'; stat: StatId; value: number; why?: string }
  | { type: 'inspiration'; total: number };

export function newHero(name: string): Hero {
  const stats = {} as Record<StatId, number>;
  for (const s of Object.keys(STATS) as StatId[]) stats[s] = 1;
  return {
    name, level: 1, xp: 0, hp: BASE_HP, maxHp: BASE_HP, stats,
    powers: ['Rune Combo'],
    items: { bun: 0, lens: 0, feather: 0, dust: 0, glowcap: 0 },
    glimmer: 0, inspiration: 0, perfectsTowardInspiration: 0,
    gear: { head: null, body: 'outfit-tunic', hand: 'staff-crystal', cape: 'cape-ember', charm: null, boots: null },
    owned: ['outfit-tunic', 'staff-crystal', 'cape-ember'],
    look: { ...DEFAULT_LOOK },
    talents: [], talentPicks: 0,
  };
}

/** Max HP from level, gear and talents. */
export function computeMaxHp(h: Hero): number {
  let hp = BASE_HP + HP_PER_LEVEL * (h.level - 1);
  for (const g of Object.values(h.gear)) if (g) hp += gearDef(g).hp ?? 0;
  if (h.talents.includes('hearty')) hp += 8;
  return hp;
}
export function refreshMaxHp(h: Hero): void {
  h.maxHp = computeMaxHp(h);
  // Wearing/learning HP bonuses raises capacity, never creates healing.
  h.hp = Math.min(h.maxHp, Math.max(0, h.hp));
}

/** XP for a riddle: effort always earns something. */
/** A miss still earns a little XP (effort counts), far less than solving, so guessing doesn't pay. */
export const XP_PER_MISS = 1;

export function xpForRiddle(outcome: Outcome | 'tryAgain', tidy = false): number {
  if (outcome === 'tryAgain') return XP_PER_MISS;
  return (outcome === 'ok' ? 10 : 6) + (tidy ? 2 : 0);
}

export function gainXP(hero: Hero, amount: number): HeroEvent[] {
  const events: HeroEvent[] = [{ type: 'xp', amount }];
  hero.xp += amount;
  while (hero.level < LEVEL_XP.length && hero.xp >= LEVEL_XP[hero.level]!) {
    hero.level++;
    hero.talentPicks++;
    const previousMax=hero.maxHp;
    refreshMaxHp(hero);
    // A level adds its new capacity; it does not erase existing injuries.
    if(hero.hp>0)hero.hp=Math.min(hero.maxHp,hero.hp+hero.maxHp-previousMax);
    events.push({ type: 'levelUp', level: hero.level, maxHp: hero.maxHp });
  }
  return events;
}

export function statUp(hero: Hero, stat: StatId, why?: string): HeroEvent {
  hero.stats[stat]++;
  return { type: 'statUp', stat, value: hero.stats[stat], why };
}

/** 0–100, progress through the current level. */
export function levelProgress(hero: Hero): number {
  const from = LEVEL_XP[hero.level - 1] ?? 0;
  const to = LEVEL_XP[hero.level] ?? from + 240;
  return Math.max(0, Math.min(100, (100 * (hero.xp - from)) / (to - from)));
}

/* ---------- dice-check math ---------- */

/** D&D-style modifier: stat 1 → +0, 2–3 → +1, 4–5 → +2 ... 20 → +10. */
export const statMod = (stat: number): number => Math.floor(stat / 2);

export interface CheckBonus { label: string; value: number }
/** Everything added to a d20 roll for a check on `stat`. */
export function checkBonuses(h: Hero, stat: StatId): CheckBonus[] {
  const out: CheckBonus[] = [{ label: `${stat} ${h.stats[stat]}`, value: statMod(h.stats[stat]) }];
  for (const g of Object.values(h.gear)) {
    const b = g ? gearDef(g).checks?.[stat] : 0;
    if (g && b) out.push({ label: gearDef(g).name, value: b });
  }
  if (h.talents.includes('lucky')) out.push({ label: TALENTS.lucky.name, value: 1 });
  return out;
}

/** Records a Perfect Strike; returns true when it earned Inspiration. */
export function notePerfect(h: Hero): boolean {
  h.perfectsTowardInspiration++;
  const need = h.talents.includes('keenEye') ? 1 : 2;
  if (h.perfectsTowardInspiration >= need) {
    h.perfectsTowardInspiration = 0;
    if (h.inspiration < MAX_INSPIRATION) { h.inspiration++; return true; }
  }
  return false;
}

export function addInspiration(h: Hero, n = 1): number {
  const before = h.inspiration;
  h.inspiration = Math.min(MAX_INSPIRATION, h.inspiration + n);
  return h.inspiration - before;
}

export const priceFor = (h: Hero, base: number, haggled = false): number =>
  Math.max(1, Math.round(base * (h.talents.includes('bargain') ? 0.8 : 1) * (haggled ? 0.75 : 1)));

export function equip(h: Hero, id: GearId): void {
  if (!h.owned.includes(id) || !GEAR[id]) return;
  h.gear[GEAR[id]!.slot] = id;
  refreshMaxHp(h);
}
/** Body and hand always have something (you can't take off your clothes); a cape, hat or trinket can come off. */
export function unequip(h: Hero, slot: GearSlot): void {
  if (slot === 'body' || slot === 'hand') return;
  h.gear[slot] = null;
  refreshMaxHp(h);
}

/** Up to three talents to choose from, ones the hero doesn't have. */
export function talentChoices(h: Hero, rand: () => number = Math.random): TalentId[] {
  const pool = (Object.keys(TALENTS) as TalentId[]).filter(t => !STORY_TALENTS.includes(t) && !h.talents.includes(t));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  return pool.slice(0, 3);
}
export function learnTalent(h: Hero, t: TalentId): void {
  if (h.talentPicks <= 0 || h.talents.includes(t)) return;
  h.talents.push(t);
  h.talentPicks--;
  refreshMaxHp(h);
}

/** What the hero looks like right now: their base look plus everything worn. */
export function appearanceOf(h: Hero): Appearance {
  const lookOf = (slot: GearSlot): WearLook | undefined => { const id = h.gear[slot]; const l = id ? GEAR[id]?.look : undefined; return l && l.slot === slot ? l : undefined; };
  return {
    base: h.look ?? DEFAULT_LOOK,
    head: lookOf('head') as Appearance['head'],
    body: (lookOf('body') as Appearance['body']) ?? (GEAR['outfit-tunic']!.look as Appearance['body']),
    cape: lookOf('cape') as Appearance['cape'],
    hand: lookOf('hand') as Appearance['hand'],
  };
}
