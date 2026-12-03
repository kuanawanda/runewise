/**
 * Chapter 2's battle modes. Every foe's health is a whole number, and a strike
 * that lands exactly on it is a Perfect Strike.
 *  ch2crab   Tally Crabs (place value): match the card that is exactly its number, or pinch one digit's value.
 *  ch2wisp   Fogwisps (rounding): pick the fog number that rounds to exactly its number. Veiled ones are in words (Ledger Sight).
 *  ch2brute  Barnacle Brutes (adding): armor is two numbers; each column you get right strips a plate.
 *  ch2rat    Bilge Rats (subtracting across zeros): plates again; flipping digits lets the swarm regroup.
 *  ch2kraken The Ledger Kraken: tentacles of subtraction, then lies about cargo totals.
 *  ch2trial  The Customs House's three seals.
 */
import { FOES } from '../../game/battle/foes';
import { BATTLE_MODES, ask, battleSay, blog, markPerfect, pickCards, renderEHP, scene, type BattleMode, type Foe } from '../../game/battle/battle';
import { sfx } from '../../game/audio';
import { G, hero, learner } from '../../game/state';
import type { Riddle } from '../../learning/riddles';
import type { SkillId, Tier } from '../../learning/skills';
import { markup } from '../../ui/markup';
import {
  NEAREST, PLACES, digitAt, expanded, fmt, fmtHi, genAddends, genCrabHp, genSubZeros, lookalikes, numLen, numberToWords, numberWith, placeOf, pow10, roundTo, unitsForm,
} from './numbers';
import { addRiddle, digitPlaces, digitValueRiddle, estimateRiddle, judgeRiddle, roundRiddle, subRiddle, writeNumeralRiddle, type NumeralForm } from './riddles';

const tier = (k: SkillId): Tier => learner().skills[k].tier;
const pct = (a: number, b: number): number => Math.max(0, Math.min(100, Math.round((100 * a) / Math.max(1, b))));
const bar = (hp: number, max: number, cls = ''): string => `<div class="meter ch2hpbar ${cls}"><span style="width:${pct(hp, max)}%"></span></div>`;
const top = (f: Foe, hp: number, right: string): string => `<div class="top" data-hp="${hp}"><b>${f.def.name}</b><span>${right}</span></div>`;
const card = (v: number, html: string): string => `<span class="ch2cardv" data-v="${v}">${html}</span>`;

/** A hit for `dmg` against whole-number health: exact is a Perfect Strike, more is overkill. */
async function strike(f: Foe, dmg: number, o: { perfectOk?: boolean } = {}): Promise<void> {
  const s = f.s as { hp: number };
  const before = s.hp, exact = dmg === before && o.perfectOk !== false;
  await scene().lunge(true);
  sfx(exact ? 'perfect' : 'hit');
  await scene().foeHit(exact);
  s.hp = Math.max(0, before - dmg);
  scene().pop(`−${fmt(dmg)}`, '#f5c451');
  renderEHP(f);
  if (exact) { markPerfect(f); blog(`<span class="hl">Perfect Strike!</span> Exactly ${fmt(before)}. Bonus loot!`); }
  else if (dmg > before) blog(`${fmt(dmg)} is more than ${fmt(before)}. Overkill works, but an exact hit earns bonus loot.`);
  else blog(`${fmt(dmg)} damage! ${fmt(s.hp)} left.`);
  if (s.hp <= 0) { f.done = true; await scene().wait(350); sfx('ok'); await scene().foeVanish(); }
  else await scene().wait(500);
}

/* ---------------- Tally Crabs (placeValue) ---------------- */
interface CrabState { hp: number; max: number; clasp: number; closed: boolean }
const FORM_BY_TIER: Record<Tier, NumeralForm> = { 1: 'units', 2: 'expanded', 3: 'words' };
const formText = (n: number, form: NumeralForm): string => (form === 'units' ? unitsForm(n) : form === 'expanded' ? expanded(n) : numberToWords(n));

