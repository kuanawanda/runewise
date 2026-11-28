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
import type { Outcome } from '../learning/learner';

export type BaseItemId = 'bun' | 'lens' | 'feather' | 'dust' | 'glowcap';
/** Chapter 1's items, plus any a chapter adds with defineItem (quest items, collectibles). */
export type ItemId = BaseItemId | (string & {});
/** Battle abilities. Chapters add theirs with definePower. */
export type PowerId = 'Rune Combo' | 'True Sight' | 'Twin Strike' | (string & {});
export type GearSlot = 'charm' | 'boots' | 'cape';
export type GearId = 'abacus' | 'quill' | 'pebble' | 'boots' | 'cape-ember' | 'cape-tide' | 'cape-royal' | 'cape-sun';
export type TalentId = 'lucky' | 'patience' | 'hearty' | 'glimmerSense' | 'keenEye' | 'bargain';

export const ITEMS: Record<string, ItemDef> = {
  bun: { name: 'Honey Bun', desc: 'Restores 15 HP', price: 10 },
  lens: { name: 'Lens of Clues', desc: 'Shows a worked example during a riddle', price: 15 },
  feather: { name: 'Phoenix Feather', desc: 'Retry a missed battle riddle without losing your turn', price: 40 },
  dust: { name: 'Shard Dust', desc: 'Dropped by Perfect Strikes. Fennick collects it.' },
  glowcap: { name: 'Glowcap', desc: 'A glowing mushroom. Wren wants three.' },
};

export interface ItemDef { name: string; desc: string; price?: number }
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

export interface GearDef { name: string; slot: GearSlot; desc: string; price: number; checks?: Partial<Record<StatId, number>>; hp?: number; cape?: string }
export const GEAR: Record<GearId, GearDef> = {
  abacus: { name: 'Copper Abacus', slot: 'charm', desc: '+1 to Logic checks', price: 60, checks: { Logic: 1 } },
  quill: { name: 'Owl Quill', slot: 'charm', desc: '+1 to Eloquence and Lore checks', price: 60, checks: { Eloquence: 1, Lore: 1 } },
  pebble: { name: 'Lucky Pebble', slot: 'charm', desc: '+1 to every check', price: 0, checks: { Logic: 1, Eloquence: 1, Insight: 1, Lore: 1, Artifice: 1, Grit: 1 } },
  boots: { name: 'Explorer’s Boots', slot: 'boots', desc: '+1 to Grit and Insight checks, +5 max HP', price: 50, checks: { Grit: 1, Insight: 1 }, hp: 5 },
  'cape-ember': { name: 'Ember Cape', slot: 'cape', desc: 'Looks great. Red as a hearth.', price: 0, cape: 'ember' },
  'cape-tide': { name: 'Tide Cape', slot: 'cape', desc: 'Looks great. Blue as a river.', price: 20, cape: 'tide' },
  'cape-royal': { name: 'Royal Cape', slot: 'cape', desc: 'Looks great. Violet as dusk.', price: 20, cape: 'royal' },
  'cape-sun': { name: 'Sun Cape', slot: 'cape', desc: 'Looks great. Gold as morning.', price: 20, cape: 'sun' },
};

export const TALENTS: Record<TalentId, { name: string; desc: string }> = {
  lucky: { name: 'Lucky Star', desc: '+1 to every dice check' },
  patience: { name: 'Owl’s Patience', desc: 'Echo gives 3 hints per riddle instead of 2' },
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
    gear: { charm: null, boots: null, cape: 'cape-ember' }, owned: ['cape-ember'],
    talents: [], talentPicks: 0,
  };
}

/** Max HP from level, gear and talents. */
export function computeMaxHp(h: Hero): number {
  let hp = BASE_HP + HP_PER_LEVEL * (h.level - 1);
  for (const g of Object.values(h.gear)) if (g) hp += GEAR[g].hp ?? 0;
  if (h.talents.includes('hearty')) hp += 8;
  return hp;
}
export function refreshMaxHp(h: Hero): void {
  const before = h.maxHp;
  h.maxHp = computeMaxHp(h);
  h.hp = Math.min(h.maxHp, Math.max(1, h.hp + Math.max(0, h.maxHp - before)));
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
    refreshMaxHp(hero);
    hero.hp = hero.maxHp;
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
    const b = g ? GEAR[g].checks?.[stat] : 0;
    if (g && b) out.push({ label: GEAR[g].name, value: b });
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
  if (!h.owned.includes(id)) return;
  h.gear[GEAR[id].slot] = id;
  refreshMaxHp(h);
}
export function unequip(h: Hero, slot: GearSlot): void {
  if (slot === 'cape') return;
  h.gear[slot] = null;
  refreshMaxHp(h);
}

/** Up to three talents to choose from, ones the hero doesn't have. */
export function talentChoices(h: Hero, rand: () => number = Math.random): TalentId[] {
  const pool = (Object.keys(TALENTS) as TalentId[]).filter(t => !h.talents.includes(t));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  return pool.slice(0, 3);
}
export function learnTalent(h: Hero, t: TalentId): void {
  if (h.talentPicks <= 0 || h.talents.includes(t)) return;
  h.talents.push(t);
  h.talentPicks--;
  refreshMaxHp(h);
}
