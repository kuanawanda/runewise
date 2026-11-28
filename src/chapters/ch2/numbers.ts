/**
 * Chapter 2 · Brightwater Docks: whole-number helpers and problem generators.
 * Place value to 1,000,000, number names, rounding, and the column algorithms
 * (including the buggy versions kids often use, so a wrong answer can be
 * matched to the misconception behind it). Pure functions, no engine code.
 */
import type { Rng } from '../../learning/rng';
import type { Tier } from '../../learning/skills';

/** Place names by power of ten (0 = ones). */
export const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions'] as const;
/** "the nearest ___" words by power of ten. */
export const NEAREST = ['one', 'ten', 'hundred', 'thousand', 'ten thousand', 'hundred thousand', 'million'] as const;
/** Short column headers for place-value charts. */
export const PLACE_ABBR = ['O', 'T', 'H', 'Th', 'TTh', 'HTh', 'M'] as const;

export const pow10 = (p: number): number => 10 ** p;
/** Power of ten of a place value: 1000 → 3. */
export const placeOf = (place: number): number => Math.round(Math.log10(place));
export const numLen = (n: number): number => String(Math.abs(Math.trunc(n))).length;
export const digitAt = (n: number, p: number): number => Math.floor(Math.abs(n) / pow10(p)) % 10;
/** Digits, ones first. */
export const digitsOf = (n: number): number[] => String(Math.abs(Math.trunc(n))).split('').reverse().map(Number);
export const fromDigits = (ds: number[]): number => ds.reduce((t, d, i) => t + d * pow10(i), 0);

/** 1234567 → "1,234,567". */
export function fmt(n: number): string {
  const s = String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return n < 0 ? `−${s}` : s;
}
/** Like fmt, with the digit in place p wrapped in *...* so the riddle UI highlights it. */
export function fmtHi(n: number, p: number): string {
  const s = fmt(n);
  let count = -1;
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === ',') continue;
    if (++count === p) return `${s.slice(0, i)}*${s[i]}*${s.slice(i + 1)}`;
  }
  return s;
}

/* ---------- rounding ---------- */

/** Round half up to a place value (10, 100, 1000...). */
export const roundTo = (n: number, place: number): number => Math.floor((n + place / 2) / place) * place;
export const roundDown = (n: number, place: number): number => Math.floor(n / place) * place;
/** The "chain rounding" mistake: rounding again and again from the ones up (4,450 → 4,500 → 5,000). */
export function chainRound(n: number, place: number): number {
  let v = n;
  for (let p = 10; p <= place; p *= 10) v = roundTo(v, p);
  return v;
}

/* ---------- number names and forms ---------- */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function under1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100, out: string[] = [];
  if (h) out.push(`${ONES[h]} hundred`);
  if (r) out.push(r < 20 ? ONES[r]! : TENS[Math.floor(r / 10)]! + (r % 10 ? `-${ONES[r % 10]}` : ''));
  return out.join(' ');
}

/** 340007 → "three hundred forty thousand seven" (US style: no "and"). Up to one million. */
export function numberToWords(n: number): string {
  if (n === 0) return 'zero';
  if (n === 1_000_000) return 'one million';
  const th = Math.floor(n / 1000), r = n % 1000;
  return [th ? `${under1000(th)} thousand` : '', r ? under1000(r) : ''].filter(Boolean).join(' ');
}

/** "four thousand twenty" → 4020. Commas, hyphens and "and" are ignored. Null if a word isn't a number word. */
export function wordsToNumber(s: string): number | null {
  const toks = s.toLowerCase().replace(/[,-]/g, ' ').split(/\s+/).filter(t => t && t !== 'and');
  if (!toks.length) return null;
  let total = 0, cur = 0, any = false;
  for (const t of toks) {
    const o = ONES.indexOf(t), te = TENS.indexOf(t);
    if (o >= 0) { cur += o; any = true; }
    else if (te >= 2) { cur += te * 10; any = true; }
    else if (t === 'hundred') { if (!cur) return null; cur *= 100; }
    else if (t === 'thousand') { if (!cur) return null; total += cur * 1000; cur = 0; }
    else if (t === 'million') { if (!cur) return null; total += cur * 1_000_000; cur = 0; }
    else return null;
  }
  return any ? total + cur : null;
}

