// @vitest-environment happy-dom
import { beforeAll, afterEach, expect, it } from 'vitest';
import { initInput, onAction, clearHeld, currentDir } from './input';

beforeAll(initInput);
afterEach(clearHeld);

it('consumes a world Enter before it can activate a newly focused lesson button', () => {
  const button = document.createElement('button');
  button.textContent = 'Continue';
  const off = onAction(action => { if (action === 'ok') { document.body.append(button); button.focus(); } });
  const event = new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true });
  document.body.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(button);
  off(); button.remove();
});

it('keeps movement stopped after a blocked exit until a fresh press', () => {
  const key = (repeat: boolean) => window.dispatchEvent(new KeyboardEvent('keydown', {code:'ArrowRight',repeat}));
  key(false); expect(currentDir()).toBe('right');
  key(true); expect(currentDir()).toBe('right');
  clearHeld();
  key(true); key(true); expect(currentDir()).toBeNull();
  window.dispatchEvent(new KeyboardEvent('keyup', {code:'ArrowRight'}));
  key(false); expect(currentDir()).toBe('right');
});