const crabMode: BattleMode = {
  init(f) { const hp = genCrabHp(tier('placeValue'), G.rng); Object.assign(f.s, { hp, max: hp, clasp: G.rng.pick(digitPlaces(hp)), closed: true }); },
  hpHtml(f) {
    const s = f.s as unknown as CrabState;
    return top(f, s.hp, `<span class="ch2num">${s.closed ? markup(fmtHi(s.hp,s.clasp)) : fmt(s.hp)}</span>`) + bar(s.hp, s.max) + `<div class="small ch2-clasp ${s.closed ? 'closed' : 'open'}">${s.closed ? `▣ Shell clasp · ${PLACES[s.clasp]} digit. Claw Pinch opens it.` : '◇ Shell open · match the remaining number.'}</div>`;
  },
  guide(f) {
    const s=f.s as unknown as CrabState;
    return s.closed ? {id:'claw-clasp',command:'pinch',text:'Use *Claw Pinch* on the glowing digit. Find its value to open the shell and stop the crab’s next attack.'} : {id:'shell-read',command:'read',text:'The shell is open! Use *Shell Read* to match its remaining number. An exact hit earns bonus treasure.'};
  },
  commands(f) { const s=f.s as unknown as CrabState; return [{ id: 'read', label: 'Shell Read', sub: s.closed ? 'open the clasp first' : 'finish its exposed number', disabled:s.closed }, { id: 'pinch', label: 'Claw Pinch', sub: s.closed ? 'open shell · stagger crab' : 'strike one digit’s value' }]; },
  async act(f, id) {
    const s = f.s as unknown as CrabState;
    if (id === 'pinch') {
      let p=s.clasp;
      const opening=s.closed;
      if(!opening){
        const sel = await pickCards([{ items: digitPlaces(s.hp) }], place => card(digitAt(s.hp, place) * pow10(place), markup(fmtHi(s.hp, place))), { total: 1, title: 'Pick a digit. Strike for what that digit is worth.' });
        if (!sel || !Array.isArray(sel)) return false;
        p=sel[0]!;
      }
      const q = { ...digitValueRiddle(s.hp, p, { scaffold: tier('placeValue') === 1 }), title: opening ? 'Claw Pinch · break the clasp' : 'Claw Pinch' };
      const r = await ask(q, f.key);
      if (!r.solved) { await scene().lunge(false); f.correction=`That digit is in the ${PLACES[p]} place. Its value is ${digitAt(s.hp,p)} × ${fmt(pow10(p))} = ${fmt(q.answer.n)}. Try the next pinch.`; blog('The crab snaps its claws!'); return true; }
      s.closed=false;
      await strike(f, q.answer.n);
      if(opening&&!f.done){scene().pop('SHELL OPEN!', '#7deeff');blog('Clasp cracked! The crab staggers. Choose your next attack.');}
      return !opening;
    }
    if(s.closed){f.correction='The clasp protects its shell. Use Claw Pinch on the glowing digit first.';return false;}
    const form = FORM_BY_TIER[tier('placeValue')];
    const decoys = G.rng.shuffle(lookalikes(s.hp).filter(v => v !== s.hp)).slice(0, 2);
    const cards = G.rng.shuffle([s.hp, ...decoys]);
    const sel = await pickCards([{ items: cards }], v => card(v, formText(v, form)), { total: 1, title: `Which card is exactly ${fmt(s.hp)}? An exact match is a Perfect Strike!` });
    if (!sel || !Array.isArray(sel)) return false;
    const v = sel[0]!;
    const r = await ask(writeNumeralRiddle(v, form, { title: 'Shell Read' }), f.key);
    if (!r.solved) { await scene().lunge(false); blog('The numbers slip off its shell!'); return true; }
    await strike(f, v);
    return true;
  },
  check(f) { return crabMode.guide!(f).text; },
};

