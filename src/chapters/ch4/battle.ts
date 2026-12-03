/**
 * Chapter 4 battle modes. Every foe's health is a whole number, and an exact
 * hit is a Perfect Strike.
 *   ch4share  Sack Sprites: pick a grain pile, share it; the quotient hits.
 *   ch4crumb  Crumb Mice: the division is done, read what the leftovers mean; the answer hits.
 *   ch4chunk  Granary Golems: Chunk Cleave chunks of the divisor away, then add up the chunks.
 *             Taking the biggest chunk every time is a Perfect Cleave.
 *   ch4wisp   Prime Wisps (and veiled Composite Mimics): health is their factor pairs;
 *             name pairs one at a time, or count them all for a Perfect Strike.
 *   ch4trial  The Miller's Scales: three seals.
 *   ch4king   The Thresher Rat King: phase 1 is a 4-digit hoard to cleave; phase 2 splits
 *             into swarms to line up in rows, and the prime-sized swarm is the weak spot.
 */
import { definePower } from '../../hero/hero';
import type { Tier } from '../../learning/skills';
import { sfx } from '../../game/audio';
import { BATTLE_MODES, ask, battleSay, blog, markPerfect, pickCards, renderEHP, scene, type BattleMode, type Cmd, type Foe } from '../../game/battle/battle';
import { FOES } from '../../game/battle/foes';
import { G, hero, learner } from '../../game/state';
import {
  SCENES, allPairsRiddle, chunkStepRiddle, chunkWorkHtml, divideRiddle, factorPairs, genDivideFacts, genDivideMulti, interpretForAnswer,
  interpretRiddle, isPrime, num, pairCountRiddle, pairKey, pairRiddle, richComposite, wispNumber, type ChunkStep,
} from './skills';

export const CHUNK_CLEAVE = 'Chunk Cleave';
definePower(CHUNK_CLEAVE, 'Take away big chunks of the divisor (hundreds, tens, ones), then add up the chunks. Biggest first is a Perfect Cleave.');

const tier = (k: 'divideFacts' | 'interpretRemainder' | 'divideMulti' | 'factorPairs'): Tier => learner().skills[k].tier;
const st = <T>(f: Foe): T => f.s as unknown as T;
const meter = (hp: number, max: number): string => `<div class="meter hp" style="flex:none"><span style="width:${Math.max(0, Math.min(100, (100 * hp) / max))}%"></span></div>`;
const top = (f: Foe, hp: number, right: string): string => `<div class="top ch4ehp" data-hp="${hp}"><b>${f.def.name}</b><span class="num">${right}${f.def.phases ? ` <small class="dim">phase ${f.phase} of ${f.def.phases}</small>` : ''}</span></div>`;

/** The swing, the numbers and the flourish of a hit. `end` finishes the foe when its health reaches 0. */
async function hit(f: Foe, s: { hp: number }, dmg: number, o: { perfect?: boolean; line?: string; end?: boolean } = {}): Promise<void> {
  const before = s.hp, perfect = !!o.perfect;
  await scene().lunge(true);
  sfx(perfect ? 'perfect' : 'hit');
  await scene().foeHit(perfect);
  s.hp = Math.max(0, s.hp - dmg);
  scene().pop(`−${num(dmg)}`, '#f5c451');
  renderEHP(f);
  if (perfect) { markPerfect(f); blog(`<span class="hl">Perfect Strike!</span> ${o.line ?? `Exactly ${num(before)}.`} Bonus loot!`); }
  else if (dmg > before) blog(`${num(dmg)} is more than ${num(before)}. Overkill works, but an exact hit earns bonus loot.`);
  else blog(o.line ?? `${num(dmg)} damage! ${num(s.hp)} left.`);
  if (s.hp <= 0 && o.end !== false) { f.done = true; await scene().wait(350); sfx('ok'); await scene().foeVanish(); }
  else await scene().wait(500);
}
async function fizzle(text: string): Promise<boolean> { await scene().lunge(false); blog(text); return true; }

