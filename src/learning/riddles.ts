/**
 * Riddles: what to ask, how to check an answer, and which mistake it shows.
 *
 * Text uses a tiny markup the UI renders: [3/4] is a stacked fraction and
 * *word* is highlighted. Nothing here touches the DOM or the game engine, so the
 * same checks can run on a server to verify answers in the learning log.
 */
import { F, add, denWord, equal, gcd, isSimplest, numeratorOver, reduce, type Frac } from './fraction';
import type { SkillId } from './skills';

/** Misconceptions we can recognise. Logged with every miss for reports and the AI tutor. */
export type Mistake =
  | 'notSimplest' // equal value but can still be reduced
  | 'changedOnePart' // changed only top or only bottom
  | 'addedDenominators' // 2/6 + 3/6 = 5/12
  | 'miscounted' // right slice size, wrong count
  | 'wrongSliceSize'
  | 'resliceFirst' // first re-sliced fraction wrong
  | 'resliceSecond'
  | 'addAfterReslice' // re-slices right, final sum wrong
  | 'differentAmount' // anything else
  | (string & {}); // tags chapters add (remainderTooBig, oddMeansPrime...; see curriculum/grade4/SCOPE.md)

export type Feedback =
  | { ok: true; msg: string; /** named in simplest form when it didn't have to be */ tidy?: boolean }
  | { ok: false; msg: string; mistake: Mistake; /** on the right track; counts as needing help, not as a miss */ partial?: boolean };

export interface Blank {
  /** Fixed denominator shown instead of an input box. */
  den?: number;
  /**
   * frac (default): top and bottom boxes. whole: one box for a whole number
   * (the value arrives as n/1). decimal: one box that accepts a point; "0.75"
   * arrives as 75/100.
   */
  kind?: 'frac' | 'whole' | 'decimal';
}

/** The fraction riddles of chapter 1, plus any kind a chapter adds (multiply, divide, ...). */
export type RiddleKind = 'simplify' | 'addLike' | 'addUnlike' | (string & {});

export interface Riddle {
  kind: RiddleKind;
  skill: SkillId;
  title: string;
  prompt: string;
  /** The equation with %0, %1, ... where answer boxes go. */
  expr: string;
  blanks: Blank[];
  /** Two hints from Echo, then a worked example (costs a Lens of Clues). */
  hints: readonly [string, string, string];
  /** The fractions involved, for the UI to draw bars. */
  parts: Frac[];
  /** HTML drawn instead of fraction bars (an area model, a number line...). */
  visual?: string;
  answer: Frac;
  /** Every box's right value, in order, when there are several boxes (quotient and remainder...). Tests and the playtest bot use it. */
  solution?: Frac[];
  /**
   * Multiple choice: buttons instead of answer boxes (`blanks` is then empty).
   * Picking choice i is checked as [i/1], and `answer` is the right choice's index.
   */
  choices?: string[];
  check(values: Frac[]): Feedback;
}

const fr = (f: Frac): string => `[${f.n}/${f.d}]`;

const WORKED_SIMPLIFY: readonly [number, number, number][] = [[10, 15, 5], [8, 12, 4], [6, 9, 3], [12, 16, 4], [14, 21, 7]];

export function simplifyRiddle(given: Frac): Riddle {
  const answer = reduce(given);
  const g = gcd(given.n, given.d);
  const [en, ed, eg] = WORKED_SIMPLIFY.find(([a, b]) => a !== given.n || b !== given.d)!;
  return {
    kind: 'simplify', skill: 'simplify', title: 'True Sight',
    prompt: `What is the true name of ${fr(given)}? Give its simplest form.`,
    expr: `${fr(given)} = %0`,
    blanks: [{}],
    parts: [given],
    answer,
    hints: [
      `Find a number that divides both ${given.n} and ${given.d} with nothing left over.`,
      `Both ${given.n} and ${given.d} are in the ${g} times table. Divide both by ${g}.`,
      `Worked example: [${en}/${ed}]. ${en} ÷ ${eg} = ${en / eg} and ${ed} ÷ ${eg} = ${ed / eg}, so its true name is [${en / eg}/${ed / eg}]. Same amount, bigger slices.`,
    ],
    check([v]) {
      if (!v) return { ok: false, msg: 'Fill in the answer.', mistake: 'differentAmount' };
      if (equal(v, given) && isSimplest(v)) return { ok: true, msg: `Yes! ${fr(given)} is truly ${fr(answer)}.` };
      if (equal(v, given))
        return { ok: false, partial: true, mistake: 'notSimplest', msg: 'That’s equal, but it can still be simplified. Divide the top and bottom again.' };
      if (v.d === given.d || v.n === given.n)
        return { ok: false, mistake: 'changedOnePart', msg: 'Change both numbers: divide the top *and* the bottom by the same number.' };
      return { ok: false, mistake: 'differentAmount', msg: `Not quite. ${fr(v)} is a different amount than ${fr(given)}.` };
    },
  };
}

