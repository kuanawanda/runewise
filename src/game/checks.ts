/**
 * Dice checks in the world (D&D-style): d20 + stat modifier + gear/talents vs a
 * Difficulty Class. Learning tilts the odds: Focus (solve a riddle first) or
 * Inspiration gives advantage. See src/hero/checks.ts for the math.
 */
import { checkBonuses } from '../hero/hero';
import { rollCheck, successChance, type RollResult } from '../hero/checks';
import { genSimplify, likeDen } from '../learning/generators';
import { F } from '../learning/fraction';
import { addLikeRiddle, simplifyRiddle, type Riddle } from '../learning/riddles';
import type { StatId } from '../learning/skills';
import { takeHintOffer } from '../learning/learner';
import { $, esc } from '../ui/markup';
import { askRiddle } from '../ui/riddle';
import { sfx } from './audio';
import { G, autosave, bump, changed, counter, hero, learner, recordRiddle, world } from './state';
import { owlCanvas } from './portraits';

export interface CheckDef {
  id: string;
  stat: StatId;
  dc: number;
  title: string;
  /** What the hero is trying to do, shown above the dice. */
  attempt: string;
  /** The Focus riddle, if the chapter has its own (default: a chapter 1 fraction riddle). */
  focus?: () => Riddle;
}

export type CheckOutcome = 'pass' | 'fail' | 'later' | 'locked';

export const checkPassed = (id: string): boolean => !!world().checks[id]?.done;
export const checkCrit = (id: string): boolean => !!world().checks[id]?.crit;

export function checkLocked(id: string): boolean {
  const c = world().checks[id];
  return !!c && !c.done && (c.retryAtWins ?? 0) > counter('wins');
}

/** A quick riddle from this chapter's skills, for Focus. */
function focusRiddle(): Riddle {
  const L = learner().skills;
  if (L.simplify.mastery <= L.addLike.mastery) return { ...simplifyRiddle(genSimplify(L.simplify.tier, G.rng).given), title: 'Focus' };
  const D = likeDen(L.addLike.tier, G.rng), a = G.rng.int(1, D - 2), b = G.rng.int(1, D - 1 - a);
  return { ...addLikeRiddle(F(a, D), F(b, D)), title: 'Focus' };
}

