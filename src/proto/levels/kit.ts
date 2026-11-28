/**
 * Shared prototype kit: game state, recording a result (learner model + XP + the
 * learning log), the top bar, the side drawer, toasts and the battle stage.
 * Every level uses the same record() call, which is the point: the subject
 * changes, the plumbing doesn't.
 */
import { XP_PER_MISS, gainXP, levelProgress, newHero, statUp, xpForRiddle, type Hero } from '../../hero/hero';
import { newAttemptId, type Attempt } from '../../learning/attempts';
import { describe as describeEvent, newLearnerState, record as lmRecord, recover, type LearnerEvent, type LearnerState, type Outcome } from '../../learning/learner';
import { SKILLS, type SkillId, type StatId, type Tier } from '../../learning/skills';
import { owlIcon, scene } from './art';

export interface State {
  hero: Hero;
  learner: LearnerState;
  log: Attempt[];
  brainLines: { text: string; cls: string }[];
  level: LevelDef | null;
  levelLogStart: number;
  levelXpStart: number;
}

export const S: State = {
  hero: newHero('Juniper'),
  learner: newLearnerState(),
  log: [],
  brainLines: [],
  level: null,
  levelLogStart: 0,
  levelXpStart: 0,
};
S.hero.level = 3; S.hero.xp = 150; S.hero.maxHp = 42; S.hero.hp = 42;

export interface LevelDef {
  id: 'reading' | 'algebra' | 'lore';
  title: string;
  grade: string;
  subject: string;
  stat: StatId;
  cls: string;
  foe: string;
  blurb: string;
  skills: SkillId[];
  /** "How it plugs in": rows for the drawer. */
  plug: [string, string][];
  art: () => string;
  run: (root: HTMLElement) => Promise<void>;
}

/* ---------- small DOM helpers ---------- */
export const h = (html: string): HTMLElement => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
export const sleep = (ms: number): Promise<void> => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 150) : ms));
export const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** *word* → highlight */
export const md = (s: string): string => esc(s).replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');

export function toast(text: string, cls = ''): void {
  const box = document.getElementById('toasts');
  if (!box) return;
  const d = h(`<div class="toast ${cls}">${text}</div>`);
  box.append(d);
  setTimeout(() => d.remove(), 3300);
}

export const tierOf = (skill: SkillId): Tier => S.learner.skills[skill].tier;

export function brainNote(text: string, cls = ''): void {
  S.brainLines.push({ text, cls });
  renderDrawer();
}

/* ---------- recording a result ---------- */
export interface Result {
  skill: SkillId;
  kind: string;
  item: unknown;
  responses: unknown[];
  outcome: Outcome;
  /** Missed, then got it in the same sitting (counts toward Grit). */
  recovered?: boolean;
  wrong: number;
  hints: number;
  usedLens?: boolean;
  mistakes: string[];
  ms: number;
  context: string;
}

export function record(r: Result): void {
  const tier = tierOf(r.skill);
  S.log.push({
    id: newAttemptId(), at: new Date().toISOString(), skill: r.skill, kind: r.kind, tier, item: r.item, responses: r.responses,
    outcome: r.outcome, hintsUsed: r.hints, usedLens: !!r.usedLens, mistakes: r.mistakes, ms: Math.round(r.ms), context: r.context,
  });
  const events: LearnerEvent[] = lmRecord(S.learner, r.skill, r.outcome);
  if (r.recovered) events.push(...recover(S.learner, r.skill));
  for (const e of events) {
    S.brainLines.push({ text: describeEvent(e), cls: e.type === 'tierUp' ? 'up' : e.type === 'tierDown' || e.type === 'offerHint' ? 'down' : '' });
    if (e.type === 'tierUp') toast(`Harder riddles ahead: ${SKILLS[e.skill].label}`, 'crystal');
    if (e.type === 'gritUp') { statUp(S.hero, 'Grit', 'kept going after misses'); toast('Grit +1 · you kept going', 'good'); bumpStat('Grit'); }
  }
  const xp = xpForRiddle(r.outcome === 'bad' ? 'hint' : r.outcome) + XP_PER_MISS * r.wrong;
  for (const e of gainXP(S.hero, xp)) if (e.type === 'levelUp') toast(`Level up! Lv ${e.level}`, '');
  renderTop();
  renderDrawer();
}

