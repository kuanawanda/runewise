/**
 * Chapter 4 · Millbrook Granary: riddles for division with remainders, what a
 * remainder means, partial quotients ("chunks") and factor pairs, plus the
 * lesson formats and practice generators (curriculum/grade4/SCOPE.md §3.3).
 *
 * Every check names a misconception from SCOPE:
 *   divideFacts         remainderTooBig, remainderAsDecimal, divisorDividendSwap
 *   interpretRemainder  ignoredRemainder, wrongRemainderUse (and remainderAsDecimal as a choice)
 *   divideMulti         droppedZeroQuotient, chunkSubtractError, placeValueLost
 *   factorPairs         missedPair, factorMultipleSwap, oneIsPrime, oddMeansPrime, twoNotPrime
 * Anything outside those is 'differentAmount' (the game-wide "anything else").
 *
 * Pure functions only: no DOM, no engine. The lesson tests load this file.
 */
import { F, type Frac } from '../../learning/fraction';
import type { Rng } from '../../learning/rng';
import type { Feedback, Riddle } from '../../learning/riddles';
import type { Tier } from '../../learning/skills';
import { definePractice, defineRiddleSpec, defineSpeakers } from '../../content/lessons';

/** The SCOPE misconception tags this chapter grades, by skill. */
export const CH4_MISTAKES = {
  divideFacts: ['remainderTooBig', 'remainderAsDecimal', 'divisorDividendSwap'],
  interpretRemainder: ['ignoredRemainder', 'wrongRemainderUse', 'remainderAsDecimal'],
  divideMulti: ['droppedZeroQuotient', 'chunkSubtractError', 'placeValueLost'],
  factorPairs: ['missedPair', 'factorMultipleSwap', 'oneIsPrime', 'oddMeansPrime', 'twoNotPrime'],
} as const;

/** 3624 → "3,624" (how grade 4 books write big numbers). */
export const num = (n: number): string => n.toLocaleString('en-US');
const W = (n: number): Frac => F(n, 1);
const miss = (mistake: string, msg: string, partial = false): Feedback => ({ ok: false, mistake, msg, partial });
const s = (n: number, word: string, plural = `${word}s`): string => `${n} ${n === 1 ? word : plural}`;

/* ------------------------------------------------------------------ */
/* little pictures for riddles (inline SVG, styled by ui.ts)           */
/* ------------------------------------------------------------------ */
const ICON = {
  sack: '<svg viewBox="0 0 32 36" class="c4i"><path d="M9 9 Q6 22 5 28 Q5 34 16 34 Q27 34 27 28 Q26 22 23 9 Z" fill="#d9b779" stroke="#1b1530" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 12 Q24 24 24 30 Q20 33 16 33" fill="none" stroke="#a8844a" stroke-width="3"/><path d="M9 9 Q16 5 23 9 L21 12 Q16 10 11 12 Z" fill="#b8955a" stroke="#1b1530" stroke-width="2"/><path d="M14 5 Q16 1 18 5" fill="none" stroke="#7fb85a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  seed: '<svg viewBox="0 0 12 12" class="c4s"><ellipse cx="6" cy="6" rx="3.4" ry="4.6" fill="#f5c451" stroke="#1b1530" stroke-width="1.4"/></svg>',
  tree: '<svg viewBox="0 0 24 28" class="c4t"><rect x="10" y="17" width="4" height="9" rx="1" fill="#9a6a3c" stroke="#1b1530" stroke-width="1.6"/><circle cx="12" cy="11" r="9" fill="#5bbd55" stroke="#1b1530" stroke-width="1.8"/><path d="M12 11 m-9 0 a9 9 0 0 0 16 5 a9 9 0 0 1 -16 -5" fill="#348a3c"/><circle cx="8" cy="9" r="1.8" fill="#ff6f6f"/><circle cx="15" cy="12" r="1.8" fill="#ff6f6f"/></svg>',
  boat: '<svg viewBox="0 0 40 22" class="c4g"><path d="M2 8 H38 L32 20 H8 Z" fill="#a8743f" stroke="#1b1530" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 12 H34" stroke="#73491f" stroke-width="2"/></svg>',
  bag: '<svg viewBox="0 0 30 30" class="c4g"><path d="M5 10 H25 L23 28 H7 Z" fill="#d9b779" stroke="#1b1530" stroke-width="2.2" stroke-linejoin="round"/><path d="M10 10 Q15 2 20 10" fill="none" stroke="#1b1530" stroke-width="2"/></svg>',
  pie: '<svg viewBox="0 0 30 30" class="c4g"><circle cx="15" cy="15" r="12" fill="#e8a94a" stroke="#1b1530" stroke-width="2.2"/><circle cx="15" cy="15" r="8" fill="#b0566a"/><path d="M15 3 V27 M3 15 H27" stroke="#f3d7a4" stroke-width="1.6"/></svg>',
  dot: '<i class="c4d"></i>',
};
const iconRow = (icon: string, n: number): string => icon.repeat(Math.max(0, n));

/** "47 seeds into 6 sacks" */
export function sacksHtml(a: number, d: number, what = ''): string {
  const pile = a <= 40 ? `<span class="c4seeds">${iconRow(ICON.seed, a)}</span>` : `<span class="c4big">${num(a)}</span>`;
  return `<div class="c4vis"><div class="c4row"><span class="c4lab">${num(a)}${what ? ` ${what}` : ''}</span>${pile}</div>` +
    `<div class="c4row"><span class="c4lab">into ${d}</span><span class="c4sacks">${iconRow(ICON.sack, d)}</span></div></div>`;
}

/** q full groups of d, and r left over (what the remainder looks like before you decide what it means). */
export function groupsHtml(q: number, r: number, d: number, kind: 'boat' | 'bag' | 'pie'): string {
  const icon = ICON[kind];
  const groups = q <= 12 ? Array.from({ length: q }, () => `<span class="c4grp">${icon}<span class="c4dots">${iconRow(ICON.dot, Math.min(d, 9))}</span></span>`).join('') : `<span class="c4big">${q} groups of ${d}</span>`;
  return `<div class="c4vis"><div class="c4row c4wrap">${groups}${r ? `<span class="c4grp c4left"><span class="c4dots">${iconRow(ICON.dot, r)}</span><small>${r} left</small></span>` : ''}</div></div>`;
}

/** n trees waiting to be planted, or arranged in `rows` equal rows. */
export function treesHtml(n: number, rows = 0): string {
  if (rows > 0 && n % rows === 0) {
    const per = n / rows;
    return `<div class="c4vis"><div class="c4grid" style="grid-template-columns:repeat(${per},auto)">${iconRow(ICON.tree, n)}</div><div class="c4cap">${rows} rows of ${per}</div></div>`;
  }
  return `<div class="c4vis"><div class="c4row c4wrap c4bunch">${iconRow(ICON.tree, n)}</div><div class="c4cap">${n} saplings to plant</div></div>`;
}

