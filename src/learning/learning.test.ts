import { describe, expect, it } from 'vitest';
import {
  F, add, addLikeRiddle, addUnlikeRiddle, comboHand, equal, gcd, genSimplify, isSimplest, likeDen,
  makeRng, mergeLogs, newLearnerState, record, reduce, simplifyRiddle, takeHintOffer, twinPair,
  validateEntry, type Attempt, type Tier,
} from './index';

const TIERS: Tier[] = [1, 2, 3];
const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);

describe('fractions', () => {
  it('reduces, adds and compares exactly', () => {
    expect(reduce(F(6, 8))).toEqual(F(3, 4));
    expect(add(F(1, 2), F(1, 3))).toEqual(F(5, 6));
    expect(add(F(1, 4), F(1, 4))).toEqual(F(2, 4));
    expect(equal(F(2, 4), F(1, 2))).toBe(true);
    expect(equal(F(2, 4), F(2, 5))).toBe(false);
    expect(gcd(0, 0)).toBe(1);
  });
});

describe('rng', () => {
  it('is reproducible from a seed', () => {
    const a = makeRng(42), b = makeRng(42);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()));
  });
  it('int() stays in range', () => {
    const r = makeRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });
});

describe('generators', () => {
  it('genSimplify always gives a reducible fraction whose answer is simplest', () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const { given, answer } = genSimplify(tier, makeRng(seed));
        expect(isSimplest(given), `${given.n}/${given.d}`).toBe(false);
        expect(isSimplest(answer)).toBe(true);
        expect(equal(given, answer)).toBe(true);
        expect(given.d).toBeLessThanOrEqual(40);
        expect(given.n).toBeLessThan(given.d);
      }
  });

  it('likeDen matches the tier ranges', () => {
    const allowed = { 1: [4, 5, 6], 2: [6, 8, 10], 3: [8, 10, 12] };
    for (const tier of TIERS) for (const seed of SEEDS.slice(0, 50)) expect(allowed[tier]).toContain(likeDen(tier, makeRng(seed)));
  });

  it('comboHand has four distinct runes including a Perfect Strike pair', () => {
    for (const seed of SEEDS)
      for (const D of [4, 6, 8, 10, 12]) {
        const r = makeRng(seed);
        const h = r.int(2, D);
        const hand = comboHand(D, h, r);
        expect(hand).toHaveLength(4);
        expect(new Set(hand).size, `D=${D} h=${h} hand=${hand}`).toBe(Math.min(D - 1, h === 2 ? 3 : 4)); // fourths only have 3 possible runes
        hand.forEach(n => expect(n).toBeGreaterThanOrEqual(1));
        hand.forEach(n => expect(n).toBeLessThan(D));
        const hasPair = hand.some((x, i) => hand.some((y, j) => i !== j && x + y === h));
        if (h <= 2 * (D - 1)) expect(hasPair, `D=${D} h=${h} hand=${hand}`).toBe(true);
      }
  });

  it('twinPair respects the tier rule and never overflows the bar', () => {
    for (const tier of TIERS)
      for (const seed of SEEDS.slice(0, 100)) {
        const r = makeRng(seed);
        const h = r.int(4, 12);
        const { a, b, sumOverD } = twinPair(12, h, tier, r);
        expect(a.d).not.toBe(b.d);
        expect(12 % a.d).toBe(0);
        expect(12 % b.d).toBe(0);
        expect(sumOverD).toBeLessThanOrEqual(12);
        expect(equal(add(a, b), F(sumOverD, 12))).toBe(true);
        const nested = a.d % b.d === 0 || b.d % a.d === 0;
        expect(nested).toBe(tier === 1);
      }
  });
});

