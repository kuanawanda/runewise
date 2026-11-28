/**
 * Chapter 2 riddles: place value, rounding and comparing, column addition and
 * subtraction, and estimating to check. Every answer is one whole-number box.
 * Each check names the misconception behind a wrong answer with the tags from
 * curriculum/grade4/SCOPE.md §3.3, and every riddle has two hints from Echo and
 * a worked example. Visuals (place-value charts, column work with carry boxes,
 * number lines) are plain HTML, styled by style.ts.
 */
import { F, type Frac } from '../../learning/fraction';
import type { Feedback, Mistake, Riddle } from '../../learning/riddles';
import type { SkillId } from '../../learning/skills';
import {
  NEAREST, PLACES, PLACE_ABBR, addCarrySkips, addCarrySwapped, addMisaligned, addNoCarry, addWroteBoth, carries, chainRound, digitAt,
  digitsOf, expanded, expandedParts, fmt, fmtHi, nonzeroDigits, numLen, numberToWords, placeOf, pow10, regroupedForOnes, roundDown,
  roundTo, subForgotDecrement, subSmallerFromLarger, subZeroAsN, unitsForm,
} from './numbers';

/** The misconceptions chapter 2 can recognise (SCOPE.md §3.3), plus the shared catch-all. */
export type Ch2Mistake =
  | 'faceValue' | 'zeroDropped' | 'shiftedPlace' // placeValue
  | 'wrongDeciderDigit' | 'truncated' | 'notZeroed' | 'chainRounding' | 'firstDigitOnly' | 'symbolReversed' // roundWhole
  | 'noCarry' | 'carryWrongColumn' | 'misaligned' // addMulti
  | 'smallerFromLarger' | 'zeroBorrow' | 'forgotDecrement' | 'unreasonable' // subMulti
  | 'differentAmount';

type Check = { ok: true; msg: string } | { ok: false; msg: string; mistake: Ch2Mistake; partial?: boolean };
const no = (mistake: Ch2Mistake, msg: string): Check => ({ ok: false, mistake, msg });

interface WholeSpec {
  kind: string;
  skill: SkillId;
  title: string;
  prompt: string;
  expr: string;
  answer: number;
  hints: readonly [string, string, string];
  visual?: string;
  check(n: number): Check;
}

/** A riddle with one whole-number answer box. */
function wholeRiddle(o: WholeSpec): Riddle {
  return {
    kind: o.kind, skill: o.skill, title: o.title, prompt: o.prompt, expr: o.expr, hints: o.hints,
    blanks: [{ kind: 'whole' }], parts: [], visual: o.visual === undefined ? undefined : `<div class="ch2vis">${o.visual}</div>`,
    answer: F(o.answer, 1),
    check([v]: Frac[]): Feedback {
      if (!v || v.d !== 1 || !Number.isInteger(v.n)) return { ok: false, msg: 'Type a whole number in the box.', mistake: 'differentAmount' };
      return o.check(v.n) as Feedback;
    },
  };
}
/** The answer a riddle is looking for, as a number. */
export const answerOf = (q: Riddle): number => q.answer.n;
/** Runs a riddle's check on a typed number. */
export const checkNum = (q: Riddle, n: number): Feedback => q.check([F(n, 1)]);
/** The mistake tag for a typed number, or null if it's right. */
export const mistakeFor = (q: Riddle, n: number): Mistake | null => { const r = checkNum(q, n); return r.ok ? null : r.mistake; };

/* ---------------- visuals ---------------- */

/** A place-value chart. `hi` highlights one column; `empty` shows only the headers (a scaffold for writing). */
export function pvChart(n: number, o: { hi?: number; empty?: boolean; cols?: number } = {}): string {
  const cols = Math.max(o.cols ?? 0, numLen(n));
  let head = '', body = '';
  for (let p = cols - 1; p >= 0; p--) {
    const cls = p === o.hi ? ' class="hi"' : '';
    head += `<th${cls} title="${PLACES[p]}">${PLACE_ABBR[p]}</th>`;
    body += `<td${cls}>${o.empty ? '' : digitAt(n, p)}</td>`;
    if (p % 3 === 0 && p > 0) { head += '<th class="sep"></th>'; body += '<td class="sep">,</td>'; }
  }
  return `<table class="ch2pv"><tr>${head}</tr><tr>${body}</tr></table><div class="ch2key">${Array.from({ length: cols }, (_, i) => cols - 1 - i).map(p => `${PLACE_ABBR[p]} = ${PLACES[p]}`).join(' · ')}</div>`;
}

