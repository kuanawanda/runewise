import { clearHeld } from '../../game/input';
/** A modal owns its keyboard, focus, speech, and close lifecycle. */
export function mount(title: string): { root: HTMLElement; close: () => void } {
  const before = document.activeElement as HTMLElement | null;
  const root = document.createElement('section');
  root.className = 'story-reader'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', title);
  root.tabIndex = -1;
  document.body.append(root);
  clearHeld();
  const trap = (e: KeyboardEvent): void => {
    e.stopPropagation();
    if (e.key !== 'Tab') return;
    const list = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], textarea, select:not(:disabled), summary')].filter(el => el.getClientRects().length);
    if (!list.length) { e.preventDefault(); root.focus(); return; }
    if (e.shiftKey && (document.activeElement === list[0] || !root.contains(document.activeElement))) { e.preventDefault(); list.at(-1)!.focus(); }
    else if (!e.shiftKey && (document.activeElement === list.at(-1) || !root.contains(document.activeElement))) { e.preventDefault(); list[0]!.focus(); }
  };
  root.addEventListener('keydown', trap);
  root.focus();
  return { root, close: () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); root.remove(); clearHeld(); before?.focus(); } };
}

