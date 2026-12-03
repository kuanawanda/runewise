/**
 * Chapter 3's battle modes. A foe's health is a whole number from the
 * chapter's multiplication: 12 sparks, 2,100 zeros, 741 ingots. Pick a strike
 * card, solve its riddle, and it hits for the product; hitting the health
 * exactly is a Perfect Strike.
 *   ch3-forge: Cinder Imps (times as many), Zero Gremlins (×10s), Ingot Golems
 *     (Break Strike; each right partial product cracks a plate), Slag Mimics (find
 *     and fix the wrong cell first), and the Bellows Wyrm (phase 1 powers of ten,
 *     phase 2 the four-cell grid; a skipped cross term heals it by exactly that much).
 *   ch3-trial: the Anvil of Proof's three seals.
 */
import { BATTLE_MODES, ask, battleSay, blog, markPerfect, pickCards, renderEHP, scene, type BattleMode, type Foe } from '../../game/battle/battle';
import { FOES } from '../../game/battle/foes';
import { sfx } from '../../game/audio';
import { G, hero, learner } from '../../game/state';
import type { Tier } from '../../learning/skills';
import {
  cells2, estimateRiddle, flawRiddle, flawShown, fmt, foeCard, genMult1, genMult2, genTimes, handFor, layout1, layout2, missedCrossCells,
  mult1Riddle, mult2Card, mult2Riddle, partials1, timesRiddle, type BattleSkill, type Card, type Flaw,
} from './skills';

interface ForgeState { skill: BattleSkill; base: Card; hp: number; max: number; flaw: Flaw | null; plates: number; platesMax: number; regrowthLeft: number }
const st = (f: Foe): ForgeState => f.s as unknown as ForgeState;
const tier = (sk: BattleSkill): Tier => learner().skills[sk].tier;
const isBoss = (f: Foe): boolean => !!f.def.data?.boss;

function setup(f: Foe, skill: BattleSkill, t: Tier): void {
  const base = foeCard(skill, t, G.rng);
  const plates = skill === 'mult1Digit' ? partials1(base.nums[0], base.nums[1]).length : 0;
  let flaw: Flaw | null = null;
  if (f.def.data?.veil) {
    const kinds: Flaw['kind'][] = t === 1 ? ['zero'] : t === 2 ? ['zero', 'noZero'] : ['zero', 'noZero', 'slip'];
    const kind = G.rng.pick(kinds);
    flaw = { A: base.nums[0], B: base.nums[1], cell: kind === 'slip' ? 0 : G.rng.pick([1, 2]), kind };
  }
  Object.assign(f.s, { skill, base, hp: base.value, max: base.value, flaw, plates, platesMax: plates, regrowthLeft: 0 } satisfies ForgeState);
}

