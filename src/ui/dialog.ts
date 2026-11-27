/**
 * Dialog box: typewriter text with a portrait, and simple choice menus.
 * Space / Enter / Z / click advances; arrows move through choices.
 */
import { $, markup, plain } from './markup';

let portraits: Record<string, HTMLCanvasElement> = {};
export function setPortraits(p: Record<string, HTMLCanvasElement>): void { portraits = p; }

let charMs = 22;
export function setTextSpeed(speed: 'slow' | 'normal' | 'fast'): void { charMs = speed === 'slow' ? 40 : speed === 'fast' ? 8 : 22; }

const ADVANCE = new Set(['Space', 'Enter', 'NumpadEnter', 'KeyZ']);

function show(name: string, portrait?: string): void {
  const box = $('#dialog');
  box.hidden = false;
  $('#dname').textContent = name;
  const cv = $<HTMLCanvasElement>('#portrait');
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cv.width, cv.height);
  const img = portrait ? portraits[portrait] : undefined;
  cv.hidden = !img;
  if (img) g.drawImage(img, Math.floor((cv.width - img.width) / 2), Math.floor((cv.height - img.height) / 2));
}

export function closeDialog(): void {
  $('#dialog').hidden = true;
  $('#choices').innerHTML = '';
}

/** Shows one line and resolves when the player advances past it. */
export function say(name: string, text: string, portrait?: string): Promise<void> {
  show(name, portrait);
  const line = $('#dline'), more = $('#dmore');
  $('#choices').innerHTML = '';
  more.hidden = true;
  line.setAttribute('aria-label', plain(text));
  const full = markup(text);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Promise(resolve => {
    let shown = reduced ? plain(text).length : 0;
    const total = plain(text).length;
    let timer = 0;
    const render = (): void => {
      if (shown >= total) { line.innerHTML = full; more.hidden = false; return; }
      line.textContent = plain(text).slice(0, shown);
    };
    const tick = (): void => { shown++; render(); if (shown < total) timer = window.setTimeout(tick, charMs); };
    const advance = (): void => {
      if (shown < total) { shown = total; window.clearTimeout(timer); render(); return; }
      cleanup();
      resolve();
    };
    const onKey = (e: KeyboardEvent): void => { if (ADVANCE.has(e.code)) { e.preventDefault(); advance(); } };
    const onClick = (): void => advance();
    const cleanup = (): void => { window.removeEventListener('keydown', onKey); $('#dialog').removeEventListener('click', onClick); };
    window.addEventListener('keydown', onKey);
    $('#dialog').addEventListener('click', onClick);
    render();
    if (shown < total) timer = window.setTimeout(tick, charMs);
  });
}

/** Shows a question with choices; resolves with the chosen index. */
export function choose(name: string, text: string, options: string[], portrait?: string): Promise<number> {
  show(name, portrait);
  $('#dline').innerHTML = markup(text);
  $('#dmore').hidden = true;
  const box = $('#choices');
  box.innerHTML = options.map((o, i) => `<button type="button" class="mbtn" data-i="${i}">${markup(o)}</button>`).join('');
  const buttons = [...box.querySelectorAll<HTMLButtonElement>('button')];
  let sel = 0;
  const mark = (): void => buttons.forEach((b, i) => b.classList.toggle('sel', i === sel));
  mark();
  return new Promise(resolve => {
    const done = (i: number): void => { window.removeEventListener('keydown', onKey); box.innerHTML = ''; resolve(i); };
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel + options.length - 1) % options.length; mark(); e.preventDefault(); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % options.length; mark(); e.preventDefault(); }
      else if (ADVANCE.has(e.code)) { e.preventDefault(); done(sel); }
    };
    buttons.forEach((b, i) => (b.onclick = ev => { ev.stopPropagation(); done(i); }));
    // Let the key that opened the menu finish before listening, so it doesn't pick option 0.
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}
