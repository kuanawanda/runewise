/**
 * Grade 9 algebra: solving linear equations by doing the same thing to both
 * sides (CCSS HSA-REI.A.1, A-REI.B.3). Equations are exact integer data; moves
 * are applied symbolically, so every step can be checked in code.
 *
 * Tiers
 *   1  two-step         3x + 5 = 20         the game applies each move for you
 *   2  x on both sides  5x - 4 = 2x + 11    you write the equation after each move
 *   3  distribute first 3(x + 2) = x + 14   you write each step
 */
import type { Rng } from '../rng';
import type { Tier } from '../skills';

/** a·x + b */
export interface Lin { a: number; b: number }
export interface Equation {
  L: Lin;
  R: Lin;
  /** When set, the left side is shown as k(x + c) and must be distributed (or divided by k) first. */
  group?: { k: number; c: number };
}

export type Move =
  | { op: 'add'; k: number } // add (or, if negative, subtract) a number on both sides
  | { op: 'addX'; k: number } // add (or subtract) k·x on both sides
  | { op: 'div'; k: number } // divide both sides by k
  | { op: 'distribute' };

export type AlgebraMistake =
  | 'oneSideOnly' // did the move to one side only
  | 'signError' // moved a term across and kept its sign
  | 'partialDivide' // divided the x-term but not the number
  | 'partialDistribute' // k(x + c) → kx + c
  | 'unhelpfulMove' // balanced, but cancels nothing
  | 'wouldMakeFractions' // dividing before clearing the constant
  | 'unreadable'
  | 'wrongEquation';

/* ---------- formatting and parsing ---------- */
export function fmtLin(e: Lin): string {
  if (e.a === 0) return String(e.b);
  const x = e.a === 1 ? 'x' : e.a === -1 ? '−x' : `${e.a < 0 ? '−' : ''}${Math.abs(e.a)}x`;
  if (e.b === 0) return x;
  return `${x} ${e.b < 0 ? '−' : '+'} ${Math.abs(e.b)}`;
}
export function fmtEq(q: Equation): string {
  const left = q.group ? `${q.group.k}(x ${q.group.c < 0 ? '−' : '+'} ${Math.abs(q.group.c)})` : fmtLin(q.L);
  return `${left} = ${fmtLin(q.R)}`;
}
export function fmtMove(m: Move): string {
  switch (m.op) {
    case 'add': return m.k >= 0 ? `Add ${m.k} to both sides` : `Subtract ${-m.k} from both sides`;
    case 'addX': return m.k >= 0 ? `Add ${m.k === 1 ? '' : m.k}x to both sides` : `Subtract ${m.k === -1 ? '' : -m.k}x from both sides`;
    case 'div': return `Divide both sides by ${m.k}`;
    case 'distribute': return 'Distribute';
  }
}

/** Reads things like "3x + 5", "-x", "x-4", "12", "2x+-3". Returns null if it can't. */
export function parseLin(text: string): Lin | null {
  const s = text.replace(/[\s]/g, '').replace(/[−–]/g, '-').toLowerCase();
  if (!s || !/^[-+0-9x]+$/.test(s)) return null;
  const terms = s.replace(/([^-+])([-+])/g, '$1|$2').split('|');
  let a = 0, b = 0;
  for (let t of terms) {
    t = t.replace(/^\+-/, '-').replace(/^-\+/, '-').replace(/^\+/, '');
    if (!t || t === '-') return null;
    if (t.endsWith('x')) {
      const c = t.slice(0, -1);
      if (c.includes('x')) return null;
      const n = c === '' ? 1 : c === '-' ? -1 : Number(c);
      if (!Number.isInteger(n)) return null;
      a += n;
    } else {
      const n = Number(t);
      if (!Number.isInteger(n)) return null;
      b += n;
    }
  }
  return { a, b };
}

/** Accepts "left = right". */
export function parseEq(text: string): { L: Lin; R: Lin } | null {
  const parts = text.split('=');
  if (parts.length !== 2) return null;
  const L = parseLin(parts[0]!), R = parseLin(parts[1]!);
  return L && R ? { L, R } : null;
}

