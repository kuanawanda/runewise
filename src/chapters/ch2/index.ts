/**
 * Chapter 2 · Brightwater Docks: The Counting House. Place value to 1,000,000,
 * rounding and comparing, and adding and subtracting with the standard
 * algorithm (curriculum/grade4/SCOPE.md §3.3). The Ledger Kraken stole the
 * Brightwater Lumen from the lighthouse; the hero counts, rounds and adds their
 * way down the Long Wharf, through the Customs House trial, and into the hold
 * of the Gilded Gull to win it back.
 */
import './style';
import './art';
import './maps';
import './battle';
import './skills';
import { MAPS } from '../../content/maps';
import { practiceFor } from '../../content/lessons';
import { definePower } from '../../hero/hero';
import { DC } from '../../hero/checks';
import { takeHintOffer } from '../../learning/learner';
import type { Riddle } from '../../learning/riddles';
import type { SkillId } from '../../learning/skills';
import { askRiddle } from '../../ui/riddle';
import { sfx } from '../../game/audio';
import { AFTER, BATTLE_INTRO, battle, ref } from '../../game/battle/battle';
import { registerChapter, type ChapterModule } from '../../game/chapters';
import { checkCrit, checkLocked, checkPassed, skillCheck, type CheckDef } from '../../game/checks';
import { RESUME, lessonDone, playLesson } from '../../game/lessons';
import { getArt, owlCanvas } from '../../game/portraits';
import { QUESTS, completeQuest, isDone, questState, setStep, startQuest } from '../../game/quests';
import type { WorldScene } from '../../game/scenes/WorldScene';
import { G, autosave, changed, flag, giveGlimmer, giveInspiration, giveItem, hero, learner, raiseStat, recordRiddle, setFlag, toast } from '../../game/state';
import { NAMES, ask, endTalk, say } from '../../game/talk';
import { shop } from '../../game/ui/panels';
import { showReport } from '../../game/ui/report';
import { fmt } from './numbers';
import { addRiddle, fixRiddle, spotRiddle, subRiddle } from './riddles';

const W = (): WorldScene => ref.game!.scene.getScene('world') as WorldScene;
const MAIN = 'ch2-main';

Object.assign(NAMES, {
  ch2harbor: 'Harbormaster Marisol', ch2keeper: 'Keeper Tobiah', ch2carp: 'Pell', ch2clerk: 'Wim', ch2nettie: 'Nettie',
  ch2sealer: 'Seal-Keeper', ch2kraken: 'Ledger Kraken',
});
definePower('Ledger Sight', 'Read a number written in words to see a veiled foe’s true number.');

Object.assign(QUESTS, {
  [MAIN]: {
    id: MAIN, kind: 'main', title: 'The Dark Lighthouse', giver: 'Harbormaster Marisol',
    steps: [
      'Help Harbormaster Marisol with her ledger, outside the Counting House.',
      'Visit Keeper Tobiah at the dark lighthouse on the west point.',
      'Head east to the Long Wharf and open the crane’s rune gate.',
      'Pass the trial at the Customs House, at the end of the wharf.',
      'Bring the boarding seal to Pell at the Gilded Gull.',
      'Board the Gilded Gull and face the Ledger Kraken.',
      'Take the Brightwater Lumen from the hold.',
      'Carry the Lumen to the lighthouse.',
    ],
  },
  'ch2-books': { id: 'ch2-books', kind: 'side', title: 'Balance the Books', giver: 'Wim', steps: ['Find and fix the three mistakes in Wim’s ledger.'], reward: { glimmer: 30, xp: 25, items: { lens: 1 } } },
  'ch2-safe': { id: 'ch2-safe', kind: 'side', title: 'The Harbormaster’s Safe', giver: 'Echo', steps: ['Open the strongbox by the Counting House (Logic check).'], reward: { xp: 15 } },
  'ch2-names': { id: 'ch2-names', kind: 'side', title: 'Old Ship Names', giver: 'Echo', steps: ['Read the Roman numerals on the old boat at the north pier (Lore check).'], reward: { xp: 15 } },
});

