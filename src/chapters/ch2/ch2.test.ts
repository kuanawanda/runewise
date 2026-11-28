import { describe, expect, it } from 'vitest';
import { F } from '../../learning/fraction';
import { makeRng } from '../../learning/rng';
import type { Riddle } from '../../learning/riddles';
import type { Tier } from '../../learning/skills';
import { LESSONS, buildRiddle, lessonList, parseSpec, practiceFor } from '../../content/lessons';
import {
  acrossZero, borrowCount, carryCount, chainRound, expanded, fmt, fmtHi, genAddends, genCompare, genCrabHp, genRound, genSub, genSubZeros,
  lookalikes, numLen, numberToWords, roundTo, unitsForm, wordsToNumber,
} from './numbers';
import { addRiddle, compareRiddle, digitValueRiddle, estimateRiddle, fixRiddle, mistakeFor, roundRiddle, subRiddle, timesRiddle, writeNumeralRiddle } from './riddles';
import './skills';

const TIERS: Tier[] = [1, 2, 3];
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 3);
const solve = (q: Riddle) => q.check(q.choices ? [q.answer] : [F(q.answer.n, 1)]);

describe('ch2 numbers', () => {
  it('formats, highlights and names numbers', () => {
    expect(fmt(1234567)).toBe('1,234,567');
    expect(fmtHi(643215, 4)).toBe('6*4*3,215');
    expect(expanded(340007)).toBe('300,000 + 40,000 + 7');
    expect(unitsForm(4020)).toBe('4 thousands, 2 tens');
    expect(numberToWords(340007)).toBe('three hundred forty thousand seven');
    expect(numberToWords(1_000_000)).toBe('one million');
    expect(wordsToNumber('four thousand twenty')).toBe(4020);
    expect(wordsToNumber('forty-two banana')).toBeNull();
    const r = makeRng(5);
    for (let i = 0; i < 2000; i++) { const n = r.int(0, 1_000_000); expect(wordsToNumber(numberToWords(n))).toBe(n); }
  });
  it('rounds half up, and knows the chain-rounding mistake', () => {
    expect(roundTo(4450, 100)).toBe(4500);
    expect(roundTo(4450, 1000)).toBe(4000);
    expect(chainRound(4450, 1000)).toBe(5000);
    expect(roundTo(999600, 1000)).toBe(1_000_000);
  });
  it('generators respect their tiers', () => {
    for (const seed of SEEDS) {
      const r = makeRng(seed);
      expect(carryCount(genAddends(1, r))).toBe(1);
      for (const t of [2, 3] as Tier[]) { const ns = genAddends(t, r); expect(carryCount(ns)).toBeGreaterThanOrEqual(2); expect(ns.reduce((a, b) => a + b)).toBeLessThanOrEqual(999_999); }
      const s1 = genSub(1, r); expect(borrowCount(s1.a, s1.b)).toBe(1); expect(acrossZero(s1.a, s1.b)).toBe(false);
      const s2 = genSub(2, r); expect(borrowCount(s2.a, s2.b)).toBeGreaterThanOrEqual(2);
      const z = genSubZeros(r, 5); expect(acrossZero(z.a, z.b)).toBe(true); expect(z.b).toBeLessThan(z.a);
      for (const t of TIERS) {
        const { n, place } = genRound(t, r);
        expect(n % place).not.toBe(0);
        expect(n).toBeLessThan(1_000_000);
        const [a, b] = genCompare(t, r);
        expect(a).not.toBe(b);
        if (t === 3) expect(numLen(a)).not.toBe(numLen(b));
        const hp = genCrabHp(t, r);
        expect(lookalikes(hp)).not.toContain(hp);
      }
    }
  });
});

describe('ch2 practice riddles', () => {
  for (const skill of ['placeValue', 'roundWhole', 'addMulti', 'subMulti'] as const)
    it(`${skill}: every generated answer passes its own check, at every tier`, () => {
      for (const tier of TIERS) for (const seed of SEEDS) {
        const q = practiceFor(skill, tier, makeRng(seed));
        expect(q.skill).toBe(skill);
        expect(q.hints).toHaveLength(3);
        expect(solve(q).ok).toBe(true);
        if (!q.choices) { expect(q.blanks).toEqual([{ kind: 'whole' }]); expect(q.answer.n).toBeLessThanOrEqual(1_000_000); }
        expect(q.check([F(q.choices ? 2 : q.answer.n + 1, 1)]).ok).toBe(q.choices ? q.answer.n === 2 : false);
      }
    });
});

