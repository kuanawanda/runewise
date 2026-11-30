/** The chapter's final puzzle: choose shards that add up to exactly one whole, on a bar cut into twelfths. */
import { F, add, compare, equal, numeratorOver, reduce, type Frac } from '../../learning/fraction';
import { outcomeFor } from '../../learning/outcome';
import type { Riddle, Mistake } from '../../learning/riddles';
import { $, fracHtml, markup } from '../../ui/markup';
import { sfx } from '../audio';
import { recordRiddle } from '../state';

const COLS = ['#f5c451', '#57d9c9', '#ff8fb1', '#a98ae0', '#96e7a0', '#ffad7a', '#9cc8ee'];

export function shardPuzzle(shards: Frac[]): Promise<void> {
  return new Promise(res => {
    const el = $('#quiz');
    el.hidden = false;
    const sel: number[] = [];
    let tries = 0, hintsUsed = 0, msg = '', cls = '', done = false;
    const started = performance.now(), entries: Frac[][] = [], mistakes: Mistake[] = [];
    const question: Riddle = {
      kind: 'composeWhole', skill: 'addUnlike', title: 'Rebuild the Lumen',
      prompt: 'Choose shards that add up to exactly one whole.', expr: '', blanks: [],
      parts: shards, answer: F(1, 1), hints: ['', '', ''],
      check: values => equal(values.reduce((t, f) => add(t, f), F(0, 1)), F(1, 1))
        ? { ok: true, msg: 'One whole!' } : { ok: false, msg: 'Not one whole yet.', mistake: 'differentAmount' },
    };
    const total = (): Frac => sel.reduce((t, i) => add(t, shards[i]!), F(0, 12));
    const render = (): void => {
      const cells: string[] = [];
      for (const i of sel) for (let k = 0; k < numeratorOver(shards[i]!, 12); k++) cells.push(COLS[i % COLS.length]!);
      const over = cells.length > 12;
      el.innerHTML = `<h3>Rebuild the Lumen</h3><div class="qprompt">Choose shards that add up to exactly <span class="hl">one whole</span>. The bar is cut into twelfths.</div>
        <div class="fbar big">${Array.from({ length: 12 }, (_, k) => `<i style="${cells[k] ? `background:${cells[k]}` : ''}"></i>`).join('')}</div>
        ${over ? '<div class="no">Too much! The pieces spill over the edge.</div>' : ''}
        <div class="cards">${shards.map((f, i) => `<button type="button" class="rune ${sel.includes(i) ? 'sel' : ''}" data-i="${i}" style="border-color:${COLS[i % COLS.length]}">${fracHtml(f.n, f.d)}</button>`).join('')}
        <button type="button" class="rune go" id="pzGo">Rebuild</button></div>
        <div class="qrow"><button type="button" class="qbtn" id="pzHint">Ask Echo <kbd>H</kbd></button><span class="dim small">Click shards to pick them. Rebuild checks your answer.</span></div>
        <div class="qfb ${cls}" aria-live="polite">${msg}</div>`;
      el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => (b.onclick = () => toggle(Number(b.dataset.i))));
      ($('#pzGo') as HTMLButtonElement).onclick = submit;
      ($('#pzHint') as HTMLButtonElement).onclick = hint;
    };
    const toggle = (i: number): void => { if (done) return; const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else sel.push(i); msg = ''; sfx('blip'); render(); };
    const hint = (): void => { if (done) return; hintsUsed = 1; msg = markup('Echo: Try a big piece first, like [1/2]. In twelfths, [1/2] = [6/12], so you need [6/12] more.'); cls = 'dim'; render(); };
    const submit = (): void => {
      if (done) return;
      const t = total();
      if (!sel.length) { msg = 'Pick some shards first.'; cls = 'no'; render(); return; }
      tries++;
      entries.push(sel.map(i => shards[i]!));
      if (equal(t, F(1, 1))) {
        done = true; sfx('perfect');
        recordRiddle(question, {
          solved: true, outcome: outcomeFor(true, tries - 1, hintsUsed > 0), tidy: false,
          wrong: tries - 1, hintsUsed, usedLens: false, entries, mistakes,
          ms: Math.round(performance.now() - started),
        }, 'puzzle:lumen', true, { solvedXP: 15 });
        msg = `Every piece fits: ${sel.map(i => fracHtml(shards[i]!.n, shards[i]!.d)).join(' + ')} = one whole! <span class="hl">+15 XP</span>`; cls = 'ok';
        render();
        window.removeEventListener('keydown', onKey);
        setTimeout(() => { el.hidden = true; res(); }, 2200);
      } else if (compare(t, F(1, 1)) > 0) { mistakes.push('differentAmount'); sfx('bad'); const r = reduce(t); msg = `That’s ${fracHtml(r.n, r.d)}, more than one whole. Take a shard out.`; cls = 'no'; render(); }
      else { mistakes.push('differentAmount'); sfx('bad'); const r = reduce(t); msg = `That’s ${fracHtml(r.n, r.d)}. Not whole yet.`; cls = 'no'; render(); }
    };
    const onKey = (e: KeyboardEvent): void => { if (e.code === 'KeyH') hint(); else if (e.code === 'Enter') submit(); };
    render();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}