/** Where the main quest stands, worked out from what's been done. */
function mainStep(): number {
  if (flag('ch2:lumen')) return 7;
  if (flag('ch2:boss')) return 6;
  if (lessonDone('ch2-hold')) return 5;
  if (flag('ch2:trial')) return 4;
  if (lessonDone('ch2-crane')) return 3;
  if (lessonDone('ch2-ledger')) return lessonDone('ch2-fog') ? 2 : 1;
  return 0;
}
const advance = (): void => setStep(MAIN, mainStep());
const practice = (skill: SkillId): Riddle => ({ ...practiceFor(skill, learner().skills[skill].tier, G.rng), title: 'Focus' });
const riddleOpts = () => ({
  lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel: 'Answer',
  freeHints: hero().talents.includes('patience') ? 3 : 2,
});

/** Portraits for the speakers who aren't walkers: crops of their battle art. */
function ensurePortraits(): void {
  const art = getArt();
  const crop = (key: string, sx: number, sy: number, s: number): HTMLCanvasElement | undefined => {
    const src = art.canvases[key];
    if (!src) return undefined;
    const c = document.createElement('canvas'); c.width = c.height = 96;
    c.getContext('2d')!.drawImage(src, sx, sy, s, s, 0, 0, 96, 96);
    return c;
  };
  for (const [id, key, x, y, s] of [['ch2kraken', 'ch2-krakenB', 55, 5, 260], ['ch2sealer', 'ch2-sealerB', 84, 10, 120]] as const)
    if (!art.portraits[id]) { const c = crop(key, x, y, s); if (c) art.portraits[id] = c; }
}

/* ---------------- opening ---------------- */
async function opening(): Promise<void> {
  ensurePortraits();
  await say('echo', 'Hoo… smell that? Salt and fog. Welcome to *Brightwater Docks*, {name}!');
  await say('ch2harbor', 'Ahoy! You must be {name}, the hero who mended Emberfall’s Lumen. I’m Marisol, the harbormaster.');
  await say('ch2harbor', 'Our Lumen crystal lit the lighthouse, until the *Ledger Kraken* rose from the deep and stole it.');
  await say('ch2harbor', 'Now the fog rolls in, the ships can’t find the harbor, and the Kraken’s ink has smudged every number in my ledgers!');
  await say('echo', 'Big numbers everywhere: thousands, even a million! Let’s get every digit in its place.');
  await say('ch2harbor', 'Find me outside the *Counting House*, up the beach. I need a sharp pen.');
  endTalk();
  setFlag('ch2:met');
  startQuest(MAIN);
  autosave('opening');
}

/* ---------------- lessons ---------------- */
async function harborLesson(): Promise<void> {
  await playLesson('ch2-ledger');
  if (!hero().powers.includes('Ledger Sight')) hero().powers.push('Ledger Sight');
  toast('Ability learned: Ledger Sight', 'teal'); sfx('lvl');
  advance();
  await say('ch2harbor', lessonDone('ch2-fog') ? 'Now the Long Wharf, east along the quay. Mind the fog!' : 'Now go see Keeper Tobiah at the lighthouse, on the west point. The fog is his to read.');
  await say('ch2harbor', 'Oh, and my old strongbox by the door? I forgot its code. It’s written in places, like a riddle. Give it a try, if you like.');
  endTalk();
}
async function keeperLesson(): Promise<void> {
  await playLesson('ch2-fog');
  advance();
  await say('ch2keeper', lessonDone('ch2-ledger') ? 'The Long Wharf is east along the quay. My lantern’s with you, {name}.' : 'Marisol needs a sharp pen up at the Counting House. Help her, then on to the wharf!');
  endTalk();
}
async function craneLesson(): Promise<void> {
  if (lessonDone('ch2-crane')) return;
  await playLesson('ch2-crane');
  sfx('open'); W().refresh(); advance();
  await say('echo', 'The gate is open! Foes ahead. Walk into one to battle. The *Customs House* is at the far end of the wharf.');
  endTalk();
}
async function pellLesson(): Promise<void> {
  await playLesson('ch2-hold');
  advance();
  await say('ch2carp', 'The gangway’s right here. Down you go, and I’ll be right behind you with my hammer!');
  endTalk();
}
RESUME['ch2-ledger'] = harborLesson;
RESUME['ch2-fog'] = keeperLesson;
RESUME['ch2-crane'] = craneLesson;
RESUME['ch2-hold'] = pellLesson;

