/**
 * The riddle panel: fraction bars, answer boxes, Echo's hint ladder, Lens of
 * Clues and Phoenix Feather. It only reports what happened; the caller decides
 * what that means for XP, the learner model and the learning log.
 */
import type { Frac } from '../learning/fraction';
import { F, numeratorOver, reduce } from '../learning/fraction';
import type { Outcome } from '../learning/learner';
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
  /** Hints Echo gives before a Lens is needed (2 by default; 3 makes the worked example free). */
  freeHints?: number;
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
  const lab = (f: Frac): string => `<span class="lab">${markup(`[${f.n}/${f.d}]`)}</span>`;
  const [a, b] = q.parts;
  if (q.kind === 'simplify' && a) return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'veil')}</div>`;
  if (q.kind === 'addLike' && a && b)
    return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'gold')}</div><div class="vrow">${lab(b)}${fbar(b.n, b.d, 'rose')}</div>` +
      `<div class="vrow"><span class="lab">total</span><div class="fbar leaf" id="qsum">${segs(0, a.d)}</div></div>`;
  if (a && b) return `<div class="vrow">${lab(a)}${fbar(a.n, a.d, 'gold')}</div><div class="vrow">${lab(b)}${fbar(b.n, b.d, 'rose')}</div>`;
  return '';
}

function blankHtml(i: number, den?: number): string {
  const bottom = den ? `<span class="fixed">${den}</span>` : `<input id="qd${i}" inputmode="numeric" autocomplete="off" maxlength="2" aria-label="bottom number ${i + 1}">`;
  return `<span class="blank"><input id="qn${i}" inputmode="numeric" autocomplete="off" maxlength="2" aria-label="top number ${i + 1}"><span class="bar"></span>${bottom}</span>`;
}