/**
 * Column work: the numbers lined up by place, with an operator and a rule. With
 * `carryBoxes`, a row of little boxes above the columns to jot carries in (or
 * regroups, for subtraction). They're scratch space: only the answer box counts.
 * `wrong` shows someone else's (mistaken) answer under the rule.
 */
export function columnWork(ns: number[], op: '+' | '−', o: { carryBoxes?: boolean; wrong?: number } = {}): string {
  const cols = Math.max(...ns.map(numLen), o.wrong !== undefined ? numLen(o.wrong) : 0) + (op === '+' ? 1 : 0);
  const cell = (n: number | null, p: number): string => {
    if (n === null) return '<td></td>';
    const d = p < numLen(n) ? String(digitAt(n, p)) : '';
    return `<td>${d}</td>`;
  };
  const row = (n: number | null, sign = '', cls = ''): string => {
    let r = `<td class="op">${sign}</td>`;
    for (let p = cols - 1; p >= 0; p--) r += cell(n, p);
    return `<tr class="${cls}">${r}</tr>`;
  };
  let carry = '';
  if (o.carryBoxes) {
    carry = '<tr class="carry"><td class="op"></td>';
    for (let p = cols - 1; p >= 0; p--) carry += p === 0 ? '<td></td>' : '<td><span class="ch2box" contenteditable="true" inputmode="numeric" aria-label="scratch box"></span></td>';
    carry += '</tr>';
  }
  const heads = `<tr class="head"><td class="op"></td>${Array.from({ length: cols }, (_, i) => `<td>${PLACE_ABBR[cols - 1 - i]}</td>`).join('')}</tr>`;
  const body = ns.map((n, i) => row(n, i === ns.length - 1 ? op : '')).join('');
  const ans = o.wrong !== undefined ? row(o.wrong, '', 'wrong') : `<tr class="ans"><td class="op"></td>${Array.from({ length: cols }, () => '<td>?</td>').join('')}</tr>`;
  return `<table class="ch2col">${heads}${carry}${body}<tr class="rule"><td colspan="${cols + 1}"></td></tr>${ans}</table>`;
}

/** A number line from the round-down to the round-up value, with the halfway mark and the number. */
export function roundLine(n: number, place: number): string {
  const lo = roundDown(n, place), hi = lo + place, mid = lo + place / 2;
  const x = (v: number): number => 30 + ((v - lo) / place) * 340;
  const nx = x(n).toFixed(1);
  return `<svg class="ch2line" viewBox="0 0 400 86" role="img" aria-label="${fmt(n)} is between ${fmt(lo)} and ${fmt(hi)}">
    <line x1="30" y1="44" x2="370" y2="44" stroke="currentColor" stroke-width="3"/>
    ${[lo, mid, hi].map(v => `<line x1="${x(v)}" y1="${v === mid ? 36 : 32}" x2="${x(v)}" y2="${v === mid ? 52 : 56}" stroke="currentColor" stroke-width="${v === mid ? 2 : 3}"/>`).join('')}
    <text x="30" y="76" text-anchor="middle">${fmt(lo)}</text><text x="200" y="76" text-anchor="middle" class="dim">halfway ${fmt(mid)}</text><text x="370" y="76" text-anchor="middle">${fmt(hi)}</text>
    <circle cx="${nx}" cy="44" r="7" class="dot"/><text x="${nx}" y="22" text-anchor="middle" class="num">${fmt(n)}</text></svg>`;
}


/* ---------------- place value ---------------- */