/* ---------------- people ---------------- */
const TALK: Record<string, () => Promise<void>> = {
  async ch2harbor() {
    if (!lessonDone('ch2-ledger')) { await harborLesson(); return; }
    if (flag('ch2:restored')) { await say('ch2harbor', 'Ships in the harbor, numbers in the ledger, and light on the water. Thank you, {name}!'); return; }
    if (!lessonDone('ch2-fog')) await say('ch2harbor', 'Keeper Tobiah is by the lighthouse, on the west point. He reads the fog.');
    else if (!flag('ch2:trial')) await say('ch2harbor', 'The Customs House is at the far end of the Long Wharf. Pass its trial, and they’ll let you board the Gilded Gull.');
    else await say('ch2harbor', 'Pell is at the Gilded Gull’s gangway. Be brave down there, {name}.');
  },
  async ch2keeper() {
    if (!lessonDone('ch2-fog')) { await keeperLesson(); return; }
    if (flag('ch2:lumen') && !flag('ch2:restored')) { await finale(); return; }
    await say('ch2keeper', flag('ch2:restored') ? 'Listen to her hum! Best light on the whole coast.' : 'Without the Lumen my lamp room is cold. Bring it back, and I’ll have this beam turning by nightfall.');
  },
  async ch2carp() {
    if (flag('ch2:restored')) { await say('ch2carp', 'Patched, plank for plank. Not one nail off. Thanks to you!'); return; }
    if (!flag('ch2:trial')) {
      await say('ch2carp', 'I’m Pell, ship’s carpenter. The Gilded Gull’s hold is leaking, and something BIG is thrashing around down there.');
      await say('ch2carp', 'Customs won’t let anyone aboard without their seal. Their trial is at the Customs House, at the end of the Long Wharf.');
      return;
    }
    if (!lessonDone('ch2-hold')) { await say('ch2carp', 'You got the customs seal! Before we board, help me count my supplies. I can’t patch a hull with a wrong count.'); endTalk(); await pellLesson(); return; }
    await say('ch2carp', 'Down the gangway! Count carefully, and check with an estimate.');
  },
  async ch2clerk() {
    if (isDone('ch2-books')) { await say('ch2clerk', 'My books balance! Marisol even smiled. Thank you, {name}!'); return; }
    if (!lessonDone('ch2-crane')) { await say('ch2clerk', 'I’m Wim, Marisol’s clerk. My ledger is full of mistakes… I need someone who knows column adding. The crane on the wharf will teach you!'); return; }
    const c = await ask('ch2clerk', 'Three sums in my ledger are wrong, and I can’t find why. Will you check my work?', ['Sure, I’ll help!', 'Maybe later']);
    endTalk();
    if (c === 0) await balanceBooks();
  },
  async ch2nettie() {
    const c = await ask('ch2nettie', flag('ch2:restored') ? 'Light on the water and fish in the nets! What can I get you?' : 'Nets, snacks and handy things for heroes. What’ll it be?', ['Browse the stall', 'Bye!']);
    endTalk();
    if (c === 0) await shop('Nettie’s Stall', 'Honey Buns from Emberfall, Lenses of Clues and Phoenix Feathers.', [{ kind: 'item', id: 'bun' }, { kind: 'item', id: 'lens' }, { kind: 'item', id: 'feather' }], false);
  },
};

/** Balance the Books: spot each mistake (multiple choice), then fix the sum. Error analysis with the mistake tags. */
async function balanceBooks(): Promise<void> {
  if (!questState('ch2-books')) startQuest('ch2-books');
  const books: { ns: number[]; op: '+' | '−'; wrong: number; right: 0 | 1 | 2; base: Riddle; line: string }[] = [
    { ns: [3456, 2789], op: '+', wrong: 5135, right: 0, base: addRiddle([3456, 2789]), line: 'Crates of salt: 3,456 and 2,789.' },
    { ns: [5203, 1468], op: '−', wrong: 4265, right: 1, base: subRiddle(5203, 1468), line: 'Fish sold: 5,203 caught, 1,468 sold.' },
    { ns: [4250, 385], op: '+', wrong: 8100, right: 2, base: addRiddle([4250, 385]), line: 'Rope: 4,250 feet and 385 more.' },
  ];
  for (const b of books) {
    await say('ch2clerk', b.line + ' I wrote ' + fmt(b.wrong) + '. What went wrong?');
    endTalk();
    for (const q of [spotRiddle(b.ns, b.op, b.wrong, b.right), fixRiddle(b.base, b.ns, b.op, b.wrong)]) {
      const r = await askRiddle(q, { ...riddleOpts(), offerHint: takeHintOffer(learner(), q.skill) });
      recordRiddle(q, r, 'npc:ch2clerk', true);
    }
  }
  await say('ch2clerk', 'Every column balances now! You found a missed carry, a flipped subtraction and a number lined up wrong. Here, take this.');
  completeQuest('ch2-books');
}

