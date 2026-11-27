/** Level prototypes: a hub, three subject levels, and the drawer that shows how each plugs into the engine. */
import './style.css';
import { ALGEBRA } from './algebra';
import { S, closeDrawer, esc, h, openDrawer, renderDrawer, renderTop, type LevelDef } from './kit';
import { LORE } from './lore';
import { READING } from './reading';
import * as algebra from '../../learning/subjects/algebra';
import * as riverValleys from '../../content/lore/river-valleys';
import { GULL_POINT_ITEMS } from '../../content/reading/gull-point';

// Hooks for the automated playthrough test (scripts/bot.js); inert unless the test page sets the flag.
const W = window as unknown as Record<string, unknown>;
if (W.__RW_TEST__) W.__rw = { S, algebra, riverValleys, GULL_POINT_ITEMS };

const LEVELS: LevelDef[] = [READING, ALGEBRA, LORE];
const app = document.getElementById('app')!;

app.innerHTML = `
  <div class="shell">
    <header class="win topbar">
      <a class="brand" href="#">Runewise</a>
      <div class="hero-chip" id="heroChip"></div>
      <div class="top-actions">
        <button type="button" class="tbtn" data-open="brain" aria-pressed="false">Game master’s brain <kbd>B</kbd></button>
        <button type="button" class="tbtn" data-open="plug" aria-pressed="false">How it plugs in</button>
        <button type="button" class="tbtn" data-open="log" aria-pressed="false">Learning log</button>
      </div>
    </header>
    <main id="view"></main>
  </div>
  <aside class="win drawer" id="drawer" hidden aria-label="Details">
    <div class="tabs" role="tablist">
      <button type="button" role="tab" data-tab="brain">Brain</button><button type="button" role="tab" data-tab="plug">How it plugs in</button><button type="button" role="tab" data-tab="log">Log</button>
      <button type="button" class="tbtn close" id="closeDrawer" aria-label="Close panel">Close ✕</button>
    </div>
    <div class="pane"></div>
  </aside>
  <div class="toasts" id="toasts" aria-live="polite"></div>`;

const view = document.getElementById('view')!;
renderTop();

document.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(b => (b.onclick = () => {
  const d = document.getElementById('drawer')!;
  if (!d.hidden && b.getAttribute('aria-pressed') === 'true') closeDrawer(); else openDrawer(b.dataset.open as 'brain' | 'plug' | 'log');
}));
document.querySelectorAll<HTMLButtonElement>('.drawer [data-tab]').forEach(b => (b.onclick = () => openDrawer(b.dataset.tab as 'brain' | 'plug' | 'log')));
document.getElementById('closeDrawer')!.onclick = closeDrawer;
window.addEventListener('keydown', e => {
  const t = e.target as HTMLElement;
  if (t.matches('input, select, textarea')) return;
  if (e.key === 'b' || e.key === 'B') { const d = document.getElementById('drawer')!; if (d.hidden) openDrawer('brain'); else closeDrawer(); }
  if (e.key === 'Escape') closeDrawer();
});

function hub(): void {
  S.level = null;
  renderDrawer();
  view.innerHTML = '';
  view.append(h(`<div class="hub-head"><h1>Three subjects, one engine</h1>
    <p>Prototype levels for grade 7 reading, grade 9 algebra and grade 6 history. Each runs on the same learner model, hero stats and learning log as the fractions demo. Open <b>How it plugs in</b> inside any level to see what changes per subject.</p></div>`));
  const cards = h(`<div class="cards"></div>`);
  for (const L of LEVELS) {
    const c = h(`<article class="win card ${L.cls}">
      <svg class="art" viewBox="100 0 440 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${L.art()}</svg>
      <div class="body"><span class="eyebrow">${esc(L.grade)} · ${esc(L.subject)} · ${esc(L.stat)}</span><h2>${esc(L.title)}</h2>
      <p class="dim small" style="margin:0">${esc(L.blurb)}</p>
      <button type="button" class="go">Enter</button></div></article>`);
    (c.querySelector('.go') as HTMLButtonElement).onclick = () => (location.hash = L.id);
    cards.append(c);
  }
  view.append(cards);
}

async function play(L: LevelDef): Promise<void> {
  S.level = L;
  S.levelLogStart = S.log.length;
  S.levelXpStart = S.hero.xp;
  S.hero.hp = S.hero.maxHp;
  renderTop();
  renderDrawer();
  view.innerHTML = '';
  const root = h(`<div class="level"></div>`);
  const head = h(`<div class="lvl-head"><button type="button" class="back">◀ Levels</button><h1>${esc(L.title)}</h1><span class="tag">${esc(L.grade)} · ${esc(L.subject)} · raises ${esc(L.stat)}</span></div>`);
  (head.querySelector('.back') as HTMLButtonElement).onclick = () => (location.hash = '');
  root.append(head);
  view.append(root);
  window.scrollTo({ top: 0 });
  await L.run(root);
}

function route(): void {
  const id = location.hash.slice(1);
  const L = LEVELS.find(x => x.id === id);
  if (L) void play(L); else hub();
}
window.addEventListener('hashchange', route);
window.addEventListener('replay', route);
route();
