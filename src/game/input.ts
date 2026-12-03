/**
 * Keyboard and touch input for the overworld. DOM panels (dialog, riddles,
 * menus) listen for their own keys; this module tracks held directions and
 * emits one-shot actions, ignoring keys typed into text fields.
 */
export type Dir4 = 'up' | 'down' | 'left' | 'right';
export type Action = Dir4 | 'ok' | 'back' | 'sheet' | 'journal' | 'brain' | 'map' | 'mute' | 'hint' | 'fx';

const KEYMAP: Record<string, Action> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', KeyZ: 'ok', Escape: 'back', KeyX: 'back',
  KeyC: 'sheet', KeyJ: 'journal', KeyB: 'brain', KeyM: 'map', KeyN: 'mute', KeyH: 'hint', KeyF: 'fx',
};
const DIRS: Dir4[] = ['up', 'down', 'left', 'right'];

export const held = new Set<Dir4>();
const order: Dir4[] = [];
const listeners = new Set<(a: Action) => void>();
export const onAction = (f: (a: Action) => void): (() => void) => { listeners.add(f); return () => listeners.delete(f); };
export function emit(a: Action): void { for (const f of [...listeners]) f(a); }

export function press(d: Dir4): void { if (!held.has(d)) { held.add(d); order.push(d); } }
export function release(d: Dir4): void { held.delete(d); const i = order.lastIndexOf(d); if (i >= 0) order.splice(i, 1); }
/** The most recently pressed direction still held. */
export const currentDir = (): Dir4 | null => order[order.length - 1] ?? null;
export function clearHeld(): void { held.clear(); order.length = 0; }

const typing = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable);

export function initInput(): void {
  window.addEventListener('keydown', e => {
    if (typing(e.target)) return;
    const a = KEYMAP[e.code];
    if (!a) return;
    // Movement uses held state. A modal or blocked exit clears that state;
    // keyboard autorepeat must not re-arm it before the player presses again.
    if (DIRS.includes(a as Dir4)) { e.preventDefault(); if (!e.repeat) { press(a as Dir4); emit(a); } return; }
    // Enter can open a modal and focus its first button during this event.
    // Cancel the original world's default action so it cannot also activate
    // that newly focused button and skip the first line of the tutorial.
    if (e.code === 'Space' || (a === 'ok' && !(e.target instanceof HTMLElement && e.target.closest('button, a')))) e.preventDefault();
    if (!e.repeat) emit(a);
  });
  window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a && DIRS.includes(a as Dir4)) release(a as Dir4); });
  window.addEventListener('blur', clearHeld);
}

/** On-screen d-pad and buttons for touch screens. */
export function initTouch(root: HTMLElement): void {
  root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b => {
    const d = b.dataset.dir as Dir4;
    const on = (e: Event): void => { e.preventDefault(); press(d); emit(d); };
    const off = (e: Event): void => { e.preventDefault(); release(d); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('pointercancel', off);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const a = b.dataset.act as Action;
    // Touch "A" should also advance dialog and confirm menus, which listen for keys.
    if (a === 'ok') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    else if (a === 'back') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
    else emit(a);
  }));
}