/* ---------------- dice checks ---------------- */
const CHECKS: Record<string, CheckDef> = {
  safe: {
    id: 'ch2safe', stat: 'Logic', dc: DC.medium, title: 'The Harbormaster’s Safe', focus: () => practice('placeValue'),
    attempt: 'The dial says: “4 hundred-thousands, 0 ten-thousands, 7 thousands, 2 hundreds, 0 tens, 5 ones.” Line up the digits and spin. Number puzzles are Logic checks.',
  },
  names: {
    id: 'ch2names', stat: 'Lore', dc: DC.medium, title: 'Old Ship Names', focus: () => practice('roundWhole'),
    attempt: 'The old boat’s hull number is LXXIV, in Roman numerals: L is 50, X is 10, V is 5 and I is 1, and an I before a V takes one away. Recalling old writing is a Lore check.',
  },
};
async function check(def: CheckDef) {
  if (!flag('ch2:diceTip')) { setFlag('ch2:diceTip'); await say('echo', 'A dice check! Roll the d20 and add your stat bonus. *Focus* with a riddle first for a better chance.'); endTalk(); }
  return skillCheck(def);
}
const lockedLine = (): Promise<void> => say('echo', 'Let’s catch our breath. Win another battle, then we can try that again.');

/* ---------------- places and things ---------------- */
const INTERACT: Record<string, () => Promise<void>> = {
  async ch2counting() { await say(null, 'The Counting House. Ledgers are stacked to the ceiling, every number smudged with purple ink.'); },
  async ch2stall() { await TALK.ch2nettie!(); },
  async ch2ship() { await say(null, 'The Gilded Gull. Water drips from her hull, and something knocks inside it. Thump. Thump.'); },
  async ch2sign() { await say(null, '← Brightwater Docks · The Long Wharf · Customs House →'); },
  async ch2customsSign() { await say(null, 'CUSTOMS HOUSE · Every cargo counted. Every seal checked.'); },
  async ch2lighthouse() {
    if (flag('ch2:restored')) { await say(null, 'The Brightwater Lumen turns in the lamp room. Its beam sweeps across the bay.'); return; }
    if (flag('ch2:lumen')) { await finale(); return; }
    await say(null, 'The lighthouse is dark. Its lamp room stands empty.');
  },
  async ch2craneGate() { await craneLesson(); },
  async ch2safe() {
    if (checkPassed('ch2safe')) { await say(null, 'The strongbox is open and empty.'); return; }
    if (!questState('ch2-safe')) startQuest('ch2-safe');
    if (checkLocked('ch2safe')) { await lockedLine(); return; }
    await say(null, 'An iron strongbox with a number dial. A note is pinned to it: *4 hundred-thousands, 0 ten-thousands, 7 thousands, 2 hundreds, 0 tens, 5 ones*.');
    endTalk();
    const r = await check(CHECKS.safe!);
    if (r === 'pass') {
      sfx('open'); giveGlimmer(40); if (checkCrit('ch2safe')) giveItem('lens');
      await say(null, '4… 0… 7… 2… 0… 5. Click! 407,205 was the code. Glimmer spills out!');
      await say('echo', 'Every place got its digit, even the zeros. That’s how numbers stay true!');
      completeQuest('ch2-safe');
    } else if (r === 'fail') await say(null, 'The dial spins back to zero. Not this time.');
    else if (r === 'locked') await lockedLine();
  },
  async ch2oldboat() {
    if (checkPassed('ch2names')) { await say(null, 'LXXIV: the Seventy-Fourth. Her name is the oldest on the wharf.'); return; }
    if (!questState('ch2-names')) startQuest('ch2-names');
    if (checkLocked('ch2names')) { await lockedLine(); return; }
    await say(null, 'An old rowboat, tied up for years. Faded letters on her hull read *LXXIV*.');
    endTalk();
    const r = await check(CHECKS.names!);
    if (r === 'pass') {
      sfx('open'); giveInspiration(1, 'an old story');
      if (checkCrit('ch2names')) giveGlimmer(15);
      await say('echo', 'L is 50, XX is 20, and IV is one less than 5: 74! She’s the *Seventy-Fourth*, the first boat ever counted at Brightwater.');
      await say(null, 'Under the seat, wrapped in oilcloth: a pouch of old coins.');
      giveGlimmer(20);
      completeQuest('ch2-names');
    } else if (r === 'fail') await say(null, 'The letters are too faded to make out. Maybe later.');
    else if (r === 'locked') await lockedLine();
  },
  async ch2chest1() { await chest('ch2:chest1', () => { giveItem('lens', 2); giveGlimmer(15); }, 'You found *2 Lenses of Clues* and some Glimmer!'); },
  async ch2chest2() { await chest('ch2:chest2', () => { giveItem('feather'); giveGlimmer(25); }, 'A *Phoenix Feather* and a pile of Glimmer!'); },
  async ch2customs() {
    if (flag('ch2:trial')) { await say(null, 'The Customs House. Your boarding seal is stamped in bright red wax.'); return; }
    await say('echo', 'The Customs House! Its *Seal-Keeper* tests travelers before they may board a ship. Three seals: one for each skill we’ve learned.');
    const c = await ask('echo', 'Ready to face the trial?', ['Face the trial', 'Not yet']);
    endTalk();
    if (c === 0) await battle('ch2sealer', 'ch2customs');
  },
  async ch2lumen() {
    if (!flag('ch2:boss') || flag('ch2:lumen')) return;
    setFlag('ch2:lumen'); sfx('lvl'); W().refresh(); advance();
    await say(null, 'You lift the *Brightwater Lumen*. It glows like sunlight on the sea.');
    await say('echo', 'It’s warm! Let’s carry it to the lighthouse, {name}. Up the ladder and west along the quay!');
  },
};
async function chest(f: string, give: () => void, text: string): Promise<void> {
  if (flag(f)) { await say(null, 'The chest is empty.'); return; }
  setFlag(f); sfx('open'); give();
  await say(null, text);
}

