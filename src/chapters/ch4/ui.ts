/**
 * Chapter 4 UI: styles for its riddle pictures and cards, and the Old Miller's
 * Sieve (the Sieve of Eratosthenes on a 1–100 board, enrichment for 4.OA.B.4).
 */
import { openPanel } from '../../game/ui/panels';
import { sfx } from '../../game/audio';

const CSS = `
.c4vis { display: flex; flex-direction: column; gap: calc(var(--u) * 2); align-items: center; }
.c4row { display: flex; align-items: center; gap: calc(var(--u) * 3); }
.c4wrap { flex-wrap: wrap; justify-content: center; }
.c4lab { min-width: 5.5em; text-align: right; color: var(--dim); }
.c4big { font-size: 1.3em; color: var(--gold); font-weight: 800; }
.c4cap { color: var(--dim); font-size: .85em; }
.c4i { width: calc(var(--u) * 13); height: calc(var(--u) * 15); }
.c4s { width: calc(var(--u) * 4.5); height: calc(var(--u) * 4.5); }
.c4seeds { display: flex; flex-wrap: wrap; max-width: 24em; gap: 1px; }
.c4t { width: calc(var(--u) * 8); height: calc(var(--u) * 9.5); }
.c4bunch { max-width: 30em; gap: 0; }
.c4grid { display: grid; gap: 0; }
.c4g { width: calc(var(--u) * 14); height: calc(var(--u) * 9); }
.c4grp { display: inline-flex; flex-direction: column; align-items: center; padding: 2px 4px; border: 1px dashed #fff4; border-radius: 6px; }
.c4grp.c4left { border-color: var(--warn); }
.c4grp small { color: var(--warn); font-size: .7em; }
.c4dots { display: flex; flex-wrap: wrap; max-width: 3.2em; justify-content: center; gap: 2px; }
.c4d { display: inline-block; width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); border-radius: 50%; background: var(--gold); border: 1px solid var(--ink); }
.c4menu { display: flex; flex-wrap: wrap; gap: .3em .9em; justify-content: center; background: #0b0d2a99; border: 1px solid #fff4; border-radius: 6px; padding: .3em .8em; }
.c4menu b { color: var(--gold); width: 100%; text-align: center; }
.c4work { border-collapse: collapse; font-variant-numeric: tabular-nums; }
.c4work th { color: var(--dim); font-size: .75em; font-weight: 700; padding: 0 .8em; }
.c4work td { padding: .05em .8em; text-align: right; }
.c4work td.c4q { color: var(--gold); }
.ch4card small { font-size: .7em; }
.ch4sieve { display: grid; grid-template-columns: repeat(10, 1fr); gap: calc(var(--u) * 1.2); max-width: 30em; margin: 0 auto; width: 100%; }
.ch4sieve button { position: relative; padding: .18em 0; background: #0b0d2a; border: 1px solid #fff4; border-radius: 5px; font-variant-numeric: tabular-nums; }
.ch4sieve button.x { color: #77739a; background: #0b0d2a66; }
.ch4sieve button.x::after { content: ''; position: absolute; left: 12%; right: 12%; top: 50%; border-top: 2px solid var(--warn); transform: rotate(-20deg); }
.ch4sieve button.o { color: var(--ink); background: var(--gold); border-color: var(--edge); border-radius: 50%; }
.ch4sieve button.now { outline: 2px solid var(--teal); }
.ch4sievemsg { min-height: 2.6em; }
`;
if (typeof document !== 'undefined' && !document.getElementById('ch4-style')) {
  const el = document.createElement('style');
  el.id = 'ch4-style';
  el.textContent = CSS;
  document.head.appendChild(el);
}

/**
 * The Old Miller's Sieve. Cross out 1, then repeatedly circle the smallest
 * number left (it's prime) and cross out its multiples. After 7, every number
 * left is prime, because 11 × 11 is already past 100. Resolves true when done.
 */
