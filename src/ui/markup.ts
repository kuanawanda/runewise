/** Renders the tiny text markup used by dialog and riddles: [3/4] → stacked fraction, *word* → highlight. */
export const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const fracHtml = (n: number | string, d: number | string): string => `<span class="frac"><b>${n}</b><b>${d}</b></span>`;

export function markup(text: string): string {
  return esc(text)
    .replace(/\[(\d+)\/(\d+)\]/g, (_, a: string, b: string) => fracHtml(a, b))
    .replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
}

/** Typewriter units: a fraction is revealed whole, never as transient adjacent digits. */
export function dialogTokens(text: string): string[] {
  const tokens: string[] = [];
  for (const m of text.matchAll(/\[(\d+)\/(\d+)\]|\*([^*]+)\*|([\s\S])/gu)) {
    if (m[1] !== undefined) tokens.push(fracHtml(m[1], m[2]!));
    else if (m[3] !== undefined) tokens.push(...dialogTokens(m[3]).map(t => `<span class="hl">${t}</span>`));
    else tokens.push(esc(m[4]!));
  }
  return tokens;
}

/** Plain text version, for screen readers and logs. */
export const plain = (text: string): string => text.replace(/\[(\d+)\/(\d+)\]/g, '$1/$2').replace(/\*/g, '');

export function segs(n: number, d: number): string {
  let s = '';
  for (let i = 0; i < d; i++) s += `<i class="${i < n ? 'on' : ''}"></i>`;
  return s;
}

export const fbar = (n: number, d: number, cls = ''): string => `<div class="fbar ${cls}">${segs(n, d)}</div>`;

export function reslice(el: Element | null | undefined, n: number, d: number): void {
  if (!el) return;
  el.innerHTML = segs(n, d);
  el.classList.remove('flash');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('flash');
}

export const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element ${sel}`);
  return el;
};