/* ---------------- moving around ---------------- */
async function canLeave(to: string): Promise<boolean> {
  if (to === 'ch2-wharf' && !(lessonDone('ch2-ledger') && lessonDone('ch2-fog'))) {
    await say('echo', `Hoo, wait! ${lessonDone('ch2-ledger') ? 'Keeper Tobiah by the lighthouse can teach us to read the fog first.' : lessonDone('ch2-fog') ? 'Marisol still needs help with her ledger, by the Counting House.' : 'Marisol needs help with her ledger, and Keeper Tobiah can teach us to read the fog. Let’s visit them first.'}`);
    endTalk(); return false;
  }
  if (to === 'ch2-hold' && !lessonDone('ch2-hold')) {
    await say('echo', flag('ch2:trial') ? 'Let’s talk to Pell first. She knows the hold.' : 'We can’t board without the customs seal. The Customs House is at the end of the Long Wharf.');
    endTalk(); return false;
  }
  return true;
}

async function onEnter(map: string): Promise<void> {
  ensurePortraits();
  if ((map === 'ch2-docks' || map === 'ch2-wharf') && !flag('ch2:restored'))
    W().add.rectangle(0, 0, 1280, 720, 0xdce8f2, map === 'ch2-wharf' ? 0.24 : 0.16).setOrigin(0).setScrollFactor(0).setDepth(8998);
  if (map === 'ch2-wharf' && !flag('ch2:wharf')) {
    setFlag('ch2:wharf');
    G.mode = 'script';
    await say('echo', 'The Long Wharf! See the crane? A *rune gate* blocks the boardwalk under it. Gates like that are lessons. Walk up to it.');
    endTalk();
    G.mode = 'explore';
  }
  if (map === 'ch2-hold' && !flag('ch2:hold')) {
    setFlag('ch2:hold');
    G.mode = 'script';
    await say('echo', 'It’s dark down here… and wet. I hear squeaking: *Bilge Rats*! And something much bigger, up at the bow.');
    endTalk();
    G.mode = 'explore';
  }
  autosave('map');
}

function onStep(map: string, x: number, y: number): Promise<void> | void {
  if (map === 'ch2-hold' && !flag('ch2:boss') && y <= 7 && x >= 9 && x <= 13) return W().run(bossScene);
}

