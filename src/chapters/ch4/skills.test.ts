import { describe, expect, it } from 'vitest';
import { F, type Frac } from '../../learning/fraction';
import { makeRng } from '../../learning/rng';
import type { Riddle } from '../../learning/riddles';
import type { Tier } from '../../learning/skills';
import { lessonList, parseSpec, practiceFor } from '../../content/lessons';
import {
  CH4_MISTAKES, SCENE_KEYS, allPairsRiddle, chunkStepRiddle, divideRiddle, factorPairs, genDivideFacts, genDivideMulti, genFactorRiddle,
  genInterpret, greedyChunks, interpretForAnswer, interpretRiddle, isFactorRiddle, isPrime, multipleRiddle, pairCountRiddle, pairRiddle,
  primeRiddle, richComposite, wispNumber,
} from './skills';

const TIERS: Tier[] = [1, 2, 3];
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 3);
const W = (...ns: number[]): Frac[] => ns.map(n => F(n, 1));
/** The values a riddle wants: its solution for boxes, or the right choice's index. */
const right = (q: Riddle): Frac[] => q.solution ?? [q.answer];
const mistakeOf = (q: Riddle, vals: Frac[]): string | undefined => { const r = q.check(vals); return r.ok ? undefined : r.mistake; };
const choose = (q: Riddle, text: RegExp): Frac[] => { const i = q.choices!.findIndex(c => text.test(c)); expect(i, `no choice like ${text}`).toBeGreaterThanOrEqual(0); return W(i); };

describe('ch4 generators', () => {
  it('every practice riddle accepts its own answer, at every tier', () => {
    for (const skill of ['divideFacts', 'interpretRemainder', 'divideMulti', 'factorPairs'] as const)
      for (const tier of TIERS)
        for (const seed of SEEDS) {
          const q = practiceFor(skill, tier, makeRng(seed));
          expect(q.skill).toBe(skill);
          expect(q.check(right(q)).ok, `${skill} t${tier} ${q.expr} ${q.prompt}`).toBe(true);
          expect(q.hints).toHaveLength(3);
          expect(q.hints[2]).toMatch(/^Worked example/);
          if (q.choices) expect(q.blanks).toHaveLength(0);
          else expect(q.solution?.length ?? 1).toBe(q.blanks.length);
        }
  });

  it('divideFacts follows the SCOPE tiers', () => {
    for (const seed of SEEDS) {
      const t1 = genDivideFacts(1, makeRng(seed)), t2 = genDivideFacts(2, makeRng(seed)), t3 = genDivideFacts(3, makeRng(seed));
      expect(t1.a).toBeGreaterThanOrEqual(10); expect(t1.a).toBeLessThanOrEqual(99); expect(t1.a % t1.d).toBe(0);
      expect(t2.a).toBeGreaterThanOrEqual(10); expect(t2.a).toBeLessThanOrEqual(99); expect(t2.a % t2.d).toBeGreaterThan(0);
      expect(t3.a).toBeGreaterThanOrEqual(100); expect(t3.a).toBeLessThanOrEqual(999);
      for (const { d } of [t1, t2, t3]) { expect(d).toBeGreaterThanOrEqual(2); expect(d).toBeLessThanOrEqual(9); }
    }
  });

  it('divideMulti: 3-digit, 4-digit, then quotients with an inside zero', () => {
    for (const seed of SEEDS) {
      const t1 = genDivideMulti(1, makeRng(seed)), t2 = genDivideMulti(2, makeRng(seed)), t3 = genDivideMulti(3, makeRng(seed));
      expect(String(t1.a)).toHaveLength(3);
      expect(String(t2.a)).toHaveLength(4);
      expect(String(t3.a)).toHaveLength(4);
      expect(String(Math.floor(t3.a / t3.d)).slice(1, -1)).toContain('0');
    }
  });

  it('greedy chunks add up to the quotient and leave the remainder', () => {
    for (const [a, d] of [[744, 6], [3624, 6], [9999, 9], [105, 5]] as const) {
      const g = greedyChunks(a, d);
      expect(g.reduce((t, c) => t + c.m, 0)).toBe(Math.floor(a / d));
      expect(g[g.length - 1]!.left).toBe(a % d);
    }
    expect(greedyChunks(3624, 6).map(c => c.m)).toEqual([600, 4]);
  });

  it('interpretRemainder: every scene has a remainder and the choices are distinct', () => {
    for (const tier of TIERS) for (const seed of SEEDS) {
      const q = genInterpret(tier, makeRng(seed));
      expect(new Set(q.choices).size).toBe(q.choices!.length);
      expect(q.choices!.length).toBe(tier === 1 ? 2 : 3);
      expect(q.expr).toMatch(/R [1-9]/);
    }
  });

  it('battle contexts give exactly the answer the foe needs', () => {
    for (const tier of TIERS) for (const seed of SEEDS) {
      const target = 3 + (seed % 9);
      const q = interpretForAnswer(target, tier, makeRng(seed));
      expect(q.choices![q.answer.n]).toMatch(new RegExp(`^${target} `));
    }
  });

  it('wisp numbers are prime (or odd composites for Mimics) in range', () => {
    for (const seed of SEEDS) {
      const p = wispNumber(1, makeRng(seed), false), c = wispNumber(2, makeRng(seed), true);
      expect(isPrime(p)).toBe(true); expect(p).toBeLessThanOrEqual(36);
      expect(isPrime(c)).toBe(false); expect(c % 2).toBe(1);
      const n = richComposite(100, makeRng(seed));
      expect(factorPairs(n).length).toBeGreaterThanOrEqual(3);
      expect(factorPairs(n).length).toBeLessThanOrEqual(4);
    }
  });

  it('factorPairs tier 3 asks about factors or primes', () => {
    for (const seed of SEEDS) expect(['isFactor', 'primeOrComposite']).toContain(genFactorRiddle(3, makeRng(seed)).kind);
  });
});

