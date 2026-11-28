/**
 * Turn-based battles, ported from the fractions demo. The foe's health bar is a
 * fraction bar. Your moves are riddles: Rune Combo (same denominators), True
 * Sight (simplify to strip a disguise), Twin Strike (different denominators).
 * Hitting the exact remaining health is a Perfect Strike: bonus loot and
 * progress toward Inspiration. Losing (0 HP) isn't game over: the game rewinds
 * to the last lesson checkpoint and replays that lesson (see lessons.ts).
 */
import type * as Phaser from 'phaser';
import { F, add, compare, equal, gcd, numeratorOver, reduce, sub, type Frac } from '../../learning/fraction';
import { comboHand, coprimeTo, genSimplify, likeDen, twinPair, twinPossible, veilFactor } from '../../learning/generators';
import { takeHintOffer } from '../../learning/learner';
import { addLikeRiddle, addUnlikeRiddle, simplifyRiddle, type Riddle } from '../../learning/riddles';
import { $, fbar, fracHtml } from '../../ui/markup';
import { askRiddle } from '../../ui/riddle';
import { sfx } from '../audio';
import { owlCanvas } from '../portraits';
import { BattleScene } from '../scenes/BattleScene';
import { G, autosave, bump, changed, giveGlimmer, giveItem, giveXP, hero, learner, perfectStrike, recordRiddle, toast } from '../state';
import { onDefeat } from '../lessons';
import { endTalk, say } from '../talk';
import { menu } from '../ui/menu';
import { offerTalents } from '../ui/panels';
import { FOES, type FoeDef } from './foes';

export const ref: { game: Phaser.Game | null } = { game: null };

interface Foe {
  def: FoeDef;
  key: string;
  phase: number;
  done: boolean;
  veil: boolean;
  perfect: boolean;
  D: number;
  hp: Frac;
  k: number;
  disp: number;
  seals: number;
  warned?: boolean;
  /** The hero ran out of HP. */
  heroDown?: boolean;
}

/** Story hooks: lines before a battle starts and after it's won. */
export const BATTLE_INTRO: Record<string, (f: Foe) => Promise<void>> = {};
export const AFTER: Record<string, () => Promise<void>> = {};

let scene: BattleScene;
const tier = (k: 'simplify' | 'addLike' | 'addUnlike') => learner().skills[k].tier;
const hpNum = (f: Foe): number => numeratorOver(f.hp, f.disp);
const fh = (fr: Frac): string => fracHtml(fr.n, fr.d);

function makeFoe(def: FoeDef, key: string): Foe {
  const f: Foe = { def, key, phase: 1, done: false, veil: !!def.veil, perfect: false, D: 12, hp: F(12, 12), k: 1, disp: 12, seals: 3 };
  if (def.mode === 'trial') return f;
  if (def.mode === 'like') {
    const D = likeDen(tier('addLike'), G.rng), lo = Math.max(2, Math.ceil(D / 2));
    const h = f.veil ? coprimeTo(D, G.rng, lo, D - 1) : G.rng.int(lo, D);
    f.D = D; f.hp = F(h, D);
  } else {
    const D = key === 'e3' && tier('addUnlike') === 1 ? 6 : 12;
    const h = key === 'boss' ? D : f.veil ? G.rng.pick([7, 11]) : G.rng.int(D - 2, D);
    f.D = D; f.hp = F(h, D);
  }
  let k = veilFactor(tier('simplify'), G.rng);
  while (f.D * k > 24) k--;
  f.k = Math.max(2, k);
  f.disp = f.veil ? f.D * f.k : f.D;
  return f;
}