export function millersSieve(): Promise<boolean> {
  type Step = 'one' | 'circle' | 'sweep' | 'rest' | 'done';
  const crossed = new Set<number>(), circled = new Set<number>();
  let step: Step = 'one', p = 0, msg = 'Echo: *1* isn’t prime: it has only one factor. Cross it out first!', busy = false, finished = false;
  const smallest = (): number => { for (let n = 2; n <= 100; n++) if (!crossed.has(n) && !circled.has(n)) return n; return 0; };
  const hl = (t: string): string => t.replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
  return openPanel((el, close) => {
    const render = (): void => {
      const btn = step === 'sweep' ? `<button type="button" class="qbtn go" id="svSweep">Cross out the multiples of ${p}</button>`
        : step === 'rest' ? '<button type="button" class="qbtn go" id="svRest">Circle every number left</button>'
          : step === 'done' ? '<button type="button" class="qbtn go" id="svDone">Done</button>' : '';
      el.innerHTML = `<div class="phead"><h2>The Old Miller’s Sieve</h2><span class="chip">${circled.size} primes found</span><button type="button" class="pclose">Close <kbd>Esc</kbd></button></div>
        <div class="pbody"><p class="dim small">The old miller sorted numbers like grain: the multiples fall through the holes, and the primes stay behind.</p>
        <div class="ch4sieve" data-step="${step}" data-p="${p}">${Array.from({ length: 100 }, (_, i) => i + 1).map(n => `<button type="button" data-n="${n}" class="${crossed.has(n) ? 'x' : circled.has(n) ? 'o' : ''}">${n}</button>`).join('')}</div>
        <div class="qrow center ch4sievemsg"><span>${hl(msg)}</span>${btn}</div></div>`;
      (el.querySelector('.pclose') as HTMLButtonElement).onclick = close;
      el.querySelectorAll<HTMLButtonElement>('[data-n]').forEach(b => (b.onclick = () => click(Number(b.dataset.n))));
      const on = (id: string, f: () => void): void => { const b = el.querySelector<HTMLButtonElement>(id); if (b) b.onclick = f; };
      on('#svSweep', () => void sweep());
      on('#svRest', () => { for (let n = 2; n <= 100; n++) if (!crossed.has(n)) circled.add(n); step = 'done'; sfx('lvl'); msg = `*${circled.size} primes* from 1 to 100! Odd numbers like 9, 21 and 91 fell through: odd doesn’t mean prime.`; render(); });
      on('#svDone', () => { finished = true; close(); });
    };
    const click = (n: number): void => {
      if (busy) return;
      if (step === 'one') {
        if (n === 1) { crossed.add(1); step = 'circle'; sfx('blip'); msg = 'Now circle the *smallest* number that isn’t crossed out. Nothing smaller divides it, so it’s prime!'; }
        else msg = 'Start with *1*: it isn’t prime, because it has only one factor.';
      } else if (step === 'circle') {
        if (crossed.has(n)) msg = `${n} is already crossed out: it’s a multiple of a smaller prime.`;
        else if (n !== smallest()) msg = `Look for a *smaller* number that isn’t crossed out yet.`;
        else { circled.add(n); p = n; sfx('ok'); step = p * p > 100 ? 'rest' : 'sweep'; msg = step === 'rest' ? `${p} is prime! And ${p} × ${p} = ${p * p} is past 100, so *every number left is prime*.` : `*${p}* is prime! Now its multiples: count by ${p}s, ${p * 2}, ${p * 3}, ${p * 4}… They can’t be prime.`; }
      } else return;
      render();
    };
    const sweep = async (): Promise<void> => {
      busy = true;
      for (let m = 2 * p; m <= 100; m += p) { if (!crossed.has(m)) { crossed.add(m); render(); el.querySelector(`[data-n="${m}"]`)?.classList.add('now'); await new Promise(r => setTimeout(r, 22)); } }
      busy = false; step = 'circle'; sfx('blip');
      msg = `Every multiple of ${p} fell through the sieve. Circle the next smallest number left!`;
      render();
    };
    render();
  }).then(() => finished);
}
