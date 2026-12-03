import { attackRange, eatFood } from '../../hero/balance';
import { itemDef } from '../../hero/hero';
/**
 * Turn-based battles. This is the shared core: the battle scene, the turn loop,
 * the foe's attacks, items, running away, victory and defeat. What a foe's
 * health looks like and which riddles hurt it is a battle *mode*: chapter 1's
 * fraction modes are in fractions.ts, and each chapter registers its own in
 * BATTLE_MODES (see docs/adding-a-chapter.md).
 *
 * Hitting a foe's exact remaining health is a Perfect Strike in every mode:
 * bonus loot and progress toward Inspiration. Losing (0 HP) isn't game over:
 * the game rewinds to the last lesson checkpoint (see lessons.ts).
 */
import type * as Phaser from 'phaser';
import { takeHintOffer } from '../../learning/learner';
import type { Riddle } from '../../learning/riddles';
import { $ } from '../../ui/markup';
import { askRiddle } from '../../ui/riddle';
import { sfx } from '../audio';
import { onDefeat } from '../lessons';
import { owlCanvas } from '../portraits';
import { BattleScene } from '../scenes/BattleScene';
import { G, autosave, bump, changed, counter, giveGlimmer, giveItem, giveInspiration, giveXP, hero, learner, perfectStrike, recordRiddle, toast } from '../state';
import { endTalk, say } from '../talk';
import { menu } from '../ui/menu';
import { offerTalents } from '../ui/panels';
import { FOES, foeTextures, type FoeDef } from './foes';
import { completeGuide, hideBattleGuide, showBattleGuide, type BattleGuide, type GuideCell } from './guidance';

export const ref: { game: Phaser.Game | null } = { game: null };

/** One foe in one battle. Modes keep their own fields in `s`. */
export interface Foe {
  def: FoeDef;
  key: string;
  phase: number;
  /** The foe is beaten (this phase). */
  done: boolean;
  /** At least one Perfect Strike landed. */
  perfect: boolean;
  warned?: boolean;
  patienceUsed?: boolean;
  /** The hero ran out of HP. */
  heroDown?: boolean;
  /** Contextual help is UI state, separate from educational assessment. */
  showHelp?: boolean;
  guideSolved?: boolean;
  correction?: string;
  correctionGrid?: GuideCell[];
  /** Mode-specific state. */
  s: Record<string, unknown>;
}

export interface Cmd { id: string; label: string; sub?: string; disabled?: boolean }

export interface BattleMode {
  guide?(f: Foe): BattleGuide;
  /** Sets up the foe's health and anything else in f.s. */
  init(f: Foe): void;
  /** The foe's window (#ehp): name and health. */
  hpHtml(f: Foe): string;
  /** The mode's own commands. The core adds Items, Check and Run. */
  commands(f: Foe): Cmd[];
  /** Runs a command. Resolve true if it used the turn (the foe then attacks). */
  act(f: Foe, id: string): Promise<boolean>;
  /** Echo's advice for the Check command. */
  check?(f: Foe): string;
  /** Called when f.done and the foe has more phases left: set up the next phase. */
  nextPhase?(f: Foe): Promise<void>;
}

export const BATTLE_MODES: Record<string, BattleMode> = {};

/** Story hooks: lines before a battle starts and after it's won. */
export const BATTLE_INTRO: Record<string, (f: Foe) => Promise<void>> = {};
export const AFTER: Record<string, () => Promise<void>> = {};

let scene_: BattleScene;
/** The running battle scene, for modes to animate hits. */
export const scene = (): BattleScene => scene_;

