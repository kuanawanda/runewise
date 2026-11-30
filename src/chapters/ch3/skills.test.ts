import { describe, expect, it } from 'vitest';
import { F, type Frac } from '../../learning/fraction';
import { makeRng } from '../../learning/rng';
import type { Riddle } from '../../learning/riddles';
import type { Tier } from '../../learning/skills';
import { LESSONS, lessonList, practiceFor } from '../../content/lessons';
import {
  boxesRiddle, carryFirst, cells2, estimateRiddle, faceSum, flawRiddle, foeCard, genMult1, genMult2, genScale, genTimes, handFor,
  missedCross, mult1Riddle, mult2Riddle, noCarryOnes, partials1, scaleRiddle, timesRiddle, timesValue, type BattleSkill,
} from './skills';

const W = (...ns: number[]): Frac[] => ns.map(n => F(n, 1));
/** What a correct entry looks like for any riddle. */
const right = (q: Riddle): Frac[] => q.solution ?? [q.answer];
const TIERS: Tier[] = [1, 2, 3];

describe('chapter 3 generators: every answer passes its own check', () => {
  for (const tier of TIERS) {
    it(`tier ${tier}`, () => {
      const rng = makeRng(31 + tier);
      for (let i = 0; i < 60; i++) {
        const t = genTimes(tier, rng);
        const qs = [
          timesRiddle(t.item, t.story, t.diagram),
          scaleRiddle(...genScale(tier, rng), tier < 3),
          mult1Riddle(...genMult1(tier, rng), tier === 3 ? 'compact' : 'bar'),
          mult2Riddle(...genMult2(tier, rng), tier === 1 ? 'grid' : tier === 2 ? 'split' : 'open'),
          estimateRiddle(...genMult2(tier, rng)),
        ];
        for (const q of qs) {
          expect(q.check(right(q)).ok, `${q.kind} ${q.expr}`).toBe(true);
          expect(q.hints).toHaveLength(3);
          expect(q.blanks.every(b => b.kind === 'whole')).toBe(true);
          expect(q.blanks.length > 0 || !!q.choices?.length).toBe(true);
          if (q.solution) expect(q.solution).toHaveLength(q.blanks.length);
        }
        expect(Number.isInteger(timesValue(t.item))).toBe(true);
      }
    });
  }
  it('practice exists for all four skills and passes its own check', () => {
    const rng = makeRng(5);
    for (const sk of ['compareTimes', 'scaleTen', 'mult1Digit', 'mult2x2'] as const) for (const tier of TIERS) {
      const q = practiceFor(sk, tier, rng);
      expect(q.skill).toBe(sk);
      expect(q.check(right(q)).ok).toBe(true);
    }
  });
  it('tier 1–2 multiplications draw an area model with a box in each part', () => {
    const q = mult2Riddle(23, 45);
    expect(q.visual).toContain('id="qn0"');
    expect(q.visual).toContain('id="qn3"');
    expect(q.expr).toBe('23 × 45 = %4');
    const b = mult1Riddle(3, 247);
    expect(b.solution).toEqual(W(600, 120, 21, 741));
    expect(b.visual).toContain('id="qn2"');
    expect(b.expr).toBe('3 × 247 = %3');
  });
});