const forgeMode: BattleMode = {
  guide(f) {
    const s=st(f);
    if(s.flaw)return {id:'find-flaw',command:'flaw',text:'One grid cell is wrong. *Find the Flaw* repairs it and gives you a safe opening to strike.'};
    if(s.skill==='compareTimes')return {id:'spark-strike',command:'strike',text:'Choose a card that makes its number of sparks. “Times as many” means multiply; “more than” means add.'};
    if(s.skill==='scaleTen')return {id:'zero-strike',command:'strike',text:'Use *Zero Strike*. Work out the product, keeping each digit in its place. Match the target for an exact hit.'};
    return {id:isBoss(f)?'wyrm-grid':`break-${s.skill}`,command:'strike',text:isBoss(f)?'Break every part of its scale: tens × tens, both cross terms, and ones × ones. Missing cross terms can repair a little armor.':'Use *Break Strike*. Work out each partial product, then add them. Correct parts crack the armor.'};
  },
  init(f) {
    const skill = f.def.data!.skill as BattleSkill;
    setup(f, skill, isBoss(f) ? (Math.max(2, tier(skill)) as Tier) : tier(skill));
  },
  hpHtml(f) {
    const s = st(f);
    const claim = s.flaw ? flawShown(s.flaw).reduce((a, b) => a + b, 0) : 0;
    const num = s.flaw ? `<span class="dim small">its grid claims</span> ${fmt(claim)}` : `${fmt(s.hp)}`;
    const pct = Math.max(0, Math.min(100, (100 * s.hp) / s.max));
    return `<div class="top"><b>${f.def.name}${s.flaw ? ' <span class="dim small">· slag-veiled</span>' : ''}</b><span class="num" data-hp="${s.flaw ? '' : s.hp}">${num}${f.def.phases && f.def.phases > 1 ? ` <small class="dim">phase ${f.phase} of ${f.def.phases}</small>` : ''}</span></div>` +
      `<div style="height:calc(var(--u) * 3.6);min-height:6px;background:#0009;border-radius:3px;overflow:hidden"><span style="display:block;height:100%;width:${s.flaw ? 100 : pct}%;background:${s.flaw ? 'var(--veil)' : 'var(--rose)'};transition:width .4s"></span></div>` +
      (s.platesMax ? `<div class="small">Armor plates <span style="letter-spacing:.15em;color:var(--gold)">${'▣'.repeat(s.plates)}<span class="dim">${'▢'.repeat(s.platesMax - s.plates)}</span></span></div>` : '') +
      (isBoss(f)&&s.skill==='mult2x2'?`<div class="small">Armor repair left: ${fmt(s.regrowthLeft)} · never above ${fmt(s.max)} HP</div>`:'');
  },
  commands(f) {
    const s = st(f), brk = hero().powers.includes('Break Strike');
    if (s.skill === 'compareTimes') return [{ id: 'strike', label: 'Spark Strike', sub: 'times as many?' }];
    if (s.skill === 'scaleTen') return [{ id: 'strike', label: 'Zero Strike', sub: 'count the zeros' }];
    const strike = { id: 'strike', label: 'Break Strike', sub: brk ? 'split and hit' : 'Kes can teach it', disabled: !brk };
    return s.flaw ? [{ id: 'flaw', label: 'Find the Flaw', sub: 'fix its grid' }, strike] : [strike];
  },
  async act(f, id) {
    const s = st(f);
    if (id === 'flaw' && s.flaw) {
      const r = await ask(flawRiddle(s.flaw), f.key);
      if (!r.solved) { blog('The slag shifts. Its grid still lies…'); return true; }
      s.flaw = null;
      scene().setFoe('ch3-mimicTrueB');
      renderEHP(f); sfx('perfect'); scene().burst(930, 500, [0xff8a3a, 0xffffff, 0x8a7e96], 24);
      blog(`Flaw fixed! Its true number is ${s.base.label} = <span class="hl">${fmt(s.hp)}</span>.`);
      return false;
    }
    if (s.flaw) {
      await scene().lunge(false);
      blog('Your strike slides off the slag!');
      f.correction='The wrong grid cell protects the Mimic. Find the Flaw first.';
      return true;
    }
    return strike(f);
  },
  check(f) {
    const s = st(f);
    if (s.flaw) return 'That grid has one wrong cell. Use *Find the Flaw*: check each cell, and fix the one that lies.';
    const h = fmt(s.hp);
    if (s.skill === 'compareTimes') return `It has ${h} sparks left. Which card makes exactly ${h}? Careful: "more than" means add, "times as many" means multiply.`;
    if (s.skill === 'scaleTen') return `Its health is ${h}. Multiply the digits in your head, then count the zeros to find the card that makes exactly ${h}.`;
    if (s.skill === 'mult1Digit') return `Its health is ${h}. Estimate each card (3 × 247 is about 3 × 250), pick the exact one, then Break Strike: every right part cracks a plate.`;
    return `Its health is ${h}. Round each card to tens to estimate (23 × 45 is about 20 × 50), then fill all four cells.${isBoss(f) ? ' Don’t skip a middle cell, or its scales knit back!' : ''}`;
  },
  async nextPhase(f) {
    await battleSay('ch3-wyrm', 'HFFFF… YOU CAN COUNT ZEROS. BUT CAN YOU BREAK MY *SCALES*?');
    const A = 20 + G.rng.int(1, 4) * 10 + G.rng.int(1, 9), B = 10 + G.rng.int(1, 3) * 10 + G.rng.int(1, 9);
    const base = mult2Card(A, B);
    Object.assign(f.s, { skill: 'mult2x2', base, hp: base.value, max: base.value, flaw: null, plates: 0, platesMax: 0, regrowthLeft: Math.ceil(base.value/4) } satisfies ForgeState);
    await scene().foeReform('ch3-wyrm2B', 1);
    sfx('hurt');
    blog('The Bellows Wyrm grows armored scales, four cells to a scale!');
  },
};

