import { describe, expect, it } from 'vitest';
import { makeRng } from '../rng';
import type { Tier } from '../skills';
import { applyMove, checkWritten, fmtEq, genEquation, parseLin, solved, type Equation, type Move } from './algebra';
import { checkChoice, checkEvidence, validateReading } from './reading';
import { checkChain, checkMatch, checkSort, checkTimeline } from './lore';
import { GULL_POINT, GULL_POINT_ITEMS } from '../../content/reading/gull-point';
import { CHAIN, CIVS, EVENTS, SOURCE_CARDS, SOURCES_BY_TIER, TIMELINE_BY_TIER } from '../../content/lore/river-valleys';

describe('algebra', () => {
  it('parses what students type', () => {
    expect(parseLin('3x + 5')).toEqual({ a: 3, b: 5 });
    expect(parseLin('-x-4')).toEqual({ a: -1, b: -4 });
    expect(parseLin('x')).toEqual({ a: 1, b: 0 });
    expect(parseLin('12')).toEqual({ a: 0, b: 12 });
    expect(parseLin('2x+-3')).toEqual({ a: 2, b: -3 });
    expect(parseLin('− 2x − 7')).toEqual({ a: -2, b: -7 });
    expect(parseLin('3y')).toBeNull();
    expect(parseLin('')).toBeNull();
  });

  /** Solve any generated equation with the obvious strategy, checking every step is accepted. */
  function solve(eq: Equation): number {
    let q = eq;
    const step = (m: Move): void => { const r = applyMove(q, m); if (!r.ok) throw new Error(`${fmtEq(q)}: ${r.msg}`); q = r.eq; };
    if (q.group) step({ op: 'distribute' });
    if (q.R.a !== 0) step({ op: 'addX', k: -q.R.a });
    if (q.L.b !== 0) step({ op: 'add', k: -q.L.b });
    if (q.L.a !== 1) step({ op: 'div', k: q.L.a });
    const x = solved(q);
    if (x === null) throw new Error(`not solved: ${fmtEq(q)}`);
    return x;
  }

  it('every generated equation has an integer solution the standard moves reach', () => {
    for (const tier of [1, 2, 3] as Tier[])
      for (let seed = 1; seed < 400; seed++) {
        const { eq, x } = genEquation(tier, makeRng(seed));
        expect(solve(eq), fmtEq(eq)).toBe(x);
        expect(!!eq.group).toBe(tier === 3);
      }
  });

  it('blocks moves that would make fractions or cancel nothing', () => {
    const eq: Equation = { L: { a: 3, b: 5 }, R: { a: 0, b: 20 } };
    expect(applyMove(eq, { op: 'div', k: 3 })).toMatchObject({ ok: false, mistake: 'wouldMakeFractions' });
    expect(applyMove(eq, { op: 'add', k: 3 })).toMatchObject({ ok: false, mistake: 'unhelpfulMove' });
    expect(applyMove(eq, { op: 'add', k: -5 })).toMatchObject({ ok: true, eq: { L: { a: 3, b: 0 }, R: { a: 0, b: 15 } } });
  });

  it('names the mistake in a written step', () => {
    const eq: Equation = { L: { a: 5, b: -4 }, R: { a: 2, b: 11 } };
    expect(checkWritten(eq, { op: 'addX', k: -2 }, '3x - 4 = 11')).toEqual({ ok: true });
    expect(checkWritten(eq, { op: 'addX', k: -2 }, '11 = 3x - 4')).toEqual({ ok: true });
    expect(checkWritten(eq, { op: 'addX', k: -2 }, '3x - 4 = 2x + 11')).toMatchObject({ mistake: 'oneSideOnly' });
    expect(checkWritten(eq, { op: 'addX', k: -2 }, '3x - 4 = 4x + 11')).toMatchObject({ mistake: 'signError' });
    const e2: Equation = { L: { a: 3, b: -4 }, R: { a: 0, b: 11 } };
    expect(checkWritten(e2, { op: 'add', k: 4 }, '3x = 7')).toMatchObject({ mistake: 'signError' });
    const e3: Equation = { L: { a: 3, b: 6 }, R: { a: 0, b: 12 } };
    expect(checkWritten({ ...e3, L: { a: 3, b: 0 }, R: { a: 0, b: 6 } }, { op: 'div', k: 3 }, 'x = 2')).toEqual({ ok: true });
    const g: Equation = { L: { a: 3, b: 6 }, R: { a: 1, b: 14 }, group: { k: 3, c: 2 } };
    expect(checkWritten(g, { op: 'distribute' }, '3x + 2 = x + 14')).toMatchObject({ mistake: 'partialDistribute' });
    expect(checkWritten(g, { op: 'distribute' }, '3x + 6 = x + 14')).toEqual({ ok: true });
    expect(checkWritten(g, { op: 'distribute' }, 'banana')).toMatchObject({ mistake: 'unreadable' });
  });
});

