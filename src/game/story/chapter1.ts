/**
 * Chapter 1 · Whisperwood: The First Shard. Story scripts for people, places,
 * secrets (dice checks), shops, bounties, battles and the ending.
 */
import { F } from '../../learning/fraction';
import { addLikeRiddle } from '../../learning/riddles';
import { takeHintOffer } from '../../learning/learner';
import { askRiddle } from '../../ui/riddle';
import { AFTER, BATTLE_INTRO, battle } from '../battle/battle';
import '../battle/fractions';
import { RESUME, lessonDone, playLesson } from '../lessons';
import { checkLocked, checkCrit, checkPassed, skillCheck, type CheckDef } from '../checks';
import { CHECKS } from '../../content/chapter1';
import { equip } from '../../hero/hero';
import { LESSON_SPOTS, MAPS } from '../../content/maps';
import { registerChapter, type ChapterModule } from '../chapters';
import { sfx } from '../audio';
import { owlCanvas } from '../portraits';
import { BOUNTIES, QUESTS, bountyProgress, completeQuest, isActive, isDone, questState, setStep, startQuest } from '../quests';
import { G, autosave, changed, flag, giveGlimmer, giveInspiration, giveItem, hero, learner, raiseStat, recordRiddle, setFlag, toast, world } from '../state';
import { ask, endTalk, say } from '../talk';
import { menu } from '../ui/menu';
import { shop } from '../ui/panels';
import { shardPuzzle } from '../ui/shardPuzzle';
import { showReport } from '../ui/report';
import type { WorldScene } from '../scenes/WorldScene';
import { $ } from '../../ui/markup';

let W: () => WorldScene;
export function bindWorld(get: () => WorldScene): void { W = get; }

const lessonOpts = (goLabel: string) => ({
  lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel,
  freeHints: hero().talents.includes('patience') ? 3 : 2,
});

/* ---------------- opening ---------------- */
export async function opening(): Promise<void> {
  G.mode = 'script';
  await say('hollis', 'Ah, {name}, you came. Look at the Lumen Crystal…');
  await say('hollis', 'Last night it cracked. Its shards flew into Whisperwood and came alive as *Shardlings*.');
  await say('hollis', 'Without the Lumen, Emberfall’s lights will fade. Someone must gather the pieces and make it whole again. *Exactly* whole.');
  await say('echo', 'Hoo! Pieces of a whole? That’s fractions. My favorite.');
  await say('hollis', 'Echo will go with you. Owls see what others miss. But first, visit *Wren at the bakery* to the northwest. She knows a trick you’ll need.');
  endTalk();
  setFlag('met');
  startQuest('lumen');
  setStep('lumen', 1);
  G.mode = 'explore';
  autosave('opening');
}