export function addLikeRiddle(a: Frac, b: Frac): Riddle {
  if (a.d !== b.d) throw new Error('addLikeRiddle needs the same denominator');
  const D = a.d;
  const sum = F(a.n + b.n, D);
  const s = (n: number): string => (n === 1 ? '' : 's');
  return {
    kind: 'addLike', skill: 'addLike', title: 'Rune Combo',
    prompt: `Add your two runes. Both are cut into ${denWord(D)}.`,
    expr: `${fr(a)} + ${fr(b)} = %0`,
    blanks: [{}],
    parts: [a, b],
    answer: sum,
    hints: [
      `Both runes are cut into ${denWord(D)}, so the bottom number stays ${D}.`,
      `Count the slices: ${a.n} slice${s(a.n)} plus ${b.n} slice${s(b.n)}.`,
      'Worked example: [2/7] + [3/7] = [5/7]. Same slice size, so add the tops and keep the bottom.',
    ],
    check([v]) {
      if (!v) return { ok: false, msg: 'Fill in the answer.', mistake: 'differentAmount' };
      if (equal(v, sum)) {
        const simplerThanNeeded = isSimplest(v) && !isSimplest(sum);
        return { ok: true, tidy: simplerThanNeeded, msg: simplerThanNeeded ? 'Correct, and you named it in simplest form!' : `Correct! ${fr(sum)}.` };
      }
      if (v.n === a.n + b.n && v.d === 2 * D)
        return { ok: false, mistake: 'addedDenominators', msg: `Careful: adding the bottoms makes the slices smaller. The slices are still ${denWord(D)}, so keep ${D} on the bottom.` };
      if (v.d === D) return { ok: false, mistake: 'miscounted', msg: `Right slice size! Count the slices again: ${a.n} plus ${b.n}.` };
      return { ok: false, mistake: 'wrongSliceSize', msg: `Not quite. The answer is still in ${denWord(D)}.` };
    },
  };
}

/**
 * Twin Strike. Guided (tiers 1–2): three boxes over a given common denominator D.
 * Open (tier 3): one box, the player finds the common slice themselves.
 */
export function addUnlikeRiddle(a: Frac, b: Frac, D: number, guided: boolean): Riddle {
  if (D % a.d !== 0 || D % b.d !== 0) throw new Error(`${D} is not a common denominator of ${a.d} and ${b.d}`);
  const sum = add(a, b);
  const an = numeratorOver(a, D);
  const bn = numeratorOver(b, D);
  const cap = (w: string): string => w[0]!.toUpperCase() + w.slice(1);
  return {
    kind: 'addUnlike', skill: 'addUnlike', title: 'Twin Strike',
    prompt: guided
      ? `Your rune and Echo’s rune are cut differently. Watch them re-slice into ${denWord(D)}, then add.`
      : 'Different slice sizes! Find a slice size that works for both, then add.',
    expr: guided ? `${fr(a)} + ${fr(b)} = %0 + %1 = %2` : `${fr(a)} + ${fr(b)} = %0`,
    blanks: guided ? [{ den: D }, { den: D }, { den: D }] : [{}],
    parts: [a, b],
    answer: F(an + bn, D),
    hints: [
      guided
        ? `${cap(denWord(a.d))} and ${denWord(b.d)} are different sizes. Cut both into ${denWord(D)} so they match.`
        : `Find a number that both ${a.d} and ${b.d} divide into evenly.`,
      `[1/${a.d}] = [${D / a.d}/${D}], so ${fr(a)} = [${an}/${D}]. Do the same for Echo’s ${fr(b)}.`,
      'Worked example: [1/2] + [1/3] = [3/6] + [2/6] = [5/6]. Re-slice, then add the tops.',
    ],
    check(values) {
      if (guided) {
        const [x, y, z] = values;
        if (!x || !y || !z) return { ok: false, msg: 'Fill in every box.', mistake: 'differentAmount' };
        if (x.n !== an) return { ok: false, mistake: 'resliceFirst', msg: `Re-slice ${fr(a)}: each [1/${a.d}] becomes ${D / a.d} slices of [1/${D}].` };
        if (y.n !== bn) return { ok: false, mistake: 'resliceSecond', msg: `Your part is right. Now Echo’s ${fr(b)}: each [1/${b.d}] becomes ${D / b.d} slices of [1/${D}].` };
        if (z.n !== an + bn) return { ok: false, mistake: 'addAfterReslice', msg: `Both re-slices are right. Now add the tops: ${an} + ${bn}.` };
        return { ok: true, msg: `Twin Strike! ${fr(a)} + ${fr(b)} = [${an + bn}/${D}].` };
      }
      const [v] = values;
      if (!v) return { ok: false, msg: 'Fill in the answer.', mistake: 'differentAmount' };
      if (equal(v, sum)) return { ok: true, msg: `Twin Strike! That’s ${fr(reduce(sum))}.` };
      if (v.n === a.n + b.n && v.d === a.d + b.d)
        return { ok: false, mistake: 'addedDenominators', msg: 'Adding tops and bottoms doesn’t work when the slices are different sizes. Re-slice first!' };
      return { ok: false, mistake: 'differentAmount', msg: 'Not quite. Try re-slicing both into the same size first.' };
    },
  };
}

/** Basic input validation shared by every riddle UI. Returns an error message or null. */
export function validateEntry(values: { n: number; d: number }[]): string | null {
  if (values.some(v => !Number.isInteger(v.n) || !Number.isInteger(v.d))) return 'Fill in every box first.';
  if (values.some(v => v.d === 0)) return 'A fraction can’t have 0 on the bottom.';
  return null;
}