/** "What is the 4 in 643,215 worth?" */
export function digitValueRiddle(n: number, p: number, o: { scaffold?: boolean } = {}): Riddle {
  const d = digitAt(n, p), v = d * pow10(p);
  if (!d) throw new Error(`digit ${p} of ${n} is 0`);
  const ex = n === 52714 ? 38265 : 52714;
  return wholeRiddle({
    kind: 'ch2digit', skill: 'placeValue', title: 'Place value',
    prompt: `What is the *${d}* in ${fmtHi(n, p)} worth?`,
    expr: `the ${d} is worth %0`,
    answer: v,
    visual: o.scaffold ? pvChart(n, { hi: p }) : undefined,
    hints: [
      'Count the places from the right: ones, tens, hundreds, thousands, ten-thousands, hundred-thousands.',
      `The ${d} sits in the *${PLACES[p]}* place, so it's worth ${d} ${PLACES[p]}: ${d} × ${fmt(pow10(p))}.`,
      `Worked example: in ${fmtHi(ex, 2)} the ${digitAt(ex, 2)} is in the hundreds place, so it's worth ${fmt(digitAt(ex, 2) * 100)}. The ${digitAt(ex, 3)} next to it is worth ${fmt(digitAt(ex, 3) * 1000)}: ten times as much.`,
    ],
    check(x) {
      if (x === v) return { ok: true, msg: `Yes! The ${d} is in the ${PLACES[p]} place, so it's worth ${fmt(v)}.` };
      if (x === d && p > 0) return no('faceValue', `That's the digit itself. Its *place* makes it worth more: the ${d} sits in the ${PLACES[p]} place.`);
      if (x === v * 10 || x * 10 === v || x === v * 100 || x * 100 === v) return no('shiftedPlace', `So close: that's a place off. Count again from the right: ones, tens, hundreds…`);
      return no('differentAmount', `Not quite. Find the ${d}'s place, then write ${d} followed by ${p} zero${p === 1 ? '' : 's'}.`);
    },
  });
}

/** True when x equals n with one expanded part slid one place over (or the whole number ×10 / ÷10). */
function oneShift(n: number, x: number): boolean {
  if (x === n * 10 || x * 10 === n) return true;
  return expandedParts(n).some(p => x === n - p + p * 10 || (p >= 10 && x === n - p + p / 10));
}