/* ---------------- people ---------------- */
const TALK: Record<string, () => Promise<void>> = {
  async hollis() {
    if (flag('restored')) { await say('hollis', 'The square has never been brighter. The next Lumen lies beyond Brightwater Docks, when you’re ready.'); return; }
    if (!flag('wren')) await say('hollis', 'Wren’s bakery is northwest of the square, by the sign.');
    else await say('hollis', 'Whisperwood lies east, past the pond. Be brave, {name}. And listen to Echo.');
    if (!flag('boardTip')) { setFlag('boardTip'); await say('hollis', 'Oh, and the *bounty board* here in the square pays Glimmer for good deeds. Take a look.'); }
  },
  async wren() {
    if (!flag('wren')) { await wrenLesson(); return; }
    if (isActive('glowcaps') && hero().items.glowcap >= 3) {
      await say('wren', 'Three Glowcaps! My Moon Buns will glow tonight. Here, for your trouble.');
      hero().items.glowcap -= 3;
      completeQuest('glowcaps');
      return;
    }
    const c = await ask('wren', flag('restored') ? 'The ovens are warm again! What can I get you?' : 'Need anything for the road?', ['Buy Honey Buns', isActive('glowcaps') ? `About the Glowcaps (${hero().items.glowcap}/3)` : 'Just saying hi', 'Bye!']);
    endTalk();
    if (c === 0) await shop('Wren’s Bakery', 'Fresh Honey Buns: 15 HP each. Eat them in battle or from your Hero sheet.', [{ kind: 'item', id: 'bun' }, { kind: 'gear', id: 'hat-flowers' }], false);
    else if (c === 1 && isActive('glowcaps')) await say('wren', 'Glowcaps grow in the clearings of Whisperwood. Careful, though: *Sneezecaps* look just like them. Take a good look before you pick!');
    else if (c === 1) await say('wren', 'Off you go! Bring our Lumen home. And save me a sparkle.');
  },
  async tamsin() {
    if (isDone('pie')) { await say('tamsin', flag('restored') ? 'It’s glowing again! I can read all night!' : 'The crystal used to glow all night. Now my room’s too dark to read.'); return; }
    await say('tamsin', 'Hi! The crystal used to glow all night. Now my room’s too dark to read.');
    const c = await ask('tamsin', 'Want to hear my pie riddle? I’ll give you something shiny if you get it.', ['Sure!', 'Maybe later']);
    if (c !== 0) { await say('tamsin', 'Okay! I’ll be here.'); return; }
    startQuest('pie');
    await say('tamsin', 'I ate [2/8] of a blueberry pie. My brother ate [3/8]. How much pie did we eat together?');
    endTalk();
    const q = { ...addLikeRiddle(F(2, 8), F(3, 8)), title: 'Tamsin’s pie riddle', prompt: 'Tamsin ate [2/8] and her brother ate [3/8]. How much pie did they eat?' };
    const r = await askRiddle(q, { ...lessonOpts('Answer'), offerHint: takeHintOffer(learner(), 'addLike') });
    recordRiddle(q, r, 'npc:tamsin', true);
    completeQuest('pie'); // Credit the reward before the optional celebration can be cancelled.
    await say('tamsin', 'Yes! [5/8] of a pie. Here, I found this by the well.');
    await say('echo', 'A *Lens of Clues*! Use a Lens from battle Items for one Inspiration. My hints and worked examples are always free.');
  },
  async fennick() {
    if (!flag('fennick')) {
      setFlag('fennick');
      await say('fennick', 'Well met, traveler! Fennick, peddler of curiosities. See how a Shardling shimmers when it’s hit *exactly* right?');
      await say('fennick', 'That’s a Perfect Strike, and it leaves *Shard Dust*. Bring me 2 and I’ll trade you a *Phoenix Feather*.');
      startQuest('dust');
      await say('echo', 'A Phoenix Feather lets you try again after a miss without losing your turn. Hoo, handy!');
      await say('fennick', 'And if you’ve Glimmer to spend, I’ve wares. The cave to the east is sealed, mind. The *Shrine of Thirds* holds the key.');
    }
    if (hero().items.dust >= 2 && !isDone('dust')) {
      hero().items.dust -= 2;
      await say('fennick', 'Two Shard Dust! A deal is a deal.');
      completeQuest('dust');
    }
    const opts = ['Browse your wares', flag('haggled') ? 'Thanks for the discount' : 'Haggle (Eloquence check)', 'Goodbye'];
    const c = await ask('fennick', 'What’ll it be?', opts);
    endTalk();
    if (c === 1 && !flag('haggled')) {
      const r = await check(CHECKS.haggle);
      if (r === 'pass') { setFlag('haggled'); await say('fennick', 'Ha! You’ve a silver tongue. A quarter off, for you, for good.'); }
      else if (r === 'fail') await say('fennick', 'Nice try, friend. Prices are prices. Come back when you’ve a better story.');
      else if (r === 'locked') await say('fennick', 'Again? Win a few battles and we’ll talk.');
      endTalk();
    }
    if (c === 0 || (c === 1 && flag('haggled'))) {
      await shop('Fennick’s Curiosities', 'Shiny things for brave travelers.', [
        { kind: 'item', id: 'lens' }, { kind: 'item', id: 'feather' }, { kind: 'item', id: 'bun' },
        { kind: 'gear', id: 'abacus' }, { kind: 'gear', id: 'quill' },
        { kind: 'gear', id: 'hat-cap' }, { kind: 'gear', id: 'hat-hood' }, { kind: 'gear', id: 'hat-wizard' },
        { kind: 'gear', id: 'outfit-robe' }, { kind: 'gear', id: 'outfit-coat' }, { kind: 'gear', id: 'outfit-vest' },
        { kind: 'gear', id: 'wand-star' }, { kind: 'gear', id: 'sword-wood' }, { kind: 'gear', id: 'slingshot' }, { kind: 'gear', id: 'lantern' }, { kind: 'gear', id: 'book' },
        { kind: 'gear', id: 'cape-tide' }, { kind: 'gear', id: 'cape-royal' }, { kind: 'gear', id: 'cape-sun' },
      ], flag('haggled'));
    }
  },
};

