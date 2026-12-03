/**
 * Chapter 1's battle modes. A Shardling's health is a fraction bar.
 *  like / unlike: Rune Combo (same denominators), True Sight (simplify a
 *  disguised health bar), Twin Strike (different denominators, with Echo).
 *  trial: the Shrine Warden's three seals, one riddle each.
 */
import { F, add, compare, equal, gcd, numeratorOver, reduce, sub, type Frac } from '../../learning/fraction';
import { comboHand, coprimeTo, genSimplify, likeDen, twinPair, twinPossible, veilPairs } from '../../learning/generators';
import { addLikeRiddle, addUnlikeRiddle, simplifyRiddle, type Riddle } from '../../learning/riddles';
import { $, fbar, fracHtml } from '../../ui/markup';
import { sfx } from '../audio';
import { G, hero, learner } from '../state';
import { BATTLE_MODES, ask, battleSay, blog, markPerfect, pickCards, renderEHP, scene, type BattleMode, type Foe } from './battle';
import { foeTextures } from './foes';

interface FracState { veil: boolean; D: number; hp: Frac; k: number; disp: number; seals: number }
const st = (f: Foe): FracState => f.s as unknown as FracState;
const tier = (k: 'simplify' | 'addLike' | 'addUnlike') => learner().skills[k].tier;
const hpNum = (f: Foe): number => numeratorOver(st(f).hp, st(f).disp);
const fh = (fr: Frac): string => fracHtml(fr.n, fr.d);

const fractionMode: BattleMode = {
  guide(f) {
    if(st(f).veil)return {id:'true-sight',command:'sight',text:'The fraction is disguised. Use *True Sight* to simplify it. A correct reveal stops the next enemy attack.'};
    if(f.def.mode==='unlike'&&hero().powers.includes('Twin Strike'))return {id:'twin-strike',command:'twin',text:'Pick one rune each, then make their slices the same size and add. Match the health bar for an exact hit.'};
    return {id:'rune-combo',command:'combo',text:'Use *Rune Combo*: choose two runes and add them. Match the fraction in the health bar for a Perfect Strike.'};
  },
  init(f) {
    const s = f.s as unknown as FracState;
    Object.assign(s, { veil: !!f.def.veil, D: 12, hp: F(12, 12), k: 1, disp: 12, seals: 3 });
    // Grade 4 keeps every denominator in {2,3,4,5,6,8,10,12} (SCOPE.md §3.2), so a disguise is
    // a small simplest-form health (D ≤ 6) shown scaled up to at most twelfths.
    if (s.veil) {
      const pairs = veilPairs(tier('simplify')).filter(([q]) => f.def.mode === 'like' ? q >= 3 : q === 6 || q === 4);
      const [D, k] = G.rng.pick(pairs.length ? pairs : [[6, 2] as [number, number]]);
      const h = coprimeTo(D, G.rng, Math.max(1, Math.ceil(D / 2)), D - 1);
      s.D = D; s.k = k; s.hp = F(h, D);
    } else if (f.def.mode === 'like') {
      const D = likeDen(tier('addLike'), G.rng), lo = Math.max(2, Math.ceil(D / 2));
      s.D = D; s.hp = F(G.rng.int(lo, D), D);
    } else {
      const D = f.key === 'e3' && tier('addUnlike') === 1 ? 6 : 12;
      s.D = D; s.hp = F(f.key === 'boss' ? D : G.rng.int(D - 2, D), D);
    }
    s.disp = s.veil ? s.D * s.k : s.D;
  },
  hpHtml(f) {
    const s = st(f), n = hpNum(f);
    return `<div class="top"><b>${f.def.name}${s.veil ? ' <span class="dim small">· disguised</span>' : ''}</b><span>${fracHtml(n, s.disp)}${f.def.phases ? ` <small class="dim">phase ${f.phase} of ${f.def.phases}</small>` : ''}</span></div>${fbar(n, s.disp, s.veil ? 'veil' : '')}`;
  },
  commands(f) {
    const h = hero(), s = st(f);
    const tw = h.powers.includes('Twin Strike'), ts = h.powers.includes('True Sight');
    return [
      { id: 'combo', label: 'Rune Combo', sub: 'add two runes' },
      { id: 'twin', label: 'Twin Strike', sub: tw ? 'with Echo' : 'locked until the trial', disabled: !tw || !twinPossible(s.D) },
      { id: 'sight', label: 'True Sight', sub: s.veil ? 'see its true form' : 'no disguise', disabled: !ts || !s.veil },
    ];
  },
  async act(f, id) {
    if (id === 'sight') return doSight(f);
    if (st(f).veil) {
      await scene().lunge(false);
      blog('Your runes slide right off its disguise!');
      f.correction='Its disguise blocks your runes. Use True Sight to simplify its fraction first.';
      return true;
    }
    return id === 'combo' ? doCombo(f) : doTwin(f);
  },
  check(f) {
    const h = hpNum(f), s = st(f);
    if (s.veil) return `It’s disguised as [${h}/${s.disp}]. *True Sight* will show its real size, and then your runes will work.`;
    if (f.def.mode === 'unlike' && hero().powers.includes('Twin Strike')) return `Its health is [${h}/${s.disp}]. Pick a Twin Strike that adds to exactly [${h}/${s.disp}] for a *Perfect Strike*.`;
    return `Its health is [${h}/${s.disp}]. Find two runes that add to exactly [${h}/${s.disp}] for a *Perfect Strike* and bonus loot.`;
  },
  async nextPhase(f) {
    const s = st(f);
    await battleSay('gloom', 'YOU THINK I AM BROKEN? I AM *MANY* PIECES!');
    s.hp = F(5, 6); s.D = 6; s.veil = true; s.k = 2; s.disp = 12;
    await scene().foeReform('bossB', 1);
    sfx('hurt');
    blog('Gloomshard re-forms, wrapped in a veil!');
  },
};