/** The nonzero parts of a number, biggest first: 340007 → [300000, 40000, 7]. */
export const expandedParts = (n: number): number[] => digitsOf(n).map((d, p) => d * pow10(p)).filter(v => v > 0).reverse();
/** "300,000 + 40,000 + 7". */
export const expanded = (n: number): string => expandedParts(n).map(fmt).join(' + ');
/** "3 hundred-thousands, 4 ten-thousands, 7 ones" (zeros skipped unless asked). */
export function unitsForm(n: number, withZeros = false): string {
  const ds = digitsOf(n);
  const out: string[] = [];
  for (let p = ds.length - 1; p >= 0; p--) {
    const d = ds[p]!;
    if (!d && !withZeros) continue;
    out.push(`${d} ${d === 1 ? PLACES[p]!.replace(/s$/, '') : PLACES[p]}`);
  }
  return out.join(', ');
}
/** The nonzero digits in order: 40,506 → "456". Two numbers with the same string differ only by zeros. */
export const nonzeroDigits = (n: number): string => String(n).replace(/0/g, '');

/* ---------- column addition and subtraction, right and wrong ---------- */

const width = (ns: number[]): number => Math.max(...ns.map(numLen));

/** Number of columns that carry. */
export function carryCount(ns: number[]): number {
  let carry = 0, count = 0;
  for (let p = 0; p < width(ns) + 1; p++) {
    const s = ns.reduce((t, n) => t + digitAt(n, p), 0) + carry;
    carry = Math.floor(s / 10);
    if (carry) count++;
  }
  return count;
}
/** The carry digit into each column (index = column), for hints and visuals. */
export function carries(ns: number[]): number[] {
  const out: number[] = [0];
  let carry = 0;
  for (let p = 0; p < width(ns); p++) {
    const s = ns.reduce((t, n) => t + digitAt(n, p), 0) + carry;
    carry = Math.floor(s / 10);
    out.push(carry);
  }
  return out;
}
/** Each column added on its own, carries dropped: 3,456 + 2,789 → 5,135. */
export function addNoCarry(ns: number[]): number {
  let out = 0;
  for (let p = 0; p < width(ns); p++) out += (ns.reduce((t, n) => t + digitAt(n, p), 0) % 10) * pow10(p);
  return out;
}
/** Each column's whole sum written down side by side: 47 + 38 → "715". */
export function addWroteBoth(ns: number[]): number {
  let s = '';
  for (let p = 0; p < width(ns); p++) s = String(ns.reduce((t, n) => t + digitAt(n, p), 0)) + s;
  return Number(s);
}
/** Carry put two columns over instead of one. */
export function addCarrySkips(ns: number[]): number {
  const w = width(ns), cols = Array<number>(w + 3).fill(0);
  for (let p = 0; p < w; p++) cols[p] = ns.reduce((t, n) => t + digitAt(n, p), 0);
  let out = 0;
  for (let p = 0; p < cols.length; p++) { const c = cols[p]!; out += (c % 10) * pow10(p); if (c >= 10) cols[p + 2] = (cols[p + 2] ?? 0) + Math.floor(c / 10); }
  return out;
}
/** Carry the ones digit and write the tens digit (15 → write 1, carry 5). */
export function addCarrySwapped(ns: number[]): number {
  let carry = 0, out = 0;
  for (let p = 0; p < width(ns) + 1; p++) {
    const s = ns.reduce((t, n) => t + digitAt(n, p), 0) + carry;
    if (s >= 10) { out += Math.floor(s / 10) * pow10(p); carry = s % 10; } else { out += s * pow10(p); carry = 0; }
  }
  return out;
}
/** Shorter numbers lined up on the left instead of the right: 4,250 + 385 done as 4,250 + 3,850. */
export function addMisaligned(ns: number[]): number {
  const w = width(ns);
  return ns.reduce((t, n) => t + n * pow10(w - numLen(n)), 0);
}

/** Number of columns that need a regroup (borrow). */
export function borrowCount(a: number, b: number): number {
  let borrow = 0, count = 0;
  for (let p = 0; p < numLen(a); p++) {
    const t = digitAt(a, p) - borrow, d = digitAt(b, p);
    borrow = t < d ? 1 : 0;
    count += borrow;
  }
  return count;
}
/** True when a regroup has to pass across a zero (40,003 − 1,567). */
export function acrossZero(a: number, b: number): boolean {
  let borrow = 0;
  for (let p = 0; p < numLen(a); p++) {
    const top = digitAt(a, p);
    if (borrow && top === 0) return true;
    const t = top - borrow;
    borrow = t < digitAt(b, p) ? 1 : 0;
  }
  return false;
}
/** In every column, the smaller digit from the larger: 5,203 − 1,468 → 4,265. */
export function subSmallerFromLarger(a: number, b: number): number {
  let out = 0;
  for (let p = 0; p < Math.max(numLen(a), numLen(b)); p++) out += Math.abs(digitAt(a, p) - digitAt(b, p)) * pow10(p);
  return out;
}
/** "0 − n = n": a zero on top gives the bottom digit, and a regroup that reaches a zero stops there. */
export function subZeroAsN(a: number, b: number): number {
  let borrow = 0, out = 0;
  for (let p = 0; p < numLen(a); p++) {
    const top = digitAt(a, p), d = digitAt(b, p);
    if (top === 0) { out += d * pow10(p); borrow = 0; continue; }
    let t = top - borrow;
    borrow = 0;
    if (t < d) { t += 10; borrow = 1; }
    out += (t - d) * pow10(p);
  }
  return out;
}
/** Regrouping that adds 10 to a column but never takes 1 from the next place. */
export function subForgotDecrement(a: number, b: number): number {
  let out = 0;
  for (let p = 0; p < numLen(a); p++) {
    let t = digitAt(a, p);
    const d = digitAt(b, p);
    if (t < d) t += 10;
    out += (t - d) * pow10(p);
  }
  return out;
}

