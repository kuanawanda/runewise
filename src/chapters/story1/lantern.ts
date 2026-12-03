import type { StoryLesson } from './content';
import { counter, flag, hero, setFlag, spendGlimmer, world } from '../../game/state';
import { esc } from '../../ui/markup';
const CHARGES = 'story:lantern:charges';
export const definitionKey = (L: StoryLesson, word: string): string => `story:definition:${L.text.id}:${word}`;
export const wordKnownKey = (L: StoryLesson, word: string): string => `story:word-known:${L.text.id}:${word}`;
const freeKey = (L: StoryLesson): string => `story:lantern:free:${L.id}`;
export const definitionCost = (L: StoryLesson): number => hero().talents.includes('lanternKeeper') && !flag(freeKey(L)) ? 0 : 1;
export function receiveLantern(): void {
  if (!flag('story:lantern:received')) { setFlag('story:lantern:received'); world().counters[CHARGES] = 3; }
}
export function lanternHtml(L: StoryLesson, passage?: string): string {
  if (!L.combat) return '';
  receiveLantern();
  const targets = new Set(L.combat.filter(q => q.move === 'spark').map(q => q.targetWord));
  const words = Object.entries(L.text.glossary).filter(([word])=>passage===undefined || passage.toLowerCase().includes(word.toLowerCase()));
  const revealable = words.some(([word])=>!targets.has(word) && !flag(definitionKey(L,word)) && !flag(wordKnownKey(L,word)));
  const heading = `${counter(CHARGES)} charges · ${hero().glimmer} Glimmer`;
  if (passage !== undefined) return `<section class="sr-lantern lantern-passage" aria-label="Word Lantern"><p class="lantern-balance">${heading}</p><p>${revealable?`Tap a <span class="lantern-gold">gold word in the passage</span> · ${definitionCost(L)?'1 charge':'first reveal free'}.`:'No new Lantern words here. Word Spark words use the Hint button.'} <span class="lantern-violet">Violet words</span> are learned: hover or tap for free.</p>${counter(CHARGES)<1?`<button data-buy-lantern ${hero().glimmer<2?'disabled':''}>Buy 3 charges · 2 Glimmer</button>${hero().glimmer<2?'<button data-refill-lantern>Free emergency charge</button>':''}`:''}</section>`;
  // In battle the list is already open: no second disclosure click to find words.
  return `${passage===undefined?`<details class="sr-lantern"><summary>✧ Word Lantern · ${heading}</summary>`:`<section class="sr-lantern lantern-passage" aria-label="Words to reveal"><p class="lantern-balance">${heading}</p>`}<p class="sr-sub">${revealable?'Choose a word to reveal. Keep its meaning for 1 charge.':words.length?'No new Lantern words here. Learned meanings are free; Word Spark words use the Hint button.':'No Lantern words in this passage. Use Hint for help with the question.'}</p><div class="lantern-words">${words.map(([word, gloss]) => {
    const known = flag(definitionKey(L, word)) || flag(wordKnownKey(L, word)), locked = targets.has(word) && !known;
    return `<div>${known ? `<b>${esc(word)} · learned</b><p>${esc(gloss)}</p>` : locked ? `<b>${esc(word)}</b><small>Word Spark word · use free hints</small>` : `<button data-define="${esc(word)}" ${counter(CHARGES) < definitionCost(L) ? 'disabled' : ''}><b>Reveal ${esc(word)}</b><span>${definitionCost(L)?'1 charge':'Free'}</span></button>`}</div>`;
  }).join('')}</div>${passage===undefined || counter(CHARGES)===0 ? `<button data-buy-lantern ${hero().glimmer < 2 ? 'disabled' : ''}>Buy 3 charges · 2 Glimmer</button>` : ''}${counter(CHARGES) === 0 && hero().glimmer < 2 ? '<button data-refill-lantern>Ask Echo for a free emergency charge</button>' : ''}${passage===undefined?'</details>':'</section>'}`;
}
export function bindLantern(root: HTMLElement, L: StoryLesson, changed: () => void): void {
  const refresh = (): void => {
    changed();
    const panel = root.querySelector<HTMLDetailsElement>('details.sr-lantern');
    if (panel) panel.open = true;
  };
  root.querySelectorAll<HTMLButtonElement>('[data-define]').forEach(b => b.onclick = () => {
    const word = b.dataset.define!;
    const cost = definitionCost(L);
    if (!L.text.glossary[word] || counter(CHARGES) < cost || flag(definitionKey(L, word)) || flag(wordKnownKey(L, word)) || L.combat?.some(q => q.targetWord === word)) return;
    world().counters[CHARGES] = counter(CHARGES) - cost; if(!cost)setFlag(freeKey(L)); setFlag(definitionKey(L, word)); refresh();
    root.querySelectorAll<HTMLElement>('[data-known-word]').forEach(el=>{if(el.dataset.knownWord===word)el.focus({preventScroll:true});});
  });
  const buy = root.querySelector<HTMLButtonElement>('[data-buy-lantern]');
  if (buy) buy.onclick = () => { if (spendGlimmer(2)) { world().counters[CHARGES] = counter(CHARGES) + 3; refresh(); } };
  const refill = root.querySelector<HTMLButtonElement>('[data-refill-lantern]');
  if (refill) refill.onclick = () => { if (!counter(CHARGES) && hero().glimmer < 2) { world().counters[CHARGES] = 1; refresh(); } };
}