/* ---------- HTML overlay ---------- */
function blog(html: string): void { const b = $('#blog'); b.hidden = false; b.innerHTML = html; }
function renderEHP(f: Foe): void {
  const el = $('#ehp');
  if (f.def.mode === 'trial') {
    el.innerHTML = `<div class="top"><b>${f.def.name}</b><span class="seals">${'◆'.repeat(f.seals)}${'◇'.repeat(3 - f.seals)}</span></div><div class="dim small">Break three seals by answering its riddles.</div>`;
    return;
  }
  const n = hpNum(f);
  el.innerHTML = `<div class="top"><b>${f.def.name}${f.veil ? ' <span class="dim small">· disguised</span>' : ''}</b><span>${fracHtml(n, f.disp)}${f.def.phases ? ` <small class="dim">phase ${f.phase} of ${f.def.phases}</small>` : ''}</span></div>${fbar(n, f.disp, f.veil ? 'veil' : '')}`;
}
export function drawParty(): void {
  const el = $('#pstat');
  if (el.hidden) return;
  const h = hero();
  el.innerHTML = `<div class="line"><span class="who hl">${h.name}</span><div class="meter hp"><span style="width:${(100 * h.hp) / h.maxHp}%"></span></div><span class="num">${h.hp}/${h.maxHp}</span></div>
    <div class="line"><span class="who echo">Echo</span><span class="dim small">${h.talents.includes('patience') ? '3' : '2'} hints per riddle · Twin Strike ${h.powers.includes('Twin Strike') ? 'ready' : 'locked'}</span></div>
    <div class="inv">Buns ${h.items.bun} · Lenses ${h.items.lens} · Feathers ${h.items.feather} · Dust ${h.items.dust} · <span class="gl">◆ ${h.glimmer}</span></div>`;
}
function showBattleUI(on: boolean): void {
  for (const s of ['#ehp', '#pstat']) $(s).hidden = !on;
  $('#hud').hidden = on;
  if (!on) { $('#blog').hidden = true; $('#hand').hidden = true; $('#cmd').hidden = true; }
}

async function battleSay(who: string, text: string): Promise<void> { await say(who, text); endTalk(); }

/* ---------- the battle ---------- */
export async function battle(key: string, bg: string): Promise<boolean> {
  const def = FOES[key]!;
  const f = makeFoe(def, key);
  const game = ref.game!;
  const foeTex = def.hue === 'warden' ? 'wardenB' : def.hue === 'boss' ? 'bossB' : `shardB-${f.veil ? 'veil' : def.hue}`;
  sfx('hit');
  const worldCam = (game.scene.getScene('world') as Phaser.Scene).cameras.main;
  worldCam.flash(220, 255, 255, 255);
  worldCam.shake(220, 0.01);
  await new Promise(r => setTimeout(r, 240));
  game.scene.pause('world');
  await new Promise<void>(res => { game.events.once('battle-ready', (s: BattleScene) => { scene = s; res(); }); game.scene.run('battle', { bg: `bg-${bg}`, foeTex }); });
  G.mode = 'battle';
  showBattleUI(true); renderEHP(f); drawParty();
  blog(`${def.name} appears!`);
  if (BATTLE_INTRO[key]) await BATTLE_INTRO[key]!(f);
  let fled = false;
  for (;;) {
    const used = await playerTurn(f);
    if (used === 'run') { fled = true; break; }
    if (f.done) {
      if (def.phases && f.phase < def.phases) { await nextPhase(f); continue; }
      break;
    }
    if (used) await foeTurn(f);
    if (f.heroDown) break;
  }
  if (f.heroDown) {
    blog('You collapse. Echo swoops down beside you…');
    await scene.wait(1300);
    showBattleUI(false);
    game.scene.stop('battle');
    game.scene.resume('world');
    G.mode = 'script';
    changed();
    await onDefeat();
    return false;
  }
  if (!fled) await victory(def, f);
  showBattleUI(false);
  game.scene.stop('battle');
  game.scene.resume('world');
  G.mode = 'script';
  changed();
  if (!fled && AFTER[key]) await AFTER[key]!();
  if (!fled && hero().talentPicks > 0) { toast('Level up! Choose a talent.', 'gold'); await offerTalents(); }
  autosave('battle');
  return !fled;
}