export function levelStatUp(stat: StatId, why: string): void {
  statUp(S.hero, stat, why);
  toast(`${stat} +1 · ${why}`, 'good');
  renderTop();
  bumpStat(stat);
}

function bumpStat(stat: StatId): void {
  const el = document.querySelector(`.stat.${stat.toLowerCase()}`);
  el?.classList.remove('bump');
  void (el as HTMLElement | null)?.offsetWidth;
  el?.classList.add('bump');
}

/* ---------- top bar ---------- */
export function renderTop(): void {
  const el = document.getElementById('heroChip');
  if (!el) return;
  const st = S.hero.stats;
  el.innerHTML = `<span class="who"><b>${esc(S.hero.name)}</b> · Lv ${S.hero.level}</span>
    <span class="xpbar" title="XP to next level"><span style="width:${levelProgress(S.hero)}%"></span></span>
    <span class="stats">
      <span class="stat logic">Logic <b>${st.Logic}</b></span><span class="stat eloquence">Eloquence <b>${st.Eloquence}</b></span>
      <span class="stat lore">Lore <b>${st.Lore}</b></span><span class="stat grit">Grit <b>${st.Grit}</b></span>
    </span>`;
}

/* ---------- drawer: brain, plug-in, log ---------- */
let drawerTab: 'brain' | 'plug' | 'log' = 'brain';
export function openDrawer(tab: typeof drawerTab): void {
  drawerTab = tab;
  const d = document.getElementById('drawer')!;
  d.hidden = false;
  document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.open === tab)));
  renderDrawer();
}
export function closeDrawer(): void {
  document.getElementById('drawer')!.hidden = true;
  document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-pressed', 'false'));
}

