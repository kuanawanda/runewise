/**
 * Chapter 1 · Whisperwood: The First Shard. Story scripts for people, places,
 * secrets (dice checks), shops, bounties, battles and the ending.
 */
import { F } from '../../learning/fraction';
import { simplifyRiddle, addLikeRiddle } from '../../learning/riddles';
import { takeHintOffer } from '../../learning/learner';
import { askRiddle } from '../../ui/riddle';
import { AFTER, BATTLE_INTRO, battle } from '../battle/battle';
import { checkLocked, checkCrit, checkPassed, skillCheck, type CheckDef } from '../checks';
import { DC } from '../../hero/checks';
import { equip } from '../../hero/hero';
import { MAPS } from '../../content/maps';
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
    if (c === 0) await shop('Wren’s Bakery', 'Fresh Honey Buns: 15 HP each. Eat them in battle or from your Hero sheet.', [{ kind: 'item', id: 'bun' }], false);
    else if (c === 1 && isActive('glowcaps')) await say('wren', 'Glowcaps grow in the clearings of Whisperwood. Careful, though: *Sneezecaps* look just like them. Take a good look before you pick!');
    else if (c === 1) await say('wren', 'Off you go! Bring our Lumen home. And save me a sparkle.');
  },
  async tamsin() {
    if (questState('pie')) { await say('tamsin', flag('restored') ? 'It’s glowing again! I can read all night!' : 'The crystal used to glow all night. Now my room’s too dark to read.'); return; }
    await say('tamsin', 'Hi! The crystal used to glow all night. Now my room’s too dark to read.');
    const c = await ask('tamsin', 'Want to hear my pie riddle? I’ll give you something shiny if you get it.', ['Sure!', 'Maybe later']);
    if (c !== 0) { await say('tamsin', 'Okay! I’ll be here.'); return; }
    startQuest('pie');
    await say('tamsin', 'I ate [2/8] of a blueberry pie. My brother ate [3/8]. How much pie did we eat together?');
    endTalk();
    const q = { ...addLikeRiddle(F(2, 8), F(3, 8)), title: 'Tamsin’s pie riddle', prompt: 'Tamsin ate [2/8] and her brother ate [3/8]. How much pie did they eat?' };
    const r = await askRiddle(q, { ...lessonOpts('Answer'), offerHint: takeHintOffer(learner(), 'addLike') });
    recordRiddle(q, r, 'npc:tamsin', true);
    await say('tamsin', 'Yes! [5/8] of a pie. Here, I found this by the well.');
    completeQuest('pie');
    await say('echo', 'A *Lens of Clues*! When I run out of hints in a riddle, a Lens shows a worked example.');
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
      const r = await check({ id: 'haggle', stat: 'Eloquence', dc: DC.medium, title: 'Haggle with Fennick', attempt: 'Talk Fennick into a better price. Peddlers love a good story.' });
      if (r === 'pass') { setFlag('haggled'); await say('fennick', 'Ha! You’ve a silver tongue. A quarter off, for you, for good.'); }
      else if (r === 'fail') await say('fennick', 'Nice try, friend. Prices are prices. Come back when you’ve a better story.');
      else if (r === 'locked') await say('fennick', 'Again? Win a few battles and we’ll talk.');
      endTalk();
    }
    if (c === 0 || (c === 1 && flag('haggled'))) {
      await shop('Fennick’s Curiosities', 'Shiny things for brave travelers.', [
        { kind: 'item', id: 'lens' }, { kind: 'item', id: 'feather' }, { kind: 'item', id: 'bun' },
        { kind: 'gear', id: 'abacus' }, { kind: 'gear', id: 'quill' },
        { kind: 'gear', id: 'cape-tide' }, { kind: 'gear', id: 'cape-royal' }, { kind: 'gear', id: 'cape-sun' },
      ], flag('haggled'));
    }
  },
};

