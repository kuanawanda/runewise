/** Keyboard/touch menu in an FF-style window: arrows move, Space/Enter pick, Esc backs out. */
export interface MenuItem { label: string; sub?: string; disabled?: boolean; right?: string; guide?: boolean | (() => boolean) }

const OK = new Set(['Space', 'Enter', 'NumpadEnter', 'KeyZ']);
const BACK = new Set(['Escape', 'KeyX', 'Backspace']);

/** Resolves with the chosen index, or -1 when cancelled (only if `cancel`). */
export function menu(el: HTMLElement, items: MenuItem[], opts: { cancel?: boolean; title?: string; start?: number } = {}): Promise<number> {
  el.hidden = false;
  let sel = Math.max(0, items.findIndex((it, i) => !it.disabled && i >= (opts.start ?? 0)));
  return new Promise(resolve => {
    const render = (): void => {
      el.innerHTML = (opts.title ? `<div class="mtitle">${opts.title}</div>` : '') + items.map((it, i) =>
        `<button type="button" class="mbtn${i === sel ? ' sel' : ''}${(typeof it.guide === 'function' ? it.guide() : it.guide) && !it.disabled ? ' battle-guide-target' : ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}><span class="ml">${it.label}${it.sub ? ` <small>${it.sub}</small>` : ''}</span>${it.right ? `<span class="mr">${it.right}</span>` : ''}</button>`).join('');
      el.querySelectorAll<HTMLButtonElement>('.mbtn').forEach(b => (b.onclick = ev => { ev.stopPropagation(); done(Number(b.dataset.i)); }));
    };
    const move = (d: number): void => {
      for (let k = 0; k < items.length; k++) {
        sel = (sel + d + items.length) % items.length;
        if (!items[sel]!.disabled) break;
      }
      render();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement && !el.contains(e.target)) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); move(-1); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); move(1); }
      else if (OK.has(e.code)) { e.preventDefault(); if (!items[sel]?.disabled) done(sel); }
      else if (opts.cancel && BACK.has(e.code)) { e.preventDefault(); done(-1); }
    };
    const done = (i: number): void => { window.removeEventListener('keydown', onKey); resolve(i); };
    render();
    // let the key that opened the menu finish first
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}