export function renderDrawer(): void {
  const d = document.getElementById('drawer');
  if (!d || d.hidden) return;
  d.querySelectorAll<HTMLButtonElement>('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === drawerTab)));
  const pane = d.querySelector('.pane')!;
  const skills = S.level ? S.level.skills : (Object.keys(SKILLS) as SkillId[]).filter(k => S.learner.skills[k].attempts > 0);
  if (drawerTab === 'brain') {
    const rows = skills.map(k => {
      const L = S.learner.skills[k];
      const hist = L.history.map(o => (o === 'ok' ? '<span class="o">●</span>' : o === 'hint' ? '<span class="h">◐</span>' : '<span class="x">○</span>')).join('') || '<span class="dim">no tries yet</span>';
      const tiers = [1, 2, 3].map(t => `<button type="button" data-skill="${k}" data-tier="${t}" aria-pressed="${L.tier === t}">${t}</button>`).join('');
      return `<div class="bsk"><div class="r"><b>${SKILLS[k].label}</b><span>${Math.round(L.mastery * 100)}%</span></div>
        <div class="meter"><span style="width:${L.mastery * 100}%"></span></div>
        <div class="r dim small"><span>Tier ${L.tier}: ${SKILLS[k].tiers[L.tier - 1]}</span><span class="hist">${hist}</span></div>
        <div class="r small"><span class="dim">Demo: jump to tier</span><span class="tiers">${tiers}</span></div></div>`;
    }).join('') || '<p>Play a level to see the game master think.</p>';
    const lines = S.brainLines.slice(-8).reverse().map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('');
    pane.innerHTML = `<h4>Game master’s brain</h4><p>What the game thinks the player knows, and why the next question looks the way it does. Green ● right first try, gold ◐ right with help, ○ missed.</p>${rows}<div class="events">${lines || '<div>Answer something to watch it adapt.</div>'}</div>`;
    pane.querySelectorAll<HTMLButtonElement>('.tiers button').forEach(b => (b.onclick = () => {
      const k = b.dataset.skill as SkillId;
      S.learner.skills[k].tier = Number(b.dataset.tier) as Tier;
      S.learner.skills[k].streak = 0;
      brainNote(`Demo control: ${SKILLS[k].label} set to Tier ${b.dataset.tier}`, 'up');
    }));
  } else if (drawerTab === 'plug') {
    const L = S.level;
    pane.innerHTML = L
      ? `<h4>How this level plugs in</h4><p>${esc(L.subject)}, ${esc(L.grade)}. The same engine pieces as the fractions demo, with a different item type.</p>
         <table class="plug">${L.plug.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>`
      : `<h4>How a subject plugs in</h4><p>Every subject provides the same four things, and the rest of the game stays the same:</p>
         <table class="plug">
           <tr><th>Skills</th><td>Named skills with three tiers each, tied to one hero stat. The learner model tracks them all the same way.</td></tr>
           <tr><th>Items</th><td>Generated in code (math), or authored or AI-drafted and then reviewed (reading, history).</td></tr>
           <tr><th>Checker</th><td>Code that grades an answer and names the misconception. Never an AI guess.</td></tr>
           <tr><th>Mechanic</th><td>How the item becomes play: a battle move, a puzzle, a conversation.</td></tr>
         </table><p>Open a level, then this tab, to see its version.</p>`;
  } else {
    const last = S.log.slice(-3).reverse();
    pane.innerHTML = `<h4>Learning log</h4><p>What gets saved for each question (${S.log.length} so far). This is what reports, the parent view and a future AI tutor read.</p>` +
      (last.length ? last.map(a => `<pre class="log">${esc(JSON.stringify(a, null, 1))}</pre>`).join('') : '<p>Nothing yet.</p>');
  }
}

/* ---------- stage ---------- */
export interface Stage {
  el: HTMLElement;
  say(html: string): void;
  setFoe(hp: number, max: number): void;
  hitFoe(): Promise<void>;
  hurtHero(dmg: number): Promise<void>;
  defeatFoe(): Promise<void>;
}

export function makeStage(bg: string, foeArt: string, foeName: string, max: number, foeScale = 1): Stage {
  const el = h(`<section class="win stage" aria-label="Battle">
      ${scene(bg, foeArt, foeScale)}
      <div class="hero-hp"><b>${esc(S.hero.name)}</b><span class="hpbar"><span></span></span><span class="hpnum"></span></div>
      <div class="foe-hp"><b>${esc(foeName)}</b><span class="pips"></span></div>
      <div class="say" aria-live="polite"></div>
    </section>`);
  const pips = el.querySelector('.pips')!;
  const heroBar = (): void => {
    (el.querySelector('.hpbar > span') as HTMLElement).style.width = `${(100 * S.hero.hp) / S.hero.maxHp}%`;
    el.querySelector('.hpnum')!.textContent = `${S.hero.hp}/${S.hero.maxHp}`;
  };
  heroBar();
  const anim = async (sel: string, cls: string, ms: number): Promise<void> => {
    const g = el.querySelector(sel);
    g?.classList.remove(cls);
    void (g as unknown as HTMLElement | null)?.getBoundingClientRect();
    g?.classList.add(cls);
    await sleep(ms);
    g?.classList.remove(cls);
  };
  const st: Stage = {
    el,
    say: html => (el.querySelector('.say')!.innerHTML = html),
    setFoe: (hp, m) => (pips.innerHTML = Array.from({ length: m }, (_, i) => `<i class="${i < hp ? '' : 'off'}"></i>`).join('')),
    hitFoe: async () => { await anim('#heroG', 'lunge', 300); await anim('#foeG', 'hit', 450); },
    hurtHero: async dmg => {
      await anim('#heroG', 'hit', 450);
      S.hero.hp = Math.max(0, S.hero.hp - dmg);
      if (S.hero.hp === 0) { S.hero.hp = Math.ceil(S.hero.maxHp / 2); toast('Echo pulls you back up! (No game over while learning.)', 'crystal'); }
      heroBar();
    },
    defeatFoe: async () => { el.querySelector('#foeG')?.classList.add('fade-out'); await sleep(900); },
  };
  st.setFoe(max, max);
  return st;
}

/** Echo's hint bubble inside a work panel. */
export function echo(box: HTMLElement, html: string): void {
  box.innerHTML = `<div class="echo">${owlIcon()}<div class="txt"><b>Echo:</b> ${html}</div></div>`;
}

/* ---------- end-of-level report ---------- */
const MISTAKE_NAMES: Record<string, string> = {
  notEvidence: 'Picked a sentence that doesn’t prove the point', relatedNotEvidence: 'Right topic, but not proof', restatesQuestion: 'Quoted the line in question as its own evidence',
  tooFewSentences: 'Stopped at one piece of evidence', literalOnly: 'Read it too literally', unsupported: 'Answer not supported by the text', contradicted: 'Missed that the text says the opposite',
  opposite: 'Flipped a word’s meaning', nearMiss: 'Close word meaning', tooNarrow: 'Picked a detail as the main idea', tooBroad: 'Picked something too general', offFocus: 'Focused on a side character',
  oneSideOnly: 'Changed only one side of the equation', signError: 'Sign error moving a term', partialDivide: 'Divided only part of a side', partialDistribute: 'Distributed to only the first term',
  unhelpfulMove: 'Balanced move that didn’t help', wouldMakeFractions: 'Divided before clearing the constant', unreadable: 'Typed an equation the game couldn’t read', wrongEquation: 'Wrote an unbalanced equation',
  bceDirection: 'Read BCE dates backwards', closeCall: 'Swapped two close dates', sequence: 'Events out of order', reversedCause: 'Put an effect before its cause',
  oldMeansPrimary: 'Thought “ancient” means primary', wrongSort: 'Sorted a source wrong', wrongRiver: 'Placed a civilization on the wrong river', wrongArtifact: 'Matched the wrong artifact',
};
export const mistakeName = (m: string): string => MISTAKE_NAMES[m] ?? m;

export function report(root: HTMLElement, onBack: () => void, onAgain: () => void): void {
  const L = S.level!;
  const mine = S.log.slice(S.levelLogStart);
  const per = new Map<SkillId, { ok: number; hint: number; bad: number }>();
  const mistakes = new Map<string, number>();
  for (const a of mine) {
    const p = per.get(a.skill) ?? { ok: 0, hint: 0, bad: 0 };
    p[a.outcome]++;
    per.set(a.skill, p);
    for (const m of a.mistakes) mistakes.set(m, (mistakes.get(m) ?? 0) + 1);
  }
  const skillRows = [...per.entries()].map(([k, p]) => {
    const Ls = S.learner.skills[k];
    return `<div class="skrow"><span>${SKILLS[k].label}</span><span class="dim small">${p.ok} right first try · ${p.hint} with help · ${p.bad} after a miss · now Tier ${Ls.tier}, ${Math.round(Ls.mastery * 100)}% mastery</span></div>`;
  }).join('');
  const mistRows = [...mistakes.entries()].sort((a, b) => b[1] - a[1]).map(([m, n]) => `<div class="mist"><span>${mistakeName(m)}</span><span class="dim">×${n}</span></div>`).join('') || '<div class="dim">None. Clean run!</div>';
  const xp = S.hero.xp - S.levelXpStart;
  const panel = h(`<section class="win report"><h2>${esc(L.foe)} defeated</h2>
    <div class="grid">
      <div class="box"><h4>Skills practiced</h4>${skillRows}</div>
      <div class="box"><h4>Mistakes the game noticed</h4>${mistRows}</div>
      <div class="box"><h4>Growth</h4><div>+${xp} XP · ${esc(L.stat)} +1</div><div class="dim small">${mine.length} questions logged. Open “Learning log” to see exactly what was saved.</div></div>
    </div>
    <div class="row"><button type="button" class="btn go" id="again">Play again</button><button type="button" class="btn" id="hub">Choose another level</button></div></section>`);
  root.append(panel);
  panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  (panel.querySelector('#again') as HTMLButtonElement).onclick = onAgain;
  (panel.querySelector('#hub') as HTMLButtonElement).onclick = onBack;
}
