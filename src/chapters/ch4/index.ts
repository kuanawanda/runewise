/**
 * Chapter 4 · Millbrook Granary: The Fair Share (curriculum/grade4/SCOPE.md §3.3).
 * Division with remainders, what remainders mean, partial quotients, factor
 * pairs and primes. Old Tamm the miller, his twins Pip and Poppy, Hazel of the
 * orchard, and the Thresher Rat King who hoards the granary and dimmed its Lumen.
 */
import './art';
import './ui';
import { BARS, LESSON_SPOTS, LUMEN } from './maps';
import { CHUNK_CLEAVE } from './battle';
import { divideRiddle, interpretRiddle, multipleRiddle, pairRiddle } from './skills';
import { millersSieve } from './ui';
import { DC } from '../../hero/checks';
import { LEVEL_XP, equip, learnTalent } from '../../hero/hero';
import { MAPS } from '../../content/maps';
import { takeHintOffer } from '../../learning/learner';
import { askRiddle } from '../../ui/riddle';
import { AFTER, BATTLE_INTRO, battle, ref } from '../../game/battle/battle';
import { RESUME, lessonDone, playLesson } from '../../game/lessons';
import { checkCrit, checkLocked, checkPassed, skillCheck, type CheckDef } from '../../game/checks';
import { registerChapter, type ChapterModule } from '../../game/chapters';
import { sfx } from '../../game/audio';
import { getArt, owlCanvas } from '../../game/portraits';
import { PROP_STATE } from '../../game/propState';
import { QUESTS, completeQuest, isDone, questState, setStep, startQuest } from '../../game/quests';
import { G, autosave, changed, flag, giveGlimmer, giveInspiration, giveItem, hero, learner, raiseStat, recordRiddle, setFlag, toast, world } from '../../game/state';
import { NAMES, ask, endTalk, say } from '../../game/talk';
import { shop } from '../../game/ui/panels';
import { showReport } from '../../game/ui/report';
import type { WorldScene } from '../../game/scenes/WorldScene';

const W = (): WorldScene => ref.game!.scene.getScene('world') as WorldScene;

Object.assign(NAMES, { 'ch4-tamm': 'Old Tamm', 'ch4-pip': 'Pip', 'ch4-poppy': 'Poppy', 'ch4-hazel': 'Hazel', 'ch4-bess': 'Bess', 'ch4-king': 'Thresher Rat King', 'ch4-scales': 'The Miller’s Scales' });

/* ---------------- quests ---------------- */
const MAIN = 'ch4-main';
Object.assign(QUESTS, {
  [MAIN]: {
    id: MAIN, kind: 'main', title: 'The Fair Share', giver: 'Old Tamm',
    steps: [
      'Learn fair shares from Old Tamm at the watermill.',
      'Help the twins, Pip and Poppy, at the boat landing.',
      'Go east to the fields and open the rune gate on the granary door.',
      'Learn about rows from Hazel at the orchard gate.',
      'Balance the Miller’s Scales inside the granary.',
      'Defeat the Thresher Rat King.',
      'Relight the granary’s Lumen crystal.',
      'Tell Old Tamm the good news.',
    ],
  },
  'ch4-sieve': { id: 'ch4-sieve', kind: 'side', title: 'The Old Miller’s Sieve', giver: 'Hazel', steps: ['Sift the primes from 1 to 100 at the stone sieve by the windmill.'], reward: { inspiration: 1, glimmer: 20, xp: 20 } },
});