/* ---------------- Fogwisps (roundWhole) ---------------- */
interface WispState { hp: number; max: number; place: number; veil: boolean }
function wispNumber(t: Tier): { hp: number; place: number } {
  const place = t === 1 ? G.rng.pick([100, 1000]) : t === 2 ? G.rng.pick([1000, 10000]) : G.rng.pick([1000, 10000, 100000]);
  const len = t === 1 ? 4 : t === 2 ? 5 : 6;
  const hp = roundTo(numberWith(G.rng, len), place);
  return { hp: Math.max(hp, 2 * place), place };
}
/** Three fog numbers: one rounds to exactly hp, the others to a place-value step above or below. */
export function fogCards(hp: number, place: number, rand: (lo: number, hi: number) => number): number[] {
  const within = (target: number): number => {
    for (let k = 0; k < 40; k++) { const n = target - place / 2 + rand(1, place - 1); if (n % place && roundTo(n, place) === target) return n; }
    return target + 1;
  };
  const targets = [hp + place, hp - place, hp + 2 * place].filter(t => t >= place).slice(0, 2);
  return [within(hp), ...targets.map(within)];
}
const wispMode: BattleMode = {
  guide(f) { const s=f.s as unknown as WispState; return s.veil ? {id:'ledger-sight',command:'sight',text:'Its number is hidden in words. *Ledger Sight* reveals it and keeps the wisp from attacking this turn.'} : {id:'lantern-beam',command:'beam',text:`Use *Lantern Beam*. Choose a number that rounds to its health at the nearest ${NEAREST[placeOf(s.place)]}.`}; },
  init(f) { const { hp, place } = wispNumber(tier('roundWhole')); Object.assign(f.s, { hp, max: hp, place, veil: !!f.def.veil }); },
  hpHtml(f) {
    const s = f.s as unknown as WispState;
    const num = s.veil ? `<span class="ch2words">${numberToWords(s.hp)}</span>` : `<span class="ch2num">${fmt(s.hp)}</span>`;
    return top(f, s.veil ? -1 : s.hp, num) + `<div class="dim small">Shows itself to numbers rounded to the nearest <b>${NEAREST[placeOf(s.place)]}</b>${s.veil ? ' · veiled in words' : ''}</div>` + bar(s.hp, s.max, s.veil ? 'veil' : '');
  },
  commands(f) {
    const s = f.s as unknown as WispState, has = hero().powers.includes('Ledger Sight');
    return [
      { id: 'beam', label: 'Lantern Beam', sub: 'round a fog number' },
      { id: 'sight', label: 'Ledger Sight', sub: !has ? 'learn it from Marisol' : s.veil ? 'read its true number' : 'no veil', disabled: !has || !s.veil },
    ];
  },
  async act(f, id) {
    const s = f.s as unknown as WispState;
    if (id === 'sight') {
      const r = await ask(writeNumeralRiddle(s.hp, 'words', { title: 'Ledger Sight' }), f.key);
      if (!r.solved) { blog('The words swirl and blur…'); return true; }
      s.veil = false;
      scene().setFoe('ch2-wispB');
      renderEHP(f); sfx('perfect'); scene().burst(930, 500, [0xc9b8f0, 0xffffff, 0xbfe6ff], 24);
      blog(`Ledger Sight! Its true number is ${fmt(s.hp)}. Now your Lantern Beam will find it.`);
      return false; // A correct reveal earns a safe opening.
    }
    if (s.veil) {
      await scene().lunge(false);
      blog('Your beam slides right through the veil!');
      f.correction='Its number is hidden in words. Use Ledger Sight before Lantern Beam.';
      return true;
    }
    const cards = G.rng.shuffle(fogCards(s.hp, s.place, (a, b) => G.rng.int(a, b)));
    const word = NEAREST[placeOf(s.place)];
    const sel = await pickCards([{ items: cards }], v => card(roundTo(v, s.place), fmt(v)), { total: 1, title: `Pick the fog number that rounds to exactly ${fmt(s.hp)} (nearest ${word}). That's a Perfect Strike!` });
    if (!sel || !Array.isArray(sel)) return false;
    const v = sel[0]!;
    const r = await ask(roundRiddle(v, s.place, { scaffold: tier('roundWhole') === 1 }), f.key);
    if (!r.solved) { await scene().lunge(false); blog('The beam scatters in the fog!'); return true; }
    await strike(f, roundTo(v, s.place));
    return true;
  },
  check(f) {
    const s = f.s as unknown as WispState;
    if (s.veil) return `Its number is written in words: *${numberToWords(s.hp)}*. Use *Ledger Sight* to read it first.`;
    return `Its number is ${fmt(s.hp)}. Pick the fog number that rounds to exactly ${fmt(s.hp)}, to the nearest ${NEAREST[placeOf(s.place)]}, for a Perfect Strike.`;
  },
};