/* ---------------- Sack Sprites: Fair Share ---------------- */
interface ShareS { hp: number; max: number }
interface Pile { a: number; d: number; q: number }
/** A pile whose quotient is q, sized for the tier (2-digit, with a remainder from tier 2, 3-digit at tier 3). */
function pileFor(q: number, t: Tier): Pile {
  const ds = G.rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]);
  for (const d of ds) {
    const r = t === 1 ? 0 : G.rng.int(1, d - 1), a = q * d + r;
    if (t === 3 && q >= 12 ? a >= 100 && a <= 999 : a >= 10 && a <= 99) return { a, d, q };
  }
  const d = G.rng.int(2, 9);
  return { a: q * d + (t === 1 ? 0 : 1), d, q };
}
const shareMode: BattleMode = {
  guide:()=>({id:'fair-share',command:'share',text:'Choose a pile to divide into sacks. The quotient is your damage. Match the enemy’s grain for an exact hit.'}),
  init(f) { const hp = tier('divideFacts') === 3 ? G.rng.int(12, 24) : G.rng.int(5, 9); Object.assign(f.s, { hp, max: hp }); },
  hpHtml(f) { const s = st<ShareS>(f); return top(f, s.hp, `${s.hp} grain`) + meter(s.hp, s.max); },
  commands: () => [{ id: 'share', label: 'Fair Share', sub: 'share a pile: the quotient hits' }],
  check(f) { const h = st<ShareS>(f).hp; return `It holds ${h} grain. Pick a pile that shares into groups of exactly ${h}: think of the times tables! An exact share is a *Perfect Strike*.`; },
  async act(f) {
    const s = st<ShareS>(f), t = tier('divideFacts');
    const qs = [...new Set([s.hp, Math.max(1, s.hp - 1), s.hp + 1, Math.max(1, s.hp - 2)])].slice(0, 3);
    const piles = G.rng.shuffle(qs.map(q => pileFor(q, t)));
    const sel = await pickCards([{ items: piles }], p => `<span class="ch4card" data-q="${p.q}">${num(p.a)} ÷ ${p.d}</span>`, { total: 1, title: `Pick a grain pile to share. A quotient of exactly ${s.hp} is a Perfect Strike!` });
    if (!sel || !Array.isArray(sel)) return false;
    const p = sel[0]!;
    const r = await ask(divideRiddle(p.a, p.d, { skill: 'divideFacts', title: 'Fair Share', prompt: `Share ${num(p.a)} seeds into ${p.d} sacks. How many in each sack, and how many are left over?` }), f.key);
    if (!r.solved) return fizzle('The seeds scatter everywhere!');
    const left = p.a % p.d;
    await hit(f, s, p.q, { perfect: p.q === s.hp, line: p.q === s.hp ? `${num(p.a)} ÷ ${p.d} = ${p.q}${left ? ` R ${left}` : ''}: exactly its grain.` : `${p.q} damage!${left ? ` (${left} seeds left over scatter.)` : ''}` });
    return true;
  },
};

/* ---------------- Crumb Mice: what the leftovers mean ---------------- */
interface CrumbS { hp: number; max: number; first: number }
const crumbMode: BattleMode = {
  guide:()=>({id:'read-crumbs',command:'read',text:'Read what the leftovers mean in this little story. Do you need one more group, or do the leftovers stay behind?'}),
  init(f) { const a = G.rng.int(3, 8), b = G.rng.int(3, 8); Object.assign(f.s, { hp: a + b, max: a + b, first: a }); },
  hpHtml(f) { const s = st<CrumbS>(f); return top(f, s.hp, `${s.hp} crumbs`) + meter(s.hp, s.max); },
  commands: () => [{ id: 'read', label: 'Read the Crumbs', sub: 'what do the leftovers mean?' }],
  check(f) { return `It's hoarding ${st<CrumbS>(f).hp} crumbs. Each riddle's answer is your strike. Read the story: does a leftover need *one more*, or does it *not count*?`; },
  async act(f) {
    const s = st<CrumbS>(f), target = s.hp === s.max ? s.first : s.hp;
    const q = { ...interpretForAnswer(target, tier('interpretRemainder'), G.rng), title: 'Crumb Trail' };
    const r = await ask(q, f.key);
    if (!r.solved) return fizzle('The mouse scampers off with a crumb, giggling.');
    await hit(f, s, target, { perfect: target === s.hp, line: target === s.hp ? `${target}: every last crumb.` : undefined });
    return true;
  },
};

