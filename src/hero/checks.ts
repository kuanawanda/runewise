/**
 * D&D-style dice checks: roll a d20, add bonuses, meet the Difficulty Class (DC).
 *
 * Learning is how you tilt the odds:
 *   - Focus: solve a quick riddle first. Right on the first try = advantage
 *     (roll two dice, keep the higher). Right with help = +2.
 *   - Inspiration (earned from Perfect Strikes, bounties, secrets) = advantage.
 * A natural 20 always succeeds (critical: bonus reward); a natural 1 just fails.
 * Failing never blocks the main quest; it closes an optional shortcut or prize
 * until you've won another battle.
 */
import type { Rng } from '../learning/rng';
import type { CheckBonus } from './hero';

export const DC = { easy: 8, medium: 12, hard: 15, epic: 18 } as const;

export interface RollResult {
  rolls: number[];
  kept: number;
  bonus: number;
  total: number;
  dc: number;
  success: boolean;
  crit: boolean;
  fumble: boolean;
}

export function rollCheck(rng: Rng, bonuses: CheckBonus[], dc: number, advantage = false): RollResult {
  const rolls = advantage ? [rng.int(1, 20), rng.int(1, 20)] : [rng.int(1, 20)];
  const kept = Math.max(...rolls);
  const bonus = bonuses.reduce((t, b) => t + b.value, 0);
  const total = kept + bonus;
  const crit = kept === 20, fumble = kept === 1;
  return { rolls, kept, bonus, total, dc, success: crit || (!fumble && total >= dc), crit, fumble };
}

/** Chance of success, for showing odds honestly ("about 45%"). */
export function successChance(bonus: number, dc: number, advantage = false): number {
  let p = 0;
  for (let r = 1; r <= 20; r++) if (r === 20 || (r !== 1 && r + bonus >= dc)) p++;
  const single = p / 20;
  return advantage ? 1 - (1 - single) ** 2 : single;
}