async function bossScene(): Promise<void> {
  ensurePortraits();
  await say('ch2kraken', 'GLUB-GLUB! MY LUMEN. MY LEDGER. MY NUMBERS. I COUNT THEM HOWEVER I LIKE!');
  await say('echo', 'The Ledger Kraken! Its tentacles carry subtractions with lots of zeros. Regroup carefully, {name}!');
  endTalk();
  await battle('ch2kraken', 'ch2hold');
}

/* ---------------- battle hooks ---------------- */
const once = (f: string): boolean => { if (flag(f)) return false; setFlag(f); return true; };
BATTLE_INTRO.ch2crab = async foe => {
  if (!once('ch2:tutCrab')) return;
  await say('echo', `A *Tally Crab*! Its health is the number on its shell: ${fmt((foe.s as { hp: number }).hp)}.`);
  await say('echo', 'Choose *Shell Read* and pick the card that’s worth exactly that much. An exact hit is a *Perfect Strike*!');
  endTalk();
};
BATTLE_INTRO.ch2wisp = async () => {
  if (!once('ch2:tutWisp')) return;
  await say('echo', 'A *Fogwisp*! It only takes shape when you round. Use *Lantern Beam* and pick the fog number that rounds to exactly its number.');
  endTalk();
};
BATTLE_INTRO.ch2wispV = async () => {
  if (!once('ch2:tutVeil')) return;
  await say('echo', 'This one is *veiled*: its number is written in words. Use *Ledger Sight* first, like Marisol taught you!');
  endTalk();
};
BATTLE_INTRO.ch2brute = async () => {
  if (!once('ch2:tutBrute')) return;
  await say('echo', 'A *Barnacle Brute*! Its armor is two numbers. Add them: every column you get right knocks off a plate. All at once is a Perfect Strike!');
  endTalk();
};
BATTLE_INTRO.ch2rat = async () => {
  if (!once('ch2:tutRat')) return;
  await say('echo', '*Bilge Rats*, a whole swarm! Subtract to count how many are left. Regroup across the zeros, and don’t flip any digits.');
  endTalk();
};
BATTLE_INTRO.ch2sealer = async () => {
  ensurePortraits();
  await say('ch2sealer', 'STAMP! TRAVELER, THREE SEALS GUARD THE BOARDING PASS. BREAK THEM, AND YOU MAY BOARD.');
  await say('echo', 'Names, fog and balance: one seal for each thing we learned. There’s no clock. But every miss gives the Seal-Keeper a turn.');
  endTalk();
};
AFTER.ch2crab = async () => {
  if (!once('ch2:tutAfter')) return;
  await say('echo', 'Nice! Riddles right on the first try earn the most XP. And Perfect Strikes drop *Shard Dust*: two of them earn Inspiration ✦.');
  endTalk();
};
AFTER.ch2sealer = async () => {
  setFlag('ch2:trial'); raiseStat('Logic', 'Customs House trial passed'); advance();
  W().refresh();
  await new Promise(r => setTimeout(r, 400));
  await say('ch2sealer', 'STAMP! STAMP! YOUR BOARDING SEAL, TRAVELER. THE GILDED GULL AWAITS.');
  await say('echo', 'Logic went up! Let’s take the seal back to Pell at the Gilded Gull. She’s by the gangway in town.');
  endTalk();
};
AFTER.ch2kraken = async () => {
  setFlag('ch2:boss'); raiseStat('Logic', 'Ledger Kraken defeated'); advance();
  W().refresh();
  await new Promise(r => setTimeout(r, 400));
  await say('ch2kraken', 'Glub… my numbers… all of them TRUE now? How… how tidy.');
  await say(null, 'The Kraken slips back through the hole in the hull, into the deep. Something glows where it was.');
  await say('echo', 'The *Brightwater Lumen*! Walk up and take it, {name}.');
  endTalk();
};