/** A partial-quotient chunk menu: the multiples of d worth taking away. */
export function chunkMenuHtml(d: number, a: number, extra = false): string {
  const rows: number[] = [];
  for (const p of [1000, 100, 10, 1]) if (p * d <= a || p === 1) { rows.push(p); if (extra && p > 1 && 5 * p * d <= a) rows.push(5 * p); if (extra && 2 * p * d <= a) rows.push(2 * p); }
  rows.sort((x, y) => y - x);
  return `<div class="c4vis"><div class="c4menu"><b>Chunks of ${d}</b>${rows.map(m => `<span>${num(m)} × ${d} = ${num(m * d)}</span>`).join('')}</div></div>`;
}

/** Chunks already taken, as a partial-quotients column, for the final "add them up" riddle. */
export interface ChunkStep { m: number; v: number; left: number }
export function chunkWorkHtml(a: number, d: number, steps: ChunkStep[]): string {
  let h = a;
  const rows = steps.map(st => { const r = `<tr><td>${num(h)} − ${num(st.v)}</td><td>= ${num(st.left)}</td><td class="c4q">${num(st.m)} × ${d}</td></tr>`; h = st.left; return r; }).join('');
  return `<div class="c4vis"><table class="c4work"><tr><th>grain</th><th>left</th><th>chunks taken</th></tr>${rows}</table></div>`;
}

/* ------------------------------------------------------------------ */
/* division with remainders (divideFacts, divideMulti)                  */
/* ------------------------------------------------------------------ */

/** Partial quotients the "biggest chunk first" way: 744 ÷ 6 → 100, 20, 4. */
export function greedyChunks(a: number, d: number): ChunkStep[] {
  const out: ChunkStep[] = [];
  let h = a;
  for (const p of [1000, 100, 10, 1]) {
    const k = Math.floor(h / (p * d));
    if (k > 0) { const m = k * p, v = m * d; h -= v; out.push({ m, v, left: h }); }
  }
  return out;
}

/** 604 → [64]; 1050 → [150, 105]. The quotients you get by dropping an inside zero. */
function droppedZeros(q: number): number[] {
  const t = String(q), out: number[] = [];
  for (let i = 1; i < t.length - 1; i++) if (t[i] === '0') out.push(Number(t.slice(0, i) + t.slice(i + 1)));
  if (/0/.test(t.slice(1, -1))) out.push(Number(t[0] + t.slice(1, -1).replace(/0/g, '') + t.slice(-1)));
  return out;
}
const tenfold = (x: number, y: number): boolean => x !== y && x > 0 && y > 0 && [10, 100, 1000].some(k => x * k === y || y * k === x);

const WORKED_FACTS: [number, number][] = [[29, 4], [38, 5], [45, 7], [26, 3]];
const WORKED_MULTI: [number, number][] = [[744, 6], [2436, 4], [915, 3]];

export interface DivideOpts { skill?: 'divideFacts' | 'divideMulti'; title?: string; prompt?: string; visual?: string; chunks?: boolean; what?: string }

/** a ÷ d with two whole-number boxes: the quotient and the remainder. */
export function divideRiddle(a: number, d: number, o: DivideOpts = {}): Riddle {
  if (d < 2 || d > 9 || a < d) throw new Error(`divide ${a} by ${d}: the divisor is one digit (2–9) and the dividend at least that big`);
  const q = Math.floor(a / d), r = a % d;
  const skill = o.skill ?? (a >= 1000 || o.chunks ? 'divideMulti' : 'divideFacts');
  const multi = skill === 'divideMulti';
  const A = num(a);
  const greedy = greedyChunks(a, d);
  const hints: [string, string, string] = multi
    ? [
      `Take away big chunks of ${d} first: ${d} × 100 = ${num(d * 100)}, ${d} × 10 = ${d * 10}. How many hundreds of ${d}s fit in ${A}?`,
      `The biggest chunks are ${greedy.map(c => `${num(c.m)} × ${d}`).join(', then ')}. Add up how many ${d}s you took. Whatever is left (less than ${d}) is the remainder.`,
      (() => {
        const [wa, wd] = WORKED_MULTI.find(([x]) => x !== a)!;
        const g = greedyChunks(wa, wd), wq = Math.floor(wa / wd), wr = wa % wd;
        return `Worked example: ${num(wa)} ÷ ${wd}. ${g.map(c => `Take ${num(c.m)} × ${wd} = ${num(c.v)}, leaving ${num(c.left)}.`).join(' ')} ${g.map(c => num(c.m)).join(' + ')} = ${num(wq)}, so ${num(wa)} ÷ ${wd} = ${num(wq)} R ${wr}.${String(wq).slice(1, -1).includes('0') ? ' No tens fit, so the tens digit is 0.' : ''}`;
      })(),
    ]
    : [
      `Think of the ${d} times table. Which ${d} × ? gets close to ${A} without going over?`,
      `${d} × ${q} = ${num(d * q)} fits, but ${d} × ${q + 1} = ${num(d * (q + 1))} is too many. So each group gets ${q}. How many are left?`,
      (() => {
        const [wa, wd] = WORKED_FACTS.find(([x, y]) => x !== a || y !== d)!;
        const wq = Math.floor(wa / wd), wr = wa % wd;
        return `Worked example: ${wa} ÷ ${wd}. ${wd} × ${wq} = ${wd * wq} fits (${wd} × ${wq + 1} = ${wd * (wq + 1)} is too many), and ${wa} − ${wd * wq} = ${wr}. So ${wa} ÷ ${wd} = ${wq} R ${wr}. The remainder is always smaller than ${wd}.`;
      })(),
    ];
  return {
    kind: 'divide', skill, title: o.title ?? (multi ? 'The Long Share' : 'Fair Share'),
    prompt: o.prompt ?? `Share ${A} ${o.what ?? 'seeds'} into ${d} equal groups. How many go in each group, and how many are left over? (R means remainder.)`,
    expr: `${A} ÷ ${d} = %0 R %1`,
    blanks: [{ kind: 'whole' }, { kind: 'whole' }],
    parts: [],
    visual: o.visual ?? (multi ? chunkMenuHtml(d, a, a < 1000) : a <= 99 ? sacksHtml(a, d, o.what) : ''),
    answer: W(q),
    solution: [W(q), W(r)],
    hints,
    check([qv, rv]) {
      if (!qv || !rv) return miss('differentAmount', 'Fill in both boxes.');
      const x = qv.n, y = rv.n;
      if (x === q && y === r) return { ok: true, msg: `Yes! ${A} ÷ ${d} = ${num(q)} R ${r}: ${num(q)} in each group, ${r ? s(r, 'left over', 'left over') : 'nothing left over'}.` };
      if (x === 0 && y === d) return miss('divisorDividendSwap', `Careful: that's ${d} ÷ ${A}. We're sharing ${A} into ${d} groups.`);
      if (y >= d && x * d + y === a) return miss('remainderTooBig', `${y} left over is ${d} or more, so every group can get more! The remainder must be smaller than ${d}.`);
      if (y >= d) return miss('remainderTooBig', `A remainder is always smaller than ${d}. If ${y} were left, each group could take another.`);
      if (multi && droppedZeros(q).includes(x)) return miss('droppedZeroQuotient', `So close! Check the tens: when no chunk of ${d * 10} fits, the quotient needs a 0 there to hold the place.`);
      if (tenfold(x, q)) return miss('placeValueLost', `${num(x)} is off by a place. ${num(q)} × ${d} is about ${A}; does ${num(x)} × ${d}?`);
      if (x === r && y === q && q !== r) return miss('differentAmount', 'Those numbers swapped boxes! The first box is how many in each group; the second is what is left.');
      if (x === q) return miss(multi ? 'chunkSubtractError' : 'differentAmount', `Right: ${num(q)} in each group! Now the leftovers: ${A} − ${d} × ${num(q)}.`);
      if (x * d > a) return miss('differentAmount', `${d} × ${num(x)} = ${num(x * d)}, more than ${A}. Try a smaller number in each group.`);
      return miss('differentAmount', `Not quite. ${d} × ${num(x)} = ${num(x * d)}, and there's room for more. Find the biggest ${d} × ? that fits.`);
    },
  };
}