export type NumeralForm = 'expanded' | 'words' | 'units';
/** "Write 300,000 + 40,000 + 7 as one number" (or from words, or from "3 hundred-thousands, 4 ten-thousands..."). */
export function writeNumeralRiddle(n: number, form: NumeralForm, o: { scaffold?: boolean; title?: string } = {}): Riddle {
  const shown = form === 'expanded' ? expanded(n) : form === 'words' ? numberToWords(n) : unitsForm(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  const hints: Record<NumeralForm, readonly [string, string, string]> = {
    words: [
      'Split the name at the word *thousand*. The part before it says how many thousands.',
      th && r ? `${numberToWords(th)} thousand is ${fmt(th * 1000)}, and ${numberToWords(r)} is ${r}. Put them together, with zeros in any empty places.` : `It's ${fmt(n)} when you fill every empty place with a 0.`,
      'Worked example: *forty thousand six* is 40 thousands and 6 ones: 40,006. The empty places (hundreds and tens) hold zeros.',
    ],
    expanded: [
      'Each part is one digit followed by zeros. Line the parts up by place.',
      `Add the parts: ${shown}. Any place with no part gets a 0.`,
      'Worked example: 20,000 + 300 + 5 = 20,305. There is no thousands part and no tens part, so those places are 0.',
    ],
    units: [
      'Write each digit in its place, from the biggest place to the ones.',
      `Places that aren't listed get a 0. ${shown}.`,
      'Worked example: 5 thousands, 2 tens, 8 ones = 5,028. No hundreds, so the hundreds place is 0.',
    ],
  };
  return wholeRiddle({
    kind: 'ch2write', skill: 'placeValue', title: o.title ?? 'Ledger Sight',
    prompt: form === 'words' ? `Write *${shown}* as a number.` : `Write ${shown} as one number.`,
    expr: form === 'expanded' ? `${shown} = %0` : '%0',
    answer: n,
    visual: o.scaffold ? pvChart(n, { empty: true }) : undefined,
    hints: hints[form],
    check(x) {
      if (x === n) return { ok: true, msg: `Yes! ${fmt(n)}.` };
      const zero = nonzeroDigits(x) === nonzeroDigits(n);
      const zeroMsg = 'The digits are right, but a zero went missing or slipped in. Every place needs a digit, even if it is 0.';
      if (form === 'words' && zero) return no('zeroDropped', zeroMsg);
      if (oneShift(n, x)) return no('shiftedPlace', 'Almost! One part landed in the wrong place. Check each part’s place.');
      if (zero) return no('zeroDropped', zeroMsg);
      return no('differentAmount', 'Not quite. Put each part in its place, and fill empty places with 0.');
    },
  });
}

/** "The 7 in 7,000 is worth how many times the 7 in 700?" (4.NBT.A.1) */
export function timesRiddle(d: number, big: number, small: number): Riddle {
  const ans = pow10(big - small), bv = d * pow10(big), sv = d * pow10(small);
  return wholeRiddle({
    kind: 'ch2times', skill: 'placeValue', title: 'Place value',
    prompt: `The ${d} in ${fmt(bv)} is worth how many times the ${d} in ${fmt(sv)}?`,
    expr: `${fmt(bv)} is %0 times ${fmt(sv)}`,
    answer: ans,
    hints: [
      'Each place to the left is worth ten times the place to its right.',
      `${fmt(sv)} is in the ${PLACES[small]} place and ${fmt(bv)} is in the ${PLACES[big]} place: ${big - small} place${big - small > 1 ? 's' : ''} apart.`,
      'Worked example: the 3 in 300 is worth 10 times the 3 in 30, because 30 × 10 = 300. Two places apart (3,000 and 30) is 10 × 10 = 100 times.',
    ],
    check(x) {
      if (x === ans) return { ok: true, msg: `Yes! ${fmt(sv)} × ${fmt(ans)} = ${fmt(bv)}.` };
      if (x === bv - sv) return no('differentAmount', `That's how much *more* it's worth. The question asks how many *times*: ${fmt(sv)} × ? = ${fmt(bv)}.`);
      if (x === ans * 10 || x * 10 === ans) return no('shiftedPlace', 'One place off. Count how many places apart the two digits are.');
      return no('differentAmount', 'Not quite. Each place to the left is worth 10 times as much.');
    },
  });
}

/* ---------------- rounding and comparing ---------------- */

/** "Round 4,450 to the nearest hundred." */
export function roundRiddle(n: number, place: number, o: { scaffold?: boolean; title?: string } = {}): Riddle {
  const p = placeOf(place), ans = roundTo(n, place), down = roundDown(n, place), up = down + place;
  const dd = digitAt(n, p - 1), chain = chainRound(n, place);
  return wholeRiddle({
    kind: 'ch2round', skill: 'roundWhole', title: o.title ?? 'Lantern Beam',
    prompt: `Round ${fmt(n)} to the nearest *${NEAREST[p]}*.`,
    expr: `${fmt(n)} ≈ %0`,
    answer: ans,
    visual: o.scaffold ? roundLine(n, place) : undefined,
    hints: [
      `Find the ${PLACES[p]} digit, then look at the digit just to its right. That digit decides.`,
      `${fmt(n)} is between ${fmt(down)} and ${fmt(up)}. The deciding digit is ${dd}: ${dd >= 5 ? '5 or more, so round *up*' : 'less than 5, so round *down*'}.`,
      'Worked example: round 3,762 to the nearest hundred. It is between 3,700 and 3,800. The tens digit is 6 (5 or more), so it rounds up to 3,800.',
    ],
    check(x) {
      if (x === ans) return { ok: true, msg: `Yes! ${fmt(n)} rounds to ${fmt(ans)}.` };
      if (x === chain && chain !== ans) return no('chainRounding', `Round just once, from ${fmt(n)}. Only the digit right next to the ${PLACES[p]} place decides.`);
      if (x === down && ans === up) return no('truncated', `Rounding isn't always down. The deciding digit is ${dd}, so this one rounds *up*.`);
      if (x === up && ans === down) return no('wrongDeciderDigit', `Look at the digit just right of the ${PLACES[p]} place: it's ${dd}. Less than 5 means round down.`);
      if (x % place !== 0 && (roundDown(x, place) === down || roundDown(x, place) === up)) return no('notZeroed', `Good start! Now every digit to the right of the ${PLACES[p]} place turns into 0.`);
      if (x === roundTo(n, place * 10) || (place >= 100 && x === roundTo(n, place / 10))) return no('wrongDeciderDigit', `That's rounded to a different place. Round to the nearest ${NEAREST[p]}.`);
      if (x % place === 0 && Math.abs(x - n) < place * 10) return no('notZeroed', `Keep the digits above the ${PLACES[p]} place as they are (unless rounding up carries into them).`);
      return no('differentAmount', `Not quite. ${fmt(n)} rounds to either ${fmt(down)} or ${fmt(up)}.`);
    },
  });
}

/** The signs, in the order the compare buttons show them. */
export const SIGNS = ['>', '<', '='] as const;
/** "45,320 ? 45,230": pick >, < or =. */
export function compareRiddle(a: number, b: number): Riddle {
  const right = a > b ? 0 : a < b ? 1 : 2, lens = numLen(a) !== numLen(b);
  const firstDigits = digitAt(a, numLen(a) - 1) > digitAt(b, numLen(b) - 1) ? 0 : digitAt(a, numLen(a) - 1) < digitAt(b, numLen(b) - 1) ? 1 : -1;
  const name = ['is greater than', 'is less than', 'is equal to'];
  return {
    kind: 'ch2compare', skill: 'roundWhole', title: 'Compare',
    prompt: 'Which sign goes in the circle? The open side of > or < faces the bigger number.',
    expr: `${fmt(a)} ◯ ${fmt(b)}`, blanks: [], parts: [], choices: SIGNS.map(c => c), answer: F(right, 1),
    hints: [
      lens ? 'First count the digits. A number with more digits is bigger, whatever digit it starts with.' : 'Compare from the left, place by place, until two digits are different.',
      lens ? `${fmt(a)} has ${numLen(a)} digits and ${fmt(b)} has ${numLen(b)}.` : `Look for the first place where ${fmt(a)} and ${fmt(b)} differ. The bigger digit there wins.`,
      'Worked example: 45,230 ◯ 45,320. Same ten-thousands, same thousands. Hundreds: 2 is less than 3, so 45,230 < 45,320. And 9,870 < 10,200, because 10,200 has more digits.',
    ],
    check([v]) {
      const i = v?.n ?? -1;
      if (i === right) return { ok: true, msg: `Yes! ${fmt(a)} ${SIGNS[right]} ${fmt(b)}: ${fmt(a)} ${name[right]} ${fmt(b)}.` };
      if (i === 2) return { ok: false, mistake: 'differentAmount', msg: 'They aren’t the same number. Which one is bigger?' };
      if (lens && i === firstDigits) return { ok: false, mistake: 'firstDigitOnly', msg: 'Count the digits first! More digits means bigger, whatever the first digit is.' };
      return { ok: false, mistake: 'symbolReversed', msg: `Turn the sign around: the open side faces the *bigger* number. ${SIGNS[i] ?? ''} means “${name[i] ?? ''}”.` };
    },
  };
}

/** Estimate a sum or difference by rounding both numbers first (4.OA.A.3). */
export function estimateRiddle(op: '+' | '−', a: number, b: number, place: number, o: { title?: string } = {}): Riddle {
  const p = placeOf(place), f = (x: number, y: number): number => (op === '+' ? x + y : x - y);
  const ra = roundTo(a, place), rb = roundTo(b, place), est = f(ra, rb), exact = f(a, b);
  const other = new Set([f(ra === roundDown(a, place) ? ra + place : roundDown(a, place), rb), f(ra, rb === roundDown(b, place) ? rb + place : roundDown(b, place))]);
  other.delete(est);
  return wholeRiddle({
    kind: 'ch2estimate', skill: 'roundWhole', title: o.title ?? 'Estimate',
    prompt: `Estimate: round each number to the nearest *${NEAREST[p]}*, then ${op === '+' ? 'add' : 'subtract'}.`,
    expr: `${fmt(a)} ${op} ${fmt(b)} ≈ %0`,
    answer: est,
    hints: [
      `Round ${fmt(a)} and ${fmt(b)} to the nearest ${NEAREST[p]} first. Then the math is easy.`,
      `${fmt(a)} rounds to ${fmt(ra)} and ${fmt(b)} rounds to ${fmt(rb)}. Now ${op === '+' ? 'add' : 'subtract'} those.`,
      'Worked example: 6,812 + 2,395 is about 7,000 + 2,000 = 9,000. The exact answer, 9,207, is close to 9,000, so it makes sense.',
    ],
    check(x) {
      if (x === est) return { ok: true, msg: `About ${fmt(est)}. The exact answer is ${fmt(exact)}: close to the estimate, so it makes sense!` };
      if (x === exact) return no('notZeroed', 'That’s the exact answer! An estimate uses the rounded numbers, so it ends in zeros.');
      if (x === f(roundDown(a, place), roundDown(b, place))) return no('truncated', `Round each number to the *nearest* ${NEAREST[p]}, not always down.`);
      if (other.has(x)) return no('wrongDeciderDigit', `One number was rounded the wrong way. Check the digit just right of the ${PLACES[p]} place in each.`);
      return no('differentAmount', `Not quite. Round both numbers to the nearest ${NEAREST[p]}, then ${op === '+' ? 'add' : 'subtract'}.`);
    },
  });
}

/* ---------------- adding and subtracting ---------------- */

/** Column addition of two or three numbers. */
export function addRiddle(ns: number[], o: { carryBoxes?: boolean; title?: string; prompt?: string } = {}): Riddle {
  const sum = ns.reduce((t, n) => t + n, 0), c = carries(ns);
  const ones = ns.reduce((t, n) => t + digitAt(n, 0), 0);
  const wrongCarry = new Set([addCarrySkips(ns), addCarrySwapped(ns)]);
  const noCarry = new Set([addNoCarry(ns), addWroteBoth(ns)]);
  for (let p = 1; p < c.length; p++) if (c[p]) noCarry.add(sum - pow10(p)); // dropped one carry
  for (let p = 1; p < c.length; p++) if (c[p]) wrongCarry.add(sum - pow10(p) + pow10(p + 1)); // carry one column too far
  wrongCarry.delete(sum); noCarry.delete(sum);
  const lens = new Set(ns.map(numLen)).size > 1;
  return wholeRiddle({
    kind: 'ch2add', skill: 'addMulti', title: o.title ?? 'Add',
    prompt: o.prompt ?? `Add${ns.length === 3 ? ' all three' : ''}. Line up the ones, and carry when a column makes 10 or more.`,
    expr: `${ns.map(fmt).join(' + ')} = %0`,
    answer: sum,
    visual: columnWork(ns, '+', { carryBoxes: o.carryBoxes }),
    hints: [
      'Start with the ones column. If a column adds to 10 or more, write its ones digit and carry 1 to the next column.',
      `Ones: ${ns.map(n => digitAt(n, 0)).join(' + ')} = ${ones}${ones >= 10 ? `. Write ${ones % 10} and carry ${Math.floor(ones / 10)} to the tens` : '. No carry yet'}. Keep going left, adding any carry.`,
      'Worked example: 2,758 + 1,467. Ones: 8 + 7 = 15, write 5, carry 1. Tens: 5 + 6 + 1 = 12, write 2, carry 1. Hundreds: 7 + 4 + 1 = 12, write 2, carry 1. Thousands: 2 + 1 + 1 = 4. Total: 4,225.',
    ],
    check(x) {
      if (x === sum) return { ok: true, msg: `Yes! ${fmt(sum)}.` };
      if (lens && x === addMisaligned(ns)) return no('misaligned', 'Line the numbers up on the *right*, ones under ones, before you add.');
      if (noCarry.has(x)) return no('noCarry', 'A column made 10 or more. Write just its ones digit, and carry the 1 to the next column.');
      if (wrongCarry.has(x)) return no('carryWrongColumn', 'Careful where the carry goes: write the ones digit, and carry the tens into the very next column.');
      return no('differentAmount', 'Not quite. Add column by column from the ones, and remember the carries.');
    },
  });
}

/** Column subtraction, checked against a rounded estimate when the answer is far off. */
export function subRiddle(a: number, b: number, o: { carryBoxes?: boolean; title?: string; prompt?: string } = {}): Riddle {
  const diff = a - b, zeros = /0/.test(String(a).slice(1));
  const P = pow10(Math.max(1, numLen(b) - 1)), est = roundTo(a, P) - roundTo(b, P);
  const regroup = regroupedForOnes(a, b);
  const zeroBug = subZeroAsN(a, b), sfl = subSmallerFromLarger(a, b), fd = subForgotDecrement(a, b);
  return wholeRiddle({
    kind: 'ch2sub', skill: 'subMulti', title: o.title ?? 'Subtract',
    prompt: o.prompt ?? `Subtract. When a top digit is smaller, regroup from the next place${zeros ? ', even across zeros' : ''}.`,
    expr: `${fmt(a)} − ${fmt(b)} = %0`,
    answer: diff,
    visual: columnWork([a, b], '−', { carryBoxes: o.carryBoxes }),
    hints: [
      'Start at the ones. If the top digit is smaller, regroup: take 1 from the next place to the left, and it becomes 10 here.',
      regroup && regroup.slice(1).some((d, i) => d === 9 && digitAt(a, i + 1) === 0)
        ? `Regroup across the zeros: ${fmt(a)} is the same as ${regroup.slice().reverse().map((d, i, arr) => `${d} ${PLACES[arr.length - 1 - i]}`).filter(s => !s.startsWith('0 ')).join(', ')}. Now subtract each column.`
        : `Ones: ${digitAt(a, 0)} − ${digitAt(b, 0)}${digitAt(a, 0) < digitAt(b, 0) ? ` needs a regroup, so it becomes ${digitAt(a, 0) + 10} − ${digitAt(b, 0)}` : ''}. Then the tens, the hundreds… And check: it should be about ${fmt(est)}.`,
      'Worked example: 5,002 − 1,348. Regroup across the zeros: 5,002 is 4 thousands, 9 hundreds, 9 tens and 12 ones. 12 − 8 = 4, 9 − 4 = 5, 9 − 3 = 6, 4 − 1 = 3. Answer: 3,654. Check: 5,000 − 1,000 is about 4,000. Close!',
    ],
    check(x) {
      if (x === diff) return { ok: true, msg: `Yes! ${fmt(diff)}. And it’s close to the estimate, ${fmt(roundTo(a, P))} − ${fmt(roundTo(b, P))} = ${fmt(est)}.` };
      if (x === sfl) return no('smallerFromLarger', 'Careful: in some columns the top digit is smaller. Don’t flip them. Regroup from the next place instead.');
      if (x === zeroBug && zeros) return no('zeroBorrow', 'A zero on top can’t give 0 − a digit = that digit. Regroup across the zeros: each 0 becomes 9 on the way.');
      if (x === fd || (x > diff && Number.isInteger(Math.log10(x - diff)) && x - diff >= 10)) return no('forgotDecrement', 'You regrouped, but forgot to take 1 away from the place you borrowed from.');
      if (Math.abs(x - est) > 2 * P) return no('unreasonable', `Check with an estimate: ${fmt(roundTo(a, P))} − ${fmt(roundTo(b, P))} = ${fmt(est)}. Your answer is far from that.`);
      return no('differentAmount', `Close, but not quite. Go column by column from the ones. (It should be about ${fmt(est)}.)`);
    },
  });
}

/** Balance the Books: someone's worked problem with one mistake in it. Find the right answer. */
export function fixRiddle(base: Riddle, ns: number[], op: '+' | '−', wrong: number, who = 'Wim'): Riddle {
  const q: Riddle = {
    ...base,
    kind: `${base.kind}Fix`, title: 'Balance the Books',
    prompt: `${who} wrote ${fmt(wrong)}. That’s wrong! What should the answer be?`,
    visual: `<div class="ch2vis">${columnWork(ns, op, { wrong })}</div>`,
    check(vals) {
      const v = vals[0];
      if (v && v.n === wrong) { const r = base.check(vals); return r.ok ? r : { ...r, msg: `That’s ${who}’s answer. Find his mistake first! ${r.msg}` }; }
      return base.check(vals);
    },
  };
  return q;
}

/** Digits of a number as cards (for picking a digit in battle). */
export const digitPlaces = (n: number): number[] => digitsOf(n).map((d, p) => (d ? p : -1)).filter(p => p >= 0);

/** Error analysis (Balance the Books): which mistake did Wim make? The choices name three misconceptions. */
export const SPOT_CHOICES = ['He forgot to carry', 'He took the smaller digit from the bigger one', 'He lined the numbers up on the left'] as const;
const SPOT_TAGS: Ch2Mistake[] = ['noCarry', 'smallerFromLarger', 'misaligned'];
export function spotRiddle(ns: number[], op: '+' | '−', wrong: number, right: 0 | 1 | 2): Riddle {
  return {
    kind: 'ch2spot', skill: op === '+' ? 'addMulti' : 'subMulti', title: 'Balance the Books',
    prompt: `Wim worked out ${ns.map(fmt).join(` ${op} `)} and wrote ${fmt(wrong)}. What went wrong?`,
    expr: '', blanks: [], parts: [], visual: `<div class="ch2vis">${columnWork(ns, op, { wrong })}</div>`,
    choices: [...SPOT_CHOICES], answer: F(right, 1),
    hints: [
      'Check Wim’s work one column at a time, starting with the ones.',
      op === '+' ? 'Look at a column that adds up to 10 or more. What happened to the extra ten? And are the numbers lined up by place?' : 'Look at a column where the top digit is smaller than the bottom one. What did Wim do there?',
      'Worked example: 58 + 67 written as 115 forgot the carry (8 + 7 = 15: write 5, carry 1). 52 − 38 written as 26 took 8 − 2 instead of regrouping to 12 − 8.',
    ],
    check([v]) {
      if ((v?.n ?? -1) === right) return { ok: true, msg: `That’s it! ${SPOT_CHOICES[right]}.` };
      return { ok: false, mistake: SPOT_TAGS[right]!, msg: 'Not that one. Look at each column of Wim’s work again.' };
    },
  };
}

/** The Kraken's claim: is it close to the estimate, or way off? (4.OA.A.3: judging reasonableness with rounding) */
export function judgeRiddle(claim: number, est: number, place: number, lie: boolean): Riddle {
  const p = placeOf(place);
  return {
    kind: 'ch2judge', skill: 'roundWhole', title: 'Weigh the Claim',
    prompt: `The Kraken claims the total is ${fmt(claim)}. Your estimate is about ${fmt(est)}. Does the claim make sense?`,
    expr: `${fmt(claim)} ◯ about ${fmt(est)}`, blanks: [], parts: [], choices: ['It makes sense', 'Way off: a lie!'], answer: F(lie ? 1 : 0, 1),
    hints: [
      'A true total lands close to the estimate. A wild one is far away.',
      `${fmt(claim)} and ${fmt(est)} are ${fmt(Math.abs(claim - est))} apart. Is that a little (about a ${NEAREST[p]} or less) or a lot?`,
      'Worked example: 2,912 + 3,075 is about 3,000 + 3,000 = 6,000. A claim of 5,987 is close, so it makes sense. A claim of 15,987 is 10,000 too big: a lie!',
    ],
    check([v]) {
      if ((v?.n ?? -1) === (lie ? 1 : 0)) return { ok: true, msg: lie ? `Caught it! ${fmt(claim)} is far from ${fmt(est)}.` : `Right: ${fmt(claim)} is close to ${fmt(est)}, so it makes sense.` };
      return lie
        ? { ok: false, mistake: 'unreasonable', msg: `${fmt(claim)} is ${fmt(Math.abs(claim - est))} away from your estimate. That’s too far to be true!` }
        : { ok: false, mistake: 'differentAmount', msg: `${fmt(claim)} is close to your estimate of ${fmt(est)}, so this time it makes sense.` };
    },
  };
}
