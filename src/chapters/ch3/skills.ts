/**
 * Chapter 3 · Anvilridge Forge, "The Smith's Arrays": riddle builders, checks,
 * battle hands, lesson riddle formats and practice generators for
 * multiplication (curriculum/grade4/SCOPE.md §3.3, Chapter 3).
 *
 * Pure code: no engine, no DOM. The area models are HTML strings the riddle
 * panel draws. Skills, and the mistakes each check names:
 *   compareTimes  4.OA.A.1–2  additiveComparison (mixed up "times as many" with "more than",
 *                             either way), comparisonReversed (multiplied when the bigger amount
 *                             was given, or answered smaller than the start)
 *   scaleTen      4.NBT.A.1   zeroCount (30 × 40 = 120 or 12,000), hiddenZero (500 × 60 = 3,000)
 *   mult1Digit    4.NBT.B.5   placeValueLost (3 × 200 as 3 × 2), carryBeforeMultiply, noCarry,
 *                             partialSumError (right parts, wrong total)
 *   mult2x2       4.NBT.B.5   missingCrossTerms (23 × 45 = 20 × 40 + 3 × 5), noPlaceholder
 *                             (a tens part without its zero), partialSumError
 * Any other wrong answer is 'differentAmount'. Side quests add leftoverIgnored (4.OA.A.3).
 */
import { F, type Frac } from '../../learning/fraction';
import type { Rng } from '../../learning/rng';
import type { Feedback, Mistake, Riddle } from '../../learning/riddles';
import type { Tier } from '../../learning/skills';
import { defineRiddleSpec, definePractice, defineSpeakers } from '../../content/lessons';

/* ---------------- small helpers ---------------- */
/** 1035 → "1,035". */
export const fmt = (n: number): string => n.toLocaleString('en-US');
const W = (n: number): Frac => F(n, 1);
const ok = (msg: string): Feedback => ({ ok: true, msg });
const miss = (mistake: Mistake, msg: string, partial = false): Feedback => ({ ok: false, mistake, msg, ...(partial ? { partial } : {}) });
const empty = (vals: Frac[], n: number): boolean => vals.length < n || vals.some(v => !v || !Number.isFinite(v.n));
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Digits of n from the highest place: 247 → [{ d: 2, p: 100 }, { d: 4, p: 10 }, { d: 7, p: 1 }]. */
export function places(n: number): { d: number; p: number }[] {
  const s = String(n);
  return [...s].map((c, i) => ({ d: Number(c), p: 10 ** (s.length - 1 - i) }));
}
/** A whole-number answer box drawn inside an area model. Same markup as the riddle panel's own boxes. */
const box = (i: number, label: string): string =>
  `<span class="blank one"><input id="qn${i}" data-kind="whole" inputmode="numeric" autocomplete="off" maxlength="7" aria-label="${label}"></span>`;
const TINT = { gold: 'rgba(245,196,81,.20)', rose: 'rgba(255,143,177,.20)', teal: 'rgba(87,217,201,.18)', leaf: 'rgba(150,231,160,.18)', slag: 'rgba(150,140,170,.25)' };
const cellCss = (bg: string, minW: number, minH: number): string =>
  `background:${bg};border:2px solid var(--edge);border-radius:6px;padding:.25em .4em;min-width:${minW}em;height:${minH}em;text-align:center;vertical-align:middle`;
const small = (t: string): string => `<div style="font-size:.78em;opacity:.85;margin-bottom:.15em">${t}</div>`;
const centered = (inner: string): string => `<div style="display:flex;justify-content:center">${inner}</div>`;

/* ======================================================================
 * compareTimes: "times as many" versus "more than" (4.OA.A.1–2)
 * ==================================================================== */
export type TimesForm = 'product' | 'factor' | 'more';
export interface Story { small: string; big: string; verb: string; unit: string; much?: boolean }
export const STORIES: Story[] = [
  { small: 'a Cinder Imp', big: 'the Ember Imp', verb: 'has', unit: 'sparks' },
  { small: 'your hammer', big: 'Brannoc’s hammer', verb: 'weighs', unit: 'pounds', much: true },
  { small: 'Kes', big: 'Brannoc', verb: 'carries', unit: 'ingots' },
  { small: 'the small shield', big: 'the great shield', verb: 'needs', unit: 'rivets' },
  { small: 'the first ore cart', big: 'the big ore cart', verb: 'holds', unit: 'chunks of ore' },
  { small: 'the little bellows', big: 'the Great Bellows', verb: 'blows', unit: 'puffs of air' },
];
export interface TimesItem { form: TimesForm; a: number; n: number }
/** The answer: product a × n, factor a ÷ n (a is the bigger amount), more a + n. */
export const timesValue = (t: TimesItem): number => (t.form === 'product' ? t.a * t.n : t.form === 'factor' ? t.a / t.n : t.a + t.n);
export const timesLabel = (t: TimesItem): string => (t.form === 'more' ? `${t.n} more than ${t.a}` : t.form === 'product' ? `${t.n} times as many as ${t.a}` : `${t.a} is ${t.n} times as many as ?`);

function tape(t: TimesItem, s: Story): string {
  const seg = (txt: string, bg: string, w = 2.6): string => `<span style="display:inline-block;min-width:${w}em;padding:.15em .2em;margin-right:-2px;border:2px solid var(--edge);background:${bg};text-align:center">${txt}</span>`;
  const row = (lab: string, body: string): string => `<div style="display:flex;align-items:center;gap:.6em;margin:.2em 0"><span style="width:7.5em;text-align:right;font-size:.85em">${cap(lab)}</span><div style="display:flex">${body}</div></div>`;
  const q = '<b style="color:var(--gold)">?</b>';
  if (t.form === 'product') return centered(`<div>${row(s.small, seg(String(t.a), TINT.teal))}${row(s.big, Array.from({ length: t.n }, () => seg(String(t.a), TINT.gold)).join('') + `<span style="margin-left:.5em">= ${q}</span>`)}</div>`);
  if (t.form === 'factor') return centered(`<div>${row(s.small, seg(q, TINT.teal))}${row(s.big, Array.from({ length: t.n }, () => seg(q, TINT.gold)).join('') + `<span style="margin-left:.5em">= ${t.a}</span>`)}</div>`);
  return centered(`<div>${row(s.small, seg(String(t.a), TINT.teal))}${row(s.big, seg(String(t.a), TINT.teal) + seg(`+${t.n}`, TINT.rose, 2) + `<span style="margin-left:.5em">= ${q}</span>`)}</div>`);
}