async function playerTurn(f: Foe): Promise<boolean | 'run'> {
  const cmdEl = $('#cmd');
  cmdEl.hidden = false;
  if (f.def.mode === 'trial') {
    const i = await menu(cmdEl, [{ label: 'Face the seal', sub: 'answer a riddle' }, { label: 'Items' }]);
    return i === 0 ? trialTurn(f) : useItem();
  }
  const h = hero();
  const tw = h.powers.includes('Twin Strike'), ts = h.powers.includes('True Sight');
  const cmds = [
    { id: 'combo', label: 'Rune Combo', sub: 'add two runes' },
    { id: 'twin', label: 'Twin Strike', sub: tw ? 'with Echo' : 'locked until the trial', disabled: !tw || !twinPossible(f.D) },
    { id: 'sight', label: 'True Sight', sub: f.veil ? 'see its true form' : 'no disguise', disabled: !ts || !f.veil },
    { id: 'item', label: 'Items' },
    { id: 'check', label: 'Check', sub: 'ask Echo' },
    { id: 'run', label: 'Run', sub: 'no rewards', disabled: f.def.hue === 'boss' },
  ];
  const c = cmds[await menu(cmdEl, cmds)]!.id;
  if (c === 'check') { await battleSay('echo', checkLine(f)); return false; }
  if (c === 'run') { cmdEl.hidden = true; blog('You slip away. The Shardling sparkles smugly.'); await scene.wait(700); return 'run'; }
  if (c === 'item') return useItem();
  if (c === 'sight') return doSight(f);
  if (f.veil) {
    cmdEl.hidden = true;
    await scene.lunge(false);
    blog('Your runes slide right off its disguise!');
    await battleSay('echo', 'Hoo! It’s *disguised*. Use True Sight to see its true form first.');
    return true;
  }
  return c === 'combo' ? doCombo(f) : doTwin(f);
}

function checkLine(f: Foe): string {
  const h = hpNum(f);
  if (f.veil) return `It’s disguised as [${h}/${f.disp}]. *True Sight* will show its real size, and then your runes will work.`;
  if (f.def.mode === 'unlike' && hero().powers.includes('Twin Strike')) return `Its health is [${h}/${f.disp}]. Pick a Twin Strike that adds to exactly [${h}/${f.disp}] for a *Perfect Strike*.`;
  return `Its health is [${h}/${f.disp}]. Find two runes that add to exactly [${h}/${f.disp}] for a *Perfect Strike* and bonus loot.`;
}

function riddleOpts() {
  const h = hero();
  return {
    battle: true, lenses: h.items.lens, feathers: h.items.feather, owl: owlCanvas(), freeHints: h.talents.includes('patience') ? 3 : 2,
    useLens: () => { h.items.lens--; drawParty(); }, useFeather: () => { h.items.feather--; drawParty(); },
  };
}
async function ask(q: Riddle, key: string) {
  $('#cmd').hidden = true;
  const r = await askRiddle(q, { ...riddleOpts(), offerHint: takeHintOffer(learner(), q.skill) });
  recordRiddle(q, r, `battle:${key}`, false);
  drawParty();
  return r;
}