/* ---------- HTML overlay, shared with modes ---------- */
export function blog(html: string): void { const b = $('#blog'); b.hidden = false; b.innerHTML = html; }
let current: Foe | null = null;
export function renderEHP(f: Foe = current!): void { $('#ehp').innerHTML = BATTLE_MODES[f.def.mode]!.hpHtml(f)+`<div class="small">Enemy attack: ${f.def.atk[0]}–${f.def.atk[1]} HP</div>`; }
export function drawParty(): void {
  const el = $('#pstat');
  if (el.hidden) return;
  const h = hero();
  el.innerHTML = `<div class="line"><span class="who hl">${h.name}</span><div class="meter hp"><span style="width:${(100 * h.hp) / h.maxHp}%"></span></div><span class="num">${h.hp}/${h.maxHp}</span></div>
    <div class="line"><span class="who echo">Echo</span><span class="dim small">3 free hints per riddle${h.talents.includes('patience') ? ' · Patience retry' : ''}${h.powers.length ? ` · ${h.powers.slice(-2).join(', ')}` : ''}</span></div>
    <div class="inv">Buns ${h.items.bun} · Lenses ${h.items.lens} · Feathers ${h.items.feather} · Dust ${h.items.dust} · <span class="gl">◆ ${h.glimmer}</span></div>`;
}
function showBattleUI(on: boolean): void {
  for (const s of ['#ehp', '#pstat']) $(s).hidden = !on;
  $('#hud').hidden = on;
  if (!on) { hideBattleGuide(); $('#blog').hidden = true; $('#hand').hidden = true; $('#cmd').hidden = true; }
}
export async function battleSay(who: string, text: string): Promise<void> { await say(who, text); endTalk(); }

/** Asks a battle riddle with the hero's items and records the result. */
export async function ask(q: Riddle, key: string) {
  $('#cmd').hidden = true;
  const h = hero();
  const r = await askRiddle(q, {
    battle: true, lenses: h.items.lens, feathers: h.items.feather, owl: owlCanvas(),
    useFreeRetry: h.talents.includes('patience') && current && !current.patienceUsed
      ? () => { current!.patienceUsed = true; } : undefined,
    useLens: () => { h.items.lens--; drawParty(); }, useFeather: () => { h.items.feather--; drawParty(); },
    offerHint: takeHintOffer(learner(), q.skill),
  });
  recordRiddle(q, r, `battle:${key}`, false);
  if (r.solved && current) current.guideSolved = true;
  drawParty();
  return r;
}

/** Marks a Perfect Strike: counters, Inspiration progress, a flourish. */
export function markPerfect(f: Foe, line = 'Perfect Strike!'): void {
  f.perfect = true;
  perfectStrike();
  setTimeout(() => scene_.pop('PERFECT!', '#79e4ff', 930, 260), 250);
  blog(`<span class="hl">${line}</span> Bonus loot!`);
}

/**
 * A row-based picker for cards (runes, number tiles...). Each row has items
 * rendered with `render`; picking `perRow` from every row (or `total` from row 0)
 * resolves with the picked items, or null on Back.
 */
export function pickCards<T>(rows: { label?: string; items: T[]; cls?: string }[], render: (t: T) => string, o: { title: string; perRow?: number; total?: number; extra?: { id: string; html: string }[] }): Promise<T[] | { extra: string } | null> {
  return new Promise(res => {
    const el = $('#hand');
    el.hidden = false; $('#cmd').hidden = true;
    const sel: number[][] = rows.map(() => []);
    let cr = 0, ci = 0, fin = false;
    const cap = o.perRow ?? o.total ?? 2;
    const render_ = (): void => {
      el.innerHTML = `<div class="handbar">${o.title}</div>` + rows.map((r, ri) => `<div class="cards">${r.label ? `<span class="tag">${r.label}</span>` : ''}${r.items.map((t, i) =>
        `<button type="button" class="rune ${r.cls ?? ''} ${sel[ri]!.includes(i) ? 'sel' : ''} ${ri === cr && i === ci ? 'cur' : ''}" data-r="${ri}" data-i="${i}">${render(t)}</button>`).join('')}</div>`).join('') +
        `<div class="cards">${(o.extra ?? []).map(x => `<button type="button" class="rune ghost" data-x="${x.id}">${x.html}</button>`).join('')}<button type="button" class="rune ghost" data-x="back">Back <kbd>Esc</kbd></button></div>`;
      el.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => (b.onclick = () => { cr = Number(b.dataset.r); ci = Number(b.dataset.i); toggle(); }));
      el.querySelectorAll<HTMLButtonElement>('[data-x]').forEach(b => (b.onclick = () => (b.dataset.x === 'back' ? done(null) : done({ extra: b.dataset.x! }))));
    };
    const toggle = (): void => {
      if (fin) return;
      const s = sel[cr]!, k = s.indexOf(ci);
      if (k >= 0) s.splice(k, 1); else { s.push(ci); if (s.length > cap) s.shift(); }
      sfx('blip'); render_();
      const complete = o.perRow ? sel.every(s2 => s2.length === o.perRow) : sel[0]!.length === (o.total ?? 2);
      if (complete) { fin = true; setTimeout(() => done(sel.flatMap((s2, ri) => s2.map(i => rows[ri]!.items[i]!))), 280); }
    };
    const onKey = (e: KeyboardEvent): void => {
      const len = rows[cr]!.items.length;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') ci = (ci - 1 + len) % len;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') ci = (ci + 1) % len;
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS') { cr = (cr + (e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 1) + rows.length) % rows.length; ci = Math.min(ci, rows[cr]!.items.length - 1); }
      else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); toggle(); return; }
      else if (e.code === 'Escape' || e.code === 'KeyX') { done(null); return; }
      else return;
      e.preventDefault(); render_();
    };
    const done = (v: T[] | { extra: string } | null): void => { window.removeEventListener('keydown', onKey); el.hidden = true; res(v); };
    /** The currently selected items of row 0 (for extras like "flick one rune"). */
    (el as unknown as { selected?: () => T[] }).selected = () => sel[0]!.map(i => rows[0]!.items[i]!);
    render_();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}