/* ---------------- dice checks ---------------- */
const CHECKS: Record<string, CheckDef> = {
  crates: {
    id: 'ch4-crates', stat: 'Insight', dc: DC.medium, title: 'Which crates pack evenly?',
    attempt: 'Heaps of 40, 35 and 18 apples wait by the cart, with crates for 2, 5 or 10. Spotting multiples at a glance is an Insight check.',
    focus: () => { const d = G.rng.pick([2, 5, 10]); return { ...multipleRiddle(G.rng.int(12, 99), d), title: 'Focus' }; },
  },
  pie: {
    id: 'ch4-pie', stat: 'Eloquence', dc: DC.medium, title: 'Share the last pie',
    attempt: 'One pie is left, and Pip and Poppy both want it. Talk them into sharing it fairly, as a fraction. Persuading is an Eloquence check.',
    focus: () => { const a = G.rng.pick([5, 7, 9, 11]); return { ...interpretRiddle(a, 2, 'pies'), title: 'Focus' }; },
  },
};
async function check(def: CheckDef) {
  if (!flag('diceTip') && !flag('ch4:diceTip')) {
    setFlag('ch4:diceTip');
    await say('echo', 'A dice check! Roll a *d20* and add your stat bonus. *Focus* on a riddle first, or spend *Inspiration* ✦, to roll twice and keep the higher.');
    endTalk();
  }
  return skillCheck(def);
}
const lockedLine = (): Promise<void> => say('echo', 'Let’s catch our breath. Win another battle, then we can try again.');

/* ---------------- props that change ---------------- */
PROP_STATE['ch4-gateLong'] = () => (lessonDone('ch4-long-share') ? 'runegateOpen' : 'runegate');
PROP_STATE['ch4-orchardGate'] = () => (lessonDone('ch4-orchard-rows') ? 'ch4-gateOpen' : 'ch4-gate');
PROP_STATE['ch4-bars'] = () => (flag('ch4:trial') ? null : 'ch4-bars');
PROP_STATE['ch4-lumen'] = () => (flag('ch4:lit') ? 'ch4-lumenLit' : 'ch4-lumenDim');

/** Dialog portraits for the King and the Scales, cut from their battle art once it exists. */
function portraits(): void {
  try {
    const art = getArt();
    const cut = (key: string, src: string, sx: number, sy: number, s: number): void => {
      if (art.portraits[key] || !art.canvases[src]) return;
      const c = document.createElement('canvas'); c.width = c.height = 96;
      c.getContext('2d')!.drawImage(art.canvases[src]!, sx, sy, s, s, 0, 0, 96, 96);
      art.portraits[key] = c;
    };
    cut('ch4-king', 'ch4-kingB', 60, 20, 180);
    cut('ch4-scales', 'ch4-scalesB', 70, 0, 150);
  } catch { /* art not built yet */ }
}

const lessonOpts = () => ({ lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel: 'Answer', freeHints: hero().talents.includes('patience') ? 3 : 2 });

/* ---------------- opening and lessons ---------------- */
async function opening(): Promise<void> {
  portraits();
  await say(null, 'Millbrook: a farm village where the river turns the mill, and every harvest is shared.');
  await say('ch4-tamm', 'Traveler! Over here, by the watermill! I’m Old Tamm, the miller.');
  await say('ch4-tamm', 'The *Thresher Rat King* has taken our granary. He hoards every grain, and our *Lumen crystal* has gone dark.');
  await say('ch4-tamm', 'Without fair shares, the grain went wild: Sack Sprites, Crumb Mice, even golems of packed grain!');
  await say('echo', 'Hoo! Sharing things equally? That’s *division*. We can do this, {name}.');
  await say('ch4-tamm', 'Come see me at the mill. I’ll show you how Millbrook shares.');
  endTalk();
  startQuest(MAIN);
  autosave('opening');
}