/* ---------- rune picking ---------- */
interface RuneRow { label?: string; runes: Frac[]; cls?: string }
function pickRunes(rows: RuneRow[], o: { title: string; perRow?: number; total?: number; allowFlick?: boolean }): Promise<Frac[] | null> {
  return new Promise(res => {
    const el = $('#hand');
    el.hidden = false; $('#cmd').hidden = true;
    const sel: number[][] = rows.map(() => []);
    let cr = 0, ci = 0, fin = false;
    const cap = o.perRow ?? o.total ?? 2;
    const render = (): void => {
      el.innerHTML = `<div class="handbar">${o.title}</div>` + rows.map((r, ri) => `<div class="cards">${r.label ? `<span class="tag">${r.label}</span>` : ''}${r.runes.map((fr, i) =>
        `<button type="button" class="rune ${r.cls ?? ''} ${sel[ri]!.includes(i) ? 'sel' : ''} ${ri === cr && i === ci ? 'cur' : ''}" data-r="${ri}" data-i="${i}">${fh(fr)}</button>`).join('')}</div>`).join('') +
        `<div class="cards">${o.allowFlick ? '<button type="button" class="rune ghost" data-x="flick">Flick one rune <span class="tag">no riddle</span></button>' : ''}<button type="button" class="rune ghost" data-x="back">Back <kbd>Esc</kbd></button></div>`;
      el.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => (b.onclick = () => { cr = Number(b.dataset.r); ci = Number(b.dataset.i); toggle(); }));
      el.querySelectorAll<HTMLButtonElement>('[data-x]').forEach(b => (b.onclick = () => (b.dataset.x === 'back' ? done(null) : flick())));
    };
    const toggle = (): void => {
      if (fin) return;
      const s = sel[cr]!, k = s.indexOf(ci);
      if (k >= 0) s.splice(k, 1); else { s.push(ci); if (s.length > cap) s.shift(); }
      sfx('blip'); render();
      const complete = o.perRow ? sel.every(s2 => s2.length === o.perRow) : sel[0]!.length === (o.total ?? 2);
      if (complete) { fin = true; setTimeout(() => done(sel.flatMap((s2, ri) => s2.map(i => rows[ri]!.runes[i]!))), 280); }
    };
    const flick = (): void => { if (sel[0]!.length === 1) done([rows[0]!.runes[sel[0]![0]!]!]); else toast('Pick one rune first, then flick it.'); };
    const onKey = (e: KeyboardEvent): void => {
      const len = rows[cr]!.runes.length;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') ci = (ci - 1 + len) % len;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') ci = (ci + 1) % len;
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS') { cr = (cr + (e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 1) + rows.length) % rows.length; ci = Math.min(ci, rows[cr]!.runes.length - 1); }
      else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); toggle(); return; }
      else if (e.code === 'Escape' || e.code === 'KeyX') { done(null); return; }
      else return;
      e.preventDefault(); render();
    };
    const done = (v: Frac[] | null): void => { window.removeEventListener('keydown', onKey); el.hidden = true; res(v); };
    render();
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}

async function doCombo(f: Foe): Promise<boolean> {
  const D = f.D, h = numeratorOver(f.hp, D);
  const runes = comboHand(D, h, G.rng).map(n => F(n, D));
  const sel = await pickRunes([{ runes }], { total: 2, allowFlick: h === 1, title: `Pick two runes to add. Exactly ${fracHtml(h, D)} is a Perfect Strike!` });
  if (!sel) return false;
  if (sel.length === 1) { await strike(f, sel[0]!, { quiet: true }); return true; }
  const r = await ask(addLikeRiddle(sel[0]!, sel[1]!), f.key);
  if (!r.solved) { await scene.lunge(false); blog('The runes fizzle!'); return true; }
  await strike(f, F(sel[0]!.n + sel[1]!.n, D));
  return true;
}

function twinHand(D: number, h: number): { hero: Frac[]; echo: Frac[] } {
  const divs = [2, 3, 4, 5, 6, 8, 10, 12].filter(d => D % d === 0);
  const main = twinPair(D, h, tier('addUnlike'), G.rng);
  const alt = (fr: Frac, avoid: number): Frac => {
    const opts: Frac[] = [];
    for (let n = 1; n < fr.d; n++) if (n !== fr.n && gcd(n, fr.d) === 1) opts.push(F(n, fr.d));
    if (opts.length) return G.rng.pick(opts);
    const others = divs.filter(d => d !== fr.d && d !== avoid);
    return F(1, others.length ? G.rng.pick(others) : fr.d);
  };
  return { hero: G.rng.shuffle([main.a, alt(main.a, main.b.d)]), echo: G.rng.shuffle([main.b, alt(main.b, main.a.d)]) };
}

