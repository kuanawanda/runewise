/**
 * Chapter 2's lesson vocabulary: the riddle lines lessons can use, a practice
 * generator for each skill (placeValue, roundWhole, addMulti, subMulti), and
 * the people who speak in its lessons. Pure: no engine code, so the lesson
 * tests can load it.
 *
 * Riddle lines (curriculum/grade4/ch2-brightwater/*.md):
 *   place 643,215 digit 4          what is the 4 worth? (add "chart" for a place-value chart)
 *   write 300,000 + 40,000 + 7     expanded form to a numeral
 *   write forty thousand six       number name to a numeral
 *   times 7,000 vs 700             how many times as much? (4.NBT.A.1)
 *   round 4,450 to hundreds        (add "line" for a number line)
 *   compare 45,320 ? 45,230         pick >, < or =
 *   add 3,456 + 2,789              two or three addends (add "carry" for carry boxes)
 *   subtract 40,003 - 1,567        (add "boxes" for regroup boxes)
 *   estimate 40,003 - 1,567 to thousands
 */
import { defineRiddleSpec, definePractice, defineSpeakers } from '../../content/lessons';
import type { Riddle } from '../../learning/riddles';
import type { Rng } from '../../learning/rng';
import type { Tier } from '../../learning/skills';
import {
  NEAREST, digitAt, digitsOf, genAddends, genCompare, genPlaceNumber, genRound, genSub, numLen, numberToWords, pow10, wordsToNumber,
} from './numbers';
import { addRiddle, compareRiddle, digitPlaces, digitValueRiddle, estimateRiddle, roundRiddle, subRiddle, timesRiddle, writeNumeralRiddle } from './riddles';

defineSpeakers({
  'Harbormaster Marisol': 'ch2harbor', Marisol: 'ch2harbor',
  'Keeper Tobiah': 'ch2keeper', Tobiah: 'ch2keeper',
  Pell: 'ch2carp', Wim: 'ch2clerk', Nettie: 'ch2nettie',
  'Seal-Keeper': 'ch2sealer', 'Ledger Kraken': 'ch2kraken',
});

const NUM = String.raw`(\d{1,3}(?:,\d{3})+|\d+)`;
const num = (s: string): number => Number(s.replace(/,/g, ''));
/** "hundreds" → 100, "ten-thousands" / "ten thousands" → 10000. */
export function placeFromWord(w: string): number | null {
  const k = w.toLowerCase().replace(/\s+/g, '-').replace(/s$/, '');
  const i = ['one', 'ten', 'hundred', 'thousand', 'ten-thousand', 'hundred-thousand'].indexOf(k);
  return i > 0 ? pow10(i) : null;
}
const PLACE_WORDS = String.raw`(tens|hundreds|thousands|ten[- ]thousands|hundred[- ]thousands)`;