/** A comparison word problem. `diagram` draws the tape diagram (tiers 1–2 and lessons). */
export function timesRiddle(t: TimesItem, s: Story = STORIES[0]!, diagram = true): Riddle {
  const { a, n, form } = t, ans = timesValue(t);
  const many = s.much ? 'much' : 'many';
  const prompt = form === 'product' ? `${cap(s.small)} ${s.verb} ${a} ${s.unit}. ${cap(s.big)} ${s.verb} *${n} times as ${many}*. How many ${s.unit} is that?`
    : form === 'factor' ? `${cap(s.big)} ${s.verb} ${a} ${s.unit}. That is *${n} times as ${many}* as ${s.small}. How many ${s.unit} for ${s.small}?`
      : `${cap(s.small)} ${s.verb} ${a} ${s.unit}. ${cap(s.big)} ${s.verb} *${n} more* ${s.unit} than that. How many ${s.unit} is that?`;
  const hints: [string, string, string] = form === 'product'
    ? [`*Times as ${many}* means ${n} equal groups, each the size of ${a}.`, `So multiply: ${n} × ${a}. "More than" would mean add; "times as ${many}" means multiply.`, 'Worked example: Kes has 3 ingots and Brannoc has 4 times as many. 4 × 3 = 12, so Brannoc has 12. (4 *more* would be only 3 + 4 = 7.)']
    : form === 'factor'
      ? [`${a} is the *bigger* amount. It is made of ${n} equal parts, and the smaller amount is one part.`, `Which number, ${n} times over, makes ${a}? Think ${n} × ? = ${a}.`, 'Worked example: Brannoc’s hammer weighs 24 pounds, 6 times as much as yours. 6 × 4 = 24, so yours weighs 4 pounds.']
      : [`*More than* means add on: start with ${a} and count ${n} more.`, `So add: ${a} + ${n}. "Times as many" would mean multiply, but this one says "more".`, 'Worked example: the first cart holds 5 chunks; the big cart holds 3 more. 5 + 3 = 8. (3 *times as many* would be 15.)'];
  return {
    kind: 'times', skill: 'compareTimes', title: 'Times as Many', prompt, expr: s.unit ? `%0 ${s.unit}` : '%0', blanks: [{ kind: 'whole' }], hints,
    parts: [W(a), W(n)], answer: W(ans), visual: diagram ? tape(t, s) : '',
    check([v]) {
      if (empty([v!], 1)) return miss('differentAmount', 'Fill in the answer.');
      const x = v!.n;
      if (x === ans) return ok(form === 'more' ? `Yes! ${a} + ${n} = ${ans}. "More than" means add.` : form === 'product' ? `Yes! ${n} × ${a} = ${ans}. ${n} times as ${many}!` : `Yes! ${n} × ${ans} = ${a}, so it’s ${ans}.`);
      if (form === 'product') {
        if (x === a + n) return miss('additiveComparison', `That’s ${n} *more* than ${a}. *Times as ${many}* means ${n} groups of ${a}: multiply.`);
        if (x < a) return miss('comparisonReversed', `${cap(s.big)} has *more* than ${a}, not less. Multiply ${n} × ${a}.`);
      } else if (form === 'factor') {
        if (x === a * n) return miss('comparisonReversed', `Careful: ${a} is already the *bigger* amount. Find the number that ${n} times over makes ${a}.`);
        if (x === a - n) return miss('additiveComparison', `That takes away ${n}. But ${a} is ${n} *times* as ${many}, so think ${n} × ? = ${a}.`);
      } else {
        if (x === a * n) return miss('additiveComparison', `That’s ${n} *times* as many. This one says ${n} *more*: add ${n} to ${a}.`);
        if (x === Math.abs(a - n)) return miss('comparisonReversed', `"More" means bigger than ${a}. Add ${n}, don’t take it away.`);
      }
      return miss('differentAmount', form === 'more' ? `Not quite. Add ${a} + ${n}.` : form === 'product' ? `Not quite. Multiply ${n} × ${a}.` : `Not quite. What times ${n} makes ${a}?`);
    },
  };
}

export function genTimes(tier: Tier, rng: Rng): { item: TimesItem; story: Story; diagram: boolean } {
  const story = rng.pick(STORIES);
  const small = rng.int(2, 9), n = rng.int(2, 9);
  if (tier === 1) return { item: { form: 'product', a: small, n }, story, diagram: true };
  if (tier === 2) return { item: { form: 'factor', a: small * n, n }, story, diagram: true };
  const form = rng.pick<TimesForm>(['product', 'factor', 'more']);
  return { item: form === 'factor' ? { form, a: small * n, n } : { form, a: form === 'more' ? rng.int(4, 40) : small, n }, story, diagram: false };
}

/* ======================================================================
 * scaleTen: ×10, ×100, ×1000 and multiples of ten (4.NBT.A.1)
 * ==================================================================== */
/** 300 → { d: 3, z: 2 }; null if it isn't one digit followed by zeros. */
export function roundParts(n: number): { d: number; z: number } | null {
  const m = String(n).match(/^([1-9])(0*)$/);
  return m ? { d: Number(m[1]), z: m[2]!.length } : null;
}
export const isRound = (n: number): boolean => roundParts(n) !== null;

function pvChart(fact: number, zeros: number): string {
  const cols = ['ten-thou.', 'thousands', 'hundreds', 'tens', 'ones'];
  const ds = String(fact).split('');
  const cells = cols.map((_, i) => { const k = i - (cols.length - ds.length); return k >= 0 ? ds[k]! : ''; });
  const td = (t: string, head = false): string => `<td style="border:2px solid var(--edge);padding:.15em .35em;min-width:2.6em;text-align:center;${head ? 'font-size:.7em;opacity:.8' : 'font-size:1.15em;background:' + TINT.teal}">${t}</td>`;
  return centered(`<div style="text-align:center"><table style="border-collapse:collapse;margin:0 auto"><tr>${cols.map(c => td(c, true)).join('')}</tr><tr>${cells.map(c => td(c)).join('')}</tr></table>` +
    `<div style="margin-top:.3em;font-size:.9em">${zeros ? `${'← '.repeat(zeros)}×${fmt(10 ** zeros)} shifts every digit <b style="color:var(--gold)">${zeros} place${zeros > 1 ? 's' : ''}</b> to the left` : ''}</div></div>`);
}