async function tammLesson(): Promise<void> {
  await playLesson('ch4-fair-shares');
  setStep(MAIN, 1);
  await say('ch4-tamm', 'Now, my twins are squabbling at the boat landing again. Pip and Poppy. Could you help them?');
  endTalk();
}
async function twinsLesson(): Promise<void> {
  await playLesson('ch4-left-over');
  setStep(MAIN, 2);
  await say('ch4-poppy', 'Thanks, {name}! The granary is out east, past the fields. Watch for Crumb Mice in the wheat!');
  await say('echo', 'The road east is open. Off to the fields!');
  endTalk();
}
async function gateLesson(): Promise<void> {
  if (lessonDone('ch4-long-share')) return;
  await playLesson('ch4-long-share');
  if (!hero().powers.includes(CHUNK_CLEAVE)) hero().powers.push(CHUNK_CLEAVE);
  toast(`Ability learned: ${CHUNK_CLEAVE}`, 'teal'); sfx('lvl');
  setStep(MAIN, 3);
  W().refresh();
  await say('echo', 'Listen: golems of packed grain, inside! *Chunk Cleave* will break them down.');
  await say('echo', 'And look, a hedge of fruit trees to the east. Old Tamm said Hazel tends the orchard. The Miller’s Scales will test her lesson too.');
  endTalk();
}
async function hazelLesson(): Promise<void> {
  await playLesson('ch4-orchard-rows');
  setStep(MAIN, 4);
  W().refresh();
  await say('ch4-hazel', 'The gate’s open. And {name}: the *Old Miller’s Sieve* still sits by the windmill. It sifts primes from the rest. Give it a try!');
  startQuest('ch4-sieve');
  await say('echo', 'This is our last checkpoint before the Miller’s Scales and the Rat King. HP full. Let’s go!');
  endTalk();
}
RESUME['ch4-fair-shares'] = tammLesson;
RESUME['ch4-left-over'] = twinsLesson;
RESUME['ch4-long-share'] = gateLesson;
RESUME['ch4-orchard-rows'] = hazelLesson;

/* ---------------- people ---------------- */
async function sharePie(): Promise<void> {
  if (checkPassed('ch4-pie')) { await say('ch4-poppy', 'Half a pie each. Fair and square!'); return; }
  if (checkLocked('ch4-pie')) { await lockedLine(); return; }
  await say('ch4-pip', 'It’s *my* last pie! I saw it first!');
  await say('ch4-poppy', 'No, MINE! I set the table!');
  endTalk();
  const r = await check(CHECKS.pie!);
  if (r === 'pass') {
    await say('ch4-poppy', '...Fine. One pie, two twins: [1/2] each. That *is* fair.');
    await say('ch4-pip', 'And you can have a slice too, {name}. Here, take some coins from our piggy bank!');
    giveGlimmer(15); giveInspiration(1, 'fair shares for all');
    if (checkCrit('ch4-pie')) giveItem('bun', 2);
  } else if (r === 'fail') await say(null, 'The twins keep squabbling. Maybe later.');
  else if (r === 'locked') await lockedLine();
}

const TALK: Record<string, () => Promise<void>> = {
  async 'ch4-tamm'() {
    if (!lessonDone('ch4-fair-shares')) { await tammLesson(); return; }
    if (flag('ch4:lit') && !isDone(MAIN)) { await finale(); return; }
    if (isDone(MAIN)) { await say('ch4-tamm', 'The mill turns, the granary glows, and every family has its share. Bless you, {name}.'); return; }
    if (!lessonDone('ch4-left-over')) { await say('ch4-tamm', 'The twins are at the boat landing, west of the lane. They need a fair judge!'); return; }
    await say('ch4-tamm', 'The granary is east, past the fields. Share fairly, and that greedy King doesn’t stand a chance.');
  },
  async 'ch4-pip'() {
    if (!lessonDone('ch4-fair-shares')) { await say('ch4-pip', 'Have you met our grandpa, Old Tamm? He’s by the mill, looking for you!'); return; }
    if (!lessonDone('ch4-left-over')) { await twinsLesson(); return; }
    const c = await ask('ch4-pip', 'There’s one pie left on the table...', ['Share the last pie (Eloquence check)', 'Bye!']);
    endTalk();
    if (c === 0) await sharePie();
  },
  async 'ch4-poppy'() { await TALK['ch4-pip']!(); },
  async 'ch4-hazel'() {
    if (lessonDone('ch4-orchard-rows')) { await say('ch4-hazel', 'Rows and rows of good trees. Mind the wisps among them!'); return; }
    if (!lessonDone('ch4-long-share')) { await say('ch4-hazel', 'Hello! The granary’s rune gate is the first puzzle. Come back once it’s open, and I’ll show you my rows.'); return; }
    await hazelLesson();
  },
  async 'ch4-bess'() {
    const c = await ask('ch4-bess', 'Fresh from the oven! Need anything for the road?', ['Browse the stall', 'Bye!']);
    endTalk();
    if (c === 0) await shop('Bess’s Market Stall', 'Oat cakes, lenses and feathers. Fair prices, fair shares!', [{ kind: 'item', id: 'bun' }, { kind: 'item', id: 'lens' }, { kind: 'item', id: 'feather' }, { kind: 'gear', id: 'abacus' }], false);
  },
};