/** One Chunk Cleave step: take m groups of d away from h. `given` shows the chunk's size (one box). */
export function chunkStepRiddle(h: number, d: number, m: number, given = false): Riddle {
  const v = m * d, left = h - v;
  if (left < 0) throw new Error(`chunk ${m} × ${d} is more than ${h}`);
  const k = Number(String(m).replace(/0+$/, '')), zeros = String(m).length - String(k).length;
  const place = ['ones', 'tens', 'hundreds', 'thousands'][zeros]!;
  return {
    kind: 'chunk', skill: 'divideMulti', title: 'Chunk Cleave',
    prompt: given ? `Cleave away ${num(m)} groups of ${d} (that's ${num(v)}). How much grain is left?` : `Cleave away ${num(m)} groups of ${d}. How big is the chunk, and how much is left?`,
    expr: given ? `${num(h)} − ${num(v)} = %0` : `${num(m)} × ${d} = %0 · ${num(h)} − (${num(m)} × ${d}) = %1`,
    blanks: given ? [{ kind: 'whole' }] : [{ kind: 'whole' }, { kind: 'whole' }],
    parts: [], answer: W(left), solution: given ? [W(left)] : [W(v), W(left)],
    hints: [
      given ? `Subtract: ${num(h)} − ${num(v)}. Line up the places.` : `${num(m)} groups of ${d}: work out ${k} × ${d} = ${k * d} first, then it's ${place}${zeros ? `: add ${zeros === 1 ? 'one zero' : `${zeros} zeros`}` : ''}.`,
      `${num(m)} × ${d} = ${num(v)}. Now ${num(h)} − ${num(v)}.`,
      'Worked example: from 744, cleave 100 groups of 6. 100 × 6 = 600, and 744 − 600 = 144. One chunk gone; 144 still to share.',
    ],
    check(vals) {
      const cv = given ? v : vals[0]?.n, lv = given ? vals[0]?.n : vals[1]?.n;
      if (cv === undefined || lv === undefined) return miss('differentAmount', 'Fill in every box.');
      if (cv !== v) return tenfold(cv, v)
        ? miss('placeValueLost', `Check the place: ${k} × ${d} = ${k * d}, and these are ${place}, so ${num(m)} × ${d} = ${num(v)}.`)
        : miss('differentAmount', `${num(m)} × ${d} isn't ${num(cv)}. Start with ${k} × ${d}.`);
      if (lv !== left) return miss('chunkSubtractError', `The chunk is right! Now subtract carefully: ${num(h)} − ${num(v)}.`);
      return { ok: true, msg: `Cleave! ${num(h)} − ${num(v)} = ${num(left)}.` };
    },
  };
}

/* ------------------------------------------------------------------ */
/* what a remainder means (interpretRemainder)                          */
/* ------------------------------------------------------------------ */
export type RemCtx = 'up' | 'down' | 'share' | 'left';
interface Scene { ctx: RemCtx; story: (a: number, d: number) => string; question: string; unit: string; one: string; icon: 'boat' | 'bag' | 'pie' }
/** Context words a lesson can use: `remainder 31 by 4 boats`. */
export const SCENES: Record<string, Scene> = {
  boats: { ctx: 'up', story: (a, d) => `${a} travellers want to cross the mill pond. Each boat holds ${d}.`, question: 'How many boats do they need?', unit: 'boats', one: 'boat', icon: 'boat' },
  carts: { ctx: 'up', story: (a, d) => `${a} sacks of flour go to market. Each cart carries ${d} sacks.`, question: 'How many carts are needed to take every sack?', unit: 'carts', one: 'cart', icon: 'bag' },
  tables: { ctx: 'up', story: (a, d) => `${a} neighbours come to the harvest supper. Each table seats ${d}.`, question: 'How many tables are needed so everyone sits?', unit: 'tables', one: 'table', icon: 'boat' },
  trips: { ctx: 'up', story: (a, d) => `Tamm’s mule carries ${d} sacks each trip. There are ${a} sacks.`, question: 'How many trips does the mule make?', unit: 'trips', one: 'trip', icon: 'bag' },
  bags: { ctx: 'down', story: (a, d) => `${a} apples go into bags of ${d}.`, question: 'How many *full* bags can you fill?', unit: 'bags', one: 'bag', icon: 'bag' },
  baskets: { ctx: 'down', story: (a, d) => `${a} pears are packed ${d} to a basket for market.`, question: 'How many *full* baskets go to market?', unit: 'baskets', one: 'basket', icon: 'bag' },
  loaves: { ctx: 'down', story: (a, d) => `Bess has ${a} cups of flour. Each loaf needs ${d} cups.`, question: 'How many loaves can she bake?', unit: 'loaves', one: 'loaf', icon: 'pie' },
  teams: { ctx: 'down', story: (a, d) => `${a} kids play tug-of-war in teams of ${d}.`, question: 'How many *full* teams can they make?', unit: 'teams', one: 'team', icon: 'boat' },
  pies: { ctx: 'share', story: (a, d) => `${a} pies are shared equally by ${d} friends.`, question: 'How much pie does each friend get?', unit: 'pies', one: 'pie', icon: 'pie' },
  cakes: { ctx: 'share', story: (a, d) => `${a} oat cakes are shared equally by ${d} farmhands.`, question: 'How much cake does each farmhand get?', unit: 'cakes', one: 'cake', icon: 'pie' },
  left: { ctx: 'left', story: (a, d) => `${a} eggs go into cartons of ${d}.`, question: 'How many eggs are left over, not in a full carton?', unit: 'eggs', one: 'egg', icon: 'bag' },
};
export const SCENE_KEYS = Object.keys(SCENES);
const sceneOf = (ctx: RemCtx, rng: Rng): string => rng.pick(SCENE_KEYS.filter(k => SCENES[k]!.ctx === ctx));