/** How a number looks after regrouping for the ones column: 40,003 → [13, 9, 9, 9, 3] (ones first). */
export function regroupedForOnes(a: number, b: number): number[] | null {
  const ds = digitsOf(a);
  if (ds[0]! >= digitAt(b, 0)) return null;
  let k = 1;
  while (k < ds.length && ds[k] === 0) k++;
  if (k >= ds.length) return null;
  const out = [...ds];
  out[0]! += 10;
  for (let i = 1; i < k; i++) out[i] = 9;
  out[k]! -= 1;
  return out;
}

/* ---------- generators ---------- */

/** A number with exactly `len` digits; `zeros` inner digits are forced to 0 (never the first or last). */
export function numberWith(rng: Rng, len: number, zeros = 0, nonzeroLast = true): number {
  const ds = Array.from({ length: len }, () => rng.int(1, 9));
  const inner = rng.shuffle(Array.from({ length: Math.max(0, len - 2) }, (_, i) => i + 1)).slice(0, zeros);
  for (const i of inner) ds[i] = 0;
  if (!nonzeroLast && rng.next() < 0.3) ds[0] = 0;
  return fromDigits(ds);
}

/** Place value at a tier: the number and a place to ask about. */
export function genPlaceNumber(tier: Tier, rng: Rng): number {
  if (tier === 1) return numberWith(rng, 4, rng.next() < 0.3 ? 1 : 0);
  if (tier === 2) return numberWith(rng, rng.pick([5, 6]), rng.int(1, 2));
  return numberWith(rng, 6, rng.int(2, 3));
}

/** A number and a place (as 10, 100, ...) to round it to, by tier. Never already round. */
export function genRound(tier: Tier, rng: Rng): { n: number; place: number } {
  for (let tries = 0; tries < 50; tries++) {
    let n: number, place: number;
    if (tier === 1) { n = rng.int(1001, 9999); place = rng.pick([10, 100, 1000]); }
    else if (tier === 2) { const len = rng.pick([5, 6]); n = numberWith(rng, len, rng.int(0, 1)); place = pow10(rng.int(1, len - 1)); }
    else {
      // rounding that ripples: 9s just above the place, a decider of 5 or more (296,500 → 297,000; 999,600 → 1,000,000)
      const p = rng.int(2, 3), nines = rng.int(1, 2), top = 6 - p - nines; // digits above the 9s
      const head = top > 0 ? rng.int(pow10(top - 1), pow10(top) - 1) : 0;
      const decider = rng.int(5, 9), rest = rng.int(0, pow10(p - 1) - 1);
      n = head * pow10(p + nines) + (pow10(nines) - 1) * pow10(p) + decider * pow10(p - 1) + rest;
      place = pow10(p);
      if (rng.next() < 0.2) { n = 999_000 + rng.int(500, 999); place = 1000; } // all the way to one million
    }
    if (n % place !== 0 && n > place) return { n, place };
  }
  return { n: 4450, place: 100 };
}

/**
 * Two numbers to compare. Tiers 1–2: the same length, different at an inner
 * place. Tier 3: different lengths, and the shorter one starts with the bigger
 * digit (the "first digit only" trap). Order is random.
 */
export function genCompare(tier: Tier, rng: Rng): [number, number] {
  let pair: [number, number] = [45230, 45320];
  for (let tries = 0; tries < 60; tries++) {
    if (tier < 3) {
      const len = tier === 1 ? 4 : rng.pick([5, 6]);
      const a = numberWith(rng, len, tier === 2 ? 1 : 0), p = rng.int(1, len - 2), d = digitAt(a, p);
      if (d < 1 || d > 8) continue;
      pair = [a, a + (rng.next() < 0.5 ? 1 : -1) * pow10(p)];
      break;
    }
    const len = rng.pick([5, 6]), long = numberWith(rng, len, 1), lead = digitAt(long, len - 1);
    if (lead >= 9) continue;
    pair = [long, rng.int(lead + 1, 9) * pow10(len - 2) + rng.int(0, pow10(len - 2) - 1)];
    break;
  }
  return rng.next() < 0.5 ? pair : [pair[1], pair[0]];
}