/** Lesson 1 (curriculum/grade4/ch1-whisperwood/01-true-names.md), then Wren's gifts. */
async function wrenLesson(): Promise<void> {
  await playLesson('true-names');
  if (!hero().powers.includes('True Sight')) hero().powers.push('True Sight');
  toast('Ability learned: True Sight', 'teal'); sfx('lvl');
  giveItem('bun', 3);
  await say('wren', 'Take these Honey Buns. Each one restores 15 HP. I sell more if you run out.');
  await say('wren', 'Oh! And if you see *Glowcaps* in Whisperwood, bring me three. I’ll make Moon Buns and pay you in Glimmer.');
  startQuest('glowcaps');
  setFlag('wren');
  setStep('lumen', 2);
}

/** Lesson 2: the Gate of Sums at the forest's edge. */
async function gateSums(): Promise<void> {
  if (lessonDone('rune-combo')) return;
  await playLesson('rune-combo');
  sfx('open'); W().refresh();
  setStep('lumen', 3);
  await say('echo', 'The gate is open! Shardlings live past here. Walk into one to battle, and use your *Rune Combo*.');
  if (!flag('keysTip')) { setFlag('keysTip'); await say('echo', 'Open your *Hero sheet* with C, your *Journal* with J, the *Map* with M, and my *Brain* view with B to see how the game adapts to you.'); }
  endTalk();
}

/** Lesson 3: right after the Shrine's trial, the Shrine teaches Twin Strike. */
async function shrineLesson(): Promise<void> {
  await playLesson('twin-strike');
  if (!hero().powers.includes('Twin Strike')) hero().powers.push('Twin Strike');
  toast('Ability learned: Twin Strike', 'teal'); sfx('lvl');
  setStep('lumen', 4);
  W().refresh();
  await say('echo', 'And listen: the cave seal broke! Glimmerdeep Cave is at the end of the path.');
  endTalk();
}

/** Lesson 4: the Gate of Wholes inside the cave, the checkpoint before the Gloomshard. */
async function gateWholes(): Promise<void> {
  if (lessonDone('one-whole')) return;
  await playLesson('one-whole');
  sfx('open'); W().refresh();
  await say('echo', 'The door is open. I can feel the Gloomshard up ahead. Your HP is full; let’s go!');
  endTalk();
}

RESUME['true-names'] = wrenLesson;
RESUME['rune-combo'] = gateSums;
RESUME['twin-strike'] = shrineLesson;
RESUME['one-whole'] = gateWholes;

/* ---------------- dice checks with story around them ---------------- */
async function check(def: CheckDef) {
  if (!flag('diceTip')) {
    setFlag('diceTip');
    await say('echo', 'Hoo, a challenge! Out here, luck matters too. You’ll roll a *d20* and add your stat bonus. Meet the number, and you succeed.');
    await say('echo', 'But learning tilts the odds! *Focus* by solving a riddle first, or spend *Inspiration* ✦, to roll two dice and keep the higher.');
    endTalk();
  }
  return skillCheck(def);
}
const lockedLine = (): Promise<void> => say('echo', 'Let’s catch our breath. Win another battle, then we can try that again.');

