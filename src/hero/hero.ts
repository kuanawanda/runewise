/**
 * The hero: level, XP, stats, powers and items. Pure rules, no engine code.
 * Stats only rise through learning (mastery trials and Grit), never by grinding.
 */
import { STATS, type StatId } from '../learning/skills';
import type { Outcome } from '../learning/learner';

export type ItemId = 'bun' | 'lens' | 'feather' | 'dust';
export type PowerId = 'Rune Combo' | 'True Sight' | 'Twin Strike';

export const ITEMS: Record<ItemId, { name: string; desc: string }> = {
  bun: { name: 'Honey Bun', desc: 'Restores 15 HP' },
  lens: { name: 'Lens of Clues', desc: 'Worked example during a riddle' },
  feather: { name: 'Phoenix Feather', desc: 'Retry a miss without losing your turn' },
  dust: { name: 'Shard Dust', desc: 'Fennick the peddler wants it' },
};

export const POWERS: Record<PowerId, string> = {
  'Rune Combo': 'Add two runes with the same slice size.',
  'True Sight': 'Name a fraction’s simplest form to strip a disguise.',
  'Twin Strike': 'Join your rune with Echo’s. Re-slice to add them.',
};

/** Total XP needed to reach level i+1. */
export const LEVEL_XP = [0, 60, 140, 240, 360, 520, 720, 960] as const;
export const HP_PER_LEVEL = 6;

export interface Hero {
  name: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  stats: Record<StatId, number>;
  powers: PowerId[];
  items: Record<ItemId, number>;
}

export type HeroEvent =
  | { type: 'xp'; amount: number }
  | { type: 'levelUp'; level: number; maxHp: number }
  | { type: 'statUp'; stat: StatId; value: number; why?: string };

export function newHero(name: string): Hero {
  const stats = {} as Record<StatId, number>;
  for (const s of Object.keys(STATS) as StatId[]) stats[s] = 1;
  return {
    name, level: 1, xp: 0, hp: 30, maxHp: 30, stats,
    powers: ['Rune Combo'],
    items: { bun: 0, lens: 0, feather: 0, dust: 0 },
  };
}

/** XP for a riddle: effort always earns something. */
export function xpForRiddle(outcome: Outcome | 'tryAgain', tidy = false): number {
  if (outcome === 'tryAgain') return 3;
  return (outcome === 'ok' ? 10 : 6) + (tidy ? 2 : 0);
}

export function gainXP(hero: Hero, amount: number): HeroEvent[] {
  const events: HeroEvent[] = [{ type: 'xp', amount }];
  hero.xp += amount;
  while (hero.level < LEVEL_XP.length && hero.xp >= LEVEL_XP[hero.level]!) {
    hero.level++;
    hero.maxHp += HP_PER_LEVEL;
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