export function skillCheck(def: CheckDef): Promise<CheckOutcome> {
  if (checkLocked(def.id)) return Promise.resolve('locked');
  const el = $('#panel');
  const prevMode = G.mode;
  G.mode = 'menu';
  el.hidden = false;
  el.classList.add('compact');
  let advantage = false, bonusExtra = 0, focused = false, rolled: RollResult | null = null;

  return new Promise<CheckOutcome>(resolve => {
    const finish = (o: CheckOutcome): void => {
      window.removeEventListener('keydown', onKey);
      el.hidden = true; el.innerHTML = ''; el.classList.remove('compact');
      G.mode = prevMode === 'menu' ? 'explore' : prevMode;
      changed();
      resolve(o);
    };
    const bonuses = (): { label: string; value: number }[] => {
      const b = checkBonuses(hero(), def.stat);
      if (bonusExtra) b.push({ label: 'Focus', value: bonusExtra });
      return b;
    };
    const render = (): void => {
      const b = bonuses(), total = b.reduce((t, x) => t + x.value, 0);
      const need = Math.max(2, Math.min(20, def.dc - total));
      const odds = Math.round(successChance(total, def.dc, advantage) * 100);
      el.innerHTML = `<div class="phead"><h2>${esc(def.title)}</h2><span class="chip">${def.stat} check · DC ${def.dc}</span></div>
        <div class="pbody dicebody">
          <p class="prompt">${esc(def.attempt)}</p>
          <div class="bon">${b.map(x => `<span class="bchip">${esc(x.label)} <b>${x.value >= 0 ? '+' : ''}${x.value}</b></span>`).join('')}
            ${advantage ? '<span class="bchip adv">Advantage: roll 2, keep the higher</span>' : ''}</div>
          <p class="small">Roll <b>${need}</b> or more on the d20${total ? ` (total ${def.dc} with your +${total})` : ''}. Odds about <b>${odds}%</b>. A natural 20 always succeeds.</p>
          <div class="dice" aria-live="polite">${rolled ? rolled.rolls.map(r => `<div class="d20 ${r === rolled!.kept ? 'kept' : 'drop'} ${r === 20 ? 'crit' : ''}"><span>${r}</span></div>`).join('') : '<div class="d20 idle"><span>20</span></div>'}</div>
          <div class="dres">${rolled ? resultLine(rolled) : ''}</div>
          <div class="qrow">${rolled
            ? `<button type="button" class="qbtn go" id="dOk">Continue <kbd>Enter</kbd></button>`
            : `<button type="button" class="qbtn go" id="dRoll">Roll the d20 <kbd>Enter</kbd></button>
               <button type="button" class="qbtn" id="dFocus" ${focused ? 'disabled' : ''}>Focus: solve a riddle first</button>
               <button type="button" class="qbtn" id="dInsp" ${hero().inspiration < 1 || advantage ? 'disabled' : ''}>Spend Inspiration ✦ (${hero().inspiration})</button>
               <button type="button" class="qbtn" id="dLater">Not now <kbd>Esc</kbd></button>`}</div>
          ${rolled ? '' : `<p class="dim small">Focus: right on the first try gives advantage; right with help gives +2. Inspiration gives advantage.</p>`}
        </div>`;
      const on = (id: string, f: () => void): void => { const x = el.querySelector(id) as HTMLButtonElement | null; if (x) x.onclick = f; };
      on('#dRoll', () => void roll());
      on('#dFocus', () => void focus());
      on('#dInsp', () => { hero().inspiration--; advantage = true; sfx('open'); changed(); render(); });
      on('#dLater', () => finish('later'));
      on('#dOk', () => finish(rolled!.success ? 'pass' : 'fail'));
    };
    const resultLine = (r: RollResult): string => {
      const parts = `${r.kept}${r.bonus ? ` ${r.bonus >= 0 ? '+' : '−'} ${Math.abs(r.bonus)}` : ''} = <b>${r.total}</b> vs DC ${r.dc}`;
      if (r.crit) return `<span class="crit">Natural 20! Critical success.</span> ${parts}`;
      if (r.success) return `<span class="ok">Success!</span> ${parts}`;
      if (r.fumble) return `<span class="no">Natural 1.</span> ${parts}. Not this time.`;
      return `<span class="no">Not quite.</span> ${parts}. Win another battle, then you can try again.`;
    };
    const focus = async (): Promise<void> => {
      focused = true;
      el.hidden = true;
      const q = def.focus?.() ?? focusRiddle();
      const r = await askRiddle(q, {
        lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel: 'Focus',
        offerHint: takeHintOffer(learner(), q.skill), freeHints: hero().talents.includes('patience') ? 3 : 2,
      });
      recordRiddle(q, r, `check:${def.id}`, true);
      if (r.outcome === 'ok') advantage = true; else bonusExtra = 2;
      el.hidden = false;
      render();
    };
    const roll = async (): Promise<void> => {
      const result = rollCheck(G.rng, bonuses(), def.dc, advantage);
      const dice = el.querySelector('.dice') as HTMLElement;
      const btns = el.querySelectorAll<HTMLButtonElement>('.qrow button');
      btns.forEach(b => (b.disabled = true));
      sfx('dice');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      for (let i = 0; i < (reduced ? 1 : 12); i++) {
        dice.innerHTML = result.rolls.map(() => `<div class="d20 spin"><span>${G.rng.int(1, 20)}</span></div>`).join('');
        await new Promise(r => setTimeout(r, 55));
      }
      rolled = result;
      const w = world();
      bump(result.success ? 'checksPassed' : 'checksFailed');
      if (result.crit) bump('crits');
      w.checks[def.id] = result.success ? { done: true, crit: result.crit } : { done: false, retryAtWins: counter('wins') + 1 };
      sfx(result.crit ? 'crit' : result.success ? 'ok' : 'bad');
      autosave('check');
      render();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (!$('#quiz').hidden) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
        e.preventDefault();
        ((el.querySelector('#dOk') ?? el.querySelector('#dRoll')) as HTMLButtonElement | null)?.click();
      } else if ((e.code === 'Escape' || e.code === 'KeyX') && !rolled) { e.preventDefault(); finish('later'); }
    };
    render();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}