/* ---------------- ending ---------------- */
async function finale(): Promise<void> {
  G.mode = 'script';
  setFlag('ch2:restored');
  await W().goMap('ch2-docks', 4, 14, 'up');
  const w = W();
  w.moveNpc('ch2harbor', 6, 13, 'left'); w.moveNpc('ch2carp', 5, 15, 'up'); w.moveNpc('ch2clerk', 3, 15, 'up');
  w.refresh();
  sfx('lvl');
  await say(null, 'Keeper Tobiah sets the Lumen in the lamp room. A golden beam sweeps across the bay, and the fog melts away.');
  await say('ch2keeper', 'She’s lit! Look at that beam cut through the fog!');
  await say('ch2harbor', 'Ships are already turning for the harbor. {name}, you counted every crate, rounded every fog number and out-figured a Kraken!');
  await say('ch2carp', 'And the Gull is patched, plank for plank. Not one nail off.');
  await say('echo', 'Numbers can be big, but every digit has its place. Hoo! That’s what we learned here.');
  endTalk();
  completeQuest(MAIN);
  giveGlimmer(60);
  autosave('chapter');
  await new Promise(r => setTimeout(r, 400));
  await showReport(CH2);
}

/* ---------------- the chapter module ---------------- */
export const CH2: ChapterModule = {
  id: 'ch2', grade: 4, road: 'math', n: 2, title: 'The Counting House', region: 'Brightwater Docks',
  maps: ['ch2-docks', 'ch2-wharf', 'ch2-hold'],
  start: { map: 'ch2-docks', x: 27, y: 11, dir: 'left' },
  way: 'take the south fork just before Glimmerdeep Cave, in Whisperwood',
  mainQuest: MAIN,
  talk: TALK,
  async interact(id) { await INTERACT[id]?.(); endTalk(); autosave('interact'); },
  canLeave, onEnter, onStep, opening,
  npcMark(id) {
    if (id === 'ch2harbor') return !lessonDone('ch2-ledger');
    if (id === 'ch2keeper') return !lessonDone('ch2-fog') || (flag('ch2:lumen') && !flag('ch2:restored'));
    if (id === 'ch2carp') return flag('ch2:trial') && !lessonDone('ch2-hold');
    if (id === 'ch2clerk') return lessonDone('ch2-crane') && !questState('ch2-books');
    return false;
  },
  backdrop: map => MAPS[map]?.battle ?? 'ch2wharf',
  lessonSpots: {
    'ch2-ledger': { map: 'ch2-docks', x: 12, y: 6, dir: 'up' },
    'ch2-fog': { map: 'ch2-docks', x: 4, y: 14, dir: 'up' },
    'ch2-crane': { map: 'ch2-wharf', x: 8, y: 8, dir: 'right' },
    'ch2-hold': { map: 'ch2-docks', x: 16, y: 12, dir: 'left' },
  },
  minimap: [
    { id: 'ch2-docks', x: 20, y: 50, seen: () => true },
    { id: 'ch2-wharf', x: 360, y: 60, seen: () => flag('ch2:wharf') },
    { id: 'ch2-hold', x: 840, y: 70, seen: () => flag('ch2:hold') },
  ],
  complete: () => isDone(MAIN),
  report: { skills: ['placeValue', 'roundWhole', 'addMulti', 'subMulti'], heading: 'The lighthouse shines again' },
  doneFlags: {
    'ch2:met': true, 'ch2:started': true, 'ch2:wharf': true, 'ch2:hold': true, 'ch2:trial': true, 'ch2:boss': true, 'ch2:lumen': true, 'ch2:restored': true,
    'lesson:ch2-ledger': true, 'lesson:ch2-fog': true, 'lesson:ch2-crane': true, 'lesson:ch2-hold': true,
  },
  demo() {
    // A hero who finished Whisperwood: level 5, True Sight and Twin Strike, a little Glimmer.
    const h = hero(), w = G.save.world;
    Object.assign(w.flags, { met: true, wren: true, forest: true, cave: true, trial: true, boss: true, heart: true, restored: true, keysTip: true, diceTip: true,
      'lesson:true-names': true, 'lesson:rune-combo': true, 'lesson:twin-strike': true, 'lesson:one-whole': true });
    w.quests.lumen = { status: 'done', step: QUESTS.lumen!.steps.length };
    for (const p of ['True Sight', 'Twin Strike']) if (!h.powers.includes(p)) h.powers.push(p);
    h.level = 5; h.xp = 380; h.stats.Logic = 3; h.stats.Grit = 2;
    h.items.bun = 3; h.items.lens = 2; h.items.feather = 1; h.glimmer = 80;
    w.map = 'ch2-docks'; w.x = 27; w.y = 11; w.dir = 'left';
  },
};
registerChapter(CH2);