/* ---------------- places and things ---------------- */
const INTERACT: Record<string, () => Promise<void>> = {
  async 'ch4-mill'() { await say(null, 'The watermill creaks and splashes. Flour dust floats in the sunbeams.'); },
  async 'ch4-house'() { await say(null, 'A cozy farmhouse. Everyone is out working today.'); },
  async 'ch4-stall'() { await TALK['ch4-bess']!(); },
  async 'ch4-pie'() { if (lessonDone('ch4-left-over')) await sharePie(); else await say(null, 'A pie cools on the table. The twins are guarding it.'); },
  async 'ch4-signFields'() { await say(null, '← Watermill · Fields and Granary →'); },
  async 'ch4-signFields2'() { await say(null, '← Millbrook Village · Granary ↑ · Orchard →'); },
  async 'ch4-granary'() { await say(null, flag('ch4:lit') ? 'Warm light spills from the granary’s round window.' : 'The old granary. Its round window is dark.'); },
  async 'ch4-windmill'() { await say(null, 'The windmill’s sails turn slowly in the breeze.'); },
  async 'ch4-gateLong'() { await gateLesson(); },
  async 'ch4-orchardGate'() {
    if (lessonDone('ch4-orchard-rows')) return;
    if (!lessonDone('ch4-long-share')) { await say('echo', 'A garden gate, latched. Hazel looks busy. Let’s open the granary’s rune gate first.'); return; }
    await hazelLesson();
  },
  async 'ch4-crates'() {
    if (checkPassed('ch4-crates')) { await say(null, 'Neat crates, every one full. Not an apple left over.'); return; }
    if (checkLocked('ch4-crates')) { await lockedLine(); return; }
    await say('echo', 'Heaps of apples and a stack of crates. Which heaps pack into 2s, 5s or 10s with none left over?');
    endTalk();
    const r = await check(CHECKS.crates!);
    if (r === 'pass') {
      sfx('open');
      await say(null, '40 packs into 10s, 35 into 5s, 18 into 2s. Not one apple left over! The farmer tips you some Glimmer.');
      giveGlimmer(25); giveItem('bun');
      if (checkCrit('ch4-crates')) giveInspiration(1, 'a perfect packing');
    } else if (r === 'fail') await say(null, 'Apples tumble everywhere. Try again after your next battle win.');
    else if (r === 'locked') await lockedLine();
  },
  async 'ch4-sieve'() {
    if (isDone('ch4-sieve')) { await say(null, 'The Old Miller’s Sieve. Only the primes stayed behind.'); return; }
    if (!lessonDone('ch4-orchard-rows')) { await say('echo', 'An old number sieve! It sorts *prime* numbers from the rest. Let’s learn Hazel’s rows first.'); return; }
    if (!questState('ch4-sieve')) startQuest('ch4-sieve');
    await say('echo', 'The Old Miller’s Sieve! Cross out 1, then circle the smallest number left and cross out its multiples. What stays behind is prime.');
    endTalk();
    if (!(await millersSieve())) { await say('echo', 'We can come back to the sieve any time.'); return; }
    await say('echo', 'Look: 91 fell through the sieve, even though it looks prime. Which pair proves it?');
    endTalk();
    const q = { ...pairRiddle(91, { moreThanOneRow: true, what: 'seeds', visual: '' }), title: 'The Sieve’s Secret', prompt: '91 was crossed out. Find a factor pair of 91 with more than one row.' };
    const r = await askRiddle(q, { ...lessonOpts(), offerHint: takeHintOffer(learner(), q.skill) });
    recordRiddle(q, r, 'npc:ch4-sieve', true);
    completeQuest('ch4-sieve');
    await say('echo', '7 × 13! Odd doesn’t mean prime. The sieve never lies.');
  },
  async 'ch4-scales'() {
    if (flag('ch4:trial')) { await say(null, 'The Miller’s Scales hang perfectly level.'); return; }
    if (!lessonDone('ch4-orchard-rows')) {
      await say(null, 'Great brass scales block the way to the loft. One pan holds wheat, the other an apple blossom.');
      await say('echo', 'Shares, leftovers... and rows of trees? Hazel at the orchard gate can teach us rows. Let’s visit her first.');
      return;
    }
    portraits();
    await say('echo', 'The *Miller’s Scales*! A mastery check: three seals, one for each thing we’ve learned. Balance them, and the bars will lift.');
    const c = await ask('echo', 'Ready?', ['Face the Scales', 'Not yet']);
    endTalk();
    if (c === 0) await battle('ch4scales', 'ch4-granary');
  },
  async 'ch4-bars'() { await say(null, 'Heavy wooden bars, locked by the Miller’s Scales.'); },
  async 'ch4-lumen'() {
    if (!flag('ch4:boss')) { await say('echo', 'The King is guarding it!'); return; }
    if (flag('ch4:lit')) { await say(null, 'The Lumen glows warm and gold.'); return; }
    await say('echo', 'The Lumen is dim because the King hoarded its light. Share it out fairly, and it will shine again!');
    endTalk();
    const q = { ...divideRiddle(96, 8, { skill: 'divideFacts', title: 'Relight the Lumen' }), prompt: 'The Lumen holds 96 sparks. Share them fairly among Millbrook’s 8 lanterns. How many sparks each, and how many left over?' };
    const r = await askRiddle(q, { ...lessonOpts(), offerHint: takeHintOffer(learner(), q.skill) });
    recordRiddle(q, r, 'npc:ch4-lumen', true);
    setFlag('ch4:lit'); sfx('lvl'); W().refresh();
    setStep(MAIN, 7);
    await say('echo', '12 sparks for every lantern, none left over. A *fair share*! Let’s tell Old Tamm.');
    endTalk();
    await finale();
  },
};