/* ---------- the battle ---------- */
export async function battle(key: string, bg: string): Promise<boolean> {
  const source = FOES[key]!;
  const def: FoeDef = {...source,atk:attackRange(source.atk,hero())};
  const mode = BATTLE_MODES[def.mode];
  if (!mode) throw new Error(`no battle mode "${def.mode}" for foe ${key}`);
  const f: Foe = { def, key, phase: 1, done: false, perfect: false, s: {} };
  mode.init(f);
  current = f;
  const game = ref.game!;
  const tex = foeTextures(def);
  sfx('hit');
  const worldCam = (game.scene.getScene('world') as Phaser.Scene).cameras.main;
  worldCam.flash(220, 255, 255, 255);
  worldCam.shake(220, 0.01);
  await new Promise(r => setTimeout(r, 240));
  game.scene.pause('world');
  await new Promise<void>(res => { game.events.once('battle-ready', (s: BattleScene) => { scene_ = s; res(); }); game.scene.run('battle', { bg: `bg-${bg}`, foeTex: tex.battle, foeScale: def.sprite?.battleScale }); });
  G.mode = 'battle';
  showBattleUI(true); renderEHP(f); drawParty();
  blog(`${def.name} appears!`);
  if (BATTLE_INTRO[key]) await BATTLE_INTRO[key]!(f);
  let fled = false;
  for (;;) {
    const used = await playerTurn(f, mode);
    if (used === 'run') { fled = true; break; }
    if (f.done) {
      if (def.phases && f.phase < def.phases && mode.nextPhase) { f.phase++; f.done = false; await mode.nextPhase(f); renderEHP(f); continue; }
      break;
    }
    if (used) await foeTurn(f);
    if (f.heroDown) break;
  }
  if (f.heroDown) {
    blog('You collapse. Echo swoops down beside you…');
    await scene_.wait(1300);
    showBattleUI(false);
    game.scene.stop('battle');
    game.scene.resume('world');
    G.mode = 'script';
    changed();
    current = null;
    await onDefeat();
    return false;
  }
  if (!fled) await victory(def, f);
  showBattleUI(false);
  game.scene.stop('battle');
  game.scene.resume('world');
  G.mode = 'script';
  current = null;
  changed();
  if (!fled && AFTER[key]) await AFTER[key]!();
  if (!fled && hero().talentPicks > 0) { toast('Level up! Choose a talent.', 'gold'); await offerTalents(); }
  autosave('battle');
  return !fled;
}