defineRiddleSpec({
  example: 'place 643,215 digit 4', test: new RegExp(`^place ${NUM} digit (\\d)( chart)?$`),
  parse(m, src) {
    const n = num(m[1]!), d = Number(m[2]);
    const at = digitsOf(n).map((x, p) => (x === d ? p : -1)).filter(p => p >= 0);
    if (n > 1_000_000) return `${m[1]} is bigger than one million (grade 4 stops there)`;
    if (!d) return `ask about a digit that isn't 0 in "${src}"`;
    if (at.length !== 1) return `the digit ${d} must appear exactly once in ${m[1]} (it appears ${at.length} times)`;
    const p = at[0]!, chart = !!m[3];
    return { kind: 'ch2digit', data: { n, p }, make: () => digitValueRiddle(n, p, { scaffold: chart }) };
  },
});
defineRiddleSpec({
  example: 'write 300,000 + 40,000 + 7', test: new RegExp(`^write ${NUM}((?: \\+ ${NUM})+)$`),
  parse(m, src) {
    const parts = [m[1]!, ...m[2]!.split(' + ').filter(Boolean)].map(num);
    const places = parts.map(v => String(v).length - 1);
    if (parts.some((v, i) => v !== Number(String(v)[0]) * pow10(places[i]!) || v === 0)) return `each part of "${src}" must be one digit followed by zeros (like 40,000)`;
    if (places.some((p, i) => i && p >= places[i - 1]!)) return `write the parts of "${src}" from the biggest place to the smallest, one per place`;
    const n = parts.reduce((t, v) => t + v, 0);
    return { kind: 'ch2write', data: { n, form: 'expanded' }, make: () => writeNumeralRiddle(n, 'expanded') };
  },
});
defineRiddleSpec({
  example: 'write forty thousand six', test: /^write ([a-z][a-z ,-]*?[a-z])( chart)?$/i,
  parse(m, src) {
    const n = wordsToNumber(m[1]!);
    if (n === null) return `"${m[1]}" isn't a number name I can read (in "${src}")`;
    if (n > 1_000_000) return `${m[1]} is bigger than one million`;
    if (numberToWords(n) !== m[1]!.toLowerCase().replace(/\s+/g, ' ').replace(/,/g, '')) return `write the number name the way the game says it: "${numberToWords(n)}"`;
    const chart = !!m[2];
    return { kind: 'ch2write', data: { n, form: 'words' }, make: () => writeNumeralRiddle(n, 'words', { scaffold: chart }) };
  },
});
defineRiddleSpec({
  example: 'times 7,000 vs 700', test: new RegExp(`^times ${NUM} vs ${NUM}$`),
  parse(m, src) {
    const a = num(m[1]!), b = num(m[2]!), pa = numLen(a) - 1, pb = numLen(b) - 1, d = digitAt(a, pa);
    if (a !== d * pow10(pa) || b !== d * pow10(pb) || pa <= pb) return `"${src}" needs the same digit in two places, bigger first (like 7,000 vs 700)`;
    return { kind: 'ch2times', data: { d, big: pa, small: pb }, make: () => timesRiddle(d, pa, pb) };
  },
});
defineRiddleSpec({
  example: 'round 4,450 to hundreds', test: new RegExp(`^round ${NUM} to ${PLACE_WORDS}( line)?$`),
  parse(m, src) {
    const n = num(m[1]!), place = placeFromWord(m[2]!);
    if (!place) return `don't know the place "${m[2]}"`;
    if (place >= n) return `${m[1]} is smaller than a ${m[2]}: pick a smaller place in "${src}"`;
    if (n % place === 0) return `${m[1]} is already a round number of ${m[2]}`;
    const line = !!m[3];
    return { kind: 'ch2round', data: { n, place }, make: () => roundRiddle(n, place, { scaffold: line }) };
  },
});
defineRiddleSpec({
  example: 'compare 45,320 ? 45,230', test: new RegExp(`^compare ${NUM} \\? ${NUM}$`),
  parse(m, src) {
    const a = num(m[1]!), b = num(m[2]!);
    if (a === b) return `the two numbers in "${src}" are the same`;
    return { kind: 'ch2compare', data: { a, b }, make: () => compareRiddle(a, b) };
  },
});
defineRiddleSpec({
  example: 'add 3,456 + 2,789', test: new RegExp(`^add ${NUM}((?: \\+ ${NUM}){1,2})( carry)?$`),
  parse(m, src) {
    const ns = [m[1]!, ...m[2]!.split(' + ').filter(Boolean)].map(num);
    const sum = ns.reduce((t, n) => t + n, 0);
    if (sum > 1_000_000) return `the total of "${src}" is bigger than one million`;
    const carry = !!m[m.length - 1];
    return { kind: 'ch2add', data: { ns }, make: () => addRiddle(ns, { carryBoxes: carry }) };
  },
});
defineRiddleSpec({
  example: 'subtract 40,003 - 1,567', test: new RegExp(`^subtract ${NUM} [-−] ${NUM}( boxes)?$`),
  parse(m, src) {
    const a = num(m[1]!), b = num(m[2]!);
    if (b >= a) return `in "${src}" the first number must be bigger`;
    const boxes = !!m[3];
    return { kind: 'ch2sub', data: { a, b }, make: () => subRiddle(a, b, { carryBoxes: boxes }) };
  },
});
defineRiddleSpec({
  example: 'estimate 40,003 - 1,567 to thousands', test: new RegExp(`^estimate ${NUM} ([-−+]) ${NUM} to ${PLACE_WORDS}$`),
  parse(m, src) {
    const a = num(m[1]!), b = num(m[3]!), op = m[2] === '+' ? '+' : '−', place = placeFromWord(m[4]!);
    if (!place) return `don't know the place "${m[4]}"`;
    if (op === '−' && b >= a) return `in "${src}" the first number must be bigger`;
    return { kind: 'ch2estimate', data: { a, b, op, place }, make: () => estimateRiddle(op, a, b, place) };
  },
});

/* ---------------- practice, at the player's tier ---------------- */

export function practicePlaceValue(tier: Tier, rng: Rng): Riddle {
  const n = genPlaceNumber(tier, rng);
  const pick = (): number => { const ps = digitPlaces(n).filter(p => p > 0); return ps.length ? rng.pick(ps) : 0; };
  const roll = rng.next();
  if (tier === 1) return roll < 0.6 ? digitValueRiddle(n, pick(), { scaffold: true }) : writeNumeralRiddle(n, 'units', { scaffold: true, title: 'Place value' });
  if (tier === 2) return roll < 0.5 ? digitValueRiddle(n, pick()) : writeNumeralRiddle(n, 'expanded', { title: 'Place value' });
  if (roll < 0.5) return writeNumeralRiddle(n, 'words', { title: 'Place value' });
  if (roll < 0.75) { const big = rng.int(2, 5), gap = rng.next() < 0.7 ? 1 : 2; return timesRiddle(rng.int(2, 9), big, Math.max(0, big - gap)); }
  return digitValueRiddle(n, pick());
}
export function practiceRound(tier: Tier, rng: Rng): Riddle {
  if (rng.next() < 0.3) { const [a, b] = genCompare(tier, rng); return compareRiddle(a, b); }
  const { n, place } = genRound(tier, rng);
  return roundRiddle(n, place, { scaffold: tier === 1, title: 'Rounding' });
}
export const practiceAdd = (tier: Tier, rng: Rng): Riddle => addRiddle(genAddends(tier, rng), { carryBoxes: tier === 1 });
export function practiceSub(tier: Tier, rng: Rng): Riddle { const { a, b } = genSub(tier, rng); return subRiddle(a, b, { carryBoxes: tier === 1 }); }

definePractice('placeValue', practicePlaceValue);
definePractice('roundWhole', practiceRound);
definePractice('addMulti', practiceAdd);
definePractice('subMulti', practiceSub);

/** Words for a place value, for prompts: 1000 → "thousand". */
export const nearestWord = (place: number): string => NEAREST[Math.round(Math.log10(place))]!;
