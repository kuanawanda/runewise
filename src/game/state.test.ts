import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { F } from '../learning/fraction';
import { addLikeRiddle } from '../learning/riddles';
import { Saves } from '../save/saves';
import { memoryKV } from '../save/store';
import { G, freshSave, logCache, recordRiddle, saveNow, setToaster } from './state';
import type { RiddleResult } from '../ui/riddle';

const question = () => addLikeRiddle(F(2, 5), F(3, 5));
const answer: RiddleResult = { solved: true, outcome: 'ok', tidy: false, wrong: 0, hintsUsed: 0, usedLens: false, entries: [[F(5, 5)]], mistakes: [], ms: 1000 };

beforeEach(() => {
  G.save = freshSave('Review', 0); G.slot = 0; G.demo = false; G.mode = 'explore';
  G.saves = new Saves(memoryKV()); G.persistent = true; G.listeners.clear(); logCache.length = 0;
  G.sessionStart = Date.now();
  vi.stubGlobal('document', { dispatchEvent: vi.fn() });
  vi.stubGlobal('CustomEvent', class { constructor(public type: string) {} });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); setToaster(() => {}); });

it('keeps demo learning out of the real slot log', async () => {
  const spy = vi.spyOn(G.saves!, 'appendLog');
  G.demo = true;
  recordRiddle(question(), answer, 'demo', true);
  await saveNow();
  expect(spy).not.toHaveBeenCalled();
  expect(logCache).toHaveLength(1);
});

it('does not let a delayed save replace newly loaded state', async () => {
  let release!: () => void;
  vi.spyOn(G.saves!, 'save').mockImplementation(async (_slot, file) => {
    await new Promise<void>(res => { release = res; });
    return { ...file };
  });
  const writing = saveNow();
  const newer = freshSave('New session', 1);
  G.save = newer; G.slot = 1;
  release(); await writing;
  expect(G.save).toBe(newer);
  expect(document.dispatchEvent).not.toHaveBeenCalled();
});

it('retries a failed learning-log write on the next save', async () => {
  const toast = vi.fn(); setToaster(toast);
  const spy = vi.spyOn(G.saves!, 'appendLog').mockRejectedValueOnce(new Error('quota'));
  recordRiddle(question(), answer, 'lesson', true);
  await vi.waitFor(() => expect(toast).toHaveBeenCalled());
  await saveNow();
  expect(spy).toHaveBeenCalledTimes(2);
  expect(await G.saves!.readLog(0)).toHaveLength(1);
});

it('records a corrected answer as completed, with its miss and assistance intact', async () => {
  recordRiddle(question(), { ...answer, outcome: 'bad', wrong: 1, hintsUsed: 2, entries: [[F(5, 10)], [F(5, 5)]], mistakes: ['addedDenominators'] }, 'lesson:correction', true);
  expect(G.save.learner.skills.addLike).toMatchObject({ correct: 1, assistedCorrect: 1, independentCorrect: 0, hintsUsed: 2, streak: 0 });
  expect(G.save.learner.recoveries).toBe(1);
  expect(logCache[0]).toMatchObject({ outcome: 'hint', solved: true, independent: false, firstAttemptCorrect: false, wrongCount: 1, hintsUsed: 2 });
  await saveNow();
  expect((await G.saves!.readLog(0))[0]).toMatchObject({ solved: true, wrongCount: 1 });
});

it('does not double-credit recovery when a prior miss and an in-question correction coincide', () => {
  recordRiddle(question(), { ...answer, solved: false, outcome: 'bad', wrong: 1 }, 'battle:miss', false);
  recordRiddle(question(), { ...answer, outcome: 'bad', wrong: 1 }, 'lesson:correction', true);
  expect(G.save.learner.recoveries).toBe(1);
});

it('records puzzle-style evidence and assistance through the same pipeline', () => {
  recordRiddle({ ...question(), kind: 'composeWhole' }, { ...answer, outcome: 'hint', hintsUsed: 1 }, 'puzzle:lumen', true, { solvedXP: 15 });
  expect(G.save.world.counters.riddles).toBe(1);
  expect(G.save.hero.xp).toBe(15);
  expect(logCache[0]).toMatchObject({ context: 'puzzle:lumen', outcome: 'hint', independent: false, firstAttemptCorrect: true });
});

it.each([1, 20])('caps effort rewards after %i misses in one question', wrong => {
  recordRiddle(question(), { ...answer, outcome: 'hint', wrong }, 'lesson:effort', true);
  expect(G.save.hero.xp).toBe(7); // six for supported completion, one for effort
});

it('awards at most one effort XP for an unsolved question', () => {
  recordRiddle(question(), { ...answer, solved: false, outcome: 'bad', wrong: 20 }, 'battle:effort', false);
  expect(G.save.hero.xp).toBe(1);
});


it.each(['boot', 'title'] as const)('never overwrites slot zero with the placeholder while in %s', async mode => {
  const existing = freshSave('Existing hero', 0);
  existing.hero.xp = 120;
  await G.saves!.save(0, existing);
  G.save = freshSave('Placeholder', 0);
  G.mode = mode;
  const spy = vi.spyOn(G.saves!, 'save');
  await saveNow('hidden');
  expect(spy).not.toHaveBeenCalled();
  expect((await G.saves!.load(0))!.hero).toMatchObject({ name: 'Existing hero', xp: 120 });
});