async function wrenLesson(): Promise<void> {
  await say('wren', '{name}! Perfect timing. I’m baking Honey Buns for your journey, but this old recipe is driving me batty.');
  await say('wren', 'It says [6/8] cup of honey. My measuring cups only come in *fourths*!');
  await say('wren', 'Every fraction has a *true name*: its simplest form. Divide the top and the bottom by the same number, and the amount stays the same.');
  endTalk();
  for (const [given, line] of [[F(6, 8), 'The recipe says [6/8] cup. What is its true name, in fourths?'], [F(4, 6), 'The cinnamon says [4/6] cup. What is its true name?']] as const) {
    const q = { ...simplifyRiddle(given), title: 'Wren’s recipe', prompt: line };
    const r = await askRiddle(q, { ...lessonOpts('Tell Wren'), offerHint: takeHintOffer(learner(), 'simplify') });
    recordRiddle(q, r, 'npc:wren', true);
    if (given.n === 6) { await say('wren', '[3/4]! Same honey, bigger slices. That’s *True Sight*: seeing a fraction’s true name.'); await say('wren', 'One more so it sticks.'); endTalk(); }
  }
  hero().powers.push('True Sight');
  toast('Ability learned: True Sight', 'teal'); sfx('lvl');
  await say('wren', 'You’ve got it! Some Shardlings hide behind disguises like [6/8]. Use True Sight to see their true form, and your runes will bite.');
  giveItem('bun', 3);
  await say('wren', 'Take these Honey Buns. Each one restores 15 HP. I sell more if you run out.');
  await say('wren', 'Oh! And if you see *Glowcaps* in Whisperwood, bring me three. I’ll make Moon Buns and pay you in Glimmer.');
  startQuest('glowcaps');
  setFlag('wren');
  setStep('lumen', 2);
}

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
    await say('echo', 'When I run out of hints in a riddle, a Lens shows a worked example. Loot that helps you learn!');
  },
  async shrine() {
    if (flag('trial')) { await say(null, 'The Shrine of Thirds hums softly. Its rune glows teal.'); return; }
    await say('echo', 'The Shrine of Thirds! It tests travelers before the cave will open. It’s a *mastery check*: three riddles, one for each skill you’ve learned.');
    const c = await ask('echo', 'Ready to face the trial?', ['Face the trial', 'Not yet']);
    endTalk();
    if (c === 0) await battle('warden', 'shrine');
  },
  async caveMouth() { if (!flag('trial')) { await say(null, 'A shimmering seal blocks the cave.'); await say('echo', 'The Shrine of Thirds holds the key. It’s back along the path.'); } },
  async bridge() {
    if (checkPassed('bridge')) return;
    if (!questState('bridge')) startQuest('bridge');
    if (checkLocked('bridge')) { await lockedLine(); return; }
    await say('echo', 'An old bridge, planks missing. There’s a glade on the other side, and something glints over there!');
    endTalk();
    const r = await check({ id: 'bridge', stat: 'Artifice', dc: DC.medium, title: 'The Old Bridge', attempt: 'Wedge loose planks into the gaps and lash them with vine. Tinkering is an Artifice check.' });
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
    const r = await check({ id: 'thicket', stat: 'Grit', dc: DC.easy + 2, title: 'The Thorny Thicket', attempt: 'Push through the thorns without turning back. Endurance is a Grit check, and Grit grows every time you keep going after a miss.' });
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
    const r = await check({ id: 'monolith', stat: 'Lore', dc: DC.medium, title: 'The Speaking Stone', attempt: 'Remember the old stories Elder Hollis tells. Do these carvings match one? Recalling history is a Lore check.' });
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
    const r = await check({ id: 'runebox', stat: 'Logic', dc: DC.medium, title: 'The Rune Lock', attempt: 'Line up the rune rings so the slices make a whole. Puzzles like this are Logic checks.' });
    if (r === 'pass') { sfx('open'); giveGlimmer(40); giveInspiration(1); if (checkCrit('runebox')) giveItem('lens'); await say(null, 'Click, click, CLUNK. The lid slides open!'); }
    else if (r === 'fail') await say(null, 'The rings spin back to the start.');
    else if (r === 'locked') await lockedLine();
  },
};

async function pickGlowcap(id: string): Promise<void> {
  if (checkLocked(id)) { await say(null, 'You’re not sure about this one. Win a battle, then look again.'); return; }
  const r = await check({ id, stat: 'Insight', dc: DC.easy, title: 'Glowcap or Sneezecap?', attempt: 'Look closely: real Glowcaps have white speckles and a cool glow. Telling them apart is an Insight check.' });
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
  if (to === 'cave' && !flag('trial')) { await say(null, 'A shimmering seal blocks the cave.'); await say('echo', 'The Shrine of Thirds holds the key. It’s back along the path.'); endTalk(); return false; }
  return true;
}