interface Choice { text: string; value: number; tag: string | null; why: string }

export interface InterpretOpts { choices?: 2 | 3 | 4; title?: string; prompt?: string; multistep?: [number, number] }

/**
 * A context with the division already worked out (a ÷ d = q R r). The player
 * picks what the context needs: one more group, only full groups, a fraction
 * share, or the leftovers themselves.
 */
export function interpretRiddle(a: number, d: number, scene: string, o: InterpretOpts = {}): Riddle {
  const S = SCENES[scene];
  if (!S) throw new Error(`no remainder scene "${scene}" (try ${SCENE_KEYS.join(', ')})`);
  const q = Math.floor(a / d), r = a % d;
  if (r === 0) throw new Error(`${a} ÷ ${d} has no remainder to think about`);
  const n = o.choices ?? (S.ctx === 'share' ? 4 : 2);
  const mixed = `${q} [${r}/${d}]`;
  const unit = (k: number): string => (k === 1 ? S.one : S.unit);
  const right: Record<RemCtx, number> = { up: q + 1, down: q, share: q + r / d, left: r };
  const want = right[S.ctx];
  const opts: Choice[] = [];
  const add = (text: string, value: number, tag: string | null, why: string): void => { if (!opts.some(c => c.value === value)) opts.push({ text, value, tag: value === want ? null : tag, why }); };
  if (S.ctx === 'up') {
    add(`${q} ${unit(q)}`, q, 'wrongRemainderUse', `With ${q} ${unit(q)}, ${r} still ${r === 1 ? 'gets' : 'get'} left behind! The leftovers need one more ${S.one}.`);
    add(`${q + 1} ${unit(q + 1)}`, q + 1, 'wrongRemainderUse', '');
    if (n >= 3) add(`${mixed} ${S.unit}`, q + r / d, 'wrongRemainderUse', `You can’t use part of a ${S.one}. The ${r} left over still need a whole one.`);
  } else if (S.ctx === 'down') {
    add(`${q} ${unit(q)}`, q, 'wrongRemainderUse', '');
    add(`${q + 1} ${unit(q + 1)}`, q + 1, 'wrongRemainderUse', `The last ${S.one} would only have ${r}, so it isn’t full. Leftovers don’t make a full ${S.one}.`);
    if (n >= 3) add(`${mixed} ${S.unit}`, q + r / d, 'wrongRemainderUse', `The question wants *full* ${S.unit}, so the ${r} left over don’t count.`);
  } else if (S.ctx === 'share') {
    add(`${q} ${unit(q)}`, q, 'ignoredRemainder', `That leaves ${s(r, S.one, S.unit)} uneaten! Leftover ${S.unit} can be cut and shared too.`);
    if (n >= 4) add(`${q}.${r} ${S.unit}`, q + r / 10, 'remainderAsDecimal', `${q} R ${r} isn’t ${q}.${r}. The ${r} leftover ${S.unit} are shared ${d} ways: [${r}/${d}] each.`);
    add(`${mixed} ${S.unit}`, q + r / d, null, '');
    if (n >= 3) add(`${q + 1} ${unit(q + 1)}`, q + 1, 'wrongRemainderUse', `There isn’t enough for ${q + 1} each: ${d} × ${q + 1} = ${d * (q + 1)}, more than ${a}.`);
  } else {
    add(`${r} ${unit(r)}`, r, null, '');
    add(`${q} ${unit(q)}`, q, 'ignoredRemainder', `${q} is how many full cartons. The question asks what’s *left over*: the remainder.`);
    if (n >= 3) add(`${q + 1} ${unit(q + 1)}`, q + 1, 'wrongRemainderUse', 'That counts cartons, not leftover eggs.');
  }
  opts.sort((x, y) => x.value - y.value);
  const correct = opts.findIndex(c => c.value === want);
  const [m1, m2] = o.multistep ?? [0, 0];
  const work = o.multistep ? `${m1} × ${m2} = ${a} · ${a} ÷ ${d} = ${q} R ${r}` : `${a} ÷ ${d} = ${q} R ${r}`;
  const kidHint: Record<RemCtx, [string, string]> = {
    up: [`Think about the ${r} left over. Can they be left behind?`, `${q} ${unit(q)} take ${q * d}. The other ${r} still need a ${S.one}, so one more.`],
    down: [`Only *full* ${S.unit} count. What happens to the ${r} left over?`, `${q} full ${unit(q)} use ${q * d}. The ${r} left over can’t fill another ${S.one}.`],
    share: [`${S.unit[0]!.toUpperCase()}${S.unit.slice(1)} can be cut! The ${r} leftover ${unit(r)} can be shared too.`, `Each gets ${q} whole ${unit(q)}. Cut the ${r} leftover ${unit(r)} into ${d} pieces each: every friend gets [${r}/${d}] more.`],
    left: ['The question asks what’s left, not how many groups.', `${q} cartons hold ${q * d}. ${a} − ${q * d} = ${r}.`],
  };
  return {
    kind: 'interpret', skill: 'interpretRemainder', title: o.title ?? 'What’s Left Over?',
    prompt: o.prompt ?? `${S.story(a, d)} ${S.question}`,
    expr: work,
    blanks: [], choices: opts.map(c => c.text),
    parts: [], answer: W(correct),
    visual: q <= 12 ? groupsHtml(q, r, d, S.icon) : '',
    hints: [kidHint[S.ctx][0], kidHint[S.ctx][1],
      'Worked example: 22 ÷ 4 = 5 R 2. 22 kids, 4 to a canoe: *6* canoes, so nobody stays behind. 22 apples, 4 to a bag: *5* full bags. 22 pies for 4 friends: *5 [2/4]* pies each. Leftover apples: *2*.'],
    check([v]) {
      const i = v?.n ?? -1;
      if (i === correct) return { ok: true, msg: `Yes! ${work}, so the answer is *${opts[i]!.text}*.` };
      const c = opts[i];
      if (!c) return miss('differentAmount', 'Pick one of the answers.');
      return miss(c.tag ?? 'wrongRemainderUse', c.why || 'Not quite. Think about what the leftovers mean here.');
    },
  };
}