/* ---------------- Granary Golems and the King's hoard: Chunk Cleave ---------------- */
interface ChunkS { N: number; d: number; hp: number; steps: ChunkStep[]; greedy: boolean }
interface Chunk { m: number; best: boolean }
/** Chunks worth offering: the biggest that fits at each place, plus a single one of the top places. */
function chunkOptions(h: number, d: number): Chunk[] {
  const out: Chunk[] = [];
  const places = [1000, 100, 10, 1].filter(p => p * d <= h);
  places.forEach((p, i) => {
    const k = Math.floor(h / (p * d));
    out.push({ m: k * p, best: i === 0 });
    if (k > 1 && i < 2) out.push({ m: p, best: false });
  });
  const seen = new Set<number>();
  return out.filter(c => (seen.has(c.m) ? false : (seen.add(c.m), true))).slice(0, 5);
}
function initChunk(f: Foe, a: number, d: number): void { Object.assign(f.s, { N: a, d, hp: a, steps: [], greedy: true }); }
const chunkHp = (f: Foe): string => {
  const s = st<ChunkS>(f);
  return top(f, s.hp, `${num(s.hp)} grain · shares into <b class="hl">${s.d}</b>`) + meter(s.hp, s.N) +
    (s.steps.length ? `<div class="dim small">Chunks taken: ${s.steps.map(c => `${num(c.m)}`).join(' + ')} (of ${s.d}s)</div>` : '');
};
function chunkCommands(f: Foe): Cmd[] {
  const s = st<ChunkS>(f), known = hero().powers.includes(CHUNK_CLEAVE);
  return s.hp < s.d
    ? [{ id: 'total', label: 'Share it out', sub: 'add up your chunks' }]
    : [{ id: 'cleave', label: CHUNK_CLEAVE, sub: known ? `take away a chunk of ${s.d}s` : 'learn it at the granary door', disabled: !known }];
}
async function chunkAct(f: Foe, id: string): Promise<boolean> {
  const s = st<ChunkS>(f), t = tier('divideMulti');
  if (id === 'total') {
    const q = divideRiddle(s.N, s.d, {
      skill: 'divideMulti', title: 'Share it out', visual: chunkWorkHtml(s.N, s.d, s.steps),
      prompt: `Only ${s.hp} ${s.hp === 1 ? 'grain is' : 'grains are'} left: fewer than ${s.d}. Add up your chunks: what is ${num(s.N)} ÷ ${s.d}?`,
    });
    const r = await ask(q, f.key);
    if (!r.solved) return fizzle('The grain shifts and settles back. Add the chunks again!');
    await scene().lunge(true); sfx(s.greedy ? 'perfect' : 'hit'); await scene().foeHit(s.greedy);
    if (s.greedy) { markPerfect(f); blog(`<span class="hl">Perfect Cleave!</span> The biggest chunk every time: ${num(s.N)} ÷ ${s.d} = ${num(Math.floor(s.N / s.d))} R ${s.N % s.d}. Bonus loot!`); }
    else blog(`${num(s.N)} ÷ ${s.d} = ${num(Math.floor(s.N / s.d))} R ${s.N % s.d}. Shared out fairly!`);
    f.done = true; await scene().wait(500); sfx('ok'); await scene().foeVanish();
    return true;
  }
  const opts = chunkOptions(s.hp, s.d);
  const sel = await pickCards([{ items: opts }], c => `<span class="ch4card" data-best="${c.best ? 1 : 0}">${num(c.m)} × ${s.d}${t === 1 ? `<small class="dim"> = ${num(c.m * s.d)}</small>` : ''}</span>`,
    { total: 1, title: `Choose any chunk that fits. Correct chunks keep the foe busy. Biggest-first earns an efficiency bonus.` });
  if (!sel || !Array.isArray(sel)) return false;
  const c = sel[0]!;
  const r = await ask(chunkStepRiddle(s.hp, s.d, c.m, t === 1), f.key);
  if (!r.solved) return fizzle('Your cleave glances off the packed grain!');
  if (!c.best) s.greedy = false;
  const v = c.m * s.d;
  await hit(f, s, v, { end: false, line: `Cleaved ${num(c.m)} × ${s.d} = ${num(v)}. ${num(s.hp - v)} left.` });
  s.steps.push({ m: c.m, v, left: s.hp });
  renderEHP(f);
  if (s.hp < s.d) blog(`Only ${s.hp} left, fewer than ${s.d}! Now <span class="hl">share it out</span>: add up your chunks.`);
  else blog('Good chunk! The foe is busy gathering grain. Keep going.');
  return false; // Correct decompositions never cost extra HP for taking smaller chunks.
}
const chunkGuide = (f:Foe) => { const s=st<ChunkS>(f);return s.hp<s.d?{id:'chunk-total',command:'total',text:'Fewer than one full group remain. Add the groups you took; the leftover grain is the remainder.'}:{id:'chunk-cleave',command:'cleave',text:'Take any chunk that fits. Correct chunks keep the foe busy, so smaller steps are safe. Biggest-first earns a bonus.'}; };
const chunkMode: BattleMode = {
  guide:chunkGuide,
  init(f) { const { a, d } = genDivideMulti(tier('divideMulti'), G.rng); initChunk(f, a, d); },
  hpHtml: chunkHp,
  commands: chunkCommands,
  act: chunkAct,
  check(f) { const s = st<ChunkS>(f); return s.hp < s.d ? `Fewer than ${s.d} left. Add up the chunks you took: that's the quotient, and what's left is the remainder.` : `It shares into ${s.d}s. Take the *biggest* chunk that fits: ${s.d} × 100 = ${num(s.d * 100)}, ${s.d} × 10 = ${s.d * 10}. Biggest every time is a *Perfect Cleave*.`; },
};