/* ---------------- Barnacle Brutes and Bilge Rats: plates, one per column ---------------- */
interface PlateState { hp: number; max: number; ns: number[]; op: '+' | '−'; stripped: boolean[] }
const plateValue = (s: PlateState, p: number): number => digitAt(s.max, p) * pow10(p);
function platesHtml(s: PlateState): string {
  let out = '';
  for (let p = numLen(s.max) - 1; p >= 0; p--) out += `<i class="ch2plate ${s.stripped[p] ? 'off' : ''}">${s.stripped[p] ? digitAt(s.max, p) : '?'}</i>`;
  return `<div class="ch2plates">${out}</div>`;
}
function platesMode(o: { cmd: string; sub: string; make(t: Tier): number[]; op: '+' | '−'; skill: SkillId; riddle(ns: number[], t: Tier): Riddle; regrowOn?: string; miss: string; check: string }): BattleMode {
  return {
    guide:()=>({id:`plates-${o.skill}`,command:'go',text:o.op==='+'?'Add the numbers. Each correct column breaks an armor plate; the complete total finishes the attack.':'Subtract to count what remains. Regroup when the top digit is too small; each correct column breaks a plate.'}),
    init(f) {
      const ns = o.make(tier(o.skill)), max = o.op === '+' ? ns.reduce((a, b) => a + b, 0) : ns[0]! - ns[1]!;
      Object.assign(f.s, { hp: max, max, ns, op: o.op, stripped: Array<boolean>(numLen(max)).fill(false) });
    },
    hpHtml(f) {
      const s = f.s as unknown as PlateState;
      return top(f, s.hp, `<span class="ch2num">${s.ns.map(fmt).join(` ${s.op} `)}</span>`) + platesHtml(s) + bar(s.hp, s.max);
    },
    commands: () => [{ id: 'go', label: o.cmd, sub: o.sub }],
    async act(f) {
      const s = f.s as unknown as PlateState;
      const r = await ask(o.riddle(s.ns, tier(o.skill)), f.key);
      if (r.solved) {
        const fresh = s.stripped.every(x => !x);
        s.stripped.fill(true);
        await strike(f, s.max, { perfectOk: fresh });
        return true;
      }
      const last = r.entries[r.entries.length - 1]?.[0]?.n;
      if (o.regrowOn && r.mistakes.includes(o.regrowOn)) {
        await scene().lunge(false); blog(o.miss);
        return true;
      }
      const right: number[] = [];
      if (last !== undefined && Number.isFinite(last))
        for (let p = 0; p < numLen(s.max); p++) if (!s.stripped[p] && digitAt(last, p) === digitAt(s.max, p) && (p < numLen(last) || digitAt(s.max, p) === 0)) right.push(p);
      if (!right.length) { await scene().lunge(false); blog('Not a single plate budges!'); return true; }
      const dmg = right.reduce((t, p) => t + plateValue(s, p), 0);
      for (const p of right) s.stripped[p] = true;
      await strike(f, dmg, { perfectOk: false });
      if (!f.done) blog(`You got ${right.length} column${right.length > 1 ? 's' : ''} right: ${right.length > 1 ? 'those plates fall' : 'that plate falls'} off! ${fmt(s.hp)} left.`);
      if (s.stripped.every(Boolean)) { f.done = true; s.hp = 0; renderEHP(f); }
      return true;
    },
    check(f) { const s = f.s as unknown as PlateState; return `${o.check} ${s.ns.map(fmt).join(` ${s.op} `)}. Each column you get right knocks off a plate; all of them at once is a *Perfect Strike*.`; },
  };
}
const bruteMode = platesMode({
  cmd: 'Pry Plates', sub: 'add its armor', op: '+', skill: 'addMulti',
  make: t => { for (let k = 0; k < 20; k++) { const ns = genAddends(t, G.rng); if (ns.length === 2) return ns; } return genAddends(2, G.rng); },
  riddle: (ns, t) => addRiddle(ns, { carryBoxes: t === 1, title: 'Pry Plates', prompt: 'Its armor is two numbers. Add them, column by column, to pry the plates off.' }),
  miss: 'The barnacles hold tight!', check: 'Its armor is',
});
const ratMode = platesMode({
  cmd: 'Head Count', sub: 'subtract to count them', op: '−', skill: 'subMulti',
  make: t => { const z = genSubZeros(G.rng, t === 1 ? 4 : t === 2 ? 5 : 6); return [z.a, z.b]; },
  riddle: (ns, t) => subRiddle(ns[0]!, ns[1]!, { carryBoxes: t === 1, title: 'Head Count', prompt: `${fmt(ns[0]!)} rats, and ${fmt(ns[1]!)} have already run off. How many are left to chase? Regroup across the zeros!` }),
  regrowOn: 'smallerFromLarger', miss: 'The rats see digits flipped and swarm back together!', check: 'The swarm is',
});