/* ------------------------------------------------------------------ */
/* factors, multiples and primes (factorPairs)                          */
/* ------------------------------------------------------------------ */
export function factorPairs(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]);
  return out;
}
export const isPrime = (n: number): boolean => n > 1 && factorPairs(n).length === 1;
export const pairKey = (a: number, b: number): string => `${Math.min(a, b)}x${Math.max(a, b)}`;
const smallFactor = (n: number): number => factorPairs(n).find(([a]) => a > 1)?.[0] ?? 1;

/** Why a pair that doesn't multiply to n is wrong, in SCOPE's words. */
function badPair(n: number, a: number, b: number): Feedback {
  const p = a * b;
  if (a === 0 || b === 0) return miss('differentAmount', 'Zero rows can’t hold any trees!');
  if (p % n === 0) return miss('factorMultipleSwap', `${a} × ${b} = ${p}, a *multiple* of ${n}. A factor pair multiplies to exactly ${n}.`);
  if (n % a === 0 && a > 1) return miss('missedPair', `${a} is a factor of ${n}! Find its partner: ${a} × ? = ${n}.`);
  if (n % b === 0 && b > 1) return miss('missedPair', `${b} is a factor of ${n}! Find its partner: ? × ${b} = ${n}.`);
  return miss('differentAmount', `${a} × ${b} = ${p}, not ${n}. Try another number of rows.`);
}

export interface PairOpts { found?: string[]; moreThanOneRow?: boolean; title?: string; prompt?: string; visual?: string; what?: string }

/** Name one factor pair: n = rows × per row. With moreThanOneRow, a composite needs a pair without 1 (a prime's only pair is 1 × n). */
export function pairRiddle(n: number, o: PairOpts = {}): Riddle {
  const pairs = factorPairs(n), prime = isPrime(n), found = o.found ?? [];
  const need = (a: number, b: number): boolean => !found.includes(pairKey(a, b)) && (!o.moreThanOneRow || prime || (a > 1 && b > 1));
  const sol = pairs.find(([a, b]) => need(a, b)) ?? pairs[pairs.length - 1]!;
  const f = smallFactor(n), what = o.what ?? 'trees';
  return {
    kind: 'factorPair', skill: 'factorPairs', title: o.title ?? 'Rows in the Orchard',
    prompt: o.prompt ?? `Plant ${n} ${what} in equal rows${o.moreThanOneRow ? ' (more than one row, if you can)' : ''}. How many rows, and how many in each row?`,
    expr: `${n} = %0 × %1`,
    blanks: [{ kind: 'whole' }, { kind: 'whole' }],
    parts: [], answer: W(sol[0]), solution: [W(sol[0]), W(sol[1])],
    visual: o.visual ?? (n <= 48 ? treesHtml(n) : ''),
    hints: prime
      ? ['Try 2 rows, 3 rows, 4 rows... Does anything share evenly?', `Nothing works but one long row! When a number only makes 1 row, it is *prime*: 1 × ${n}.`, 'Worked example: 7 trees. 2 rows? 1 left over. 3 rows? 1 left over. Only 1 row of 7 works, so 7 is prime.']
      : [`Try small numbers of rows: does ${n} share evenly into 2 rows? 3 rows?`, `${n} is in the ${f} times table: ${f} × ? = ${n}.`, 'Worked example: 12 trees make 1 row of 12, 2 rows of 6, or 3 rows of 4. So 12 = 1 × 12 = 2 × 6 = 3 × 4: three factor pairs.'],
    check([x, y]) {
      if (!x || !y) return miss('differentAmount', 'Fill in both boxes.');
      const a = x.n, b = y.n;
      if (a * b !== n) return badPair(n, a, b);
      if (found.includes(pairKey(a, b))) return miss('missedPair', `You already lined them up as ${Math.min(a, b)} × ${Math.max(a, b)}. Find a different pair!`, true);
      if (o.moreThanOneRow && !prime && (a === 1 || b === 1)) return miss(n % 2 ? 'oddMeansPrime' : 'missedPair', `One long row always works, but ${n} can do more. Find equal rows with more than one row!`, true);
      if (prime) return { ok: true, msg: `Only one row: 1 × ${n}. ${n} is *prime*!` };
      return { ok: true, msg: `Yes! ${a} rows of ${b} make ${n}.` };
    },
  };
}

/** How many factor pairs does n have? */
export function pairCountRiddle(n: number, o: { title?: string; prompt?: string } = {}): Riddle {
  const pairs = factorPairs(n), c = pairs.length, top = Math.floor(Math.sqrt(n));
  return {
    kind: 'pairCount', skill: 'factorPairs', title: o.title ?? 'Count the Rows',
    prompt: o.prompt ?? `How many different ways can ${n} trees stand in equal rows? Count each factor pair once (2 × 6 and 6 × 2 are the same pair).`,
    expr: `${n} has %0 factor pairs`,
    blanks: [{ kind: 'whole' }],
    parts: [], answer: W(c), solution: [W(c)],
    visual: n <= 48 ? treesHtml(n) : '',
    hints: [`Start with 1 × ${n}. Then try 2, 3, 4... and stop when the pairs start repeating.`, `Test every number from 1 to ${top}. Each one that divides ${n} evenly starts a pair.`, 'Worked example: 18 = 1 × 18 = 2 × 9 = 3 × 6. 4 and 5 don’t fit, and after that the pairs repeat. So 18 has 3 factor pairs.'],
    check([v]) {
      if (!v) return miss('differentAmount', 'Fill in the box.');
      if (v.n === c) return { ok: true, msg: `Yes! ${pairs.map(([a, b]) => `${a} × ${b}`).join(', ')}: ${s(c, 'pair')}.${c === 1 ? ` Just one, so ${n} is prime.` : ''}` };
      if (v.n < c) return miss('missedPair', `There are more! Test each number from 1 to ${top}.`);
      if (v.n === 2 * c || v.n === 2 * c - 1) return miss('differentAmount', `${pairs[pairs.length - 1]![0]} × ${pairs[pairs.length - 1]![1]} and ${pairs[pairs.length - 1]![1]} × ${pairs[pairs.length - 1]![0]} are the same pair. Count each pair once.`);
      return miss('differentAmount', `Not that many. List them: 1 × ${n}, then try 2, 3...`);
    },
  };
}

