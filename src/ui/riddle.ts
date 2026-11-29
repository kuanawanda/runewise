/**
 * The riddle panel: fraction bars, answer boxes, Echo's free hint ladder and
 * Phoenix Feather retries. It only reports what happened; the caller decides
 * what that means for XP, the learner model and the learning log.
 */
import type { Frac } from '../learning/fraction';
import { F, numeratorOver, reduce } from '../learning/fraction';
import type { Outcome } from '../learning/learner';
import { outcomeFor } from '../learning/outcome';
import { validateEntry, type Mistake, type Riddle } from '../learning/riddles';
import { $, fbar, markup, reslice, segs } from './markup';

export interface RiddleOptions {
  /** Battle riddles end on a miss (unless a feather is used); lesson riddles let you keep trying. */
  battle?: boolean;
  /** Echo opens with a hint because the learner model asked for one. */
  offerHint?: boolean;
  lenses: number;
  feathers?: number;
  useLens: () => void;
  useFeather?: () => void;
  owl?: HTMLCanvasElement;
  /** Shown on the main button. */
  goLabel?: string;
  /** Legacy caller option; all three hints, including the example, are now free. */
  freeHints?: number;
  /** Once-per-battle retry supplied by Owl’s Patience. */
  useFreeRetry?: () => void;
}

export interface RiddleResult {
  solved: boolean;
  outcome: Outcome;
  tidy: boolean;
  /** Wrong submits (not counting partial answers). */
  wrong: number;
  hintsUsed: number;
  usedLens: boolean;
  entries: Frac[][];
  mistakes: Mistake[];
  ms: number;
}