describe('ch2 misconceptions', () => {
  it('place value', () => {
    const q = digitValueRiddle(643215, 4);
    expect(mistakeFor(q, 4)).toBe('faceValue');
    expect(mistakeFor(q, 4000)).toBe('shiftedPlace');
    expect(mistakeFor(q, 40000)).toBeNull();
    const w = writeNumeralRiddle(4020, 'words');
    expect(mistakeFor(w, 420)).toBe('zeroDropped');
    expect(mistakeFor(w, 40020)).toBe('zeroDropped');
    const e = writeNumeralRiddle(340007, 'expanded');
    expect(mistakeFor(e, 3040007)).toBe('shiftedPlace');
    expect(mistakeFor(e, 347)).toBe('zeroDropped');
    const t = timesRiddle(7, 3, 2);
    expect(mistakeFor(t, 6300)).toBe('differentAmount');
    expect(mistakeFor(t, 100)).toBe('shiftedPlace');
  });
  it('rounding and comparing', () => {
    const h = roundRiddle(4450, 100);
    expect(mistakeFor(h, 4400)).toBe('truncated');
    expect(mistakeFor(h, 4450)).toBe('notZeroed');
    expect(mistakeFor(roundRiddle(4450, 1000), 5000)).toBe('chainRounding');
    expect(mistakeFor(roundRiddle(4320, 100), 4400)).toBe('wrongDeciderDigit');
    expect(mistakeFor(roundRiddle(296500, 1000), 296000)).toBe('truncated');
    expect(mistakeFor(roundRiddle(296500, 1000), 300000)).toBe('wrongDeciderDigit');
    const c = compareRiddle(9870, 10200); // answer: <
    expect(c.answer.n).toBe(1);
    expect(c.check([F(0, 1)])).toMatchObject({ ok: false, mistake: 'firstDigitOnly' });
    expect(compareRiddle(45320, 45230).check([F(1, 1)])).toMatchObject({ ok: false, mistake: 'symbolReversed' });
    const est = estimateRiddle('−', 40003, 1567, 1000);
    expect(est.answer.n).toBe(38000);
    expect(mistakeFor(est, 39000)).toBe('truncated');
    expect(mistakeFor(est, 38436)).toBe('notZeroed');
  });
  it('adding', () => {
    const q = addRiddle([3456, 2789]);
    expect(mistakeFor(q, 5135)).toBe('noCarry');
    expect(mistakeFor(q, 6145)).toBe('noCarry');
    expect(mistakeFor(addRiddle([47, 38]), 715)).toBe('noCarry');
    expect(mistakeFor(addRiddle([4250, 385]), 8100)).toBe('misaligned');
    expect(mistakeFor(addRiddle([58, 67]), 1115)).toBe('noCarry');
    expect(mistakeFor(addRiddle([58, 67]), 215)).toBe('carryWrongColumn');
  });
  it('subtracting', () => {
    const q = subRiddle(40003, 1567);
    expect(q.answer.n).toBe(38436);
    expect(mistakeFor(q, 41564)).toBe('smallerFromLarger');
    expect(mistakeFor(q, 41566)).toBe('zeroBorrow');
    expect(mistakeFor(q, 49546)).toBe('forgotDecrement');
    expect(mistakeFor(q, 48436)).toBe('forgotDecrement');
    expect(mistakeFor(q, 3843)).toBe('unreasonable');
    const f = fixRiddle(subRiddle(5203, 1468), [5203, 1468], '−', 4265);
    expect(mistakeFor(f, 4265)).toBe('smallerFromLarger');
    expect(mistakeFor(f, 3735)).toBeNull();
  });
});

describe('ch2 lessons', () => {
  it('are found in order and parse cleanly', () => {
    expect(lessonList().filter(l => l.chapter === 2).map(l => l.id)).toEqual(['ch2-ledger', 'ch2-fog', 'ch2-crane', 'ch2-hold']);
    for (const id of ['ch2-ledger', 'ch2-fog', 'ch2-crane', 'ch2-hold']) {
      const L = LESSONS[id]!;
      expect(L.errors).toEqual([]);
      expect(L.variants.length).toBe(3);
      for (const v of L.variants) for (const s of v.steps) if (s.type === 'riddle') {
        const q = buildRiddle(s.spec, L.title, s.prompt);
        expect(solve(q).ok).toBe(true);
      }
    }
    expect(LESSONS['ch2-ledger']!.teaches).toBe('Ledger Sight');
  });
  it('rejects riddle lines that make no sense, in plain words', () => {
    expect(parseSpec('place 6,446 digit 4')).toMatch(/exactly once/);
    expect(parseSpec('round 4,400 to hundreds')).toMatch(/already a round number/);
    expect(parseSpec('subtract 1,567 - 40,003')).toMatch(/must be bigger/);
    expect(parseSpec('write 300,000 + 45,000')).toMatch(/one digit followed by zeros/);
    expect(parseSpec('write forty thousand and six')).toMatch(/the way the game says it/);
    expect(parseSpec('estimate 4,872 + 3,190 to thousands')).toMatchObject({ kind: 'ch2estimate' });
  });
});
