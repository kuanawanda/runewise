/**
 * Problem generators. Each takes the current tier and a seeded Rng and returns
 * plain numbers, so the same generators drive battles, lessons and tests.
 */
import { F, gcd, type Frac } from './fraction';
import type { Rng } from './rng';
import type { Tier } from './skills';

/** A numerator in [lo, hi] with no common factor with d (so n/d is already simplest). */
export function coprimeTo(d: number, rng: Rng, lo = 1, hi = d - 1): number {
  const options: number[] = [];
  for (let n = lo; n <= hi; n++) if (gcd(n, d) === 1) options.push(n);
  return options.length ? rng.pick(options) : 1;
}

/** How much a veiled (disguised) fraction is scaled up by: 3/4 veiled ×2 is 6/8. */
export function veilFactor(tier: Tier, rng: Rng): number {
  if (tier === 1) return 2;
  if (tier === 2) return rng.pick([2, 3]);
  return rng.pick([3, 4, 5]);
}

/** Grade 4 (CCSS 4.NF footnote) works with denominators 2, 3, 4, 5, 6, 8, 10, 12 and 100. */
export const GRADE4_DENS = [2, 3, 4, 5, 6, 8, 10, 12];
export const MAX_VEILED_DEN = 12;

/**
 * (simplest denominator, factor) pairs whose disguised denominator stays in the
 * grade 4 set: 3/4 ×2 = 6/8, 2/3 ×4 = 8/12... Tier 1 uses ×2 only.
 */
export function veilPairs(tier: Tier): [number, number][] {
  const out: [number, number][] = [];
  for (const q of [2, 3, 4, 5, 6]) for (const k of tier === 1 ? [2] : [2, 3, 4, 5, 6])
    if (GRADE4_DENS.includes(q * k) && (tier < 3 || q > 2)) out.push([q, k]);
  return out;
}

/** A fraction to simplify. `given` is never in simplest form; `answer` always is. Denominators stay within the grade 4 set. */
export function genSimplify(tier: Tier, rng: Rng): { given: Frac; answer: Frac } {
  const [q, k] = rng.pick(veilPairs(tier));
  const p = coprimeTo(q, rng);
  return { given: F(p * k, q * k), answer: F(p, q) };
}

/** Slice size for same-denominator addition at this tier. */
export function likeDen(tier: Tier, rng: Rng): number {
  return rng.pick(tier === 1 ? [4, 5, 6] : tier === 2 ? [6, 8, 10] : [8, 10, 12]);
}

/**
 * A hand of four rune numerators over D for Rune Combo. When the foe has h/D
 * health left (h ≥ 2) the hand contains a pair that sums to exactly h (a
 * Perfect Strike), using two different runes whenever possible; the
 * other runes are distinct distractors.
 */
export function comboHand(D: number, h: number, rng: Rng): number[] {
  const runes: number[] = [];
  if (h >= 2) {
    // Every split of h into two runes that each fit on the bar; prefer two different runes.
    const splits: number[] = [];
    for (let x = 1; x < h; x++) if (x <= D - 1 && h - x <= D - 1) splits.push(x);
    const distinct = splits.filter(x => 2 * x !== h);
    const pool = distinct.length ? distinct : splits;
    if (pool.length) {
      const x1 = rng.pick(pool);
      runes.push(x1, h - x1);
    }
  }
  const extra = rng.shuffle(
    Array.from({ length: D - 1 }, (_, i) => i + 1).filter(n => !runes.includes(n)),
  );
  while (runes.length < 4) runes.push(extra.shift() ?? 1);
  return rng.shuffle(runes);
}

export interface TwinPair {
  a: Frac;
  b: Frac;
  /** Sum written over the common denominator D. */
  sumOverD: number;
}

const SLICE_SIZES = [2, 3, 4, 5, 6, 8, 10, 12];

/**
 * Two fractions with different denominators that both divide D, for Twin Strike.
 * Tier 1: one denominator divides the other (e.g. 1/2 + 1/4).
 * Tier 2+: neither divides the other (e.g. 1/4 + 1/6), so both must be re-sliced.
 * Prefers a pair whose sum is exactly h/D, then the largest sum under h.
 */
export function twinPair(D: number, h: number, tier: Tier, rng: Rng): TwinPair {
  const divs = SLICE_SIZES.filter(d => D % d === 0);
  const nested = (p: number, q: number): boolean => p % q === 0 || q % p === 0;
  const all: (TwinPair & { fits: boolean })[] = [];
  for (const p of divs)
    for (const q of divs) {
      if (p === q) continue;
      for (let a = 1; a < p; a++)
        for (let b = 1; b < q; b++) {
          if (gcd(a, p) !== 1 || gcd(b, q) !== 1) continue;
          const s = (a * D) / p + (b * D) / q;
          if (s <= D) all.push({ a: F(a, p), b: F(b, q), sumOverD: s, fits: tier === 1 ? nested(p, q) : !nested(p, q) });
        }
    }
  if (all.length === 0) throw new Error(`No Twin Strike pair fits in ${D}ths`);
  let pool = all.filter(c => c.fits);
  if (!pool.length) pool = all;
  const exact = pool.filter(c => c.sumOverD === h);
  const chosen = exact.length
    ? rng.pick(exact)
    : ([...pool].filter(c => c.sumOverD <= h).sort((x, y) => y.sumOverD - x.sumOverD)[0] ??
      [...pool].sort((x, y) => x.sumOverD - y.sumOverD)[0]!);
  return { a: chosen.a, b: chosen.b, sumOverD: chosen.sumOverD };
}

/** True when D has at least two slice sizes to build a Twin Strike from. */
export const twinPossible = (D: number): boolean => SLICE_SIZES.filter(d => D % d === 0).length >= 2;