async function doTwin(f: Foe): Promise<boolean> {
  const D = f.D, h = numeratorOver(f.hp, D), hand = twinHand(D, h);
  const sel = await pickRunes([{ label: 'You', runes: hand.hero }, { label: 'Echo', runes: hand.echo, cls: 'echo' }], { perRow: 1, title: `Pick one rune each. Exactly ${fracHtml(h, D)} is a Perfect Strike!` });
  if (!sel) return false;
  const [a, b] = sel as [Frac, Frac];
  const q = a.d === b.d ? addLikeRiddle(a, b) : addUnlikeRiddle(a, b, D, tier('addUnlike') < 3);
  const r = await ask(q, f.key);
  if (!r.solved) { await scene.lunge(false, true); blog('The twin runes clash and fizzle!'); return true; }
  await strike(f, add(a, b), { twin: true });
  return true;
}

async function doSight(f: Foe): Promise<boolean> {
  const given = F(hpNum(f), f.disp);
  const r = await ask(simplifyRiddle(given), f.key);
  if (!r.solved) { blog('The disguise holds…'); return true; }
  f.veil = false; f.disp = f.D;
  scene.setFoe(f.def.hue === 'boss' ? 'bossB' : `shardB-${f.def.hue}`);
  renderEHP(f); $('#ehp .fbar')?.classList.add('flash');
  sfx('perfect'); scene.burst(930, 500, [0xc9b8f0, 0xffffff, 0x57d9c9], 24);
  blog(`True form revealed: ${fh(f.hp)}! Your runes will work now.`);
  return true;
}

async function useItem(): Promise<boolean> {
  const h = hero();
  const i = await menu($('#cmd'), [
    { label: `Honey Bun × ${h.items.bun}`, sub: 'restore 15 HP', disabled: h.items.bun < 1 || h.hp >= h.maxHp },
    { label: `Lens of Clues × ${h.items.lens}`, sub: 'use inside a riddle', disabled: true },
    { label: `Phoenix Feather × ${h.items.feather}`, sub: 'offered after a miss', disabled: true },
    { label: 'Back' },
  ], { cancel: true });
  if (i !== 0) return false;
  h.items.bun--; h.hp = Math.min(h.maxHp, h.hp + 15); sfx('heal');
  scene.pop('+15 HP', '#96e7a0', 330, 300); drawParty(); blog('Mmm, honey. +15 HP');
  return true;
}

async function strike(f: Foe, dmg: Frac, o: { twin?: boolean; quiet?: boolean } = {}): Promise<void> {
  const before = f.hp, c = compare(dmg, f.hp);
  await scene.lunge(true, o.twin);
  const perfect = c === 0 && !o.quiet;
  sfx(perfect ? 'perfect' : 'hit');
  await scene.foeHit(perfect);
  const rem = c >= 0 ? F(0, f.D) : sub(f.hp, dmg);
  f.hp = F(numeratorOver(rem, f.D), f.D);
  scene.pop(`−${dmg.n}/${dmg.d}`, '#f5c451');
  renderEHP(f); $('#ehp .fbar')?.classList.add('flash');
  if (perfect) {
    f.perfect = true;
    perfectStrike();
    setTimeout(() => scene.pop('PERFECT!', '#79e4ff', 930, 260), 250);
    blog(`<span class="hl">Perfect Strike!</span> Exactly ${fh(before)}. Bonus loot!`);
  } else if (c > 0) blog(`${fh(dmg)} is more than ${fh(before)}. Overkill works, but an exact hit earns bonus loot.`);
  else blog(`${fh(dmg)} damage! ${fh(f.hp)} left.`);
  if (f.hp.n <= 0) { f.done = true; await scene.wait(350); sfx('ok'); await scene.foeVanish(); }
  else await scene.wait(500);
}