describe('riddle checks', () => {
  it('simplify: accepts simplest form, nudges on equal-but-not-simplest', () => {
    const q = simplifyRiddle(F(6, 8));
    expect(q.check([F(3, 4)]).ok).toBe(true);
    const part = q.check([F(6, 8)]);
    expect(part).toMatchObject({ ok: false, partial: true, mistake: 'notSimplest' });
    expect(q.check([F(3, 8)])).toMatchObject({ ok: false, mistake: 'changedOnePart' });
    expect(q.check([F(2, 5)])).toMatchObject({ ok: false, mistake: 'differentAmount' });
  });

  it('simplify: the worked example is never the question itself', () => {
    const q = simplifyRiddle(F(10, 15));
    expect(q.hints[2]).not.toContain('[10/15]');
  });

  it('addLike: names the add-the-denominators mistake', () => {
    const q = addLikeRiddle(F(2, 6), F(3, 6));
    expect(q.check([F(5, 6)]).ok).toBe(true);
    expect(q.check([F(5, 12)])).toMatchObject({ ok: false, mistake: 'addedDenominators' });
    expect(q.check([F(4, 6)])).toMatchObject({ ok: false, mistake: 'miscounted' });
  });

  it('addLike: tidy bonus only when the player simplified', () => {
    const q = addLikeRiddle(F(1, 4), F(1, 4));
    expect(q.check([F(1, 2)])).toMatchObject({ ok: true, tidy: true });
    expect(q.check([F(2, 4)])).toMatchObject({ ok: true, tidy: false });
  });

  it('addUnlike guided: checks each step in order', () => {
    const q = addUnlikeRiddle(F(1, 4), F(1, 6), 12, true);
    expect(q.blanks).toHaveLength(3);
    expect(q.check([F(3, 12), F(2, 12), F(5, 12)]).ok).toBe(true);
    expect(q.check([F(1, 12), F(2, 12), F(5, 12)])).toMatchObject({ mistake: 'resliceFirst' });
    expect(q.check([F(3, 12), F(1, 12), F(5, 12)])).toMatchObject({ mistake: 'resliceSecond' });
    expect(q.check([F(3, 12), F(2, 12), F(6, 12)])).toMatchObject({ mistake: 'addAfterReslice' });
  });

  it('addUnlike open: any equal answer works', () => {
    const q = addUnlikeRiddle(F(1, 4), F(1, 6), 12, false);
    expect(q.check([F(5, 12)]).ok).toBe(true);
    expect(q.check([F(10, 24)]).ok).toBe(true);
    expect(q.check([F(2, 10)])).toMatchObject({ mistake: 'addedDenominators' });
  });

  it('rejects a bad common denominator', () => {
    expect(() => addUnlikeRiddle(F(1, 4), F(1, 6), 10, true)).toThrow();
  });

  it('validates entries', () => {
    expect(validateEntry([{ n: NaN, d: 4 }])).toMatch(/every box/);
    expect(validateEntry([{ n: 1, d: 0 }])).toMatch(/0 on the bottom/);
    expect(validateEntry([{ n: 1, d: 4 }])).toBeNull();
  });
});

describe('learner model', () => {
  it('three in a row moves up a tier', () => {
    const s = newLearnerState();
    record(s, 'simplify', 'ok');
    record(s, 'simplify', 'ok');
    const ev = record(s, 'simplify', 'ok');
    expect(ev.some(e => e.type === 'tierUp')).toBe(true);
    expect(s.skills.simplify.tier).toBe(2);
    expect(s.skills.simplify.streak).toBe(0);
  });

  it('repeated supported completions do not inflate the independent practice estimate', () => {
    const s = newLearnerState();
    const before = s.skills.addLike.mastery;
    for (let i = 0; i < 50; i++) record(s, 'addLike', 'hint', { hintsUsed: 3 });
    expect(s.skills.addLike.mastery).toBe(before);
    expect(s.skills.addLike.tier).toBe(1);
    expect(s.skills.addLike.assistedCorrect).toBe(50);
    record(s, 'addLike', 'ok');
    expect(s.skills.addLike.mastery).toBeGreaterThan(before);
  });

  it('help breaks the streak', () => {
    const s = newLearnerState();
    record(s, 'addLike', 'ok');
    record(s, 'addLike', 'hint');
    record(s, 'addLike', 'ok');
    record(s, 'addLike', 'ok');
    expect(s.skills.addLike.tier).toBe(1);
  });

  it('two misses drop a tier and queue one hint offer', () => {
    const s = newLearnerState();
    s.skills.addLike.tier = 2;
    record(s, 'addLike', 'bad');
    const ev = record(s, 'addLike', 'bad');
    expect(ev.map(e => e.type)).toEqual(expect.arrayContaining(['tierDown', 'offerHint']));
    expect(s.skills.addLike.tier).toBe(1);
    expect(takeHintOffer(s, 'addLike')).toBe(true);
    expect(takeHintOffer(s, 'addLike')).toBe(false);
  });

  it('mastery stays in 0..1 and history is capped', () => {
    const s = newLearnerState();
    for (let i = 0; i < 50; i++) record(s, 'simplify', i % 3 ? 'ok' : 'bad');
    expect(s.skills.simplify.mastery).toBeGreaterThan(0);
    expect(s.skills.simplify.mastery).toBeLessThan(1);
    expect(s.skills.simplify.history).toHaveLength(8);
  });

  it('every second recovery after a miss earns Grit', () => {
    const s = newLearnerState();
    record(s, 'simplify', 'bad');
    expect(record(s, 'simplify', 'ok').some(e => e.type === 'gritUp')).toBe(false);
    record(s, 'addLike', 'bad');
    expect(record(s, 'addLike', 'hint').some(e => e.type === 'gritUp')).toBe(true);
    expect(s.recoveries).toBe(2);
  });
});

describe('learning log', () => {
  const at = (id: string, t: string): Attempt => ({
    id, at: t, skill: 'simplify', kind: 'simplify', tier: 1, item: { given: F(2, 4) }, responses: [[F(1, 2)]],
    outcome: 'ok', hintsUsed: 0, usedLens: false, mistakes: [], ms: 1000, context: 'test',
  });
  it('merges two devices’ logs without duplicates, in time order', () => {
    const a = [at('1', '2026-01-01T00:00:01Z'), at('2', '2026-01-01T00:00:03Z')];
    const b = [at('2', '2026-01-01T00:00:03Z'), at('3', '2026-01-01T00:00:02Z')];
    expect(mergeLogs(a, b).map(x => x.id)).toEqual(['1', '3', '2']);
  });
});
