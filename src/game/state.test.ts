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
  G.save = freshSave('Review', 0); G.slot = 0; G.demo = false;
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