async function strike(f: Foe): Promise<boolean> {
  const s = st(f), t = tier(s.skill);
  const { cards } = handFor(s.skill, s.hp, s.base, G.rng);
  const title = `Pick a strike. Exactly <b>${fmt(s.hp)}</b> is a Perfect Strike!`;
  const sel = await pickCards([{ items: cards }], c => `<span data-v="${c.value}">${c.label}</span>`, { total: 1, title });
  if (!sel || !Array.isArray(sel) || !sel[0]) return false;
  const card = sel[0];
  const q = card.riddle(t, G.rng);
  const r = await ask(q, f.key);
  const last = r.entries[r.entries.length - 1] ?? [];
  // Ingot Golems: every right partial product cracks a plate, even if the total misses
  if (s.plates > 0) {
    const ps = q.solution?.slice(0, -1) ?? [];
    const right = r.solved ? s.plates : ps.filter((p, i) => last[i]?.n === p.n).length;
    const cracked = Math.min(s.plates, right);
    if (cracked) { s.plates -= cracked; sfx('hit'); scene().burst(930, 460, [0x8a8ca0, 0xffffff], 10 * cracked); renderEHP(f); }
    if (!r.solved && cracked) blog(`${cracked} plate${cracked > 1 ? 's' : ''} cracked! But the total missed.`);
  }
  if (!r.solved) {
    if (isBoss(f) && s.skill === 'mult2x2' && q.kind === 'mult2x2') {
      const [A, B] = card.nums, cells=cells2(A,B), skipped = missedCrossCells(A, B, last, layout2(t));
      if (skipped.length) {
        const heal = Math.min(skipped.reduce((a, i) => a + cells[i]!.value, 0), Math.max(0,s.max-s.hp), s.regrowthLeft);
        s.hp += heal; s.regrowthLeft -= heal;
        await scene().lunge(false); sfx('hurt'); renderEHP(f);
        if(heal)scene().pop(`+${fmt(heal)}`, '#ff8fb1');
        const cs = skipped.map(i=>[cells[i]!.r,cells[i]!.c]);
        f.correction=`Include ${cs.map(([x,y])=>`${x} × ${y} = ${fmt(x!*y!)}`).join(' and ')}. These cross terms are part of the whole area. ${heal?`Its armor repaired ${fmt(heal)} HP.`:s.regrowthLeft?'Its armor was already full; no HP grew back.':'Its armor repair is used up; no HP grew back.'}`;
        f.correctionGrid=cells.map((c,i)=>({label:`${c.r} × ${c.c} = ${fmt(c.value)}`,highlight:skipped.includes(i)}));
        blog(f.correction);
        return true;
      }
    }
    if (!s.plates || r.solved) { await scene().lunge(false); blog('The strike fizzles!'); }
    return true;
  }
  const before = s.hp, dmg = card.value, perfect = dmg === before;
  await scene().lunge(true);
  sfx(perfect ? 'perfect' : 'hit');
  await scene().foeHit(perfect);
  s.hp = Math.max(0, before - dmg);
  scene().pop(`−${fmt(dmg)}`, '#f5c451');
  renderEHP(f);
  if (perfect) { markPerfect(f); blog(`<span class="hl">Perfect Strike!</span> Exactly ${fmt(before)}. Bonus loot!`); }
  else if (dmg > before) blog(`${fmt(dmg)} is more than ${fmt(before)}. Overkill works, but an exact hit earns bonus loot.`);
  else blog(`${fmt(dmg)} damage! ${fmt(s.hp)} left.`);
  if (s.hp <= 0) { f.done = true; await scene().wait(350); sfx('ok'); await scene().foeVanish(); }
  else await scene().wait(500);
  return true;
}