/** Every factor pair of n, one pair per row of boxes (any order). */
export function allPairsRiddle(n: number, o: { title?: string; prompt?: string } = {}): Riddle {
  const pairs = factorPairs(n), keys = pairs.map(([a, b]) => pairKey(a, b));
  const top = Math.floor(Math.sqrt(n));
  return {
    kind: 'allPairs', skill: 'factorPairs', title: o.title ?? 'Every Way to Plant',
    prompt: o.prompt ?? `List *all* the factor pairs of ${n}: every way to plant ${n} trees in equal rows.`,
    expr: pairs.map((_, i) => `%${2 * i} × %${2 * i + 1}`).join(' · '),
    blanks: pairs.flatMap(() => [{ kind: 'whole' as const }, { kind: 'whole' as const }]),
    parts: [], answer: W(pairs.length), solution: pairs.flatMap(([a, b]) => [W(a), W(b)]),
    visual: n <= 48 ? treesHtml(n) : '',
    hints: [`There ${pairs.length === 1 ? 'is 1 pair' : `are ${pairs.length} pairs`}, one per row of boxes. Start with 1 × ${n}.`, `Test 1 to ${top}: ${pairs.map(([a]) => a).join(', ')} divide ${n} evenly. Find each one’s partner.`, 'Worked example: 20 = 1 × 20 = 2 × 10 = 4 × 5. 3 doesn’t fit (20 ÷ 3 leaves 2), and after 4 the pairs repeat.'],
    check(vals) {
      if (vals.length < 2 * pairs.length || vals.some(v => !v)) return miss('differentAmount', 'Fill in every box.');
      const seen: string[] = [];
      for (let i = 0; i < pairs.length; i++) {
        const a = vals[2 * i]!.n, b = vals[2 * i + 1]!.n;
        if (a * b !== n) return badPair(n, a, b);
        const k = pairKey(a, b);
        if (seen.includes(k)) return miss('missedPair', `${Math.min(a, b)} × ${Math.max(a, b)} is there twice. One pair is missing!`);
        seen.push(k);
      }
      if (keys.every(k => seen.includes(k))) return { ok: true, msg: `All of them! ${pairs.map(([a, b]) => `${a} × ${b}`).join(', ')}.` };
      return miss('missedPair', 'A pair is missing. Test every number up to ' + top + '.');
    },
  };
}

/** Prime, composite, or neither? */
export function primeRiddle(n: number, o: { title?: string; prompt?: string } = {}): Riddle {
  const prime = isPrime(n), want = n === 1 ? 2 : prime ? 0 : 1, f = smallFactor(n);
  return {
    kind: 'primeOrComposite', skill: 'factorPairs', title: o.title ?? 'Prime or Composite?',
    prompt: o.prompt ?? `Is ${n} prime, composite, or neither?`,
    expr: '', blanks: [], parts: [], answer: W(want),
    choices: ['*Prime*: only one factor pair', '*Composite*: more than one factor pair', '*Neither*'],
    visual: n <= 48 ? treesHtml(n) : '',
    hints: [`Can ${n} make equal rows other than one long row? Try 2, 3, 5...`,
      n === 1 ? '1 has only one factor: itself. A prime needs exactly two factors, 1 and the number.' : prime ? `Try every number from 2 to ${Math.floor(Math.sqrt(n))}: none divides ${n} evenly.` : `${n} is in the ${f} times table: ${f} × ${n / f} = ${n}.`,
      'Worked example: 15 is odd, but 3 × 5 = 15, so it is composite. 13 only makes 1 × 13, so it is prime. 2 is prime too (1 × 2). And 1 is neither.'],
    check([v]) {
      const i = v?.n ?? -1;
      if (i === want) return { ok: true, msg: n === 1 ? 'Yes! 1 is neither prime nor composite.' : prime ? `Yes! ${n} only makes 1 × ${n}, so it is prime.` : `Yes! ${f} × ${n / f} = ${n}, so ${n} is composite.` };
      if (n === 1) return miss(i === 0 ? 'oneIsPrime' : 'differentAmount', '1 isn’t prime: a prime has exactly two factors, 1 and itself. 1 has just one. It is neither.');
      if (prime) return miss(n === 2 ? 'twoNotPrime' : 'differentAmount', n === 2 ? '2 is even, but its only pair is 1 × 2. That makes it prime: the only even prime!' : `Try to find a pair for ${n} other than 1 × ${n}. Can you?`);
      if (i === 0) return miss(n % 2 ? 'oddMeansPrime' : 'missedPair', `${n} ${n % 2 ? 'is odd, but odd doesn’t mean prime: ' : 'has another pair: '}${f} × ${n / f} = ${n}.`);
      return miss('differentAmount', `${n} has more than one factor pair, like ${f} × ${n / f}.`);
    },
  };
}

/** Is d a factor of n? (tier 3: "Is 7 a factor of 91?") */
export function isFactorRiddle(d: number, n: number, o: { title?: string; prompt?: string } = {}): Riddle {
  const yes = n % d === 0, q = Math.floor(n / d), r = n % d;
  return {
    kind: 'isFactor', skill: 'factorPairs', title: o.title ?? 'Factor or Not?',
    prompt: o.prompt ?? `Is ${d} a factor of ${n}?`,
    expr: '', blanks: [], parts: [], answer: W(yes ? 0 : 1), choices: [`Yes: ${d} × something = ${n}`, `No: ${n} ÷ ${d} leaves a remainder`],
    hints: [`${d} is a factor of ${n} if ${n} ÷ ${d} has no remainder.`, `${d} × ${q} = ${d * q}${r ? `, and ${n} − ${d * q} = ${r} left over.` : `. Exactly ${n}!`}`, 'Worked example: is 6 a factor of 42? 6 × 7 = 42, nothing left, so yes: 6 × 7 is a factor pair of 42. Is 4 a factor of 42? 4 × 10 = 40, 2 left over, so no.'],
    check([v]) {
      const i = v?.n ?? -1;
      if (i === (yes ? 0 : 1)) return { ok: true, msg: yes ? `Yes! ${d} × ${q} = ${n}.` : `Right! ${n} ÷ ${d} = ${q} R ${r}, so ${d} isn’t a factor.` };
      if (yes) return miss('missedPair', `Look again: ${d} × ${q} = ${n} exactly. That's a factor pair!`);
      return miss(d > n ? 'factorMultipleSwap' : 'differentAmount', `${d} × ${q} = ${d * q} and ${d} × ${q + 1} = ${d * (q + 1)}. ${n} is in between, so there's a remainder.`);
    },
  };
}