describe('ch4 checks name the SCOPE misconceptions', () => {
  it('divideFacts', () => {
    const q = divideRiddle(47, 6);
    expect(q.check(W(7, 5)).ok).toBe(true);
    expect(mistakeOf(q, W(6, 11))).toBe('remainderTooBig');
    expect(mistakeOf(q, W(7, 8))).toBe('remainderTooBig');
    expect(mistakeOf(q, W(0, 6))).toBe('divisorDividendSwap');
    expect(mistakeOf(q, W(8, 1))).toBe('differentAmount');
  });

  it('divideMulti', () => {
    const q = divideRiddle(3624, 6);
    expect(q.skill).toBe('divideMulti');
    expect(q.check(W(604, 0)).ok).toBe(true);
    expect(mistakeOf(q, W(64, 0))).toBe('droppedZeroQuotient');
    expect(mistakeOf(q, W(6040, 0))).toBe('placeValueLost');
    const c = chunkStepRiddle(144, 6, 20);
    expect(c.check(W(120, 24)).ok).toBe(true);
    expect(mistakeOf(c, W(12, 132))).toBe('placeValueLost');
    expect(mistakeOf(c, W(120, 34))).toBe('chunkSubtractError');
    expect(chunkStepRiddle(744, 6, 100, true).check(W(144)).ok).toBe(true);
  });

  it('interpretRemainder', () => {
    const boats = interpretRiddle(31, 4, 'boats');
    expect(boats.check(choose(boats, /^8 /)).ok).toBe(true);
    expect(mistakeOf(boats, choose(boats, /^7 /))).toBe('wrongRemainderUse');
    const bags = interpretRiddle(31, 4, 'bags', { choices: 3 });
    expect(bags.check(choose(bags, /^7 bags/)).ok).toBe(true);
    expect(mistakeOf(bags, choose(bags, /^8 /))).toBe('wrongRemainderUse');
    const pies = interpretRiddle(17, 5, 'pies');
    expect(pies.check(choose(pies, /\[2\/5\]/)).ok).toBe(true);
    expect(mistakeOf(pies, choose(pies, /^3 pies/))).toBe('ignoredRemainder');
    expect(mistakeOf(pies, choose(pies, /^3\.2/))).toBe('remainderAsDecimal');
    const eggs = interpretRiddle(29, 6, 'left', { choices: 3 });
    expect(eggs.check(choose(eggs, /^5 eggs/)).ok).toBe(true);
    expect(mistakeOf(eggs, choose(eggs, /^4 /))).toBe('ignoredRemainder');
    for (const k of SCENE_KEYS) expect(interpretRiddle(23, 4, k).check(W(interpretRiddle(23, 4, k).answer.n)).ok).toBe(true);
  });

  it('factorPairs', () => {
    expect(pairRiddle(36).check(W(4, 9)).ok).toBe(true);
    expect(mistakeOf(pairRiddle(12), W(3, 8))).toBe('factorMultipleSwap');
    expect(mistakeOf(pairRiddle(12), W(3, 5))).toBe('missedPair');
    expect(pairRiddle(21, { moreThanOneRow: true }).check(W(1, 21))).toMatchObject({ ok: false, partial: true, mistake: 'oddMeansPrime' });
    expect(pairRiddle(23, { moreThanOneRow: true }).check(W(1, 23)).ok).toBe(true);
    expect(pairRiddle(36, { found: ['4x9'] }).check(W(9, 4))).toMatchObject({ ok: false, partial: true });
    expect(mistakeOf(pairCountRiddle(36), W(4))).toBe('missedPair');
    expect(pairCountRiddle(36).check(W(5)).ok).toBe(true);
    expect(allPairsRiddle(24).check(W(1, 24, 2, 12, 3, 8, 4, 6)).ok).toBe(true);
    expect(allPairsRiddle(24).check(W(4, 6, 3, 8, 12, 2, 24, 1)).ok).toBe(true);
    expect(mistakeOf(allPairsRiddle(24), W(1, 24, 2, 12, 3, 8, 6, 4 * 2))).toBe('factorMultipleSwap');
    expect(mistakeOf(allPairsRiddle(24), W(1, 24, 2, 12, 3, 8, 8, 3))).toBe('missedPair');
    expect(mistakeOf(primeRiddle(1), W(0))).toBe('oneIsPrime');
    expect(mistakeOf(primeRiddle(21), W(0))).toBe('oddMeansPrime');
    expect(mistakeOf(primeRiddle(2), W(1))).toBe('twoNotPrime');
    expect(primeRiddle(97).check(W(0)).ok).toBe(true);
    expect(isFactorRiddle(7, 91).check(W(0)).ok).toBe(true);
    expect(mistakeOf(isFactorRiddle(7, 91), W(1))).toBe('missedPair');
    expect(multipleRiddle(45, 5).check(W(0)).ok).toBe(true);
    expect(multipleRiddle(45, 2).check(W(1)).ok).toBe(true);
  });

  it('every SCOPE tag is produced by some check', () => {
    const seen = new Set<string>();
    const note = (q: Riddle, vals: Frac[]): void => { const m = mistakeOf(q, vals); if (m) seen.add(m); };
    note(divideRiddle(47, 6), W(6, 11)); note(divideRiddle(47, 6), W(0, 6)); note(interpretRiddle(17, 5, 'pies'), W(1));
    note(divideRiddle(3624, 6), W(64, 0)); note(chunkStepRiddle(144, 6, 20), W(120, 34)); note(chunkStepRiddle(144, 6, 20), W(12, 132));
    note(interpretRiddle(17, 5, 'pies'), W(0)); note(interpretRiddle(31, 4, 'boats'), W(0));
    note(pairCountRiddle(36), W(4)); note(pairRiddle(12), W(3, 8)); note(primeRiddle(1), W(0)); note(primeRiddle(21), W(0)); note(primeRiddle(2), W(1));
    for (const tags of Object.values(CH4_MISTAKES)) for (const t of tags) expect(seen, t).toContain(t);
  });
});