/* ---------------- moving around ---------------- */
async function canLeave(to: string): Promise<boolean> {
  if (to === 'ch4-fields' && !lessonDone('ch4-left-over')) {
    await say('echo', lessonDone('ch4-fair-shares') ? 'Hoo, wait! The twins at the boat landing need help first.' : 'Hoo, wait! Old Tamm is waving at us from the watermill.');
    endTalk();
    return false;
  }
  return true;
}
async function onEnter(map: string): Promise<void> {
  portraits();
  if (map === 'ch4-fields' && !flag('ch4:fields')) {
    setFlag('ch4:fields');
    await say('echo', 'Millbrook Fields! See the granary up ahead, with a *rune gate* on its door? Gates like that are lessons, and checkpoints too.');
    endTalk();
  }
  if (map === 'ch4-granary' && !flag('ch4:inside')) {
    setFlag('ch4:inside');
    await say('echo', 'So dusty... Golems of packed grain! And past those bars, I hear the Rat King gnawing on his hoard.');
    endTalk();
  }
  autosave('map');
}
async function onStep(map: string, _x: number, y: number): Promise<void> {
  if (map === 'ch4-granary' && !flag('ch4:boss') && y < BARS.y) await W().run(bossScene);
}
async function bossScene(): Promise<void> {
  portraits();
  await say('ch4-king', 'SQUEAK! Who dares sneak into MY granary? Every grain is mine, MINE!');
  await say('echo', 'That’s the Thresher Rat King! His hoard is enormous. *Chunk Cleave* it, {name}: biggest chunks first!');
  endTalk();
  await battle('ch4king', 'ch4-granary');
}

