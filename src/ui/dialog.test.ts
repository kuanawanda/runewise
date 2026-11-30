// @vitest-environment happy-dom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { choose, runConversation, say } from './dialog';
import { dialogTokens } from './markup';

const key = (code: string, repeat = false) => window.dispatchEvent(new KeyboardEvent('keydown', { code, repeat }));
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="dialog" hidden><canvas id="portrait"></canvas><div id="dname"></div><div id="dline"></div><div id="choices"></div><div id="dmore"></div></div>';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect() {}, drawImage() {}, imageSmoothingEnabled: true } as unknown as CanvasRenderingContext2D);
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.restoreAllMocks(); });
it('reveals a complete stacked fraction as one unit during typing', async () => {
  const p = say('Echo', '[2/3] of a pie');
  await vi.advanceTimersByTimeAsync(22);
  const fraction = document.querySelector('#dline .frac');
  expect(fraction?.innerHTML).toBe('<b>2</b><b>3</b>');
  expect(document.querySelector('#dline')?.getAttribute('aria-label')).toBe('2/3 of a pie');
  key('Enter'); key('Enter'); await p;
  expect(document.querySelector<HTMLElement>('#dialog')?.hidden).toBe(true);
});
it('escapes text and keeps fractions atomic inside emphasis', () => {
  expect(dialogTokens('*[12/13]*')[0]).toBe('<span class="hl"><span class="frac"><b>12</b><b>13</b></span></span>');
  expect(dialogTokens('<img>').join('')).toBe('&lt;img&gt;');
});
it('cancels an optional NPC conversation without continuing its rewards or leaving a caption', async () => {
  const reward = vi.fn();
  const p = runConversation(async () => { await say('Tamsin', 'A pie riddle?'); reward(); }, { cancelable: true });
  key('Escape'); await p;
  await vi.runAllTimersAsync();
  expect(reward).not.toHaveBeenCalled();
  expect(document.querySelector<HTMLElement>('#dialog')?.hidden).toBe(true);
});
it('cancels NPC choices and removes their listeners', async () => {
  const action = vi.fn();
  const p = runConversation(async () => { action(await choose('Tamsin', 'Ready?', ['Yes', 'Later'])); }, { cancelable: true });
  await vi.advanceTimersByTimeAsync(0);
  key('Escape'); await p;
  key('Enter');
  expect(action).not.toHaveBeenCalled();
  expect(document.querySelector('#choices')?.innerHTML).toBe('');
});
it('ignores held-key repeats and closes the final NPC line', async () => {
  const p = runConversation(async () => { await say('Tamsin', 'Hello'); });
  key('Enter', true);
  expect(document.querySelector('#dline')?.innerHTML).toBe('');
  key('Enter'); key('Enter'); await p;
  expect(document.querySelector<HTMLElement>('#dialog')?.hidden).toBe(true);
});

it('does not abandon a required story script when Escape advances its line', async () => {
  const next = vi.fn();
  const p = runConversation(async () => { await say('Hollis', 'Start the quest.'); next(); });
  key('Escape'); key('Escape'); await p;
  expect(next).toHaveBeenCalledOnce();
});