describe('chapter 3 checks name the misconception', () => {
  it('compareTimes: times as many vs more than', () => {
    const p = timesRiddle({ form: 'product', a: 4, n: 3 });
    expect(p.check(W(12)).ok).toBe(true);
    expect(p.check(W(7))).toMatchObject({ ok: false, mistake: 'additiveComparison' });
    const f = timesRiddle({ form: 'factor', a: 42, n: 6 });
    expect(f.check(W(7)).ok).toBe(true);
    expect(f.check(W(252))).toMatchObject({ mistake: 'comparisonReversed' });
    expect(f.check(W(36))).toMatchObject({ mistake: 'additiveComparison' });
    const m = timesRiddle({ form: 'more', a: 4, n: 3 });
    expect(m.check(W(7)).ok).toBe(true);
    expect(m.check(W(12))).toMatchObject({ mistake: 'additiveComparison' });
    expect(m.check(W(1))).toMatchObject({ mistake: 'comparisonReversed' });
    expect(p.check(W(13))).toMatchObject({ mistake: 'differentAmount' });
  });
  it('scaleTen: zero count and the hidden zero', () => {
    const q = scaleRiddle(30, 40);
    expect(q.check(W(1200)).ok).toBe(true);
    expect(q.check(W(120))).toMatchObject({ mistake: 'zeroCount' });
    expect(q.check(W(12000))).toMatchObject({ mistake: 'zeroCount' });
    const h = scaleRiddle(500, 60);
    expect(h.check(W(30000)).ok).toBe(true);
    expect(h.check(W(3000))).toMatchObject({ mistake: 'hiddenZero' });
    expect(scaleRiddle(7, 100).check(W(700)).ok).toBe(true);
    expect(scaleRiddle(7, 100).check(W(7000))).toMatchObject({ mistake: 'zeroCount' });
  });
  it('mult1Digit: place value, carrying and adding the parts', () => {
    expect(partials1(3, 247).map(p => p.value)).toEqual([600, 120, 21]);
    const bar = mult1Riddle(3, 247);
    expect(bar.check(W(6, 120, 21, 741))).toMatchObject({ mistake: 'placeValueLost' });
    expect(bar.check(W(600, 12, 21, 741))).toMatchObject({ mistake: 'placeValueLost' });
    expect(bar.check(W(600, 120, 21, 731))).toMatchObject({ mistake: 'partialSumError' });
    expect(bar.check(W(600, 130, 21, 751))).toMatchObject({ mistake: 'differentAmount' });
    const c = mult1Riddle(4, 1326, 'compact');
    expect(c.check(W(5304)).ok).toBe(true);
    expect(noCarryOnes(4, 1326)).toBe(4284);
    expect(c.check(W(4284))).toMatchObject({ mistake: 'noCarry' });
    expect(c.check(W(412824))).toMatchObject({ mistake: 'noCarry' });
    expect(carryFirst(4, 26)).toBe(164);
    expect(mult1Riddle(4, 26, 'compact').check(W(164))).toMatchObject({ mistake: 'carryBeforeMultiply' });
    expect(faceSum(4, 1326)).toBe(48);
    expect(c.check(W(48))).toMatchObject({ mistake: 'placeValueLost' });
  });
  it('mult2x2: missing cross terms, lost placeholders, adding the parts', () => {
    expect(cells2(23, 45).map(c => c.value)).toEqual([800, 100, 120, 15]);
    const g = mult2Riddle(23, 45);
    expect(g.check(W(800, 100, 120, 15, 1035)).ok).toBe(true);
    expect(g.check(W(800, 100, 120, 15, 815))).toMatchObject({ mistake: 'missingCrossTerms' });
    expect(g.check(W(800, 0, 120, 15, 935))).toMatchObject({ mistake: 'missingCrossTerms' });
    expect(g.check(W(800, 10, 120, 15, 945))).toMatchObject({ mistake: 'noPlaceholder' });
    expect(g.check(W(8, 100, 120, 15, 243))).toMatchObject({ mistake: 'noPlaceholder' });
    expect(g.check(W(800, 100, 120, 15, 1025))).toMatchObject({ mistake: 'partialSumError' });
    const o = mult2Riddle(23, 45, 'open');
    expect(o.check(W(15, 120, 800, 100, 1035)).ok).toBe(true);
    expect(o.check(W(800, 15, 0, 0, 815))).toMatchObject({ mistake: 'missingCrossTerms' });
    expect(o.check(W(115, 92, 0, 0, 207))).toMatchObject({ mistake: 'noPlaceholder' });
    expect(o.check(W(800, 100, 120, 15, 1135))).toMatchObject({ mistake: 'partialSumError' });
    expect(missedCross(23, 45, W(800, 100, 120, 15, 815), 'grid')).toEqual([100, 120]);
    expect(missedCross(23, 45, W(800, 0, 120, 15, 935), 'grid')).toEqual([100]);
    expect(missedCross(23, 45, W(800, 100, 120, 15, 1025), 'grid')).toEqual([]);
  });
  it('estimates: the reasonable one, and estimates off by a zero', () => {
    const e = estimateRiddle(23, 45);
    expect(e.choices).toEqual(['100', '1,000', '10,000']);
    expect(e.check(W(1)).ok).toBe(true);
    expect(e.check(W(2))).toMatchObject({ mistake: 'zeroCount' });
    expect(e.check(W(0))).toMatchObject({ mistake: 'zeroCount' });
  });
  it('Slag Mimic flaws: fixing the wrong cell, or missing it', () => {
    const z = flawRiddle({ A: 23, B: 45, cell: 1, kind: 'zero' });
    expect(z.check(W(100)).ok).toBe(true);
    expect(z.check(W(0))).toMatchObject({ mistake: 'missingCrossTerms' });
    expect(z.check(W(800))).toMatchObject({ mistake: 'differentAmount' });
    const n = flawRiddle({ A: 23, B: 45, cell: 2, kind: 'noZero' });
    expect(n.check(W(120)).ok).toBe(true);
    expect(n.check(W(12))).toMatchObject({ mistake: 'noPlaceholder' });
  });
  it('the Rivet Order: 24 × 36 rivets in boxes of 100', () => {
    expect(mult2Riddle(24, 36).answer.n).toBe(864);
    const b = boxesRiddle(864);
    expect(b.check(W(9)).ok).toBe(true);
    expect(b.check(W(8))).toMatchObject({ mistake: 'leftoverIgnored' });
  });
});

