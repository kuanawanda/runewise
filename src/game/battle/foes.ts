/**
 * Foe definitions. `mode` picks the battle mode (battle.ts BATTLE_MODES) that
 * decides what the foe's health looks like and which riddles hurt it. Chapter 1's
 * modes are in fractions.ts; other chapters register their own and add foes here
 * with Object.assign(FOES, {...}). Keys must be unique across chapters.
 */
import type { ItemId } from '../../hero/hero';

export interface FoeDef {
  name: string;
  /** Chapter 1's Shardling colors; other foes give `sprite` instead. */
  hue?: 'teal' | 'veil' | 'gold' | 'boss' | 'warden';
  /** Texture keys: on the map, and in battle. */
  sprite?: { world: string; battle: string; battleScale?: number };
  /** like: same-denominator runes; unlike: Twin Strike territory; trial: three seals; or a chapter's own mode. */
  mode: string;
  veil?: boolean;
  atk: [number, number];
  xp: number;
  glimmer: [number, number];
  drop?: ItemId;
  phases?: number;
  /** Anything a battle mode wants to know (number ranges, special rules...). */
  data?: Record<string, unknown>;
}

/** Texture keys for a foe, with chapter 1's Shardling defaults. */
export function foeTextures(def: FoeDef, veiled = !!def.veil): { world: string; battle: string } {
  if (def.sprite) return def.sprite;
  const hue = def.hue ?? 'teal';
  return {
    world: hue === 'boss' ? 'boss' : `shard-${veiled ? 'veil' : hue}`,
    battle: hue === 'warden' ? 'wardenB' : hue === 'boss' ? 'bossB' : `shardB-${veiled ? 'veil' : hue}`,
  };
}

export const FOES: Record<string, FoeDef> = {
  e1: { name: 'Shardling', hue: 'teal', mode: 'like', atk: [3, 5], xp: 20, glimmer: [6, 9], drop: 'bun' },
  e2: { name: 'Veiled Shardling', hue: 'teal', mode: 'like', veil: true, atk: [3, 6], xp: 25, glimmer: [8, 12], drop: 'lens' },
  warden: { name: 'Shrine Warden', hue: 'warden', mode: 'trial', atk: [3, 5], xp: 40, glimmer: [20, 20] },
  e3: { name: 'Twinkle Shardling', hue: 'gold', mode: 'unlike', atk: [4, 6], xp: 25, glimmer: [8, 12], drop: 'bun' },
  e4: { name: 'Veiled Twinkler', hue: 'gold', mode: 'unlike', veil: true, atk: [4, 7], xp: 30, glimmer: [10, 14], drop: 'lens' },
  boss: { name: 'Gloomshard', hue: 'boss', mode: 'unlike', phases: 2, atk: [5, 8], xp: 80, glimmer: [40, 40] },
};