/* ---------- moves ---------- */
const addC = (e: Lin, k: number): Lin => ({ a: e.a, b: e.b + k });
const addXc = (e: Lin, k: number): Lin => ({ a: e.a + k, b: e.b });
const sameLin = (p: Lin, q: Lin): boolean => p.a === q.a && p.b === q.b;
export const sameEq = (p: { L: Lin; R: Lin }, q: { L: Lin; R: Lin }): boolean =>
  (sameLin(p.L, q.L) && sameLin(p.R, q.R)) || (sameLin(p.L, q.R) && sameLin(p.R, q.L));

export type MoveResult = { ok: true; eq: Equation } | { ok: false; mistake: AlgebraMistake; msg: string };

export function applyMove(q: Equation, m: Move): MoveResult {
  if (q.group && m.op !== 'distribute' && !(m.op === 'div' && m.k === q.group.k && q.R.a % m.k === 0 && q.R.b % m.k === 0)) {
    return { ok: false, mistake: 'unhelpfulMove', msg: `The x is locked inside ${q.group.k}( ). Distribute first to open it up.` };
  }
  switch (m.op) {
    case 'distribute': {
      if (!q.group) return { ok: false, mistake: 'unhelpfulMove', msg: 'There are no parentheses to distribute.' };
      return { ok: true, eq: { L: q.L, R: q.R } };
    }
    case 'add': {
      if (m.k === 0) return { ok: false, mistake: 'unhelpfulMove', msg: 'Adding 0 keeps it balanced, but nothing changes.' };
      const eq = { L: addC(q.L, m.k), R: addC(q.R, m.k) };
      if (eq.L.b !== 0 && eq.R.b !== 0) return { ok: false, mistake: 'unhelpfulMove', msg: 'That keeps it balanced, but it doesn’t cancel any number. Which number do you want to get rid of?' };
      return { ok: true, eq };
    }
    case 'addX': {
      if (m.k === 0) return { ok: false, mistake: 'unhelpfulMove', msg: 'Adding 0x changes nothing.' };
      const eq = { L: addXc(q.L, m.k), R: addXc(q.R, m.k) };
      if (eq.L.a !== 0 && eq.R.a !== 0) return { ok: false, mistake: 'unhelpfulMove', msg: 'Still x on both sides. Pick the x-term you want to cancel.' };
      return { ok: true, eq };
    }
    case 'div': {
      if (q.group && m.k === q.group.k) return { ok: true, eq: { L: { a: 1, b: q.group.c }, R: { a: q.R.a / m.k, b: q.R.b / m.k } } };
      if (m.k === 0) return { ok: false, mistake: 'unhelpfulMove', msg: 'Dividing by 0 breaks the scales! Nothing can be divided by zero.' };
      if (m.k === 1) return { ok: false, mistake: 'unhelpfulMove', msg: 'Dividing by 1 changes nothing.' };
      const all = [q.L.a, q.L.b, q.R.a, q.R.b];
      if (all.some(v => v % m.k !== 0)) {
        const hasConst = (q.L.a !== 0 && q.L.b !== 0) || (q.R.a !== 0 && q.R.b !== 0);
        return {
          ok: false, mistake: 'wouldMakeFractions',
          msg: hasConst
            ? 'That’s allowed, but every term gets divided, so the numbers turn into fractions. Clear the + or − number first.'
            : `Not every number divides evenly by ${m.k}. Which number is multiplying x?`,
        };
      }
      return { ok: true, eq: { L: { a: q.L.a / m.k, b: q.L.b / m.k }, R: { a: q.R.a / m.k, b: q.R.b / m.k } } };
    }
  }
}

/** x alone on one side, a number on the other. Returns the solution or null. */
export function solved(q: Equation): number | null {
  if (q.group) return null;
  if (q.L.a === 1 && q.L.b === 0 && q.R.a === 0) return q.R.b;
  if (q.R.a === 1 && q.R.b === 0 && q.L.a === 0) return q.L.b;
  return null;
}

/**
 * Checks what the player wrote after a move. Compares against the right result
 * and against the results of common mistakes, so we can say *which* mistake.
 */