/* ---------------- places and things ---------------- */
const INTERACT: Record<string, (x: number, y: number) => Promise<void>> = {
  async bakerySign() { await say(null, 'Wren’s Bakery · Honey Buns, fresh daily.'); },
  async forestSign() { await say(null, '← Emberfall · Whisperwood · Shrine of Thirds →'); },
  async docksSign() { await say(null, '↓ Brightwater Docks · Glimmerdeep Cave →'); },
  async well() { await say(null, 'The well is deep. You hear water far below.'); },
  async bakery() { await say(null, 'The bakery smells like honey and cinnamon. Wren is out front.'); },
  async house() { await say(null, 'The door is shut. Everyone is out in the square today.'); },
  async elderhouse() { await say(null, 'Elder Hollis’s house. Star charts cover the windows.'); },
  async lumen() { await say(null, flag('restored') ? 'The Lumen Crystal glows, whole again.' : 'The Lumen Crystal. Cracked, cold and dim.'); },
  async board() { await bountyBoard(); },
  async chest1() {
    if (flag('chest1')) { await say(null, 'The chest is empty.'); return; }
    setFlag('chest1'); sfx('open'); giveItem('lens', 2); giveGlimmer(10);
    await say(null, 'You found *2 Lenses of Clues* and some Glimmer!');
    await say('echo', 'Use a Lens from battle Items for one Inspiration. My hints and worked examples are always free. Loot that helps you learn!');
  },
  async shrine() {
    if (lessonDone('twin-strike')) { await say(null, 'The Shrine of Thirds hums softly. Its rune glows teal.'); return; }
    if (flag('trial')) { await shrineLesson(); return; }
    await say('echo', 'The Shrine of Thirds! It tests travelers before the cave will open. It’s a *practice trial*: three riddles, one for each skill you’ve learned.');
    const c = await ask('echo', 'Ready to face the trial?', ['Face the trial', 'Not yet']);
    endTalk();
    if (c === 0) await battle('warden', 'shrine');
  },
  async gateSums() { await gateSums(); },
  async gateWholes() { await gateWholes(); },
  async caveMouth() { if (!lessonDone('twin-strike')) { await say(null, 'A shimmering seal blocks the cave.'); await say('echo', 'The Shrine of Thirds holds the key. It’s back along the path.'); } },
  async bridge() {
    if (checkPassed('bridge')) return;
    if (!questState('bridge')) startQuest('bridge');
    if (checkLocked('bridge')) { await lockedLine(); return; }
    await say('echo', 'An old bridge, planks missing. There’s a glade on the other side, and something glints over there!');
    endTalk();
    const r = await check(CHECKS.bridge);
    if (r === 'pass') {
      sfx('open'); setStep('bridge', 1);
      await say(null, checkCrit('bridge') ? 'The planks click into place like they were waiting for you. Under one, a forgotten coin purse!' : 'The planks hold. The bridge creaks, but it’s whole.');
      if (checkCrit('bridge')) giveGlimmer(15);
    } else if (r === 'fail') await say(null, 'A plank snaps and splashes into the stream. Not this time.');
    else if (r === 'locked') await lockedLine();
  },
  async gladeChest() {
    if (flag('gladeChest')) { await say(null, 'The chest is empty.'); return; }
    setFlag('gladeChest'); sfx('open');
    hero().owned.push('pebble');
    if (!hero().gear.charm) equip(hero(), 'pebble');
    giveGlimmer(20);
    await say(null, 'Inside: a smooth *Lucky Pebble* (+1 to every dice check) and a pile of Glimmer!');
    await say('echo', `${hero().gear.charm === 'pebble' ? 'You’re wearing it now. ' : ''}Swap charms in your *Hero sheet* (C), under Gear. Charms help with dice checks, never with riddles. Those are all you!`);
    completeQuest('bridge');
  },
  async thicket() {
    if (checkLocked('thicket')) { await lockedLine(); return; }
    await say('echo', 'A thorny thicket. I spy a chest behind it! Pushing through will sting.');
    endTalk();
    const r = await check(CHECKS.thicket);
    if (r === 'pass') { sfx('ok'); await say(null, 'You shoulder through. The thorns give way!'); }
    else if (r === 'fail') { const h = hero(); h.hp = Math.max(1, h.hp - 5); changed(); sfx('hurt'); await say(null, 'Ouch! The thorns push you back. (−5 HP)'); }
    else if (r === 'locked') await lockedLine();
  },
  async nookChest() {
    if (flag('nookChest')) { await say(null, 'The chest is empty.'); return; }
    setFlag('nookChest'); sfx('open');
    hero().owned.push('boots');
    if (!hero().gear.boots) equip(hero(), 'boots');
    giveGlimmer(15);
    await say(null, 'You found *Explorer’s Boots* (+1 Grit and Insight checks, +5 max HP) and some Glimmer!');
  },
  async monolith() {
    if (checkPassed('monolith')) { await say(null, 'The standing stone tells of a child of Emberfall who mended the first Lumen, piece by piece.'); return; }
    if (!questState('monolith')) startQuest('monolith');
    if (checkLocked('monolith')) { await lockedLine(); return; }
    await say(null, 'An old standing stone, carved with worn runes and pictures of a crystal.');
    endTalk();
    const r = await check(CHECKS.monolith);
    if (r === 'pass') {
      await say('echo', 'You remember! “When the first Lumen broke, a child gathered every piece and made it whole. Where the child knelt, they hid a gift.”');
      sfx('open'); giveItem('feather'); giveInspiration(1, 'the legend inspires you');
      if (checkCrit('monolith')) giveGlimmer(10);
      completeQuest('monolith');
    } else if (r === 'fail') await say(null, 'The carvings blur together. Maybe it’ll come back to you later.');
    else if (r === 'locked') await lockedLine();
  },
  async heart() {
    if (!flag('boss')) { await say('echo', 'Gloomshard is guarding it!'); return; }
    if (flag('heart')) { await say(null, 'The Crystal Heart glows, whole.'); return; }
    await say('echo', 'Each shard is a piece of the Lumen. Choose shards that make *exactly one whole*. No more, no less!');
    endTalk();
    await shardPuzzle([F(1, 2), F(1, 3), F(1, 4), F(1, 6), F(1, 12), F(2, 3), F(5, 12)]);
    setFlag('heart'); sfx('lvl');
    setStep('lumen', 7);
    await say('echo', 'It’s whole! Let’s carry it home, {name}.');
    endTalk();
    await finale();
  },
  async runebox() {
    if (checkPassed('runebox')) { await say(null, 'The rune box is open and empty.'); return; }
    if (checkLocked('runebox')) { await lockedLine(); return; }
    await say(null, 'A stone box sealed with a turning rune lock. The symbols look like fraction bars!');
    endTalk();
    const r = await check(CHECKS.runebox);
    if (r === 'pass') { sfx('open'); giveGlimmer(40); giveInspiration(1); if (checkCrit('runebox')) giveItem('lens'); await say(null, 'Click, click, CLUNK. The lid slides open!'); }
    else if (r === 'fail') await say(null, 'The rings spin back to the start.');
    else if (r === 'locked') await lockedLine();
  },
};