async function doCombo(f: Foe): Promise<boolean> {
  const s = st(f), D = s.D, h = numeratorOver(s.hp, D);
  const runes = comboHand(D, h, G.rng).map(n => F(n, D));
  const sel = await pickCards([{ items: runes }], fh, { total: 2, title: `Pick two runes to add. Exactly ${fracHtml(h, D)} is a Perfect Strike!`, extra: h === 1 ? [{ id: 'flick', html: 'Flick one rune <span class="tag">no riddle</span>' }] : [] });
  if (!sel) return false;
  if (!Array.isArray(sel)) {
    const one = ($('#hand') as unknown as { selected?: () => Frac[] }).selected?.() ?? [];
    if (one.length !== 1) return false;
    await strike(f, one[0]!, { quiet: true });
    return true;
  }
  const r = await ask(addLikeRiddle(sel[0]!, sel[1]!), f.key);
  if (!r.solved) { await scene().lunge(false); blog('The runes fizzle!'); return true; }
  await strike(f, F(sel[0]!.n + sel[1]!.n, D));
  return true;
}

function twinHand(D: number, h: number): { hero: Frac[]; echo: Frac[] } {
  const divs = [2, 3, 4, 5, 6, 8, 10, 12].filter(d => D % d === 0);
  // Main path: related denominators only (one divides the other), the stretch that
  // England and Australia teach in Year 5. Tier 1 of twinPair is exactly that.
  const main = twinPair(D, h, 1, G.rng);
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
  const s = st(f), D = s.D, h = numeratorOver(s.hp, D), hand = twinHand(D, h);
  const sel = await pickCards([{ label: 'You', items: hand.hero }, { label: 'Echo', items: hand.echo, cls: 'echo' }], fh, { perRow: 1, title: `Pick one rune each. Exactly ${fracHtml(h, D)} is a Perfect Strike!` });
  if (!sel || !Array.isArray(sel)) return false;
  const [a, b] = sel as [Frac, Frac];
  const q = a.d === b.d ? addLikeRiddle(a, b) : addUnlikeRiddle(a, b, D, tier('addUnlike') < 3);
  const r = await ask(q, f.key);
  if (!r.solved) { await scene().lunge(false, true); blog('The twin runes clash and fizzle!'); return true; }
  await strike(f, add(a, b), { twin: true });
  return true;
}

async function doSight(f: Foe): Promise<boolean> {
  const s = st(f);
  const given = F(hpNum(f), s.disp);
  const r = await ask(simplifyRiddle(given), f.key);
  if (!r.solved) { blog('The disguise holds…'); return true; }
  s.veil = false; s.disp = s.D;
  scene().setFoe(foeTextures(f.def, false).battle);
  renderEHP(f); $('#ehp .fbar')?.classList.add('flash');
  sfx('perfect'); scene().burst(930, 500, [0xc9b8f0, 0xffffff, 0x57d9c9], 24);
  blog(`True form revealed: ${fh(s.hp)}! Your runes will work now.`);
  return false;
}