/* ---------------- Prime Wisps and Composite Mimics: factor pairs ---------------- */
interface WispS { n: number; found: string[]; veil: boolean; hp: number; total: number }
const wispMode: BattleMode = {
  guide(f) { return st<WispS>(f).veil?{id:'unmask-composite',command:'pair',text:'It claims to be prime. Find a factor pair with more than one row to unmask it.'}:{id:'factor-pairs',command:'count',text:'Each orb is a factor pair. Name pairs with Line Up, or use Count Strike to count them all.'}; },
  init(f) {
    const veil = !!f.def.veil, t = tier('factorPairs');
    const n = wispNumber(t === 1 ? 1 : 2, G.rng, veil), total = factorPairs(n).length;
    Object.assign(f.s, { n, found: [], veil, hp: total, total });
  },
  hpHtml(f) {
    const s = st<WispS>(f);
    const orbs = s.veil ? '<span class="hl">●</span><span class="dim">?</span>' : `<span class="hl">${'●'.repeat(s.hp)}</span><span class="dim">${'○'.repeat(s.total - s.hp)}</span>`;
    return top(f, s.hp, `<b class="hl">${s.n}</b> lights · ${orbs}`) + `<div class="dim small">${s.veil ? 'Claims to be prime… disguised' : `Factor pairs left: ${s.hp}${s.found.length ? ` · found ${s.found.map(k => k.replace('x', ' × ')).join(', ')}` : ''}`}</div>`;
  },
  commands(f) {
    const s = st<WispS>(f);
    return [
      { id: 'pair', label: s.veil ? 'Unmask' : 'Line Up', sub: s.veil ? 'a pair with more than one row' : 'name a factor pair' },
      { id: 'count', label: 'Count Strike', sub: s.veil ? 'unmask it first' : 'count every pair: exact = Perfect', disabled: s.veil },
    ];
  },
  check(f) {
    const s = st<WispS>(f);
    if (s.veil) return `It *says* ${s.n} is prime. Odd doesn't mean prime! Find equal rows with more than one row to unmask it.`;
    return isPrime(s.n) ? `${s.n} only makes one row: 1 × ${s.n}. A prime has exactly *one* factor pair, so a Count Strike of 1 is a *Perfect Strike*.` : `${s.n} has ${s.hp} factor pair${s.hp === 1 ? '' : 's'} left. Count them all for a *Perfect Strike*.`;
  },
  async act(f, id) {
    const s = st<WispS>(f);
    if (id === 'count') {
      const r = await ask({ ...pairCountRiddle(s.n), title: 'Count Strike', prompt: `How many factor pairs does ${s.n} have? Count them all at once for a Perfect Strike!` }, f.key);
      if (!r.solved) return fizzle('The lights flicker and slip away!');
      await hit(f, s, s.hp, { perfect: true, line: `${s.n} has exactly ${s.total} factor pair${s.total === 1 ? '' : 's'}${s.total === 1 ? ': it is prime' : ''}.` });
      return true;
    }
    const q = pairRiddle(s.n, {
      found: s.found, moreThanOneRow: s.veil, what: 'lights', visual: '',
      title: s.veil ? 'Unmask the Mimic' : 'Line Up',
      prompt: s.veil ? `This wisp claims ${s.n} is prime. Prove it wrong: line up ${s.n} lights in equal rows, with more than one row.` : `Line up ${s.n} lights in equal rows. Name a factor pair you haven't used yet.`,
    });
    const r = await ask(q, f.key);
    if (!r.solved) return fizzle('The lights won\'t line up that way!');
    const last = r.entries[r.entries.length - 1]!;
    s.found.push(pairKey(last[0]!.n, last[1]!.n));
    if (s.veil) {
      s.veil = false; s.hp = s.total - s.found.length;
      await scene().lunge(true); sfx('perfect'); scene().setFoe('ch4-mimicTrueB'); scene().burst(930, 500, [0xc9b8f0, 0xffffff, 0xb48cf0], 24);
      renderEHP(f);
      blog(`Unmasked! ${last[0]!.n} × ${last[1]!.n} = ${s.n}, so it's <span class="hl">composite</span>, not prime. ${s.hp} pair${s.hp === 1 ? '' : 's'} left.`);
      if (s.hp <= 0) { f.done = true; await scene().wait(350); await scene().foeVanish(); }
      return true;
    }
    await hit(f, s, 1, { line: s.hp > 1 ? `Lined up ${last[0]!.n} × ${last[1]!.n}! ${s.hp - 1} pair${s.hp - 1 === 1 ? '' : 's'} left.` : `Lined up! ${isPrime(s.n) ? `1 × ${s.n} is its only pair: prime!` : 'No pairs left.'}` });
    return true;
  },
};