async function pickGlowcap(id: string): Promise<void> {
  if (checkLocked(id)) { await say(null, 'You’re not sure about this one. Win a battle, then look again.'); return; }
  const r = await check({ ...CHECKS.glowcap, id });
  if (r === 'pass') { setFlag(`picked:${id}`); giveItem('glowcap'); if (!questState('glowcaps')) startQuest('glowcaps'); if (hero().items.glowcap >= 3 && isActive('glowcaps')) toast('Bring the Glowcaps to Wren!', 'teal'); }
  else if (r === 'fail') { sfx('bad'); await say(null, 'Achoo! It was a *Sneezecap*. You put it back, sneezing.'); }
}

/* ---------------- bounty board ---------------- */
async function bountyBoard(): Promise<void> {
  if (!flag('boardIntro')) { setFlag('boardIntro'); await say('echo', 'The bounty board! Take a bounty, meet the goal, then come back here to claim the reward.'); endTalk(); }
  for (;;) {
    const items = BOUNTIES.map(id => {
      const q = QUESTS[id]!, s = questState(id), p = bountyProgress(id);
      const ready = s?.status === 'active' && p.have >= p.need;
      return { label: `${q.title}`, sub: s?.status === 'done' ? 'claimed' : ready ? 'ready to claim!' : s ? `${p.have}/${p.need}` : q.steps[0], right: s?.status === 'done' ? '✓' : ready ? 'Claim' : s ? '' : 'Take', disabled: s?.status === 'done' || (!!s && !ready) };
    });
    items.push({ label: 'Done', sub: '', right: '', disabled: false });
    G.mode = 'menu';
    const i = await menu($('#cmd'), items, { cancel: true, title: 'Bounty board' });
    $('#cmd').hidden = true;
    G.mode = 'script';
    if (i < 0 || i === BOUNTIES.length) return;
    const id = BOUNTIES[i]!;
    if (!questState(id)) startQuest(id);
    else completeQuest(id);
    autosave('bounty');
  }
}