export function checkWritten(before: Equation, m: Move, typed: string): { ok: true } | { ok: false; mistake: AlgebraMistake; msg: string } {
  const right = applyMove(before, m);
  if (!right.ok) return right;
  const got = parseEq(typed);
  if (!got) return { ok: false, mistake: 'unreadable', msg: 'I couldn’t read that. Write it like 3x + 5 = 20.' };
  if (sameEq(got, right.eq)) return { ok: true };

  const L = before.L, R = before.R;
  const wrongs: [AlgebraMistake, { L: Lin; R: Lin }, string][] = [];
  if (m.op === 'add') {
    wrongs.push(['oneSideOnly', { L: addC(L, m.k), R }, 'You changed one side only. Whatever you do to one side, do to the other.']);
    wrongs.push(['oneSideOnly', { L, R: addC(R, m.k) }, 'You changed one side only. Whatever you do to one side, do to the other.']);
    wrongs.push(['signError', { L: addC(L, m.k), R: addC(R, -m.k) }, `Check the sign on the other side: you ${m.k > 0 ? 'add' : 'subtract'} ${Math.abs(m.k)} there too.`]);
    wrongs.push(['signError', { L: addC(L, -m.k), R: addC(R, m.k) }, `Check the sign on the other side: you ${m.k > 0 ? 'add' : 'subtract'} ${Math.abs(m.k)} there too.`]);
  } else if (m.op === 'addX') {
    wrongs.push(['oneSideOnly', { L: addXc(L, m.k), R }, 'You changed one side only. The x-term has to go on both sides.']);
    wrongs.push(['oneSideOnly', { L, R: addXc(R, m.k) }, 'You changed one side only. The x-term has to go on both sides.']);
    wrongs.push(['signError', { L: addXc(L, m.k), R: addXc(R, -m.k) }, 'Check the sign of the x-term on the other side.']);
    wrongs.push(['signError', { L: addXc(L, -m.k), R: addXc(R, m.k) }, 'Check the sign of the x-term on the other side.']);
  } else if (m.op === 'div') {
    const d = (e: Lin): Lin => ({ a: e.a / m.k, b: e.b });
    const d2 = (e: Lin): Lin => ({ a: e.a, b: e.b / m.k });
    wrongs.push(['partialDivide', { L: d(L), R: d(R) }, 'Divide *every* term, the numbers too, not just the x-term.']);
    wrongs.push(['partialDivide', { L: d(L), R: right.eq.R }, 'Divide *every* term on the left, the number too.']);
    wrongs.push(['partialDivide', { L: d2(L), R: right.eq.R }, 'Divide the x-term too.']);
    wrongs.push(['oneSideOnly', { L: right.eq.L, R }, 'You divided one side only. Divide both sides.']);
  } else if (m.op === 'distribute' && before.group) {
    const { k, c } = before.group;
    wrongs.push(['partialDistribute', { L: { a: k, b: c }, R }, `Multiply *both* terms inside the parentheses by ${k}: ${k}·x and ${k}·${c}.`]);
  }
  for (const [mistake, eq, msg] of wrongs) if (sameEq(got, eq)) return { ok: false, mistake, msg };
  return { ok: false, mistake: 'wrongEquation', msg: 'That isn’t balanced with the step you chose. Apply the move to each term.' };
}

/* ---------- generators ---------- */
const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = rng.int(lo, hi); if (v !== 0) return v; } };

export function genEquation(tier: Tier, rng: Rng): { eq: Equation; x: number } {
  const x = nz(rng, -6, 12);
  if (tier === 1) {
    const a = rng.int(2, 9), b = nz(rng, -15, 15);
    return { eq: { L: { a, b }, R: { a: 0, b: a * x + b } }, x };
  }
  if (tier === 2) {
    const d = rng.int(1, 5), diff = rng.int(2, 6), a = d + diff, b = nz(rng, -12, 12);
    const e = diff * x + b;
    if (e === 0) return genEquation(tier, rng);
    return { eq: { L: { a, b }, R: { a: d, b: e } }, x };
  }
  const k = rng.int(2, 5), c = nz(rng, -6, 6), d = rng.int(1, k - 1);
  const e = (k - d) * x + k * c;
  if (e === 0) return genEquation(tier, rng);
  return { eq: { L: { a: k, b: k * c }, R: { a: d, b: e }, group: { k, c } }, x };
}

/** Number of moves an expert would use. */
export function idealMoves(q: Equation): number {
  let n = q.group ? 1 : 0;
  const L = q.L, R = q.R;
  if (R.a !== 0 && L.a !== 0) n++;
  if (L.b !== 0 || R.b !== 0) n++;
  if (Math.abs(L.a - R.a) !== 1) n++;
  return n;
}