/* ---------------- The Miller's Scales: three seals ---------------- */
interface TrialS { seals: number; a: number; d: number; scene: string; n: number }
const trialMode: BattleMode = {
  guide:()=>({id:'mill-seals',command:'seal',text:'Balance three seals: divide, interpret the leftovers, then find every factor pair. Hints are available in each riddle.'}),
  init(f) {
    let p = genDivideFacts(2, G.rng);
    while (p.a % p.d === 0) p = genDivideFacts(2, G.rng);
    const scenes = Object.keys(SCENES).filter(k => (tier('interpretRemainder') === 1 ? ['up', 'down'] : ['up', 'down', 'share']).includes(SCENES[k]!.ctx));
    Object.assign(f.s, { seals: 3, a: p.a, d: p.d, scene: G.rng.pick(scenes), n: richComposite(tier('factorPairs') === 1 ? 48 : 100, G.rng) });
  },
  hpHtml(f) { const n = st<TrialS>(f).seals; return `<div class="top"><b>${f.def.name}</b><span class="seals">${'◆'.repeat(n)}${'◇'.repeat(3 - n)}</span></div><div class="dim small">Balance the Scales: break three seals with riddles.</div>`; },
  commands: () => [{ id: 'seal', label: 'Face the seal', sub: 'answer a riddle' }],
  async act(f) {
    const s = st<TrialS>(f), i = 3 - s.seals;
    const q = i === 0 ? divideRiddle(s.a, s.d, { skill: 'divideFacts', title: 'Seal of Shares', what: 'grains', prompt: `The left pan holds ${s.a} grains of wheat for ${s.d} sacks. How many in each sack, and how many are left over?` })
      : i === 1 ? interpretRiddle(s.a, s.d, s.scene, { title: 'Seal of Leftovers', choices: 3 })
        : allPairsRiddle(s.n, { title: 'Seal of Rows', prompt: `The right pan holds ${s.n} seedlings. List every factor pair of ${s.n}: every way to plant them in equal rows.` });
    blog(`The Scales raise the <span class="hl">${q.title}</span>.`);
    const r = await ask(q, f.key);
    if (!r.solved) { blog('The pans tip and wobble. The seal holds.'); return true; }
    s.seals--;
    await scene().lunge(true); sfx('hit'); await scene().foeHit(false); renderEHP(f);
    blog(s.seals ? 'A seal breaks! The pans steady a little.' : 'The last seal breaks. The Scales balance perfectly!');
    if (s.seals <= 0) { f.done = true; await scene().wait(400); }
    return true;
  },
};