async function playerTurn(f: Foe, mode: BattleMode): Promise<boolean | 'run'> {
  const cmdEl = $('#cmd');
  cmdEl.hidden = false;
  const boss = !!f.def.phases || f.def.hue === 'boss';
  const cmds: Cmd[] = [
    ...mode.commands(f),
    { id: 'item', label: 'Items' },
    ...(mode.check || mode.guide ? [{ id: 'check', label: 'Check', sub: 'ask Echo' }] : []),
    ...(f.def.mode === 'trial' ? [] : [{ id: 'run', label: 'Run', sub: 'no rewards', disabled: boss }]),
  ];
  const guide = mode.guide?.(f);
  const show = showBattleGuide(guide, { force: f.showHelp, correction: f.correction, grid:f.correctionGrid, dismiss: () => { f.showHelp = false; f.correction = undefined; f.correctionGrid=undefined; cmdEl.querySelectorAll('.battle-guide-target').forEach(el => el.classList.remove('battle-guide-target')); } });
  if (show) $('#blog').hidden = true;
  const c = cmds[await menu(cmdEl, cmds.map(cmd => ({ ...cmd, guide: () => show && !!document.getElementById('battle-guide') && cmd.id === guide?.command }))) ]!.id;
  hideBattleGuide();
  if (c === 'check') { f.showHelp = true; if (!guide) f.correction = mode.check?.(f); return false; }
  if (c === 'run') { cmdEl.hidden = true; blog(`You slip away. The ${f.def.name} looks smug.`); await scene_.wait(700); return 'run'; }
  if (c === 'item') return useItem();
  cmdEl.hidden = true;
  f.guideSolved = false;
  const previousCorrection = f.correction;
  const used = await mode.act(f, c);
  if (f.guideSolved) {
    if (guide) completeGuide(guide.id);
    f.showHelp = false;
    if (f.correction === previousCorrection) { f.correction = undefined; f.correctionGrid=undefined; }
  }
  return used;
}

async function useItem(): Promise<boolean> {
  const h=hero(), foods=['bun','honey-cake'].filter(id=>id==='bun'||h.level>=6||(h.items[id]??0)>0);
  const i=await menu($('#cmd'),[
    ...foods.map(id=>({label:`${itemDef(id).name} × ${h.items[id]??0}`,sub:`restore ${itemDef(id).healing} HP`,disabled:(h.items[id]??0)<1||h.hp>=h.maxHp})),
    {label:`Lens of Clues × ${h.items.lens}`,sub:'+1 Inspiration · no turn cost',disabled:h.items.lens<1||h.inspiration>=3},
    {label:`Phoenix Feather × ${h.items.feather}`,sub:'offered after a miss',disabled:true},
    {label:'Back'},
  ],{cancel:true});
  if(i===foods.length){h.items.lens--;giveInspiration(1,'Lens of Clues');drawParty();return false;}
  if(i<0||i>=foods.length)return false;
  const restored=eatFood(h,foods[i]!);if(!restored)return false;
  sfx('heal');scene_.pop(`+${restored} HP`,'#96e7a0',330,300);drawParty();blog(`${itemDef(foods[i]!).name} · +${restored} HP`);return true;
}

async function foeTurn(f: Foe): Promise<void> {
  $('#cmd').hidden = true;
  await scene_.wait(350);
  const [lo, hi] = f.def.atk, dmg = G.rng.int(lo, hi);
  sfx('hurt');
  await scene_.foeAttack();
  const h = hero();
  h.hp = Math.max(0, h.hp - dmg);
  scene_.pop(`−${dmg} HP`, '#ff8fb1', 330, 300); drawParty();
  blog(`${f.def.name} strikes for ${dmg} HP.`);
  if (h.hp <= 0) { f.heroDown = true; sfx('bad'); await scene_.wait(400); }
  else if (h.hp < h.maxHp * 0.35 && h.items.bun > 0 && !f.warned) { f.warned = true; blog('Low HP! Eat a <span class="hl">Honey Bun</span> from Items.'); }
  changed();
}

async function victory(def: FoeDef, f: Foe): Promise<void> {
  bump('wins');
  sfx('lvl');
  const h = hero();
  const base = G.rng.int(def.glimmer[0], def.glimmer[1]);
  const glim = Math.round(base * (h.talents.includes('glimmerSense') ? 1.5 : 1)) + (f.perfect ? 5 : 0);
  blog(`<span class="hl">Victory!</span> +${def.xp} XP · +${glim} <span class="gl">◆</span>`);
  giveXP(def.xp);
  giveGlimmer(glim, true);
  if (def.drop) {
    // Most supplies are bought; every third eligible food drop remains a treat.
    if(def.drop==='bun')bump('supplies:bun-rolls');
    if(def.drop!=='bun' || counter('supplies:bun-rolls')%3===0)giveItem(def.drop);
  }
  if (f.perfect && def.mode !== 'trial') { giveItem('dust'); toast('Perfect Strike bonus: Shard Dust', 'teal'); }
  drawParty();
  await scene_.wait(1400);
}