/* ---------------- The Ledger Kraken ---------------- */
interface KrakenState { hp: number; max: number; left: number; tent: { a: number; b: number }; cargo: number[]; claim: number; lie: boolean; weighed: boolean; place: number }
const newTentacle = (): { a: number; b: number } => genSubZeros(G.rng, Math.min(6, 3 + tier('subMulti')));
function newClaim(s: KrakenState): void {
  const ns = genAddends(Math.min(2, tier('addMulti')) as Tier, G.rng).slice(0, 2);
  const T = ns[0]! + ns[1]!;
  s.cargo = ns; s.hp = T; s.max = T;
  s.place = numLen(Math.min(...ns)) >= 6 ? 10000 : 1000;
  s.lie = !s.weighed || G.rng.next() < 0.6;
  const big = pow10(numLen(T) - 1);
  s.claim = s.lie ? T + (G.rng.next() < 0.5 && T > big ? -big : big) : T;
  s.weighed = false;
}
const krakenMode: BattleMode = {
  guide(f) { const s=f.s as unknown as KrakenState;return f.phase===1 ? {id:'kraken-tentacles',command:'sever',text:'Subtract to cut each tentacle. When a top digit is too small, regroup before subtracting.'} : s.weighed ? {id:'kraken-total',command:'total',text:'You checked the claim. Now add the cargo exactly with *True Total*.'} : {id:'kraken-estimate',command:'weigh',text:'The Kraken makes a cargo claim. *Weigh the Claim*: estimate first, then decide whether its number makes sense.'}; },
  init(f) { Object.assign(f.s, { hp: 3, max: 3, left: 3, tent: newTentacle(), cargo: [], claim: 0, lie: true, weighed: false, place: 1000 }); },
  hpHtml(f) {
    const s = f.s as unknown as KrakenState;
    if (f.phase === 1) return top(f, s.left, `<span class="seals">${'✦'.repeat(s.left)}${'✧'.repeat(3 - s.left)}</span> <small class="dim">phase 1 of 2</small>`) +
      `<div class="small">Tentacle: <span class="ch2num">${fmt(s.tent.a)} − ${fmt(s.tent.b)}</span></div>` + bar(s.left, 3);
    return top(f, s.hp, `<small class="dim">phase 2 of 2</small>`) +
      `<div class="small">Cargo ${s.cargo.map(fmt).join(' + ')}. It claims the total is <span class="ch2num">${fmt(s.claim)}</span>${s.weighed ? (s.lie ? ' <span class="hl">(a lie!)</span>' : ' (honest, this time)') : ''}.</div>` + bar(s.hp, s.max);
  },
  commands(f) {
    const s = f.s as unknown as KrakenState;
    if (f.phase === 1) return [{ id: 'sever', label: 'Sever Tentacle', sub: 'subtract across zeros' }];
    return [
      { id: 'weigh', label: 'Weigh the Claim', sub: 'estimate, then judge', disabled: s.weighed },
      { id: 'total', label: 'True Total', sub: s.weighed ? 'add the cargo exactly' : 'weigh its claim first', disabled: !s.weighed },
    ];
  },
  async act(f, id) {
    const s = f.s as unknown as KrakenState;
    if (id === 'sever') {
      const r = await ask(subRiddle(s.tent.a, s.tent.b, { title: 'Sever Tentacle' }), f.key);
      if (r.solved) {
        await scene().lunge(true); sfx('perfect'); await scene().foeHit(true);
        s.left--; markPerfect(f, 'Exact cut!');
        blog(`<span class="hl">Exact cut!</span> A tentacle falls. ${s.left ? `${s.left} to go.` : 'The Kraken reels!'}`);
        if (!s.left) { s.hp = 0; f.done = true; } else s.tent = newTentacle();
        renderEHP(f); await scene().wait(500);
        return true;
      }
      await scene().lunge(false);
      if (r.mistakes.includes('smallerFromLarger') && s.left < 3) {
        s.left++; renderEHP(f); sfx('hurt');
        blog('A tentacle <span class="hl">regrows</span>!');
        f.correction='Keep the top and bottom digits in their places. When the top digit is smaller, regroup before subtracting.';
      } else blog('The tentacle twists away!');
      return true;
    }
    if (id === 'weigh') {
      const e = estimateRiddle('+', s.cargo[0]!, s.cargo[1]!, s.place, { title: 'Weigh the Claim' });
      const r1 = await ask(e, f.key);
      if (!r1.solved) { blog('The Kraken’s ink clouds your estimate.'); return true; }
      const r2 = await ask(judgeRiddle(s.claim, e.answer.n, s.place, s.lie), f.key);
      if (!r2.solved) { blog('The Kraken laughs a bubbly laugh.'); return true; }
      s.weighed = true; renderEHP(f);
      if (s.lie) { sfx('perfect'); scene().burst(930, 480, [0xffffff, 0xb48cf0], 26); blog('Its lie cracks open! Now strike with the <span class="hl">True Total</span>.'); }
      else blog('An honest claim, for once. Strike with the <span class="hl">True Total</span>!');
      return true;
    }
    const r = await ask(addRiddle(s.cargo, { title: 'True Total', prompt: 'Add the cargo exactly. The true total strikes the Kraken!' }), f.key);
    if (!r.solved) { await scene().lunge(false); blog('The total slips away. The Kraken spins a new tale…'); newClaim(s); s.weighed = false; renderEHP(f); return true; }
    await strike(f, s.cargo[0]! + s.cargo[1]!);
    return true;
  },
  check(f) {
    const s = f.s as unknown as KrakenState;
    if (f.phase === 1) return `Each tentacle carries a subtraction across zeros: ${fmt(s.tent.a)} − ${fmt(s.tent.b)}. Get it exactly right to sever it. Flip digits, and a tentacle regrows!`;
    return s.weighed ? `Now add ${s.cargo.map(fmt).join(' + ')} exactly. The true total is a Perfect Strike!` : `It claims ${fmt(s.claim)}. Round both cargo numbers to estimate, then judge: does the claim make sense?`;
  },
  async nextPhase(f) {
    const s = f.s as unknown as KrakenState;
    await battleSay('ch2kraken', 'GLUB! YOU CUT MY TENTACLES… BUT MY *LEDGER* NEVER LIES. MUCH.');
    s.weighed = false; newClaim(s); s.lie = true; s.claim = s.hp + pow10(numLen(s.hp) - 1);
    await scene().foeReform('ch2-krakenB', 1);
    sfx('hurt');
    blog('The Kraken grabs its ledger and starts shouting cargo totals!');
  },
};