async function onEnter(map: string): Promise<void> {
  if (map === 'forest' && !flag('forest')) {
    setFlag('forest'); setStep('lumen', 3);
    G.mode = 'script';
    await say('echo', 'Whisperwood! Look, a *Shardling* on the path. Walk into it to battle.');
    await say('echo', 'Open your *Hero sheet* with C, your *Journal* with J, and my *Brain* view with B to see how the game adapts to you.');
    endTalk();
    G.mode = 'explore';
  }
  if (map === 'cave' && !flag('cave')) {
    setFlag('cave'); setStep('lumen', 5);
    G.mode = 'script';
    await say('echo', 'So dark… I can feel the big shard. Stay close, {name}.');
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
BATTLE_INTRO.e1 = async f => {
  if (flag('tut1')) return; setFlag('tut1');
  const h = f.hp.n * (f.disp / f.D);
  await say('echo', `Its health bar is a *fraction bar*. It has [${h}/${f.disp}] left.`);
  await say('echo', `Choose *Rune Combo*, pick two runes, and add them. Hit exactly [${h}/${f.disp}] for a *Perfect Strike* and bonus loot!`);
  endTalk();
};
BATTLE_INTRO.e2 = async f => {
  if (flag('tut2')) return; setFlag('tut2');
  await say('echo', `This one is *disguised*. Its bar says [${f.hp.n * f.k}/${f.disp}], but that’s not its true name.`);
  await say('echo', 'Use *True Sight* first, like Wren taught you. Then your runes will bite.');
  endTalk();
};
BATTLE_INTRO.warden = async () => {
  await say('warden', 'TRAVELER. BREAK THREE SEALS, AND THE CAVE SHALL OPEN.');
  await say('echo', 'Each seal is a riddle. Take your time. Misses only cost a little HP.');
  endTalk();
};
BATTLE_INTRO.e3 = async () => {
  if (flag('tut3') || !hero().powers.includes('Twin Strike')) return; setFlag('tut3');
  await say('echo', '*Twin Strike* time! You pick one rune, I pick one. Our runes are cut differently, so we re-slice them to match before we add.');
  endTalk();
};
AFTER.e1 = async () => {
  if (flag('tut1b')) return; setFlag('tut1b');
  await say('echo', 'Nice! Every riddle earns XP, even the misses. And look: *Glimmer* ◆. Spend it at Wren’s bakery or Fennick’s shop.');
  await say('echo', 'Perfect Strikes also drop *Shard Dust*, and every two of them earn *Inspiration* ✦ for dice rolls.');
  endTalk();
};
AFTER.warden = async () => {
  setFlag('trial'); raiseStat('Logic', 'trial passed');
  hero().powers.push('Twin Strike');
  setStep('lumen', 4);
  await new Promise(r => setTimeout(r, 500));
  toast('Ability learned: Twin Strike', 'teal');
  await say('echo', 'Logic 2! That’s how stats grow: by *proving* what you’ve learned. Now we can *Twin Strike*: your rune plus mine.');
  await say('echo', 'And listen: the cave seal broke!');
  endTalk();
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
  autosave('chapter');
  await new Promise(r => setTimeout(r, 400));
  await showReport();
}

/* ---------------- hooks ---------------- */
export function installChapter1(): void {
  G.hooks.talk = async id => { await TALK[id]?.(); endTalk(); };
  G.hooks.interact = async (id, x, y) => {
    if (id.startsWith('glowcap')) await pickGlowcap(id);
    else await INTERACT[id]?.(x, y);
    endTalk();
    autosave('interact');
  };
  G.hooks.canLeave = canLeave;
  G.hooks.onEnter = onEnter;
  G.hooks.onStep = onStep;
  G.hooks.encounter = async key => battle(key, MAPS[world().map]?.battle ?? 'forest');
  G.hooks.npcMark = id => {
    if (id === 'hollis') return !flag('met') || (flag('heart') && !isDone('lumen'));
    if (id === 'wren') return !flag('wren') || (isActive('glowcaps') && hero().items.glowcap >= 3);
    if (id === 'tamsin') return !questState('pie');
    if (id === 'fennick') return !flag('fennick') || (hero().items.dust >= 2 && !isDone('dust'));
    return false;
  };
}