/** Read-only journal access remains available after the encounter is complete. */
export function collectedWordsHtml(L: StoryLesson): string {
  const words = Object.entries(L.text.glossary).filter(([word]) => flag(definitionKey(L, word)) || flag(wordKnownKey(L, word)));
  return L.combat ? `<details><summary>Collected word definitions (${words.length})</summary>${words.length ? `<dl>${words.map(([word, definition]) => `<dt><b>${esc(word)}</b></dt><dd>${esc(definition)}</dd>`).join('')}</dl>` : '<p>No definitions collected yet.</p>'}</details>` : '';
}

/** Inline whole-word targets; quiz vocabulary stays locked until correctly answered. */
export function learnedWordsHtml(text: string, L: StoryLesson, revealing = false): string {
  const known = (word: string): boolean => flag(definitionKey(L, word)) || flag(wordKnownKey(L, word));
  const words = Object.keys(L.text.glossary).filter(word => known(word) || revealing && !L.combat?.some(q=>q.targetWord===word));
  if (!words.length) return esc(text);
  const pattern = words.sort((a,b)=>b.length-a.length).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const matcher = new RegExp(`\\b(${pattern})\\b`, 'gi');
  let html = '', from = 0;
  for (const match of text.matchAll(matcher)) {
    const word = words.find(word => word.toLowerCase() === match[0].toLowerCase())!;
    html += esc(text.slice(from, match.index)) + (known(word)
      ? `<button class="sr-known-word" data-known-word="${esc(word)}" aria-label="${esc(match[0])}: show learned definition" aria-expanded="false">${esc(match[0])}</button>`
      : `<button class="sr-lantern-word" data-define="${esc(word)}" aria-label="Reveal ${esc(match[0])} · ${definitionCost(L)?'1 charge':'free'}" ${counter(CHARGES)<definitionCost(L)?'disabled':''}>${esc(match[0])}</button>`);
    from = match.index! + match[0].length;
  }
  return html + esc(text.slice(from));
}

/** Hover, keyboard focus, and touch all use the same free definition popover. */
export function bindLearnedWords(root: HTMLElement, L: StoryLesson): void {
  const tip = document.createElement('aside');
  tip.id = 'duel-word-definition'; tip.className = 'duel-definition'; tip.role = 'tooltip'; tip.hidden = true;
  root.append(tip);
  let active: HTMLButtonElement | undefined;
  const hide = (): void => {
    tip.hidden = true;
    active?.setAttribute('aria-expanded','false'); active?.removeAttribute('aria-describedby'); active = undefined;
  };
  const show = (button: HTMLButtonElement): void => {
    const word = button.dataset.knownWord!;
    if (!flag(definitionKey(L,word)) && !flag(wordKnownKey(L,word))) return;
    hide(); active = button;
    tip.textContent = `${word}: ${L.text.glossary[word]}`; tip.hidden = false;
    button.setAttribute('aria-expanded','true'); button.setAttribute('aria-describedby',tip.id);
    const r = button.getBoundingClientRect();
    const left = Math.max(8,Math.min(r.left,window.innerWidth-tip.offsetWidth-8));
    const top = r.bottom+8+tip.offsetHeight < window.innerHeight ? r.bottom+8 : Math.max(8,r.top-tip.offsetHeight-8);
    tip.style.left = `${left}px`; tip.style.top = `${top}px`;
  };
  root.querySelectorAll<HTMLButtonElement>('[data-known-word]').forEach(button => {
    button.onmouseenter = () => show(button);
    button.onmouseleave = () => { if(document.activeElement !== button) hide(); };
    button.onfocus = () => show(button);
    button.onblur = hide;
    button.onclick = () => show(button);
    button.onkeydown = event => { if(event.key==='Escape'){event.stopPropagation();event.preventDefault();hide();} };
  });
}