async function strike(f: Foe, dmg: Frac, o: { twin?: boolean; quiet?: boolean } = {}): Promise<void> {
  const s = st(f), before = s.hp, c = compare(dmg, s.hp);
  await scene().lunge(true, o.twin);
  const perfect = c === 0 && !o.quiet;
  sfx(perfect ? 'perfect' : 'hit');
  await scene().foeHit(perfect);
  const rem = c >= 0 ? F(0, s.D) : sub(s.hp, dmg);
  s.hp = F(numeratorOver(rem, s.D), s.D);
  scene().pop(`−${dmg.n}/${dmg.d}`, '#f5c451');
  renderEHP(f); $('#ehp .fbar')?.classList.add('flash');
  if (perfect) { markPerfect(f); blog(`<span class="hl">Perfect Strike!</span> Exactly ${fh(before)}. Bonus loot!`); }
  else if (c > 0) blog(`${fh(dmg)} is more than ${fh(before)}. Overkill works, but an exact hit earns bonus loot.`);
  else blog(`${fh(dmg)} damage! ${fh(s.hp)} left.`);
  if (s.hp.n <= 0) { f.done = true; await scene().wait(350); sfx('ok'); await scene().foeVanish(); }
  else await scene().wait(500);
}

const trialMode: BattleMode = {
  guide:()=>({id:'fraction-seals',command:'seal',text:'Break three seals: simplify, add, then simplify a sum. You can ask for hints during each riddle.'}),
  init(f) { Object.assign(f.s, { seals: 3 }); },
  hpHtml(f) {
    const n = st(f).seals;
    return `<div class="top"><b>${f.def.name}</b><span class="seals">${'◆'.repeat(n)}${'◇'.repeat(3 - n)}</span></div><div class="dim small">Break three seals by answering its riddles.</div>`;
  },
  commands: () => [{ id: 'seal', label: 'Face the seal', sub: 'answer a riddle' }],
  async act(f) {
    const s = st(f), idx = 3 - s.seals;
    let q: Riddle;
    if (idx === 0) q = { ...simplifyRiddle(genSimplify(tier('simplify'), G.rng).given), title: 'Seal of Names' };
    else if (idx === 1) { const D = likeDen(tier('addLike'), G.rng), a = G.rng.int(1, D - 2), b = G.rng.int(1, D - 1 - a); q = { ...addLikeRiddle(F(a, D), F(b, D)), title: 'Seal of Sums' }; }
    else {
      const D = G.rng.pick([6, 8, 10, 12]);
      let a: number, b: number;
      do { a = G.rng.int(1, D - 2); b = G.rng.int(1, D - 1 - a); } while (gcd(a + b, D) === 1);
      const sum = F(a + b, D), t = reduce(sum), base = addLikeRiddle(F(a, D), F(b, D));
      q = {
        ...base, title: 'Seal of True Sums', prompt: 'Add the runes, then give the answer’s true name: its simplest form.', answer: t,
        check: ([v]) => {
          if (!v) return { ok: false, msg: 'Fill in the answer.', mistake: 'differentAmount' };
          if (equal(v, sum) && gcd(v.n, v.d) === 1) return { ok: true, msg: `Yes! [${sum.n}/${sum.d}] is truly [${t.n}/${t.d}].` };
          if (equal(v, sum)) return { ok: false, partial: true, mistake: 'notSimplest', msg: `[${v.n}/${v.d}] is the right amount. Now give its true name!` };
          if (v.n === a + b && v.d === 2 * D) return { ok: false, mistake: 'addedDenominators', msg: 'Careful: the slices stay the same size when you add. Keep the bottom number.' };
          return { ok: false, mistake: 'differentAmount', msg: 'Not quite. Add the tops first, then simplify.' };
        },
        hints: [`Add the tops first: ${a} + ${b} = ${a + b}, so you get [${a + b}/${D}].`, `Now simplify [${a + b}/${D}]: both numbers divide by ${gcd(a + b, D)}.`, base.hints[2]],
      };
    }
    blog(`The Warden raises the <span class="hl">${q.title}</span>.`);
    const r = await ask(q, f.key);
    if (!r.solved) { blog('The seal holds firm.'); return true; }
    s.seals--;
    await scene().lunge(true); sfx('hit'); await scene().foeHit(false); renderEHP(f);
    blog(s.seals ? 'A seal shatters!' : 'The last seal shatters!');
    if (s.seals <= 0) { f.done = true; await scene().wait(400); }
    return true;
  },
};

BATTLE_MODES.like = fractionMode;
BATTLE_MODES.unlike = fractionMode;
BATTLE_MODES.trial = trialMode;