/** a × b where both are one digit followed by zeros (7 × 100, 40 × 7, 30 × 40). */
export function scaleRiddle(a: number, b: number, chart = true): Riddle {
  const pa = roundParts(a), pb = roundParts(b);
  if (!pa || !pb) throw new Error(`scaleRiddle needs round numbers, got ${a} × ${b}`);
  const ans = a * b, fact = pa.d * pb.d, zeros = pa.z + pb.z;
  const tensA = pa.z ? `${pa.d} ${['', 'tens', 'hundreds', 'thousands'][pa.z]}` : `${pa.d}`;
  return {
    kind: 'scale', skill: 'scaleTen', title: 'Tens of Tens',
    prompt: `Multiply ${fmt(a)} × ${fmt(b)}. Multiply the digits, then count the zeros.`,
    expr: `${fmt(a)} × ${fmt(b)} = %0`, blanks: [{ kind: 'whole' }], parts: [W(a), W(b)], answer: W(ans),
    visual: chart ? pvChart(fact, zeros) : '',
    hints: [
      `Start with the digits: ${pa.d} × ${pb.d} = ${fact}.`,
      `${fmt(a)} has ${pa.z} zero${pa.z === 1 ? '' : 's'} and ${fmt(b)} has ${pb.z}. Each ×10 shifts the digits one place left, so put ${zeros} zero${zeros === 1 ? '' : 's'} after ${fact}.${fact % 10 === 0 ? ` (${fact} already ends in a zero. Keep it!)` : ''}`,
      'Worked example: 500 × 60. 5 × 6 = 30. Then 500 has two zeros and 60 has one: three more zeros. 30 → 30,000. The zero in 30 stays!',
    ],
    check([v]) {
      if (empty([v!], 1)) return miss('differentAmount', 'Fill in the answer.');
      const x = v!.n;
      if (x === ans) return ok(`Yes! ${pa.d} × ${pb.d} = ${fact}, and ${zeros} more zero${zeros === 1 ? '' : 's'}: ${fmt(ans)}.`);
      if (fact % 10 === 0 && x * 10 === ans) return miss('hiddenZero', `${pa.d} × ${pb.d} = ${fact} already has its own zero. Keep it, *then* add ${zeros} more.`);
      if (x > 0 && (x * 10 === ans || x === ans * 10 || x * 100 === ans || x === ans * 100 || x * 1000 === ans || x === fact))
        return miss('zeroCount', `Count the zeros: ${fmt(a)} has ${pa.z} and ${fmt(b)} has ${pb.z}. That’s ${zeros} zero${zeros === 1 ? '' : 's'} after ${fact}.`);
      return miss('differentAmount', `Not quite. ${fmt(a)} is ${tensA}. Multiply ${pa.d} × ${pb.d} first, then put the zeros back.`);
    },
  };
}

export function genScale(tier: Tier, rng: Rng): [number, number] {
  const d = (): number => rng.int(2, 9);
  if (tier === 1) { const p = 10 ** rng.int(1, 3); return rng.next() < 0.5 ? [d(), p] : [p, d()]; }
  if (tier === 2) { const a = d() * 10 ** rng.int(1, 2), b = d(); return rng.next() < 0.5 ? [a, b] : [b, a]; }
  // tier 3: multiples × multiples, often with a hidden zero (5 × 6 = 30)
  const hidden = rng.next() < 0.45;
  const [x, y] = hidden ? rng.pick([[5, 2], [5, 4], [5, 6], [5, 8], [2, 5], [4, 5], [6, 5], [8, 5]] as const) : [d(), d()];
  const i = rng.int(1, 2), j = i === 2 ? 1 : rng.int(1, 2);
  return [x * 10 ** i, y * 10 ** j];
}

/* ======================================================================
 * mult1Digit: up to 4-digit × 1-digit (4.NBT.B.5)
 * ==================================================================== */
/** The partial products of m × N, highest place first: 3 × 247 → [600, 120, 21]. Zero digits are skipped. */
export const partials1 = (m: number, N: number): { part: number; value: number }[] =>
  places(N).filter(x => x.d).map(x => ({ part: x.d * x.p, value: m * x.d * x.p }));

/** What a kid gets with the compact method if they add the carry *before* multiplying. */
export function carryFirst(m: number, N: number): number {
  let carry = 0, out = '';
  for (const c of [...String(N)].reverse()) { const p = (Number(c) + carry) * m; out = String(p % 10) + out; carry = Math.floor(p / 10); }
  return Number(String(carry || '') + out);
}
/** The compact method with every carry forgotten: each digit product's ones digit only. */
export const noCarryOnes = (m: number, N: number): number => Number([...String(N)].map(c => String((Number(c) * m) % 10)).join(''));
/** Every digit product written side by side: 4 × 1326 → 4|12|8|24. */
export const noCarryRun = (m: number, N: number): number => Number([...String(N)].map(c => String(Number(c) * m)).join(''));
/** Place value lost: digits multiplied as if they were ones: 3 × 247 → 6 + 12 + 21. */
export const faceSum = (m: number, N: number): number => [...String(N)].reduce((t, c) => t + Number(c) * m, 0);