/* ---------------- moving around ---------------- */
async function canLeave(to: string): Promise<boolean> {
  if (to === 'forest' && !flag('wren')) { await say('echo', 'Hoo, wait! Elder Hollis said to visit Wren first. Her bakery is northwest of the square.'); endTalk(); return false; }
  if (to === 'cave' && !lessonDone('twin-strike')) { await say(null, 'A shimmering seal blocks the cave.'); await say('echo', 'The Shrine of Thirds holds the key. It’s back along the path.'); endTalk(); return false; }
  return true;
}

async function onEnter(map: string): Promise<void> {
  if (map === 'forest' && !flag('forest')) {
    setFlag('forest');
    G.mode = 'script';
    await say('echo', 'Whisperwood! Hoo, a *rune gate* blocks the path. Gates like that are lessons. Walk up to it.');
    await say('echo', 'Every lesson is also a *checkpoint*. If a battle ever goes badly, we come back to the last one and go over it again.');
    endTalk();
    G.mode = 'explore';
  }
  if (map === 'cave' && !flag('cave')) {
    setFlag('cave'); setStep('lumen', 5);
    G.mode = 'script';
    await say('echo', 'So dark… I can feel the big shard. Stay close, {name}. And look: another rune gate.');
    endTalk();
    G.mode = 'explore';
  }
  autosave('map');
}

async function onStep(map: string, x: number, y: number): Promise<void> {
  if (map === 'cave' && !flag('boss') && y <= 9) await W().run(bossScene);
  if (map === 'forest' && !flag('bridgeSeen') && x >= 36 && x <= 38 && y <= 5) {
    setFlag('bridgeSeen');
    await W().run(async () => { await say('echo', 'Look, a broken bridge to the east! Something glints in the glade beyond.'); endTalk(); startQuest('bridge'); });
  }
}

async function bossScene(): Promise<void> {
  await say('gloom', 'MINE. ALL THE PIECES ARE *MINE*.');
  await say('echo', 'That’s the biggest shard, {name}! Its pieces are cut every which way. *Twin Strike* time!');
  endTalk();
  await battle('boss', 'cave');
}

/* ---------------- battle hooks ---------------- */
type FracFoe = { hp: { n: number }; disp: number; D: number; k: number };
BATTLE_INTRO.e1 = async foe => {
  if (flag('tut1')) return; setFlag('tut1');
  const f = foe.s as unknown as FracFoe;
  const h = f.hp.n * (f.disp / f.D);
  await say('echo', `Its health bar is a *fraction bar*. It has [${h}/${f.disp}] left.`);
  await say('echo', `Choose *Rune Combo*, pick two runes, and add them. Hit exactly [${h}/${f.disp}] for a *Perfect Strike* and bonus loot!`);
  endTalk();
};
BATTLE_INTRO.e2 = async foe => {
  if (flag('tut2')) return; setFlag('tut2');
  const f = foe.s as unknown as FracFoe;
  await say('echo', `This one is *disguised*. Its bar says [${f.hp.n * f.k}/${f.disp}], but that’s not its true name.`);
  await say('echo', 'Use *True Sight* first, like Wren taught you. Then your runes will bite.');
  endTalk();
};
BATTLE_INTRO.warden = async () => {
  await say('warden', 'TRAVELER. BREAK THREE SEALS, AND THE CAVE SHALL OPEN.');
  await say('echo', 'Each seal is a riddle. Take your time: there’s no clock. But every miss gives the Warden a turn to strike.');
  endTalk();
};
BATTLE_INTRO.e3 = async () => {
  if (flag('tut3') || !hero().powers.includes('Twin Strike')) return; setFlag('tut3');
  await say('echo', '*Twin Strike* time! You pick one rune, I pick one. Our runes are cut differently, so we re-slice them to match before we add.');
  endTalk();
};
AFTER.e1 = async () => {
  if (flag('tut1b')) return; setFlag('tut1b');
  await say('echo', 'Nice! Solving riddles earns XP, and right on the first try earns the most. A miss earns just 1. And look: *Glimmer* ◆. Spend it at Wren’s bakery or Fennick’s shop.');
  await say('echo', 'Perfect Strikes also drop *Shard Dust*, and every two of them earn *Inspiration* ✦ for dice rolls.');
  endTalk();
};
AFTER.warden = async () => {
  setFlag('trial'); raiseStat('Logic', 'trial passed');
  W().refresh();
  await new Promise(r => setTimeout(r, 500));
  await say('echo', 'Logic 2! That’s how stats grow: by *proving* what you’ve learned.');
  endTalk();
  await shrineLesson();
};
AFTER.boss = async () => {
  setFlag('boss'); raiseStat('Logic', 'Gloomshard defeated');
  setStep('lumen', 6);
  W().refresh();
  await new Promise(r => setTimeout(r, 500));
  await say('echo', 'You did it! Look, the *Crystal Heart*. Let’s rebuild the Lumen. Walk up to the pedestal.');
  endTalk();
};