describe('reading', () => {
  it('authored items are internally consistent', () => {
    expect(validateReading(GULL_POINT, GULL_POINT_ITEMS)).toEqual([]);
  });
  it('checks evidence and names traps', () => {
    const ev1 = GULL_POINT_ITEMS.find(i => i.id === 'gp-ev1');
    if (ev1?.type !== 'evidence') throw new Error();
    expect(checkEvidence(ev1, ['s3']).ok).toBe(true);
    expect(checkEvidence(ev1, ['s1'])).toMatchObject({ ok: false, mistake: 'relatedNotEvidence' });
    const ev2 = GULL_POINT_ITEMS.find(i => i.id === 'gp-ev2');
    if (ev2?.type !== 'evidence') throw new Error();
    expect(checkEvidence(ev2, ['s5'])).toMatchObject({ ok: false, partial: true, mistake: 'tooFewSentences' });
    expect(checkEvidence(ev2, ['s5', 's8']).ok).toBe(true);
    expect(checkEvidence(ev2, ['s5', 's7'])).toMatchObject({ ok: false, partial: true, mistake: 'notEvidence' });
  });
  it('checks choices', () => {
    const it2 = GULL_POINT_ITEMS.find(i => i.id === 'gp-inf2');
    if (it2?.type !== 'choice') throw new Error();
    expect(checkChoice(it2, 0).ok).toBe(true);
    expect(checkChoice(it2, 1)).toMatchObject({ mistake: 'literalOnly' });
    if (!it2.partB) throw new Error();
    expect(checkEvidence(it2.partB, ['s14'])).toMatchObject({ mistake: 'restatesQuestion' });
  });
});

describe('lore', () => {
  const pick = (ids: string[]) => EVENTS.filter(e => ids.includes(e.id));
  it('timeline: right order, BCE-backwards, and close calls', () => {
    const ev = pick(TIMELINE_BY_TIER[2]);
    expect(checkTimeline(ev, ['cuneiform', 'pyramid', 'hammurabi', 'oracle']).ok).toBe(true);
    expect(checkTimeline(ev, ['oracle', 'hammurabi', 'pyramid', 'cuneiform'])).toMatchObject({ mistake: 'bceDirection' });
    expect(checkTimeline(ev, ['pyramid', 'cuneiform', 'hammurabi', 'oracle'])).toMatchObject({ mistake: 'closeCall', partial: true });
  });
  it('every tier’s events have distinct dates', () => {
    for (const t of [1, 2, 3] as const) {
      const ys = pick(TIMELINE_BY_TIER[t]).map(e => e.year);
      expect(new Set(ys).size).toBe(ys.length);
    }
  });
  it('sources: flags "old means primary"', () => {
    const cards = SOURCE_CARDS.filter(c => SOURCES_BY_TIER[3].includes(c.id));
    const right = Object.fromEntries(cards.map(c => [c.id, c.bin]));
    expect(checkSort(cards, right).ok).toBe(true);
    expect(checkSort(cards, { ...right, herodotus: 'primary' })).toMatchObject({ mistake: 'oldMeansPrimary', partial: true });
  });
  it('cause and effect chain', () => {
    const ids = CHAIN.map(c => c.id);
    expect(checkChain(ids, ids).ok).toBe(true);
    expect(checkChain(ids, [...ids].reverse())).toMatchObject({ mistake: 'reversedCause' });
    expect(checkChain(ids, ['flood', 'silt', 'jobs', 'surplus', 'cities'])).toMatchObject({ ok: false, firstWrong: 2 });
  });
  it('rivers and artifacts', () => {
    const rivers = Object.fromEntries(CIVS.map(c => [c.id, c.river]));
    const arts = Object.fromEntries(CIVS.map(c => [c.id, c.artifact]));
    expect(checkMatch(CIVS, rivers, arts).ok).toBe(true);
    expect(checkMatch(CIVS, { ...rivers, egypt: 'indus', indus: 'nile' }, arts)).toMatchObject({ mistake: 'wrongRiver' });
    expect(checkMatch(CIVS, rivers, { ...arts, shang: 'seal', indus: 'oracle' })).toMatchObject({ mistake: 'wrongArtifact' });
  });
});