/* ---------------- battle hooks ---------------- */
const tip = async (key: string, lines: string[]): Promise<void> => {
  if (flag(`ch4:tip:${key}`)) return;
  setFlag(`ch4:tip:${key}`);
  for (const l of lines) await say('echo', l);
  endTalk();
};
BATTLE_INTRO.ch4sprite = f => tip('sprite', [`A Sack Sprite! Its health is ${(f.s as { hp: number }).hp} grain. Choose *Fair Share* and pick a pile to divide.`, 'The quotient is your strike. A quotient of exactly its grain is a *Perfect Strike*!']);
BATTLE_INTRO.ch4mouse = () => tip('mouse', ['A Crumb Mouse! Each riddle is a little story with the division already done.', 'Your answer is your strike. Ask yourself: do the leftovers need *one more*, or do they *not count*?']);
BATTLE_INTRO.ch4golem = () => tip('golem', ['A Granary Golem, packed with grain! Its number shares into a divisor. Use *Chunk Cleave*: take away a big chunk at a time.', 'When fewer than its divisor are left, add up your chunks. Biggest chunk every time is a *Perfect Cleave*!']);
BATTLE_INTRO.ch4wisp = () => tip('wisp', ['A Prime Wisp! Only a true *factor pair* hurts it. Each orb is one pair.', 'Name pairs one by one with *Line Up*, or count them all with a *Count Strike* for a Perfect Strike.']);
BATTLE_INTRO.ch4mimic = () => tip('mimic', ['This wisp says it’s prime... but its glow is off. A *Composite Mimic*!', 'Unmask it with a factor pair that has *more than one row*.']);
BATTLE_INTRO.ch4scales = async () => {
  await say('ch4-scales', 'WEIGH YOUR LEARNING, TRAVELER. SHARE, THINK, AND PLANT IN ROWS.');
  await say('echo', 'Three seals: a division, what its leftovers mean, and every factor pair of a number. No clock. Take your time!');
  endTalk();
};
AFTER.ch4scales = async () => {
  setFlag('ch4:trial'); raiseStat('Logic', 'Miller’s Scales balanced');
  hero().hp = hero().maxHp; changed();
  setStep(MAIN, 5);
  W().refresh();
  await new Promise(r => setTimeout(r, 400));
  await say('echo', 'The Scales balance! The bars lift, and you feel rested. The Rat King is through there.');
  endTalk();
};
AFTER.ch4king = async () => {
  setFlag('ch4:boss'); raiseStat('Logic', 'Thresher Rat King defeated');
  setStep(MAIN, 6);
  W().refresh();
  await new Promise(r => setTimeout(r, 400));
  await say('echo', 'The King scurries off with not a single grain! Look: the *Lumen*, at the back of the loft. Let’s relight it.');
  endTalk();
};