/* ---------------- The Customs House trial ---------------- */
const trialMode: BattleMode = {
  guide:()=>({id:'customs-seals',command:'seal',text:'Break the customs seals with number names, rounding and checking a calculation. Take one riddle at a time.'}),
  init(f) { Object.assign(f.s, { seals: 3 }); },
  hpHtml(f) { const n = (f.s as { seals: number }).seals; return `<div class="top" data-hp="${n}"><b>${f.def.name}</b><span class="seals">${'◆'.repeat(n)}${'◇'.repeat(3 - n)}</span></div><div class="dim small">Break three customs seals by answering its riddles.</div>`; },
  commands: () => [{ id: 'seal', label: 'Break the seal', sub: 'answer its riddles' }],
  async act(f) {
    const s = f.s as { seals: number }, idx = 3 - s.seals;
    const titles = ['Seal of Names', 'Seal of Fog', 'Seal of Balance'];
    blog(`The Seal-Keeper raises the <span class="hl">${titles[idx]}</span>.`);
    let qs: (() => Riddle)[];
    if (idx === 0) {
      const t = tier('placeValue'), n = numberWith(G.rng, t === 1 ? 5 : 6, 2), form: NumeralForm = t === 3 ? 'words' : G.rng.next() < 0.5 ? 'words' : 'expanded';
      qs = [() => writeNumeralRiddle(n, form, { title: titles[0] })];
    } else if (idx === 1) {
      const n = numberWith(G.rng, G.rng.pick([5, 6]), 1);
      const places = [100, 1000, 10000].filter(p => n % p !== 0 && p < n);
      const [p1, p2] = places.length >= 2 ? G.rng.shuffle(places).slice(0, 2).sort((a, b) => a - b) : [100, 1000];
      qs = [() => ({ ...roundRiddle(n, p1!), title: titles[1]!, prompt: `First, round ${fmt(n)} to the nearest *${NEAREST[placeOf(p1!)]}*.` }), () => ({ ...roundRiddle(n, p2!), title: titles[1]!, prompt: `Now round the same number, ${fmt(n)}, to the nearest *${NEAREST[placeOf(p2!)]}*.` })];
    } else {
      const ns = genAddends(Math.min(2, tier('addMulti')) as Tier, G.rng).slice(0, 2);
      const place = numLen(Math.min(...ns)) >= 5 ? 10000 : 1000;
      qs = [() => addRiddle(ns, { title: titles[2] }), () => estimateRiddle('+', ns[0]!, ns[1]!, place, { title: titles[2] })];
    }
    for (const q of qs) { const r = await ask(q(), f.key); if (!r.solved) { blog('The seal holds firm.'); return true; } }
    s.seals--;
    await scene().lunge(true); sfx('hit'); await scene().foeHit(false); renderEHP(f);
    blog(s.seals ? 'A seal shatters!' : 'The last seal shatters!');
    if (s.seals <= 0) { f.done = true; await scene().wait(400); }
    return true;
  },
};