/* ---------------- The Thresher Rat King ---------------- */
interface Swarm { n: number; prime: boolean; alive: boolean }
interface KingS extends ChunkS { swarms: Swarm[]; max: number }
const kingMode: BattleMode = {
  guide(f) { return f.phase===1?chunkGuide(f):{id:'king-prime',command:'swarm',text:'Find the prime-sized swarm. It has only one factor pair: one row of the whole swarm.'}; },
  init(f) { const { a, d } = genDivideMulti(Math.max(2, tier('divideMulti')) as Tier, G.rng); initChunk(f, a, d); },
  hpHtml(f) {
    if (f.phase === 1) return chunkHp(f);
    const s = st<KingS>(f);
    return top(f, s.hp, `${s.hp} rats`) + meter(s.hp, s.max) + `<div class="small">Swarms: ${s.swarms.map(w => (w.alive ? `<b class="hl">${w.n}</b>` : `<s class="dim">${w.n}</s>`)).join(' · ')}</div>`;
  },
  commands(f) { return f.phase === 1 ? chunkCommands(f) : [{ id: 'swarm', label: 'Line Up', sub: 'pen a swarm in equal rows' }]; },
  check(f) {
    if (f.phase === 1) return chunkMode.check!(f);
    return 'Each swarm must stand in equal rows: name a factor pair. A swarm that can only make *one* row is prime, and that\'s where the King hides: his *weak spot*!';
  },
  async nextPhase(f) {
    const s = st<KingS>(f), max = tier('factorPairs') === 1 ? 36 : 60;
    let c1 = 0, c2 = 0;
    do { c1 = G.rng.int(12, max); c2 = G.rng.int(12, max); } while (isPrime(c1) || isPrime(c2) || c1 === c2);
    const p = wispNumber(1, G.rng, false);
    s.swarms = G.rng.shuffle([{ n: c1, prime: false, alive: true }, { n: c2, prime: false, alive: true }, { n: p, prime: true, alive: true }]);
    s.hp = s.max = c1 + c2 + p;
    await battleSay('ch4-king', 'SQUEAK! You shared my hoard?! Then SCATTER, my swarms! Try lining THAT up!');
    await scene().foeReform('ch4-swarmB', 1);
    sfx('hurt');
    blog('The Rat King bursts into three swarms of rats!');
  },
  async act(f, id) {
    if (f.phase === 1) return chunkAct(f, id);
    const s = st<KingS>(f);
    const alive = s.swarms.filter(w => w.alive);
    const sel = await pickCards([{ items: alive }], w => `<span class="ch4card" data-prime="${w.prime ? 1 : 0}">${w.n} rats</span>`, { total: 1, title: 'Pick a swarm to line up. A swarm that only makes one row is the King\'s weak spot!' });
    if (!sel || !Array.isArray(sel)) return false;
    const w = sel[0]!;
    const r = await ask(pairRiddle(w.n, { moreThanOneRow: true, what: 'rats', visual: '', title: 'Line Up the Swarm', prompt: `Line up ${w.n} rats in equal rows, with more than one row if you can. If only one row works, you've found a prime!` }), f.key);
    if (!r.solved) return fizzle('The rats scatter out of line!');
    if (w.prime) {
      w.alive = false;
      await hit(f, s, s.hp, { perfect: true, line: `${w.n} rats can only make one row (1 × ${w.n}): a prime swarm! The King was hiding in it. Weak spot!` });
      return true;
    }
    w.alive = false;
    await hit(f, s, w.n, { line: `${w.n} rats penned in tidy rows! ${s.hp - w.n} left.` });
    return true;
  },
};