/** Is n a multiple of d? (the crates check: do n apples pack evenly into crates of d?) */
export function multipleRiddle(n: number, d: number, o: { title?: string; prompt?: string } = {}): Riddle {
  const yes = n % d === 0;
  const rule: Record<number, string> = { 2: 'Multiples of 2 end in 0, 2, 4, 6 or 8.', 5: 'Multiples of 5 end in 0 or 5.', 10: 'Multiples of 10 end in 0.' };
  return {
    kind: 'multipleOf', skill: 'factorPairs', title: o.title ?? 'Packs Evenly?',
    prompt: o.prompt ?? `Do ${n} apples pack evenly into crates of ${d}? (Is ${n} a multiple of ${d}?)`,
    expr: '', blanks: [], parts: [], answer: W(yes ? 0 : 1), choices: [`Yes, ${n} is a multiple of ${d}`, `No, some are left over`],
    hints: [rule[d] ?? `Skip-count by ${d}: do you land on ${n}?`, `${n} ÷ ${d} = ${Math.floor(n / d)} R ${n % d}.`, 'Worked example: 35 crates of 5? 35 ends in 5, and 5 × 7 = 35, so yes. 35 crates of 2? 35 is odd: 1 is left over, so no.'],
    check([v]) {
      const i = v?.n ?? -1;
      if (i === (yes ? 0 : 1)) return { ok: true, msg: yes ? `Yes! ${d} × ${n / d} = ${n}.` : `Right: ${n} ÷ ${d} leaves ${n % d}.` };
      return yes ? miss('missedPair', `${d} × ${n / d} = ${n}, so it packs evenly.`) : miss('differentAmount', `${n} ÷ ${d} = ${Math.floor(n / d)} R ${n % d}: ${n % d} left over.`);
    },
  };
}

/* ------------------------------------------------------------------ */
/* generators (tiers from SCOPE §3.3)                                   */
/* ------------------------------------------------------------------ */

/** divideFacts. 1: 2-digit exact · 2: 2-digit with a remainder · 3: 3-digit using multiples of 10 (156 ÷ 6). */
export function genDivideFacts(tier: Tier, rng: Rng): { a: number; d: number } {
  const d = rng.int(2, 9);
  if (tier === 3) {
    const r = rng.int(0, d - 1), lo = Math.max(11, Math.ceil((100 - r) / d)), hi = Math.min(99, Math.floor((999 - r) / d));
    return { a: rng.int(lo, hi) * d + r, d };
  }
  const lo = Math.max(2, Math.ceil(10 / d)), r = tier === 1 ? 0 : rng.int(1, d - 1);
  const q = rng.int(lo, Math.min(9, Math.floor((99 - r) / d)));
  return { a: q * d + r, d };
}

/** divideMulti. 1: 3-digit · 2: 4-digit · 3: the quotient has an inside zero (3,624 ÷ 6 = 604). */
export function genDivideMulti(tier: Tier, rng: Rng): { a: number; d: number } {
  for (;;) {
    const d = rng.int(tier === 1 ? 3 : 2, 9), r = rng.int(0, d - 1);
    let q: number;
    if (tier === 1) q = rng.int(Math.max(20, Math.ceil((100 - r) / d)), Math.floor((999 - r) / d));
    else if (tier === 2) q = rng.int(Math.ceil((1000 - r) / d), Math.floor((9999 - r) / d));
    else q = rng.pick([rng.int(1, 9) * 100 + rng.int(1, 9), rng.int(1, 9) * 1000 + rng.int(1, 9) * 100 + rng.int(1, 9), rng.int(1, 9) * 1000 + rng.int(1, 9) * 10 + rng.int(1, 9)]);
    const a = q * d + r;
    if ((tier === 1 && a >= 100 && a <= 999) || (tier > 1 && a >= 1000 && a <= 9999)) return { a, d };
  }
}

/** A dividend with a remainder: a = q·d + r, r > 0. */
function withRemainder(rng: Rng, qLo: number, qHi: number): { a: number; d: number } {
  const d = rng.int(3, 8), q = rng.int(qLo, qHi), r = rng.int(1, d - 1);
  return { a: q * d + r, d };
}

/** interpretRemainder. 1: round up or not (two choices) · 2: three choices, with a fraction · 3: multistep. */
export function genInterpret(tier: Tier, rng: Rng): Riddle {
  if (tier === 3) {
    const groups = rng.int(2, 4), each = rng.int(8, 16), a = groups * each, d = rng.pick([3, 4, 5, 6, 7].filter(x => a % x !== 0));
    const scene = rng.pick(['boats', 'tables', 'bags', 'teams']), S = SCENES[scene]!;
    const lead = S.ctx === 'up' ? `${groups} wagons each bring ${each} travellers.` : `${groups} crates each hold ${each} ${scene === 'bags' ? 'apples' : 'kids'}.`;
    const prompt = scene === 'boats' ? `${lead} Each boat holds ${d}. ${S.question}` : scene === 'tables' ? `${groups} families of ${each} come to supper. Each table seats ${d}. ${S.question}`
      : scene === 'bags' ? `${groups} trees each drop ${each} apples. They go into bags of ${d}. ${S.question}` : `${groups} classes of ${each} kids play tug-of-war in teams of ${d}. ${S.question}`;
    return interpretRiddle(a, d, scene, { choices: 3, multistep: [groups, each], prompt });
  }
  const ctx: RemCtx = tier === 1 ? rng.pick(['up', 'down'] as const) : rng.pick(['up', 'down', 'share'] as const);
  const { a, d } = withRemainder(rng, 2, 9);
  return interpretRiddle(a, d, sceneOf(ctx, rng), { choices: tier === 1 ? 2 : 3 });
}

/** A whole-number context answer for battles: exactly `target` when solved (round up or full groups). */
export function interpretForAnswer(target: number, tier: Tier, rng: Rng): Riddle {
  const up = target >= 3 && rng.next() < 0.5;
  const q = up ? target - 1 : target, d = rng.int(3, 7), r = rng.int(1, d - 1);
  const scene = sceneOf(up ? 'up' : 'down', rng);
  return interpretRiddle(q * d + r, d, scene, { choices: tier === 1 ? 2 : 3 });
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const ODD_COMPOSITES = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 75, 77, 81, 85, 87, 91, 93, 95, 99];
/** A prime for a Prime Wisp, or an odd composite for a Composite Mimic, within the tier's range. */
export function wispNumber(tier: Tier, rng: Rng, mimic: boolean): number {
  const max = tier === 1 ? 36 : 100;
  return rng.pick((mimic ? ODD_COMPOSITES : PRIMES).filter(n => n <= max && n > 3));
}
/** A composite with 3 or 4 factor pairs (so "all pairs" fits on screen). */
export function richComposite(max: number, rng: Rng, maxPairs = 4): number {
  const ok: number[] = [];
  for (let n = 12; n <= max; n++) { const c = factorPairs(n).length; if (c >= 3 && c <= maxPairs) ok.push(n); }
  return rng.pick(ok);
}