Object.assign(BATTLE_MODES, { ch2crab: crabMode, ch2wisp: wispMode, ch2brute: bruteMode, ch2rat: ratMode, ch2kraken: krakenMode, ch2trial: trialMode });

Object.assign(FOES, {
  ch2crab: { name: 'Tally Crab', mode: 'ch2crab', sprite: { world: 'ch2-crab', battle: 'ch2-crabB' }, atk: [3, 5], xp: 22, glimmer: [6, 9], drop: 'bun' },
  ch2wisp: { name: 'Fogwisp', mode: 'ch2wisp', sprite: { world: 'ch2-wisp', battle: 'ch2-wispB' }, atk: [3, 6], xp: 24, glimmer: [7, 10] },
  ch2wispV: { name: 'Veiled Fogwisp', mode: 'ch2wisp', veil: true, sprite: { world: 'ch2-wispV', battle: 'ch2-wispVB' }, atk: [4, 6], xp: 28, glimmer: [8, 12], drop: 'lens' },
  ch2brute: { name: 'Barnacle Brute', mode: 'ch2brute', sprite: { world: 'ch2-brute', battle: 'ch2-bruteB' }, atk: [4, 7], xp: 30, glimmer: [10, 14], drop: 'bun' },
  ch2rat: { name: 'Bilge Rats', mode: 'ch2rat', sprite: { world: 'ch2-rat', battle: 'ch2-ratB' }, atk: [4, 7], xp: 30, glimmer: [9, 13] },
  ch2kraken: { name: 'Ledger Kraken', mode: 'ch2kraken', phases: 2, sprite: { world: 'ch2-kraken', battle: 'ch2-krakenB' }, atk: [5, 8], xp: 90, glimmer: [45, 45] },
  ch2sealer: { name: 'Seal-Keeper', mode: 'ch2trial', sprite: { world: 'ch2-sealerB', battle: 'ch2-sealerB' }, atk: [3, 5], xp: 45, glimmer: [20, 20] },
});