/* ---------------- the Anvil of Proof ---------------- */
interface TrialState { seals: number; gridDone: boolean; A: number; B: number }
const trialMode: BattleMode = {
  guide:()=>({id:'anvil-seals',command:'seal',text:'Prove your craft one seal at a time: comparison, a product, then an area grid and estimate.'}),
  init(f) { Object.assign(f.s, { seals: 3, gridDone: false, A: 0, B: 0 } satisfies TrialState); },
  hpHtml(f) {
    const n = (f.s as unknown as TrialState).seals;
    return `<div class="top"><b>${f.def.name}</b><span class="seals">${'◆'.repeat(n)}${'◇'.repeat(3 - n)}</span></div><div class="dim small">Three seals: times as many, a 4-digit product, and a 2-digit × 2-digit product with an estimate.</div>`;
  },
  commands: () => [{ id: 'seal', label: 'Face the seal', sub: 'answer a riddle' }],
  async act(f) {
    const s = f.s as unknown as TrialState, idx = 3 - s.seals;
    const titles = ['Seal of Times', 'Seal of the Ingot', 'Seal of the Grid'];
    blog(`The Anvil raises the <span class="hl">${titles[idx]}</span>.`);
    let solved: boolean;
    if (idx === 0) {
      const g = genTimes(Math.min(2, tier('compareTimes')) as Tier, G.rng);
      solved = (await ask({ ...timesRiddle(g.item, g.story, g.diagram), title: titles[0]! }, f.key)).solved;
    } else if (idx === 1) {
      const [m, N] = genMult1(3, G.rng);
      solved = (await ask({ ...mult1Riddle(m, N, layout1(tier('mult1Digit'))), title: titles[1]! }, f.key)).solved;
    } else {
      if (!s.gridDone) {
        if (!s.A) [s.A, s.B] = genMult2(tier('mult2x2'), G.rng);
        s.gridDone = (await ask({ ...mult2Riddle(s.A, s.B, layout2(tier('mult2x2'))), title: titles[2]! }, f.key)).solved;
        if (!s.gridDone) { blog('The seal holds firm.'); return true; }
        blog('The grid glows! Now: does the answer make sense?');
      }
      solved = (await ask({ ...estimateRiddle(s.A, s.B), title: titles[2]! }, f.key)).solved;
    }
    if (!solved) { blog('The seal holds firm.'); return true; }
    s.seals--;
    await scene().lunge(true); sfx('hit'); await scene().foeHit(false); renderEHP(f);
    blog(s.seals ? 'A seal shatters!' : 'The last seal shatters!');
    if (s.seals <= 0) { f.done = true; await scene().wait(400); }
    return true;
  },
};

BATTLE_MODES['ch3-forge'] = forgeMode;
BATTLE_MODES['ch3-trial'] = trialMode;

Object.assign(FOES, {
  'ch3-imp': { name: 'Cinder Imp', mode: 'ch3-forge', sprite: { world: 'ch3-imp', battle: 'ch3-impB' }, atk: [3, 5], xp: 24, glimmer: [8, 12], drop: 'bun', data: { skill: 'compareTimes' } },
  'ch3-gremlin': { name: 'Zero Gremlin', mode: 'ch3-forge', sprite: { world: 'ch3-gremlin', battle: 'ch3-gremlinB' }, atk: [4, 6], xp: 26, glimmer: [9, 13], drop: 'lens', data: { skill: 'scaleTen' } },
  'ch3-golem': { name: 'Ingot Golem', mode: 'ch3-forge', sprite: { world: 'ch3-golem', battle: 'ch3-golemB' }, atk: [4, 7], xp: 30, glimmer: [10, 15], drop: 'bun', data: { skill: 'mult1Digit' } },
  'ch3-mimic': { name: 'Slag Mimic', mode: 'ch3-forge', veil: true, sprite: { world: 'ch3-mimic', battle: 'ch3-mimicB' }, atk: [4, 7], xp: 32, glimmer: [12, 16], drop: 'lens', data: { skill: 'mult2x2', veil: true } },
  // phases: 1 makes the trial a fight you can't run from, like chapter 1's Shrine Warden
  'ch3-proof': { name: 'Anvil of Proof', mode: 'ch3-trial', phases: 1, sprite: { world: 'ch3-proofB', battle: 'ch3-proofB' }, atk: [3, 5], xp: 45, glimmer: [25, 25] },
  'ch3-wyrm': { name: 'Bellows Wyrm', mode: 'ch3-forge', phases: 2, sprite: { world: 'ch3-wyrm', battle: 'ch3-wyrmB' }, atk: [5, 8], xp: 90, glimmer: [45, 45], data: { skill: 'scaleTen', boss: true } },
});