export function askRiddle(q: Riddle, opts: RiddleOptions): Promise<RiddleResult> {
  const T_ = window as unknown as Record<string, unknown>;
  if (T_.__RW_TEST__) T_.__rwRiddle = q; // read by the automated playthrough
  const el = $('#quiz');
  el.hidden = false;
  // Style the operators before markup, via placeholders, so HTML attributes (class="...") are never touched.
  let expr = markup(q.expr.replace(/ \+ /g, ' \u0001 ').replace(/ = /g, ' \u0002 '))
    .replace(/\u0001/g, '<span class="op">+</span>').replace(/\u0002/g, '<span class="op">=</span>');
  q.blanks.forEach((b, i) => (expr = expr.replace(`%${i}`, blankHtml(i, b.den))));
  el.innerHTML = `<h3>${q.title}</h3><div class="qprompt">${markup(q.prompt)}</div><div class="qvis">${visuals(q)}</div>
    <div class="qexpr">${expr}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del">Del</button><button type="button" data-k="next">Next box</button></div>
    <div class="qrow"><button type="button" class="qbtn go" id="qGo">${opts.goLabel ?? 'Answer'} <kbd>Enter</kbd></button><button type="button" class="qbtn" id="qHint">Ask Echo <kbd>H</kbd></button><span class="dim small">Tab or / moves between boxes</span></div>
    <div class="qfb" id="qfb" aria-live="polite"></div><div id="qh"></div>`;

  const inputs = [...el.querySelectorAll<HTMLInputElement>('input')];
  const start = performance.now();
  const entries: Frac[][] = [];
  const mistakes: Mistake[] = [];
  let focus = 0, hintLevel = 0, helped = false, wrong = 0, usedLens = false, closed = false;
  let lenses = opts.lenses, feathers = opts.feathers ?? 0;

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
  const nextBox = (): void => { focus = (focus + 1) % inputs.length; inputs[focus]!.focus(); inputs[focus]!.select(); };

  return new Promise(resolve => {
    const finish = (solved: boolean, tidy = false): void => {
      closed = true;
      window.removeEventListener('keydown', onKey);
      const outcome: Outcome = wrong > 0 ? 'bad' : helped ? 'hint' : 'ok';
      const result: RiddleResult = { solved, outcome, tidy, wrong, hintsUsed: Math.min(hintLevel, 3), usedLens, entries, mistakes, ms: Math.round(performance.now() - start) };
      setTimeout(() => { el.hidden = true; resolve(result); }, REDUCED ? 300 : solved ? 1300 : 1500);
    };

    function hint(free = false): void {
      if (closed) return;
      const free_ = Math.min(3, opts.freeHints ?? 2);
      if (hintLevel < free_) {
        hintLevel++;
        helped = true;
        owlNote(`${free ? '<b>Let’s try one together.</b> ' : ''}${markup(q.hints[hintLevel - 1]!)}`);
        if (q.kind === 'addUnlike' && hintLevel >= 2 && q.blanks.length === 1) resliceBoth();
      } else if (hintLevel === 2) {
        if (lenses > 0) {
          owlNote(`I’m out of hoots. Use a <b>Lens of Clues</b> for a worked example? You have ${lenses}. <button type="button" class="qbtn" id="qLens">Use a Lens</button>`);
          $('#qLens').onclick = () => { lenses--; usedLens = true; hintLevel = 3; opts.useLens(); owlNote(markup(q.hints[2])); };
        } else owlNote('I’m out of hoots! A <b>Lens of Clues</b> would show a worked example.');
      }
      if (!TOUCH) inputs[focus]?.focus();
    }

    function submit(): void {
      if (closed) return;
      const raw = q.blanks.map((b, i) => ({
        n: parseInt(($(`#qn${i}`) as HTMLInputElement).value, 10),
        d: b.den ?? parseInt(($(`#qd${i}`) as HTMLInputElement).value, 10),
      }));
      const problem = validateEntry(raw);
      if (problem) { feedback(problem, 'no'); return; }
      const vals = raw.map(v => F(v.n, v.d));
      entries.push(vals);
      const r = q.check(vals);
      if (r.ok) {
        feedback(markup(r.msg), 'ok');
        if (q.kind === 'simplify') { const b = bars()[0]; if (b) { b.className = 'fbar teal'; const s = reduce(q.parts[0]!); reslice(b, s.n, s.d); } }
        else if (q.kind === 'addLike') reslice(document.getElementById('qsum'), q.answer.n, q.answer.d);
        else resliceBoth();
        finish(true, r.tidy ?? false);
        return;
      }
      mistakes.push(r.mistake);
      if (r.partial) { helped = true; feedback(markup(r.msg), 'no'); return; }
      wrong++;
      feedback(`${markup(r.msg)} <span class="dim">+3 XP for trying</span>`, 'no');
      if (!opts.battle) { if (hintLevel === 0) hint(); return; }
      if (feathers > 0 && opts.useFeather) {
        owlNote(`Use a <b>Phoenix Feather</b> to try again without losing your turn? You have ${feathers}. <button type="button" class="qbtn" id="qFea">Use it</button> <button type="button" class="qbtn" id="qNo">No thanks</button>`);
        $('#qFea').onclick = () => { feathers--; opts.useFeather!(); $('#qh').innerHTML = ''; feedback('The feather glows. Try again!', 'ok'); inputs[0]?.focus(); };
        $('#qNo').onclick = () => finish(false);
      } else finish(false);
    }

    const onKey = (e: KeyboardEvent): void => {
      if (closed) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); submit(); }
      else if (e.key === '/') { e.preventDefault(); nextBox(); }
      else if (e.code === 'KeyH') { e.preventDefault(); hint(); }
    };
    inputs.forEach((inp, i) => {
      inp.addEventListener('focus', () => (focus = i));
      inp.addEventListener('input', () => (inp.value = inp.value.replace(/\D/g, '').slice(0, 2)));
    });
    el.querySelectorAll<HTMLButtonElement>('.keypad button').forEach(b => (b.onclick = () => {
      const k = b.dataset.k!, inp = inputs[focus]!;
      if (k === 'next') nextBox();
      else if (k === 'del') inp.value = inp.value.slice(0, -1);
      else if (inp.value.length < 2) inp.value += k;
    }));
    $('#qGo').onclick = () => submit();
    $('#qHint').onclick = () => hint();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
    if (!TOUCH) setTimeout(() => inputs[0]?.focus(), 30);
    if (q.kind === 'addUnlike' && q.blanks.length > 1) setTimeout(resliceBoth, REDUCED ? 0 : 900);
    if (opts.offerHint) hint(true);
  });
}