describe('ch4 lessons', () => {
  it('are found in order, each with its skill', () => {
    const ch4 = lessonList().filter(l => l.chapter === 4);
    expect(ch4.map(l => l.id)).toEqual(['ch4-fair-shares', 'ch4-left-over', 'ch4-long-share', 'ch4-orchard-rows']);
    expect(ch4.map(l => l.skill)).toEqual(['divideFacts', 'interpretRemainder', 'divideMulti', 'factorPairs']);
    for (const l of ch4) { expect(l.errors).toEqual([]); expect(l.variants.length).toBeGreaterThanOrEqual(3); }
    expect(ch4[2]!.teaches).toBe('Chunk Cleave');
  });

  it('parses the chapter riddle formats', () => {
    expect(parseSpec('divide 47 by 6')).toMatchObject({ kind: 'divide', data: { a: 47, d: 6 } });
    expect(parseSpec('remainder 31 by 4 boats')).toMatchObject({ kind: 'interpret', data: { scene: 'boats' } });
    expect(parseSpec('divide 3624 by 6')).toMatchObject({ kind: 'divide' });
    expect(parseSpec('factors 36')).toMatchObject({ kind: 'allPairs', data: { n: 36 } });
    expect(typeof parseSpec('divide 47 by 12')).toBe('string');
    expect(typeof parseSpec('remainder 32 by 4 boats')).toBe('string');
    expect(typeof parseSpec('remainder 31 by 4 dragons')).toBe('string');
    expect(typeof parseSpec('chunk 100 by 6 take 30')).toBe('string');
  });
});