/* ---------------- ending ---------------- */
async function finale(): Promise<void> {
  G.mode = 'script';
  setFlag('restored');
  await W().goMap('village', 15, 11, 'up');
  const w = W();
  w.moveNpc('wren', 17, 10, 'left');
  w.moveNpc('tamsin', 16, 12, 'up');
  w.refresh();
  sfx('lvl');
  await say('hollis', 'The Lumen shines again! {name}, you did it.');
  await say('wren', 'Every piece, exactly whole. I’ll name a Honey Bun after you!');
  await say('hollis', 'You didn’t just gather shards. You learned how pieces make a whole. That’s a power no one can crack.');
  endTalk();
  completeQuest('lumen');
  giveGlimmer(50);
  if (!hero().owned.includes('hat-crown')) { hero().owned.push('hat-crown'); toast('Got the Lumen Circlet! Wear it from your Hero sheet (C).', 'gold'); }
  autosave('chapter');
  await new Promise(r => setTimeout(r, 400));
  await showReport();
}

/* ---------------- the chapter module ---------------- */
export const CH1: ChapterModule = {
  id: 'ch1', grade: 4, road: 'math', n: 1, title: 'The First Shard', region: 'Whisperwood',
  maps: ['village', 'forest', 'cave'],
  start: { map: 'village', x: 15, y: 11, dir: 'up' },
  mainQuest: 'lumen',
  talk: TALK,
  async interact(id, x, y) {
    if (id.startsWith('glowcap')) await pickGlowcap(id);
    else await INTERACT[id]?.(x, y);
    endTalk();
    autosave('interact');
  },
  canLeave, onEnter, onStep,
  npcMark(id) {
    if (id === 'hollis') return !flag('met') || (flag('heart') && !isDone('lumen'));
    if (id === 'wren') return !flag('wren') || (isActive('glowcaps') && hero().items.glowcap >= 3);
    if (id === 'tamsin') return !isDone('pie');
    if (id === 'fennick') return !flag('fennick') || (hero().items.dust >= 2 && !isDone('dust'));
    return false;
  },
  backdrop: map => MAPS[map]?.battle ?? 'forest',
  lessonSpots: LESSON_SPOTS,
  minimap: [
    { id: 'village', x: 20, y: 44, seen: () => true },
    { id: 'forest', x: 390, y: 54, seen: () => flag('forest') },
    { id: 'cave', x: 920, y: 70, seen: () => flag('cave') },
  ],
  complete: () => isDone('lumen'),
  doneFlags: { met: true, wren: true, forest: true, cave: true, trial: true, boss: true, heart: true, restored: true, keysTip: true, 'lesson:true-names': true, 'lesson:rune-combo': true, 'lesson:twin-strike': true, 'lesson:one-whole': true },
  report: { skills: ['simplify', 'addLike', 'addUnlike'], heading: 'The Lumen shines again' },
};
registerChapter(CH1);