Object.assign(BATTLE_MODES, { ch4share: shareMode, ch4crumb: crumbMode, ch4chunk: chunkMode, ch4wisp: wispMode, ch4trial: trialMode, ch4king: kingMode });

Object.assign(FOES, {
  ch4sprite: { name: 'Sack Sprite', mode: 'ch4share', sprite: { world: 'ch4-sprite', battle: 'ch4-spriteB' }, atk: [3, 5], xp: 22, glimmer: [6, 10], drop: 'bun' },
  ch4mouse: { name: 'Crumb Mouse', mode: 'ch4crumb', sprite: { world: 'ch4-mouse', battle: 'ch4-mouseB' }, atk: [3, 5], xp: 22, glimmer: [6, 10] },
  ch4golem: { name: 'Granary Golem', mode: 'ch4chunk', sprite: { world: 'ch4-golem', battle: 'ch4-golemB' }, atk: [3, 5], xp: 35, glimmer: [10, 14], drop: 'lens' },
  ch4wisp: { name: 'Prime Wisp', mode: 'ch4wisp', sprite: { world: 'ch4-wisp', battle: 'ch4-wispB' }, atk: [3, 5], xp: 25, glimmer: [8, 12] },
  ch4mimic: { name: 'Composite Mimic', mode: 'ch4wisp', veil: true, sprite: { world: 'ch4-mimic', battle: 'ch4-mimicB' }, atk: [3, 6], xp: 30, glimmer: [10, 14], drop: 'lens' },
  ch4scales: { name: 'The Miller’s Scales', mode: 'ch4trial', sprite: { world: 'ch4-wisp', battle: 'ch4-scalesB' }, atk: [2, 4], xp: 45, glimmer: [25, 25] },
  ch4king: { name: 'Thresher Rat King', mode: 'ch4king', phases: 2, sprite: { world: 'ch4-king', battle: 'ch4-kingB' }, atk: [4, 6], xp: 90, glimmer: [45, 45] },
});