describe('chapter 3 battle hands', () => {
  const skills: BattleSkill[] = ['compareTimes', 'scaleTen', 'mult1Digit', 'mult2x2'];
  for (const sk of skills) {
    it(`${sk}: a fresh foe always has an exact card, and every card's riddle hits for its value`, () => {
      const rng = makeRng(sk.length * 97);
      for (const tier of TIERS) for (let i = 0; i < 40; i++) {
        const base = foeCard(sk, tier, rng);
        const h = handFor(sk, base.value, base, rng);
        expect(h.exact).toBe(true);
        expect(h.cards.some(c => c.value === base.value)).toBe(true);
        expect(h.cards.length).toBeGreaterThanOrEqual(2);
        expect(new Set(h.cards.map(c => c.value)).size).toBe(h.cards.length);
        for (const c of h.cards) {
          const q = c.riddle(tier, rng);
          expect(q.answer.n, `${c.label}`).toBe(c.value);
          expect(q.check(right(q)).ok).toBe(true);
        }
        // after a weaker hit: an exact card for what's left, or one big enough to finish
        const left = base.value - Math.max(1, Math.floor(base.value / 3));
        const h2 = handFor(sk, left, base, rng);
        expect(h2.cards.some(c => c.value === left) || h2.cards.some(c => c.value >= left)).toBe(true);
      }
    });
  }
});

describe('chapter 3 lessons', () => {
  it('are found in order, with their abilities', () => {
    expect(lessonList().filter(l => l.chapter === 3).map(l => l.id)).toEqual(['ch3-times-as-tall', 'ch3-tens-of-tens', 'ch3-ingot-grid', 'ch3-great-anvil']);
    expect(LESSONS['ch3-ingot-grid']!.teaches).toBe('Break Strike');
    for (const l of lessonList().filter(x => x.chapter === 3)) {
      expect(l.errors).toEqual([]);
      expect(l.variants.length).toBeGreaterThanOrEqual(3);
      expect(new Set(l.variants.flatMap(v => v.steps.filter(s => s.type !== 'say').map(s => (s.type === 'practice' ? s.skill : s.spec.make().skill))))).toEqual(new Set([l.skill]));
    }
  });
});