export type Mult1Layout = 'bar' | 'compact';
function splitBar(m: number, N: number, ps: { part: number; value: number }[]): string {
  const segs = ps.map((p, i) => {
    const grow = [1, 1.25, 1.6, 2][String(p.part).length - 1] ?? 1;
    const bg = [TINT.gold, TINT.rose, TINT.teal, TINT.leaf][i % 4];
    return `<div style="flex:${grow} 1 0;display:flex;flex-direction:column;align-items:stretch;min-width:5.6em">` +
      `<div style="text-align:center;font-size:.85em;margin-bottom:.15em">${fmt(p.part)}</div>` +
      `<div style="${cellCss(bg!, 5, 3.4)};display:flex;flex-direction:column;justify-content:center;align-items:center;margin-right:-2px">${small(`${m} × ${fmt(p.part)}`)}${box(i, `${m} times ${p.part}`)}</div></div>`;
  }).join('');
  return `<div style="display:flex;align-items:flex-end;gap:.5em;justify-content:center"><div style="padding-bottom:1.2em;font-size:1.1em">${m}</div><div style="display:flex;flex:1;max-width:34em">${segs}</div></div>`;
}
function columnLayout(m: number, N: number): string {
  const w = Math.max(String(N).length, String(m * N).length) + 2;
  const pad = (s: string): string => s.padStart(w, ' ').split('').map(c => `<span style="display:inline-block;width:.75em;text-align:center">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  return centered(`<div style="font-size:1.3em;line-height:1.2;text-align:right"><div>${pad(String(N))}</div><div style="border-bottom:3px solid var(--edge)">${pad(`× ${m}`)}</div></div>`);
}

/**
 * m × N. 'bar': a split area model with one box per place (the partial products), then the
 * total. 'compact': one box, with the numbers stacked in columns (tier 3).
 */
export function mult1Riddle(m: number, N: number, layout: Mult1Layout = 'bar'): Riddle {
  const ans = m * N, ps = partials1(m, N), k = ps.length;
  const split = ps.map(p => `${m} × ${fmt(p.part)}`).join(' + ');
  const sumTxt = ps.map(p => fmt(p.value)).join(' + ');
  const first = ps[0]!;
  const hints: [string, string, string] = layout === 'bar'
    ? [`Break ${fmt(N)} by place value: ${ps.map(p => fmt(p.part)).join(' + ')}. Multiply each part by ${m}.`, `${m} × ${fmt(first.part)} is ${m} × ${first.part / 10 ** (String(first.part).length - 1)} ${['', 'tens', 'hundreds', 'thousands'][String(first.part).length - 1]}: ${fmt(first.value)}. Then add all the parts.`, 'Worked example: 3 × 247 = 3 × 200 + 3 × 40 + 3 × 7 = 600 + 120 + 21 = 741.']
    : [`Start in the ones: ${m} × ${String(N).slice(-1)}. Write the ones digit and carry the tens.`, `Or break it apart: ${split} = ${sumTxt}.`, 'Worked example: 4 × 1,326. 4 × 6 = 24: write 4, carry 2. 4 × 2 = 8, plus 2 = 10: write 0, carry 1. 4 × 3 = 12, plus 1 = 13: write 3, carry 1. 4 × 1 = 4, plus 1 = 5. Answer: 5,304.'];
  const placeMiss = (expected: number, x: number): boolean => x > 0 && x !== expected && [10, 100, 1000].some(z => x * z === expected);
  return {
    kind: 'mult1', skill: 'mult1Digit', title: 'Break Strike',
    prompt: layout === 'bar' ? `Break ${fmt(N)} into its places and multiply each part by ${m}. Then add the parts.` : `Multiply ${m} × ${fmt(N)}.`,
    expr: layout === 'bar' ? `${m} × ${fmt(N)} = %${k}` : `${m} × ${fmt(N)} = %0`,
    blanks: Array.from({ length: layout === 'bar' ? k + 1 : 1 }, () => ({ kind: 'whole' as const })),
    parts: [W(m), W(N)], answer: W(ans),
    solution: layout === 'bar' ? [...ps.map(p => W(p.value)), W(ans)] : undefined,
    visual: layout === 'bar' ? splitBar(m, N, ps) : columnLayout(m, N),
    hints,
    check(vals) {
      if (layout === 'compact') {
        if (empty(vals, 1)) return miss('differentAmount', 'Fill in the answer.');
        const x = vals[0]!.n;
        if (x === ans) return ok(`Yes! ${m} × ${fmt(N)} = ${fmt(ans)}.`);
        if (x === faceSum(m, N)) return miss('placeValueLost', `Each digit is worth its place: ${m} × ${fmt(first.part)} is ${fmt(first.value)}, not ${m * Number(String(N)[0])}.`);
        if (x === carryFirst(m, N)) return miss('carryBeforeMultiply', 'Multiply first, *then* add the number you carried.');
        if (x === noCarryOnes(m, N) || x === noCarryRun(m, N)) return miss('noCarry', `Don’t forget to carry! ${m} × ${String(N).slice(-1)} = ${m * Number(String(N).slice(-1))}: write the ones digit and carry the tens.`);
        return miss('differentAmount', `Not quite. Try breaking it apart: ${split}.`);
      }
      if (empty(vals, k + 1)) return miss('differentAmount', 'Fill in every box.');
      for (let i = 0; i < k; i++) {
        const x = vals[i]!.n, p = ps[i]!;
        if (x === p.value) continue;
        if (placeMiss(p.value, x)) return miss('placeValueLost', `${fmt(p.part)} is worth its place, so keep the zeros! ${m} × ${fmt(p.part)} = ${fmt(p.value)}, not ${fmt(x)}.`);
        return miss('differentAmount', `Check ${m} × ${fmt(p.part)} again.`);
      }
      const t = vals[k]!.n;
      if (t === ans) return ok(`Yes! ${sumTxt} = ${fmt(ans)}.`);
      return miss('partialSumError', `Your parts are all right! Now add them carefully: ${sumTxt}.`);
    },
  };
}

export function genMult1(tier: Tier, rng: Rng): [number, number] {
  const m = rng.int(2, 9), nz = (): number => rng.int(1, 9);
  if (tier === 1) return [m, nz() * 10 + nz()];
  if (tier === 2) return [m, nz() * 100 + nz() * 10 + nz()];
  return [m, nz() * 1000 + rng.int(0, 9) * 100 + rng.int(0, 9) * 10 + nz()];
}

/* ======================================================================
 * mult2x2: 2-digit × 2-digit with a 2×2 area model (4.NBT.B.5)
 * ==================================================================== */
/** The four cells in reading order: tens×tens, tens×ones, ones×tens, ones×ones. Rows are A's parts, columns B's. */
export function cells2(A: number, B: number): { r: number; c: number; value: number; cross: boolean }[] {
  const [a1, a0] = [A - (A % 10), A % 10], [b1, b0] = [B - (B % 10), B % 10];
  return [{ r: a1, c: b1, value: a1 * b1, cross: false }, { r: a1, c: b0, value: a1 * b0, cross: true }, { r: a0, c: b1, value: a0 * b1, cross: true }, { r: a0, c: b0, value: a0 * b0, cross: false }];
}
export type Mult2Layout = 'grid' | 'split' | 'open';

/** The 2×2 grid. `fill`: a box per cell; or fixed numbers per cell (a Slag Mimic's worked model). */
export function grid2(A: number, B: number, o: { fill?: boolean; shown?: (number | string)[]; hideSplit?: boolean; bad?: number } = {}): string {
  const cs = cells2(A, B), q = '<b style="color:var(--gold)">?</b>';
  const head = (n: number, big: boolean): string => `<td style="text-align:center;font-size:.95em;padding:.1em;min-width:${big ? 7 : 5.4}em">${o.hideSplit ? q : fmt(n)}</td>`;
  const bgs = [TINT.gold, TINT.rose, TINT.teal, TINT.leaf];
  const cell = (i: number): string => {
    const c = cs[i]!, big = i === 0;
    const inner = o.fill ? `${small(o.hideSplit ? '? × ?' : `${fmt(c.r)} × ${fmt(c.c)}`)}${box(i, `cell ${i + 1}`)}`
      : `${small(`${fmt(c.r)} × ${fmt(c.c)}`)}<div style="font-size:1.25em;${o.bad === i ? 'color:#ffb38a' : ''}">${o.shown?.[i] ?? ''}</div>`;
    return `<td style="${cellCss(o.shown ? TINT.slag : bgs[i]!, big ? 7 : 5.4, big || i === 1 ? 4.2 : 3.4)}">${inner}</td>`;
  };
  return centered(`<table style="border-collapse:separate;border-spacing:5px"><tr><td style="text-align:right;font-size:.8em;opacity:.8">${fmt(A)} × ${fmt(B)}</td>${head(cs[0]!.c, true)}${head(cs[1]!.c, false)}</tr>` +
    `<tr><td style="text-align:right;padding-right:.3em">${o.hideSplit ? q : fmt(cs[0]!.r)}</td>${cell(0)}${cell(1)}</tr>` +
    `<tr><td style="text-align:right;padding-right:.3em">${o.hideSplit ? q : fmt(cs[2]!.r)}</td>${cell(2)}${cell(3)}</tr></table>`);
}

/** Which cross terms an entry left out (for the Bellows Wyrm). Empty if none were missed. */
export function missedCross(A: number, B: number, vals: Frac[], layout: Mult2Layout): number[] {
  const cs = cells2(A, B);
  return missedCrossCells(A,B,vals,layout).map(i=>cs[i]!.value);
}
/** Cell indices preserve which cross term was omitted even when their values match. */
export function missedCrossCells(A: number, B: number, vals: Frac[], layout: Mult2Layout): number[] {
  const cs=cells2(A,B);
  if(vals[4]?.n===cs[0]!.value+cs[3]!.value)return [1,2];
  if(layout==='open'){
    const got=vals.slice(0,4).map(v=>v.n), missing:number[]=[];
    cs.forEach((c,i)=>{const at=got.indexOf(c.value);if(at>=0)got.splice(at,1);else if(c.cross)missing.push(i);});
    return missing;
  }
  return [1,2].filter(i=>vals[i]?.n===0);
}

export function mult2Riddle(A: number, B: number, layout: Mult2Layout = 'grid'): Riddle {
  const cs = cells2(A, B), ans = A * B, vals4 = cs.map(c => c.value);
  const sumTxt = vals4.map(fmt).join(' + ');
  const [a1, a0, b1, b0] = [cs[0]!.r, cs[2]!.r, cs[0]!.c, cs[1]!.c];
  const shiftless = A * b0 + A * (b1 / 10); // the standard algorithm's second row without its placeholder zero
  const cellMsg = (i: number): string => `${fmt(cs[i]!.r)} × ${fmt(cs[i]!.c)}`;
  return {
    kind: 'mult2x2', skill: 'mult2x2', title: 'The Four-Cell Grid',
    prompt: layout === 'grid' ? `Fill each cell of the grid: multiply its row by its column. Then add the four cells.`
      : layout === 'split' ? `Split ${A} and ${B} into tens and ones, fill the four cells, then add them.`
        : `Find the four partial products of ${A} × ${B} (any order), then add them.`,
    expr: layout === 'open' ? `${A} × ${B} = %0 + %1 + %2 + %3 = %4` : `${A} × ${B} = %4`,
    blanks: Array.from({ length: 5 }, () => ({ kind: 'whole' as const })),
    parts: [W(A), W(B)], answer: W(ans), solution: [...vals4.map(W), W(ans)],
    visual: layout === 'open' ? '' : grid2(A, B, { fill: true, hideSplit: layout === 'split' }),
    hints: [
      `Split both numbers: ${A} = ${a1} + ${a0} and ${B} = ${b1} + ${b0}. That makes *four* cells, not two.`,
      `The four cells: ${cellMsg(0)} = ${fmt(vals4[0]!)}, ${cellMsg(1)} = ${fmt(vals4[1]!)}, ${cellMsg(2)}, and ${cellMsg(3)}. Then add all four.`,
      'Worked example: 23 × 45. 20 × 40 = 800, 20 × 5 = 100, 3 × 40 = 120, 3 × 5 = 15. 800 + 100 + 120 + 15 = 1,035.',
    ],
    check(vals) {
      if (empty(vals, 5)) return miss('differentAmount', 'Fill in every box.');
      const got = vals.slice(0, 4).map(v => v.n), t = vals[4]!.n;
      if (layout === 'open') {
        const want = [...vals4].sort((x, y) => x - y), have = [...got].sort((x, y) => x - y);
        if (want.every((w, i) => w === have[i])) {
          if (t === ans) return ok(`Yes! ${sumTxt} = ${fmt(ans)}.`);
          return miss('partialSumError', `All four parts are right! Add them again: ${sumTxt}.`);
        }
        if (t === shiftless) return miss('noPlaceholder', `The second row lost its zero: ${A} × ${b1} is ${fmt(A * b1)}, not ${fmt(A * b1 / 10)}. Try the four cells instead.`);
        if (t === vals4[0]! + vals4[3]! || (got.includes(0) && cs.some(c => c.cross && !got.includes(c.value))))
          return miss('missingCrossTerms', `There are *four* parts, not two. Don’t skip ${cellMsg(1)} and ${cellMsg(2)}.`);
        if (got.some(g => g > 0 && !vals4.includes(g) && vals4.includes(g * 10)))
          return miss('noPlaceholder', `A tens part lost its zero. ${cellMsg(1)} is ${fmt(vals4[1]!)}, not ${fmt(vals4[1]! / 10)}.`);
        return miss('differentAmount', `Not quite. Split ${A} into ${a1} + ${a0} and ${B} into ${b1} + ${b0}, and multiply each pair.`);
      }
      for (let i = 0; i < 4; i++) {
        const x = got[i]!, c = cs[i]!;
        if (x === c.value) continue;
        if (c.cross && x === 0) return miss('missingCrossTerms', `Every cell counts! ${cellMsg(i)} is part of the area too.`);
        if (x > 0 && (x * 10 === c.value || x * 100 === c.value)) return miss('noPlaceholder', `${cellMsg(i)}: keep the zero${i === 0 ? 's' : ''}! It’s ${fmt(c.value)}, not ${fmt(x)}.`);
        return miss('differentAmount', `Check the cell ${cellMsg(i)} again.`);
      }
      if (t === ans) return ok(`Yes! ${sumTxt} = ${fmt(ans)}.`);
      if (t === vals4[0]! + vals4[3]!) return miss('missingCrossTerms', `You added only two cells. All *four* cells make the area: ${sumTxt}.`);
      if (t === shiftless) return miss('noPlaceholder', `A tens part lost its zero. Add the four cells: ${sumTxt}.`);
      return miss('partialSumError', `Your four cells are right! Add them again: ${sumTxt}.`);
    },
  };
}

export const roundTen = (n: number): number => Math.round(n / 10) * 10;
/** Pick the reasonable estimate (multiple choice): round each factor to the nearest ten. The other choices are off by a power of ten. */
export function estimateRiddle(A: number, B: number): Riddle {
  const est = roundTen(A) * roundTen(B), vals = [est / 10, est, est * 10];
  return {
    kind: 'estimate', skill: 'mult2x2', title: 'Is It Reasonable?',
    prompt: `Which is the reasonable estimate for ${A} × ${B}? Round each number to the nearest ten.`,
    expr: '', blanks: [], choices: vals.map(fmt), parts: [W(A), W(B)], answer: W(1), visual: '',
    hints: [`Round ${A} to ${roundTen(A)} and ${B} to ${roundTen(B)}.`, `${roundTen(A)} × ${roundTen(B)}: multiply ${roundTen(A) / 10} × ${roundTen(B) / 10}, then count the zeros.`, 'Worked example: 23 × 45. Round to 20 × 50 = 1,000. So 1,035 makes sense, and 10,035 would not.'],
    check([v]) {
      if (!v) return miss('differentAmount', 'Pick one of the three.');
      if (v.n === 1) return ok(`Yes! ${roundTen(A)} × ${roundTen(B)} = ${fmt(est)}, so ${fmt(A * B)} makes sense.`);
      return miss('zeroCount', `${fmt(vals[v.n] ?? 0)} is off by a zero. ${roundTen(A)} × ${roundTen(B)} = ${fmt(est)}.`);
    },
  };
}

/** A Slag Mimic's worked area model with one wrong cell. */
export type FlawKind = 'zero' | 'noZero' | 'slip';
export interface Flaw { A: number; B: number; cell: number; kind: FlawKind }
export function flawShown(f: Flaw): number[] {
  const vs = cells2(f.A, f.B).map(c => c.value);
  vs[f.cell] = f.kind === 'zero' ? 0 : f.kind === 'noZero' ? vs[f.cell]! / 10 : vs[f.cell]! + (vs[f.cell]! >= 100 ? 100 : 10);
  return vs;
}
export function flawRiddle(f: Flaw): Riddle {
  const cs = cells2(f.A, f.B), shown = flawShown(f), right = cs[f.cell]!.value;
  const claim = shown.reduce((s, v) => s + v, 0);
  const cellTxt = (i: number): string => `${fmt(cs[i]!.r)} × ${fmt(cs[i]!.c)}`;
  return {
    kind: 'flaw', skill: 'mult2x2', title: 'Find the Flaw',
    prompt: `The mimic’s grid says ${f.A} × ${f.B} = ${fmt(claim)}. One cell is wrong. Check each cell, and type what the wrong one should be.`,
    expr: 'The wrong cell should be %0', blanks: [{ kind: 'whole' }], parts: [W(f.A), W(f.B)], answer: W(right),
    visual: grid2(f.A, f.B, { shown: shown.map(fmt) }),
    hints: [
      'Multiply each cell’s row by its column and compare. Look closely at the zeros, and at the two cells that mix tens and ones.',
      `Check ${cellTxt(f.cell)}. What should it really be?`,
      'Worked example: in 23 × 45, the cell 20 × 5 must be 100 (2 tens × 5 = 10 tens). A grid that shows 0 or 10 there is lying!',
    ],
    check([v]) {
      if (empty([v!], 1)) return miss('differentAmount', 'Type the fixed cell.');
      const x = v!.n;
      if (x === right) return ok(`Flaw fixed! ${cellTxt(f.cell)} = ${fmt(right)}, so the true product is ${fmt(f.A * f.B)}.`);
      if (x === shown[f.cell]) return miss(f.kind === 'zero' ? 'missingCrossTerms' : f.kind === 'noZero' ? 'noPlaceholder' : 'differentAmount', `That cell *is* the wrong one, but ${fmt(x)} is what the mimic wrote. What is ${cellTxt(f.cell)} really?`);
      const other = cs.findIndex((c, i) => i !== f.cell && c.value === x);
      if (other >= 0) return miss('differentAmount', `${cellTxt(other)} = ${fmt(x)} is already right. Which cell is wrong?`);
      if (f.kind === 'zero' && x === 0) return miss('missingCrossTerms', 'Every cell counts! A cross cell can’t be 0.');
      return miss('differentAmount', 'Not quite. Multiply that cell’s row by its column.');
    },
  };
}

/** Two-digit factors with no zero in the ones place (so all four cells are real). */
export function genMult2(tier: Tier, rng: Rng): [number, number] {
  const two = (): number => rng.int(1, tier === 1 ? 4 : 8) * 10 + rng.int(1, 9);
  return [two(), two()];
}
export const layout2 = (tier: Tier): Mult2Layout => (tier === 1 ? 'grid' : tier === 2 ? 'split' : 'open');
export const layout1 = (tier: Tier): Mult1Layout => (tier === 3 ? 'compact' : 'bar');

/* ======================================================================
 * Side quests: the Rivet Order (4.OA.A.3) and Tile the Forge Floor
 * ==================================================================== */
/** How many boxes of 100 hold `total` rivets? 864 → 9 (8 boxes would leave 64 rivets out). */
export function boxesRiddle(total: number, per = 100): Riddle {
  const need = Math.ceil(total / per);
  return {
    kind: 'boxes', skill: 'scaleTen', title: 'The Rivet Order',
    prompt: `The shields need ${fmt(total)} rivets. Rivets come in boxes of ${per}. How many boxes should Hilde order so she has enough?`,
    expr: '%0 boxes', blanks: [{ kind: 'whole' }], parts: [W(total), W(per)], answer: W(need),
    visual: centered(`<div style="font-size:1.05em">${fmt(total)} = ${Math.floor(total / per)} hundreds + ${total % per}</div>`),
    hints: [`${fmt(total)} has ${Math.floor(total / per)} hundreds. Each full box holds one hundred.`, `${Math.floor(total / per)} boxes hold ${fmt(Math.floor(total / per) * per)}. Are there rivets left over?`, 'Worked example: 530 rivets in boxes of 100. 5 boxes hold 500, and 30 are left over, so you need 6 boxes.'],
    check([v]) {
      if (empty([v!], 1)) return miss('differentAmount', 'Fill in the answer.');
      const x = v!.n;
      if (x === need) return ok(`Yes! ${need} boxes. ${need - 1} would hold only ${fmt((need - 1) * per)}.`);
      if (x === Math.floor(total / per) && total % per) return miss('leftoverIgnored', `${x} boxes hold only ${fmt(x * per)} rivets. ${total % per} would be left without a box!`);
      if (x === total) return miss('differentAmount', `That’s the number of rivets. How many *boxes of ${per}* hold them?`);
      return miss('differentAmount', `Not quite. How many hundreds are in ${fmt(total)}? Is anything left over?`);
    },
  };
}

/* ======================================================================
 * Battle hands: one card is an exact hit (a Perfect Strike) whenever the
 * health can be written that way; otherwise one card is big enough to finish.
 * ==================================================================== */
export type BattleSkill = 'compareTimes' | 'scaleTen' | 'mult1Digit' | 'mult2x2';
/** A strike card: its label, the damage it deals when solved, its two numbers, and the riddle that solves it. */
export interface Card { label: string; value: number; nums: [number, number]; riddle: (tier: Tier, rng: Rng) => Riddle }

const timesCard = (t: TimesItem): Card => ({
  label: timesLabel(t), value: timesValue(t), nums: [t.a, t.n],
  riddle: (tier, rng) => timesRiddle(t, rng.pick(STORIES), tier < 3 && t.form !== 'more'),
});
const scaleCard = (a: number, b: number): Card => ({ label: `${fmt(a)} × ${fmt(b)}`, value: a * b, nums: [a, b], riddle: tier => scaleRiddle(a, b, tier < 3) });
const mult1Card = (m: number, N: number): Card => ({ label: `${m} × ${fmt(N)}`, value: m * N, nums: [m, N], riddle: tier => mult1Riddle(m, N, layout1(tier)) });
const mult2Card = (A: number, B: number): Card => ({ label: `${A} × ${B}`, value: A * B, nums: [A, B], riddle: tier => mult2Riddle(A, B, layout2(tier)) });

/** One exact way to write hp in this skill's form, or null. */
export function exactCard(skill: BattleSkill, hp: number, rng: Rng): Card | null {
  const opts: Card[] = [];
  if (skill === 'compareTimes') {
    for (let a = 2; a <= 9; a++) for (let n = 2; n <= 9; n++) if (a * n === hp) opts.push(timesCard({ form: 'product', a, n }));
    if (!opts.length && hp >= 3) { const n = rng.int(1, Math.min(9, hp - 1)); opts.push(timesCard({ form: 'more', a: hp - n, n })); }
  } else if (skill === 'scaleTen') {
    for (let z = 1; z <= 4; z++) {
      if (hp % 10 ** z) break;
      const f = hp / 10 ** z;
      for (let x = 1; x <= 9; x++) for (let y = 1; y <= 9; y++) if (x * y === f) for (let i = 0; i <= z; i++) if (i <= 3 && z - i <= 3) opts.push(scaleCard(x * 10 ** i, y * 10 ** (z - i)));
    }
  } else if (skill === 'mult1Digit') {
    for (let m = 2; m <= 9; m++) if (hp % m === 0 && hp / m >= 11 && hp / m <= 9999 && (hp / m) % 10) opts.push(mult1Card(m, hp / m));
  } else {
    for (let A = 11; A <= 99; A++) if (A % 10 && hp % A === 0 && hp / A >= 11 && hp / A <= 99 && (hp / A) % 10) opts.push(mult2Card(A, hp / A));
  }
  return opts.length ? rng.pick(opts) : null;
}

/** Distractors near a card: the "more than" trap, a zero too many or too few, a digit off. */
function nearCards(skill: BattleSkill, c: Card, rng: Rng): Card[] {
  const label = c.label;
  if (skill === 'compareTimes') {
    const m = label.match(/^(\d+) (times as many as|more than) (\d+)$/)!;
    const n = Number(m[1]), a = Number(m[3]);
    return m[2] === 'more than'
      ? [timesCard({ form: 'product', a: Math.max(2, Math.min(9, a)), n: Math.max(2, Math.min(9, n)) }), timesCard({ form: 'more', a: a + rng.int(1, 4), n })]
      : [timesCard({ form: 'more', a, n }), timesCard({ form: 'product', a, n: n === 9 ? 8 : n + 1 })];
  }
  const [x, y] = label.replace(/,/g, '').split(' × ').map(Number) as [number, number];
  if (skill === 'scaleTen') {
    const bigger = roundParts(x)!.z < 3 ? scaleCard(x * 10, y) : scaleCard(x, y * 10);
    const smaller = roundParts(y)!.z > 0 ? scaleCard(x, y / 10) : roundParts(x)!.z > 0 ? scaleCard(x / 10, y) : scaleCard(x + (x < 9 ? 1 : -1), y);
    return [bigger, smaller];
  }
  if (skill === 'mult1Digit') {
    const top = 10 ** (String(y).length - 1);
    const lower = y - top >= 11 && (y - top) % 10 ? mult1Card(x, y - top) : mult1Card(Math.max(2, x - 1), y);
    return [lower, mult1Card(x === 9 ? 8 : x + 1, y)];
  }
  const swap = Number(String(x).split('').reverse().join(''));
  const alt = swap % 10 && swap !== x ? mult2Card(swap, y) : mult2Card(x, y >= 21 ? y - 10 : y + 10);
  return [alt, mult2Card(x >= 21 ? x - 10 : x + 10, y)];
}

/**
 * Three cards for a foe with `hp` left. `base` is the foe's own number (always big enough to
 * finish it), used when the leftover health can't be written exactly in this skill's form.
 */
export function handFor(skill: BattleSkill, hp: number, base: Card, rng: Rng): { cards: Card[]; exact: boolean } {
  const ex = exactCard(skill, hp, rng);
  const out: Card[] = [ex ?? base];
  const fresh = (c: Card): boolean => c.value > 0 && !out.some(o => o.label === c.label || o.value === c.value);
  for (let guard = 0; out.length < 3 && guard < 12; guard++) {
    const from = guard < 2 ? out[0]! : rng.pick(out);
    for (const c of nearCards(skill, from, rng)) if (out.length < 3 && fresh(c)) out.push(c);
  }
  return { cards: rng.shuffle(out), exact: !!ex };
}

/** A foe's own number for each skill, at the player's tier. */
export function foeCard(skill: BattleSkill, tier: Tier, rng: Rng): Card {
  if (skill === 'compareTimes') { const a = rng.int(2, 9), n = rng.int(tier === 1 ? 2 : 3, 9); return timesCard({ form: 'product', a, n }); }
  if (skill === 'scaleTen') { const [a, b] = genScale(tier, rng); return scaleCard(a, b); }
  if (skill === 'mult1Digit') { const [m, N] = genMult1(tier, rng); return mult1Card(m, N); }
  const [A, B] = genMult2(tier, rng); return mult2Card(A, B);
}
export { mult1Card, mult2Card, scaleCard, timesCard };

/* ======================================================================
 * Lessons: riddle formats, practice generators and speakers
 * ==================================================================== */
/** Lesson riddles bring their own story in the prompt, so the diagram just says smaller and bigger. A unit word is optional. */
const UNITS = '(?: (sparks|pounds|ingots|rivets|chunks|puffs))?';
const specStory = (unit?: string): Story => ({ small: 'smaller', big: 'bigger', verb: 'is', unit: STORIES.find(s => s.unit.startsWith(unit ?? '?'))?.unit ?? '' });
defineRiddleSpec({
  example: 'times 6 as many as 4 pounds', test: new RegExp(`^(?:times (\\d+) as many as (\\d+)|(\\d+) times as many as (\\d+))${UNITS}$`),
  parse(m) {
    const n = Number(m[1] ?? m[3]), a = Number(m[2] ?? m[4]);
    if (n < 2 || a < 1) return `"times ${n} as many as ${a}" needs a number of times of at least 2`;
    return { kind: 'times', data: { form: 'product', a, n }, make: () => timesRiddle({ form: 'product', a, n }, specStory(m[5])) };
  },
});
defineRiddleSpec({
  example: '42 is 6 times as many as what', test: new RegExp(`^(\\d+) is (\\d+) times as many as what${UNITS}$`),
  parse(m, src) {
    const a = Number(m[1]), n = Number(m[2]);
    if (n < 2 || a % n) return `in "${src}", ${a} isn't ${n} times a whole number`;
    return { kind: 'times', data: { form: 'factor', a, n }, make: () => timesRiddle({ form: 'factor', a, n }, specStory(m[3])) };
  },
});
defineRiddleSpec({
  example: '3 more than 4 ingots', test: new RegExp(`^(\\d+) more than (\\d+)${UNITS}$`),
  parse(m) {
    const n = Number(m[1]), a = Number(m[2]);
    return { kind: 'times', data: { form: 'more', a, n }, make: () => timesRiddle({ form: 'more', a, n }, specStory(m[3])) };
  },
});
defineRiddleSpec({
  example: 'multiply 23 x 45', test: /^multiply ([\d,]+) x ([\d,]+)( compact| open)?$/,
  parse(m, src) {
    const a = Number(m[1]!.replace(/,/g, '')), b = Number(m[2]!.replace(/,/g, '')), opt = m[3]?.trim();
    const pa = roundParts(a), pb = roundParts(b), len = (n: number): number => String(n).length;
    if (pa && pb) {
      if (opt) return `"${opt}" doesn't apply to ${src} (it's a tens-and-zeros riddle)`;
      if (pa.z + pb.z === 0) return `${src} has no tens, hundreds or thousands in it`;
      return { kind: 'multiply', data: { a, b, skill: 'scaleTen' }, make: () => scaleRiddle(a, b) };
    }
    if ((len(a) === 1) !== (len(b) === 1)) {
      const [x, y] = len(a) === 1 ? [a, b] : [b, a];
      if (x < 2 || len(y) > 4) return `${src}: use a 1-digit number (2–9) times a number up to 4 digits`;
      if (opt === 'open') return `"open" is for 2-digit × 2-digit riddles; use "compact" here`;
      return { kind: 'multiply', data: { m: x, N: y, skill: 'mult1Digit' }, make: () => mult1Riddle(x, y, opt === 'compact' ? 'compact' : 'bar') };
    }
    if (len(a) === 2 && len(b) === 2) {
      if (opt === 'compact') return `"compact" is for 1-digit riddles; use "open" for 2-digit × 2-digit`;
      if (!(a % 10) || !(b % 10)) return `${src}: pick 2-digit numbers that don't end in 0, so all four cells are real`;
      return { kind: 'multiply', data: { A: a, B: b, skill: 'mult2x2' }, make: () => mult2Riddle(a, b, opt === 'open' ? 'open' : 'grid') };
    }
    return `don't know how to teach ${src} (use tens and zeros like 30 x 40, 1-digit times up to 4 digits like 247 x 3, or 2-digit times 2-digit like 23 x 45)`;
  },
});
defineRiddleSpec({
  example: 'estimate 23 x 45', test: /^estimate (\d+) x (\d+)$/,
  parse(m, src) {
    const A = Number(m[1]), B = Number(m[2]);
    if (A < 11 || A > 94 || B < 11 || B > 94) return `${src}: use two 2-digit numbers from 11 to 94`;
    return { kind: 'estimate', data: { A, B }, make: () => estimateRiddle(A, B) };
  },
});
defineRiddleSpec({
  example: 'fix 23 x 45', test: /^fix (\d+) x (\d+)$/,
  parse(m, src) {
    const A = Number(m[1]), B = Number(m[2]);
    if (A < 11 || A > 99 || B < 11 || B > 99 || !(A % 10) || !(B % 10)) return `${src}: use 2-digit numbers that don't end in 0`;
    return { kind: 'fix', data: { A, B }, make: () => flawRiddle({ A, B, cell: 1, kind: 'zero' }) };
  },
});

definePractice('compareTimes', (tier, rng) => { const g = genTimes(tier, rng); return timesRiddle(g.item, g.story, g.diagram); });
definePractice('scaleTen', (tier, rng) => { const [a, b] = genScale(tier, rng); return scaleRiddle(a, b, tier < 3); });
definePractice('mult1Digit', (tier, rng) => { const [m, N] = genMult1(tier, rng); return mult1Riddle(m, N, layout1(tier)); });
definePractice('mult2x2', (tier, rng) => { const [A, B] = genMult2(tier, rng); return mult2Riddle(A, B, layout2(tier)); });

defineSpeakers({ Brannoc: 'ch3-brannoc', Kes: 'ch3-kes', Hilde: 'ch3-hilde', 'Bellows Wyrm': 'ch3-wyrm', 'Anvil of Proof': 'ch3-proof' });
