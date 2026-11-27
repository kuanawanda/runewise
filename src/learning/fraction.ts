/** Exact fraction arithmetic. Fractions are never converted to floats for comparison. */
export interface Frac {
  readonly n: number;
  readonly d: number;
}

export const F = (n: number, d: number): Frac => ({ n, d });

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** Simplest form, e.g. 6/8 → 3/4. */
export function reduce(f: Frac): Frac {
  const g = gcd(f.n, f.d);
  return F(f.n / g, f.d / g);
}

export const isSimplest = (f: Frac): boolean => gcd(f.n, f.d) === 1;

/** Sum over the least common denominator (not reduced): 1/2 + 1/3 = 5/6, 1/4 + 1/4 = 2/4. */
export function add(a: Frac, b: Frac): Frac {
  const d = lcm(a.d, b.d);
  return F((a.n * d) / a.d + (b.n * d) / b.d, d);
}

export const sub = (a: Frac, b: Frac): Frac => add(a, F(-b.n, b.d));

/** Same amount? 2/4 equals 1/2. */
export const equal = (a: Frac, b: Frac): boolean => a.n * b.d === b.n * a.d;

/** Negative if a < b, zero if equal, positive if a > b (denominators assumed positive). */
export const compare = (a: Frac, b: Frac): number => a.n * b.d - b.n * a.d;

/** Numerator when the fraction is rewritten over denominator d (d must be a multiple of f.d). */
export const numeratorOver = (f: Frac, d: number): number => (f.n * d) / f.d;

export const toString = (f: Frac): string => `${f.n}/${f.d}`;

/** Words for slice sizes: 4 → "fourths". */
const DEN_WORDS: Record<number, string> = {
  2: 'halves', 3: 'thirds', 4: 'fourths', 5: 'fifths', 6: 'sixths', 7: 'sevenths', 8: 'eighths',
  9: 'ninths', 10: 'tenths', 12: 'twelfths', 15: 'fifteenths', 16: 'sixteenths', 18: 'eighteenths',
  20: 'twentieths', 24: 'twenty-fourths', 25: 'twenty-fifths',
};
export const denWord = (d: number): string => DEN_WORDS[d] ?? `${d}ths`;