const TOUCH = matchMedia('(pointer: coarse)').matches;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function visuals(q: Riddle): string {
  if (q.visual !== undefined) return q.visual;
  const lab = (f: Frac): string => `<span class="lab">${markup(`[${f.n}/${f.d}]`)}</span>`;
  const [a, b] = q.parts;
  if (q.kind === 'simplify' && a) return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'veil')}</div>`;
  if (q.kind === 'addLike' && a && b)
    return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'gold')}</div><div class="vrow">${lab(b)}${fbar(b.n, b.d, 'rose')}</div>` +
      `<div class="vrow"><span class="lab">total</span><div class="fbar leaf" id="qsum">${segs(0, a.d)}</div></div>`;
  if (a && b) return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'gold')}</div><div class="vrow">${lab(b)}${fbar(b.n, b.d, 'rose')}</div>`;
  return '';
}

const MAXLEN = { frac: 3, whole: 7, decimal: 7 } as const;
function blankHtml(i: number, b: Riddle['blanks'][number]): string {
  const kind = b.kind ?? 'frac';
  if (kind !== 'frac') return `<span class="blank one"><input id="qn${i}" data-kind="${kind}" inputmode="${kind === 'decimal' ? 'decimal' : 'numeric'}" autocomplete="off" maxlength="${MAXLEN[kind]}" aria-label="answer ${i + 1}"></span>`;
  const bottom = b.den ? `<span class="fixed">${b.den}</span>` : `<input id="qd${i}" data-kind="frac" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="bottom number ${i + 1}">`;
  return `<span class="blank"><input id="qn${i}" data-kind="frac" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="top number ${i + 1}"><span class="bar"></span>${bottom}</span>`;
}
/** "0.75" → 75/100, "2.5" → 25/10; null if it isn't a plain decimal. */
function parseDecimal(s: string): { n: number; d: number } | null {
  const m = s.trim().match(/^(\d*)(?:\.(\d+))?$/);
  if (!m || (!m[1] && !m[2])) return null;
  const places = m[2]?.length ?? 0;
  return { n: Number((m[1] || '0') + (m[2] ?? '')), d: 10 ** places };
}

export function askRiddle(q: Riddle, opts: RiddleOptions): Promise<RiddleResult> {
  const T_ = window as unknown as Record<string, unknown>;
  if (T_.__RW_TEST__) T_.__rwRiddle = q; // read by the automated playthrough
  const el = $('#quiz');
  el.hidden = false;
  // Style the operators before markup, via placeholders, so HTML attributes (class="...") are never touched.
  let expr = markup(q.expr.replace(/ \+ /g, ' \u0001 ').replace(/ = /g, ' \u0002 '))
    .replace(/\u0001/g, '<span class="op">+</span>').replace(/\u0002/g, '<span class="op">=</span>');
  q.blanks.forEach((b, i) => (expr = expr.replace(`%${i}`, blankHtml(i, b))));
  const hasDecimal = q.blanks.some(b => b.kind === 'decimal');
  const choices = q.choices ?? [];
  const entry = choices.length
    ? `<div class="qrow center qchoices">${choices.map((c, i) => `<button type="button" class="qbtn qchoice" data-c="${i}"><kbd>${i + 1}</kbd> ${markup(c)}</button>`).join('')}</div>`
    : `<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}${hasDecimal ? '<button type="button" data-k=".">.</button>' : ''}<button type="button" data-k="del">Del</button><button type="button" data-k="next">Next box</button></div>`;
  el.innerHTML = `<h3>${q.title}</h3><div class="qprompt">${markup(q.prompt)}</div><div class="qvis">${visuals(q)}</div>
    ${q.expr ? `<div class="qexpr">${expr}</div>` : ''}
    ${entry}
    <div class="qrow">${choices.length ? '' : `<button type="button" class="qbtn go" id="qGo">${opts.goLabel ?? 'Answer'} <kbd>Enter</kbd></button>`}<button type="button" class="qbtn" id="qHint">Ask Echo <kbd>H</kbd></button><span class="dim small">${choices.length ? `Pick an answer, or press 1–${choices.length}` : 'Tab or / moves between boxes'}</span></div>
    <div class="qfb" id="qfb" aria-live="polite"></div><div id="qh"></div>`;

  const inputs = [...el.querySelectorAll<HTMLInputElement>('input')];
  const start = performance.now();
  const entries: Frac[][] = [];
  const mistakes: Mistake[] = [];
  let focus = 0, hintLevel = 0, helped = false, wrong = 0, usedLens = false, closed = false;
  let feathers = opts.feathers ?? 0, freeRetry = !!opts.useFreeRetry, awaitingRetry = false;

  const bars = (): HTMLElement[] => [...el.querySelectorAll<HTMLElement>('.qvis .fbar')];
  const resliceBoth = (): void => {
    const [a, b] = q.parts, D = q.answer.d;
    if (a && b) { reslice(bars()[0], numeratorOver(a, D), D); reslice(bars()[1], numeratorOver(b, D), D); }
  };
  const feedback = (html: string, cls: string): void => { const f = $('#qfb'); f.className = `qfb ${cls}`; f.innerHTML = html; };
  const owlNote = (html: string): void => {
    const d = document.createElement('div');
    d.className = 'qhint';
    d.innerHTML = `<canvas width="48" height="48"></canvas><div>${html}</div>`;
    const g = d.querySelector('canvas')!.getContext('2d')!;
    if (opts.owl) g.drawImage(opts.owl, 0, 0, 48, 48);
    $('#qh').replaceChildren(d);
  };
  const nextBox = (): void => { if (!inputs.length) return; focus = (focus + 1) % inputs.length; inputs[focus]!.focus(); inputs[focus]!.select(); };

  return new Promise(resolve => {
    const finish = (solved: boolean, tidy = false): void => {
      closed = true;
      window.removeEventListener('keydown', onKey);
      const outcome: Outcome = outcomeFor(solved, wrong, helped);
      const result: RiddleResult = { solved, outcome, tidy, wrong, hintsUsed: Math.min(hintLevel, 3), usedLens, entries, mistakes, ms: Math.round(performance.now() - start) };
      setTimeout(() => { el.hidden = true; resolve(result); }, REDUCED ? 300 : solved ? 1300 : 1500);
    };

    function hint(free = false): void {
      if (closed) return;
      if (awaitingRetry) return;
      if (hintLevel < 3) {
        hintLevel++;
        helped = true;
        owlNote(`${free ? '<b>Let’s try one together.</b> ' : ''}${markup(q.hints[hintLevel - 1]!)}`);
        if (q.kind === 'addUnlike' && hintLevel >= 2 && q.blanks.length === 1) resliceBoth();
      }
      if (hintLevel === 3) ($('#qHint') as HTMLButtonElement).disabled = true;
      if (!TOUCH) inputs[focus]?.focus();
    }

    function submit(): void {
      if (closed || awaitingRetry || choices.length) return;
      const raw = q.blanks.map((b, i) => {
        const top = ($(`#qn${i}`) as HTMLInputElement).value;
        if (b.kind === 'whole') return { n: top.trim() === '' ? NaN : Number(top), d: 1 };
        if (b.kind === 'decimal') return parseDecimal(top) ?? { n: NaN, d: 1 };
        return { n: parseInt(top, 10), d: b.den ?? parseInt(($(`#qd${i}`) as HTMLInputElement).value, 10) };
      });
      const problem = validateEntry(raw);
      if (problem) { feedback(problem, 'no'); return; }
      judge(raw.map(v => F(v.n, v.d)));
    }

    /** Multiple choice: choice i is checked as [i/1]. A wrong pick in a lesson is greyed out so the next try is a new one. */
    function pick(i: number): void {
      if (closed || awaitingRetry || i < 0 || i >= choices.length) return;
      const b = el.querySelector<HTMLButtonElement>(`[data-c="${i}"]`);
      if (b?.disabled) return;
      const ok = judge([F(i, 1)]);
      if (!ok && b && !opts.battle) b.disabled = true;
    }

    /** Checks one set of values and reacts; true when right. */
    function judge(vals: Frac[]): boolean {
      entries.push(vals);
      const r = q.check(vals);
      if (r.ok) {
        feedback(markup(r.msg), 'ok');
        if (q.kind === 'simplify') { const b = bars()[0]; if (b) { b.className = 'fbar teal'; const s = reduce(q.parts[0]!); reslice(b, s.n, s.d); } }
        else if (q.kind === 'addLike') reslice(document.getElementById('qsum'), q.answer.n, q.answer.d);
        else resliceBoth();
        finish(true, r.tidy ?? false);
        return true;
      }
      mistakes.push(r.mistake);
      if (r.partial) { helped = true; feedback(markup(r.msg), 'no'); return false; }
      wrong++;
      feedback(`${markup(r.msg)} <span class="dim">${wrong === 1 ? "+1 effort XP for this riddle" : "Keep trying — effort XP already earned"}</span>`, 'no');
      if (!opts.battle) { if (hintLevel === 0) hint(); return false; }
      if (freeRetry) {
        freeRetry = false; opts.useFreeRetry!();
        owlNote('Owl’s Patience: take one free retry. Your turn is safe.');
        return false;
      }
      if (feathers > 0 && opts.useFeather) {
        awaitingRetry = true;
        owlNote(`Use a <b>Phoenix Feather</b> to try again without losing your turn? You have ${feathers}. <button type="button" class="qbtn" id="qFea">Use it</button> <button type="button" class="qbtn" id="qNo">No thanks</button>`);
        $('#qFea').onclick = () => { awaitingRetry = false; feathers--; opts.useFeather!(); $('#qh').innerHTML = ''; feedback('The feather glows. Try again!', 'ok'); inputs[0]?.focus(); };
        $('#qNo').onclick = () => finish(false);
      } else finish(false);
      return false;
    }

    const onKey = (e: KeyboardEvent): void => {
      if (closed) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); submit(); }
      else if (e.key === '/') { e.preventDefault(); nextBox(); }
      else if (e.code === 'KeyH') { e.preventDefault(); hint(); }
      else if (choices.length && /^[1-9]$/.test(e.key)) { e.preventDefault(); pick(Number(e.key) - 1); }
    };
    inputs.forEach((inp, i) => {
      inp.addEventListener('focus', () => (focus = i));
      const kind = inp.dataset.kind as keyof typeof MAXLEN;
      inp.addEventListener('input', () => (inp.value = (kind === 'decimal' ? inp.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1') : inp.value.replace(/\D/g, '')).slice(0, MAXLEN[kind])));
    });
    el.querySelectorAll<HTMLButtonElement>('.keypad button').forEach(b => (b.onclick = () => {
      const k = b.dataset.k!, inp = inputs[focus]!;
      if (k === 'next') nextBox();
      else if (k === 'del') inp.value = inp.value.slice(0, -1);
      else if (k === '.' && (inp.dataset.kind !== 'decimal' || inp.value.includes('.'))) return;
      else if (inp.value.length < MAXLEN[inp.dataset.kind as keyof typeof MAXLEN]) inp.value += k;
    }));
    el.querySelectorAll<HTMLButtonElement>('[data-c]').forEach(b => (b.onclick = () => pick(Number(b.dataset.c))));
    const go = el.querySelector<HTMLButtonElement>('#qGo');
    if (go) go.onclick = () => submit();
    $('#qHint').onclick = () => hint();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
    if (!TOUCH) setTimeout(() => inputs[0]?.focus(), 30);
    if (q.kind === 'addUnlike' && q.blanks.length > 1) setTimeout(resliceBoth, REDUCED ? 0 : 900);
    if (opts.offerHint) hint(true);
  });
}