async function trialTurn(f: Foe): Promise<boolean> {
  const idx = 3 - f.seals;
  let q: Riddle;
  if (idx === 0) q = { ...simplifyRiddle(genSimplify(tier('simplify'), G.rng).given), title: 'Seal of Names' };
  else if (idx === 1) { const D = likeDen(tier('addLike'), G.rng), a = G.rng.int(1, D - 2), b = G.rng.int(1, D - 1 - a); q = { ...addLikeRiddle(F(a, D), F(b, D)), title: 'Seal of Sums' }; }
  else {
    const D = G.rng.pick([6, 8, 10, 12]);
    let a: number, b: number;
    do { a = G.rng.int(1, D - 2); b = G.rng.int(1, D - 1 - a); } while (gcd(a + b, D) === 1);
    const s = F(a + b, D), t = reduce(s), base = addLikeRiddle(F(a, D), F(b, D));
    q = {
      ...base, title: 'Seal of True Sums', prompt: 'Add the runes, then give the answer’s true name: its simplest form.', answer: t,
      check: ([v]) => {
        if (!v) return { ok: false, msg: 'Fill in the answer.', mistake: 'differentAmount' };
        if (equal(v, s) && gcd(v.n, v.d) === 1) return { ok: true, msg: `Yes! [${s.n}/${s.d}] is truly [${t.n}/${t.d}].` };
        if (equal(v, s)) return { ok: false, partial: true, mistake: 'notSimplest', msg: `[${v.n}/${v.d}] is the right amount. Now give its true name!` };
        if (v.n === a + b && v.d === 2 * D) return { ok: false, mistake: 'addedDenominators', msg: 'Careful: the slices stay the same size when you add. Keep the bottom number.' };
        return { ok: false, mistake: 'differentAmount', msg: 'Not quite. Add the tops first, then simplify.' };
      },
      hints: [`Add the tops first: ${a} + ${b} = ${a + b}, so you get [${a + b}/${D}].`, `Now simplify [${a + b}/${D}]: both numbers divide by ${gcd(a + b, D)}.`, base.hints[2]],
    };
  }
  blog(`The Warden raises the <span class="hl">${q.title}</span>.`);
  const r = await ask(q, 'warden');
  if (!r.solved) { blog('The seal holds firm.'); return true; }
  f.seals--;
  await scene.lunge(true); sfx('hit'); await scene.foeHit(false); renderEHP(f);
  blog(f.seals ? 'A seal shatters!' : 'The last seal shatters!');
  if (f.seals <= 0) { f.done = true; await scene.wait(400); }
  return true;
}

async function foeTurn(f: Foe): Promise<void> {
  $('#cmd').hidden = true;
  await scene.wait(350);
  const [lo, hi] = f.def.atk, dmg = G.rng.int(lo, hi);
  sfx('hurt');
  await scene.foeAttack();
  const h = hero();
  h.hp = Math.max(0, h.hp - dmg);
  scene.pop(`−${dmg} HP`, '#ff8fb1', 330, 300); drawParty();
  blog(`${f.def.name} strikes for ${dmg} HP.`);
  if (h.hp <= 0) { f.heroDown = true; sfx('bad'); await scene.wait(400); }
  else if (h.hp < h.maxHp * 0.35 && h.items.bun > 0 && !f.warned) { f.warned = true; blog('Low HP! Eat a <span class="hl">Honey Bun</span> from Items.'); }
  changed();
}

async function nextPhase(f: Foe): Promise<void> {
  f.phase++; f.done = false;
  await battleSay('gloom', 'YOU THINK I AM BROKEN? I AM *MANY* PIECES!');
  f.hp = F(11, 12); f.D = 12; f.veil = true; f.k = 2; f.disp = 24;
  await scene.foeReform('bossB', 1);
  sfx('hurt'); renderEHP(f);
  blog('Gloomshard re-forms, wrapped in a veil!');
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
  if (def.drop) giveItem(def.drop);
  if (f.perfect && def.mode !== 'trial') { giveItem('dust'); toast('Perfect Strike bonus: Shard Dust', 'teal'); }
  drawParty();
  await scene.wait(1400);
}