/** Addends for column addition at a tier. */
export function genAddends(tier: Tier, rng: Rng): number[] {
  for (let tries = 0; tries < 200; tries++) {
    let ns: number[];
    if (tier === 1) ns = [rng.int(1000, 8999), rng.next() < 0.4 ? rng.int(100, 999) : rng.int(1000, 4999)];
    else if (tier === 2) { const l = rng.pick([5, 6]); ns = [numberWith(rng, l), numberWith(rng, rng.pick([l, l - 1]))]; }
    else if (rng.next() < 0.5) ns = [rng.int(1000, 49999), rng.int(1000, 29999), rng.int(1000, 9999)];
    else { const a = rng.int(400000, 599999); ns = [a, rng.int(Math.max(1000, 900000 - a), 999999 - a)]; }
    const c = carryCount(ns), sum = ns.reduce((t, n) => t + n, 0);
    if (sum > 999_999 || ns.some(n => n <= 0)) continue;
    if (tier === 1 && c === 1 && sum < 10000) return ns;
    if (tier === 2 && c >= 2) return ns;
    if (tier === 3 && c >= 2) return ns;
  }
  return tier === 1 ? [3456, 1238] : [34567, 28946];
}

/** A subtraction at a tier (tier 3 regroups across zeros). */
export function genSub(tier: Tier, rng: Rng): { a: number; b: number } {
  for (let tries = 0; tries < 300; tries++) {
    let a: number, b: number;
    if (tier === 1) { a = rng.int(2000, 9999); b = rng.int(rng.next() < 0.5 ? 100 : 1000, a - 500); }
    else if (tier === 2) { const l = rng.pick([5, 6]); a = numberWith(rng, l); b = numberWith(rng, rng.pick([l - 1, l - 1, l])); }
    else return genSubZeros(rng, rng.pick([5, 5, 6, 4]));
    if (b <= 0 || b >= a) continue;
    const c = borrowCount(a, b);
    if (tier === 1 && c === 1 && !acrossZero(a, b)) return { a, b };
    if (tier === 2 && c >= 2 && !acrossZero(a, b)) return { a, b };
  }
  return tier === 1 ? { a: 5274, b: 1638 } : { a: 63215, b: 27486 };
}

/** A subtraction whose regroup crosses at least two zeros: 40,003 − 1,567; 500,040 − 23,568. */
export function genSubZeros(rng: Rng, len: number): { a: number; b: number } {
  for (let tries = 0; tries < 200; tries++) {
    const lead = rng.int(2, 9);
    const zeros = rng.int(2, len - 2);
    const lowLen = len - 1 - zeros; // digits at the bottom (at least the ones)
    const low = lowLen > 0 ? rng.int(pow10(lowLen - 1) > 1 ? pow10(lowLen - 1) : 1, pow10(lowLen) - 1) : 0;
    const a = lead * pow10(len - 1) + low;
    const b = rng.int(Math.max(11, Math.floor(a / 30)), Math.floor(a * 0.6));
    if (b < a && digitAt(b, 0) > digitAt(a, 0) && acrossZero(a, b)) return { a, b };
  }
  return { a: 40003, b: 1567 };
}

/** Health for a Tally Crab: a number with some inner zeros, by tier. */
export const genCrabHp = (tier: Tier, rng: Rng): number => (tier === 1 ? numberWith(rng, 4, rng.int(0, 1)) : tier === 2 ? numberWith(rng, 5, rng.int(1, 2)) : numberWith(rng, 6, rng.int(2, 3)));

/**
 * Numbers that look like `n` but aren't: a zero dropped or added, one part slid
 * one place over. Used as decoy cards next to the true one.
 */
export function lookalikes(n: number): number[] {
  const parts = expandedParts(n), out = new Set<number>();
  // a zero dropped: squeeze one gap
  const s = String(n);
  const z = s.indexOf('0', 1);
  if (z > 0) out.add(Number(s.slice(0, z) + s.slice(z + 1)));
  // a zero added after the first digit
  out.add(Number(s[0] + '0' + s.slice(1)));
  // one part slid one place over
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!;
    out.add(n - p + p * 10);
    if (p >= 10) out.add(n - p + p / 10);
  }
  out.delete(n);
  return [...out].filter(v => v > 0 && v <= 1_000_000);
}