/* ---------------- ending ---------------- */
async function finale(): Promise<void> {
  G.mode = 'script';
  await W().goMap('ch4-mill', 14, 8, 'up');
  const w = W();
  w.moveNpc('ch4-pip', 13, 8, 'right');
  w.moveNpc('ch4-poppy', 15, 8, 'left');
  w.refresh();
  sfx('lvl');
  await say('ch4-tamm', 'The granary glows again! I can see its light from here. {name}, you did it.');
  await say('ch4-pip', 'Every family gets its share of grain!');
  await say('ch4-poppy', 'And nobody had to fight over the last pie. Much.');
  await say('ch4-tamm', 'You learned to share big numbers, to read what’s left over, and to find every way to plant a row. That’s a gift no Rat King can hoard.');
  await say('echo', 'Hoo! Next on the Number Road: fractions again, in Honeyfen Meadows.');
  endTalk();
  completeQuest(MAIN);
  setFlag('ch4:complete');
  giveGlimmer(60);
  autosave('chapter');
  await new Promise(r => setTimeout(r, 400));
  await showReport();
}

/* ---------------- the chapter module ---------------- */
export const CH4: ChapterModule = {
  id: 'ch4', grade: 4, road: 'math', n: 4, title: 'The Fair Share', region: 'Millbrook Granary',
  maps: ['ch4-mill', 'ch4-fields', 'ch4-granary'],
  start: { map: 'ch4-mill', x: 2, y: 10, dir: 'right' },
  mainQuest: MAIN,
  talk: TALK,
  async interact(id) { await INTERACT[id]?.(); endTalk(); autosave('interact'); },
  canLeave, onEnter, onStep, opening,
  npcMark(id) {
    if (id === 'ch4-tamm') return !lessonDone('ch4-fair-shares') || (flag('ch4:lit') && !isDone(MAIN));
    if (id === 'ch4-pip' || id === 'ch4-poppy') return lessonDone('ch4-fair-shares') && !lessonDone('ch4-left-over');
    if (id === 'ch4-hazel') return lessonDone('ch4-long-share') && !lessonDone('ch4-orchard-rows');
    return false;
  },
  backdrop: map => (map === 'ch4-fields' && world().x >= 30 ? 'ch4-orchard' : MAPS[map]?.battle ?? 'ch4-farm'),
  lessonSpots: LESSON_SPOTS,
  minimap: [
    { id: 'ch4-mill', x: 20, y: 44, seen: () => true },
    { id: 'ch4-fields', x: 350, y: 44, seen: () => flag('ch4:fields') },
    { id: 'ch4-granary', x: 810, y: 64, seen: () => flag('ch4:inside') },
  ],
  complete: () => isDone(MAIN),
  doneFlags: {
    'ch4:fields': true, 'ch4:inside': true, 'ch4:trial': true, 'ch4:boss': true, 'ch4:lit': true, 'ch4:diceTip': true,
    'lesson:ch4-fair-shares': true, 'lesson:ch4-left-over': true, 'lesson:ch4-long-share': true, 'lesson:ch4-orchard-rows': true,
  },
  report: { skills: ['divideFacts', 'interpretRemainder', 'divideMulti', 'factorPairs'], heading: 'Every share is fair again' },
  demo() {
    const h = hero(), w = world();
    Object.assign(w.flags, { met: true, wren: true, forest: true, cave: true, trial: true, boss: true, heart: true, restored: true, 'lesson:true-names': true, 'ch2:complete': true, 'ch3:complete': true, 'ch4:unlocked': true });
    w.quests.lumen = { status: 'done', step: 8 };
    h.level = 7; h.xp = LEVEL_XP[6]! + 60; h.talentPicks = 2;
    learnTalent(h, 'lucky'); learnTalent(h, 'hearty');
    Object.assign(h.stats, { Logic: 7, Grit: 3, Artifice: 2 });
    for (const p of ['True Sight', 'Twin Strike']) if (!h.powers.includes(p)) h.powers.push(p);
    Object.assign(h.items, { bun: 4, lens: 3, feather: 1 });
    h.glimmer = 140;
    for (const g of ['pebble', 'boots', 'hat-crown']) { if (!h.owned.includes(g)) h.owned.push(g); equip(h, g); }
  },
};
registerChapter(CH4);