/** factorPairs. 1: n ≤ 36 · 2: n ≤ 100 · 3: "Is 7 a factor of 91?", prime or composite. */
export function genFactorRiddle(tier: Tier, rng: Rng): Riddle {
  if (tier === 3) {
    if (rng.next() < 0.5) {
      const d = rng.int(3, 9), n = rng.next() < 0.5 ? d * rng.int(4, Math.floor(100 / d)) : rng.int(20, 99);
      return isFactorRiddle(d, n);
    }
    return primeRiddle(rng.next() < 0.5 ? rng.pick(PRIMES.filter(p => p > 10)) : rng.pick(ODD_COMPOSITES));
  }
  const max = tier === 1 ? 36 : 100;
  const roll = rng.next();
  if (roll < 0.45) { let n = 12; do n = rng.int(6, max); while (isPrime(n)); return pairRiddle(n, { moreThanOneRow: true }); }
  if (roll < 0.75) return pairCountRiddle(rng.next() < 0.25 ? rng.pick(PRIMES.filter(p => p <= max)) : richComposite(max, rng, 5));
  return allPairsRiddle(richComposite(max, rng));
}

/* ------------------------------------------------------------------ */
/* lesson formats, practice and speakers                               */
/* ------------------------------------------------------------------ */
defineSpeakers({
  'Old Tamm': 'ch4-tamm', Tamm: 'ch4-tamm', Pip: 'ch4-pip', Poppy: 'ch4-poppy', Hazel: 'ch4-hazel', Bess: 'ch4-bess',
  'Thresher Rat King': 'ch4-king', 'Rat King': 'ch4-king', 'Miller’s Scales': 'ch4-scales', "Miller's Scales": 'ch4-scales',
});

const oneDigit = (d: number, src: string): string | null => (d >= 2 && d <= 9 ? null : `the divisor in "${src}" should be one digit, 2 to 9`);

defineRiddleSpec({
  example: 'divide 47 by 6', test: /^divide (\d+) by (\d+)( in chunks)?$/,
  parse(m, src) {
    const a = Number(m[1]), d = Number(m[2]), chunks = !!m[3];
    const bad = oneDigit(d, src) ?? (a < d || a > 9999 ? `${a} should be between ${d} and 9,999` : null);
    if (bad) return bad;
    return { kind: 'divide', data: { a, d, chunks }, make: () => divideRiddle(a, d, { chunks }) };
  },
});
defineRiddleSpec({
  example: 'chunk 744 by 6 take 100', test: /^chunk (\d+) by (\d+) take (\d+)( given)?$/,
  parse(m, src) {
    const h = Number(m[1]), d = Number(m[2]), take = Number(m[3]), given = !!m[4];
    const bad = oneDigit(d, src);
    if (bad) return bad;
    if (!/^[1-9]0*$/.test(m[3]!)) return `take one digit and zeros (like 100, 20 or 4), not ${take}`;
    if (take * d > h) return `${take} × ${d} = ${take * d} is more than ${h}`;
    return { kind: 'chunk', data: { h, d, take, given }, make: () => chunkStepRiddle(h, d, take, given) };
  },
});
defineRiddleSpec({
  example: 'remainder 31 by 4 boats', test: /^remainder (\d+) by (\d+) ([a-z]+)( three)?$/,
  parse(m, src) {
    const a = Number(m[1]), d = Number(m[2]), scene = m[3]!, three = !!m[4];
    const bad = oneDigit(d, src);
    if (bad) return bad;
    if (!SCENES[scene]) return `don't know the remainder story "${scene}" (try ${SCENE_KEYS.join(', ')})`;
    if (a % d === 0) return `${a} ÷ ${d} has no remainder, so there's nothing to decide`;
    return { kind: 'interpret', data: { a, d, scene }, make: () => interpretRiddle(a, d, scene, three ? { choices: 3 } : {}) };
  },
});
defineRiddleSpec({
  example: 'factors 36', test: /^factors (\d+)$/,
  parse(m) {
    const n = Number(m[1]);
    if (n < 2 || n > 100) return 'factors works for numbers from 2 to 100';
    if (factorPairs(n).length > 5) return `${n} has more than 5 factor pairs; pick a number with fewer`;
    return { kind: 'allPairs', data: { n }, make: () => allPairsRiddle(n) };
  },
});
defineRiddleSpec({
  example: 'pair 24', test: /^pair (\d+)$/,
  parse(m) { const n = Number(m[1]); return n < 2 || n > 100 ? 'pair works for numbers from 2 to 100' : { kind: 'factorPair', data: { n }, make: () => pairRiddle(n, { moreThanOneRow: true }) }; },
});
defineRiddleSpec({
  example: 'count pairs 36', test: /^count pairs (\d+)$/,
  parse(m) { const n = Number(m[1]); return n < 2 || n > 100 ? 'count pairs works for numbers from 2 to 100' : { kind: 'pairCount', data: { n }, make: () => pairCountRiddle(n) }; },
});
defineRiddleSpec({
  example: 'prime 29', test: /^prime (\d+)$/,
  parse(m) { const n = Number(m[1]); return n < 1 || n > 100 ? 'prime works for numbers from 1 to 100' : { kind: 'primeOrComposite', data: { n }, make: () => primeRiddle(n) }; },
});
defineRiddleSpec({
  example: 'factor 7 of 91', test: /^factor (\d+) of (\d+)$/,
  parse(m) { const d = Number(m[1]), n = Number(m[2]); return d < 2 || d > 9 || n > 100 ? 'factor checks a one-digit number against a number up to 100' : { kind: 'isFactor', data: { d, n }, make: () => isFactorRiddle(d, n) }; },
});
defineRiddleSpec({
  example: 'multiple 45 of 5', test: /^multiple (\d+) of (\d+)$/,
  parse(m) { const n = Number(m[1]), d = Number(m[2]); return d < 2 || d > 10 || n > 100 ? 'multiple checks a number up to 100 against 2 to 10' : { kind: 'multipleOf', data: { n, d }, make: () => multipleRiddle(n, d) }; },
});

definePractice('divideFacts', (tier, rng) => { const { a, d } = genDivideFacts(tier, rng); return divideRiddle(a, d, { skill: 'divideFacts' }); });
definePractice('interpretRemainder', (tier, rng) => genInterpret(tier, rng));
definePractice('divideMulti', (tier, rng) => { const { a, d } = genDivideMulti(tier, rng); return divideRiddle(a, d, { skill: 'divideMulti', chunks: true }); });
definePractice('factorPairs', (tier, rng) => genFactorRiddle(tier, rng));
