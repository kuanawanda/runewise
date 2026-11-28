/**
 * Chapter 3 · Anvilridge Forge: The Smith's Arrays (Number Road, grade 4).
 * The Forge's Lumen has gone cold and a Bellows Wyrm has nested in the Great
 * Anvil Hall, swallowing the forge fire. Brannoc the giant smith, his apprentice
 * Kes and Hilde the shieldwright help; Echo guides. Curriculum and standards:
 * curriculum/grade4/SCOPE.md §3.3, lessons in curriculum/grade4/ch3-anvilridge/.
 */
import './art';
import './skills';
import './battle';
import { LESSON_SPOTS_CH3 } from './maps';
import { boxesRiddle, layout2, mult2Riddle } from './skills';
import { MAPS } from '../../content/maps';
import { DC } from '../../hero/checks';
import { definePower, equip } from '../../hero/hero';
import { takeHintOffer } from '../../learning/learner';
import type { Riddle } from '../../learning/riddles';
import type { SkillId } from '../../learning/skills';
import { askRiddle } from '../../ui/riddle';
import { sfx } from '../../game/audio';
import { AFTER, BATTLE_INTRO, battle, ref } from '../../game/battle/battle';
import { registerChapter, type ChapterModule } from '../../game/chapters';
import { checkCrit, checkLocked, checkPassed, skillCheck, type CheckDef } from '../../game/checks';
import { RESUME, lessonDone, playLesson, practiceRiddle } from '../../game/lessons';
import { getArt, owlCanvas } from '../../game/portraits';
import { PROP_STATE } from '../../game/propState';
import { QUESTS, completeQuest, isDone, questState, setStep, startQuest } from '../../game/quests';
import type { WorldScene } from '../../game/scenes/WorldScene';
import { G, autosave, changed, flag, giveGlimmer, giveInspiration, giveItem, hero, learner, raiseStat, recordRiddle, setFlag, toast, world } from '../../game/state';
import { NAMES, ask, endTalk, say } from '../../game/talk';
import { shop } from '../../game/ui/panels';
import { showReport } from '../../game/ui/report';

const W = (): WorldScene => ref.game!.scene.getScene('world') as WorldScene;
const L1 = 'ch3-times-as-tall', L2 = 'ch3-tens-of-tens', L3 = 'ch3-ingot-grid', L4 = 'ch3-great-anvil';
const SKILLS3: SkillId[] = ['compareTimes', 'scaleTen', 'mult1Digit', 'mult2x2'];

definePower('Break Strike', 'Split a number by place value and hit with each part: the partial products.');
Object.assign(NAMES, { 'ch3-brannoc': 'Brannoc', 'ch3-kes': 'Kes', 'ch3-hilde': 'Hilde', 'ch3-wyrm': 'Bellows Wyrm', 'ch3-proof': 'Anvil of Proof' });

/* ---------------- quests ---------------- */
Object.assign(QUESTS, {
  'ch3-main': {
    id: 'ch3-main', kind: 'main', title: 'The Cold Forge', giver: 'Brannoc',
    steps: [
      'Meet Brannoc the smith in Anvilridge.',
      'Learn “times as many” from Brannoc at his forge.',
      'Take the cinder path east into Emberdeep Mine and open the ore lift’s rune gate.',
      'Find Kes, Brannoc’s apprentice, at the casting pit below the lift.',
      'Go past the slag wall to the Great Anvil Hall and open its rune gate.',
      'Pass the trial at the Anvil of Proof.',
      'Defeat the Bellows Wyrm.',
      'Relight the Forge’s Lumen at the Great Anvil.',
      'Bring the light home to Brannoc.',
    ],
  },
  'ch3-rivets': { id: 'ch3-rivets', kind: 'side', title: 'The Rivet Order', giver: 'Hilde', steps: ['Help Hilde work out how many boxes of rivets 24 shields need.'], reward: { glimmer: 25, items: { lens: 1 } } },
  'ch3-floor': { id: 'ch3-floor', kind: 'side', title: 'Tile the Forge Floor', giver: 'Brannoc', steps: ['Find how many tiles cover Brannoc’s 14 by 23 forge floor.'], reward: { glimmer: 20, xp: 15 } },
  'ch3-bellows': { id: 'ch3-bellows', kind: 'side', title: 'The Great Bellows', giver: 'Echo', steps: ['Mend the Great Bellows in the mine’s lower galleries (Artifice check).'], reward: { xp: 15 } },
});

/* ---------------- dice checks ---------------- */
/** Focus riddles come from this chapter's weakest skill so far. */
const focus = (): Riddle => {
  const sk = [...SKILLS3].sort((a, b) => learner().skills[a].mastery - learner().skills[b].mastery)[0]!;
  return { ...practiceRiddle(sk), title: 'Focus' };
};
export const CHECKS3 = {
  bellows: { id: 'ch3-bellows', stat: 'Artifice', dc: DC.medium, title: 'Mend the Great Bellows', focus,
    attempt: 'Patch the torn leather and reset the hinge so the Great Bellows breathes again. Tinkering is an Artifice check. If it works, it powers the old lift up to the village.' },
  vein: { id: 'ch3-vein', stat: 'Insight', dc: DC.easy + 2, title: 'Starsilver or Fool’s Ore?', focus,
    attempt: 'Real starsilver rings when tapped and glows faintly blue. Fool’s ore just glitters. Telling them apart is an Insight check.' },
} satisfies Record<string, CheckDef>;

async function check(def: CheckDef) {
  if (!flag('ch3:diceTip')) {
    setFlag('ch3:diceTip');
    await say('echo', 'A dice check! Roll a *d20* and add your stat bonus. *Focus* on a riddle first, and you might roll twice and keep the higher.');
    endTalk();
  }
  return skillCheck(def);
}
const lockedLine = (): Promise<void> => say('echo', 'Let’s catch our breath. Win another battle, then we can try that again.');

/* ---------------- lessons (checkpoints) ---------------- */
async function brannocLesson(): Promise<void> {
  await playLesson(L1);
  setStep('ch3-main', 2);
  W().refresh();
  await say('ch3-brannoc', 'The cinder path runs east, over the lava grate, to Emberdeep Mine. Mind the imps!');
  await say('echo', 'And {name}, every lesson is a *checkpoint*. If a battle goes badly, we come back and go over it again.');
  endTalk();
}
async function gateLift(): Promise<void> {
  if (lessonDone(L2)) return;
  await playLesson(L2);
  sfx('open'); W().refresh();
  setStep('ch3-main', 3);
  await say('echo', 'The lift is running! Kes should be somewhere down in these galleries. Watch out for *Zero Gremlins*.');
  endTalk();
}
async function kesLesson(): Promise<void> {
  await playLesson(L3);
  if (!hero().powers.includes('Break Strike')) hero().powers.push('Break Strike');
  toast('Ability learned: Break Strike', 'teal'); sfx('lvl');
  setFlag('ch3:sluice');
  setStep('ch3-main', 4);
  W().refresh();
  await say('ch3-kes', 'There! I opened the sluice, and the slag wall to the east has cooled and crumbled. The Great Anvil Hall is past the golems.');
  await say('echo', '*Break Strike* is yours: split a number, hit with each part. Ingot Golems crack along their places!');
  endTalk();
}
async function gateHall(): Promise<void> {
  if (lessonDone(L4)) return;
  await playLesson(L4);
  sfx('open'); W().refresh();
  setStep('ch3-main', 5);
  await say('echo', 'The Anvil of Proof is in here. It tests everything we learned. And up ahead… I hear wheezing. That’s the Wyrm.');
  endTalk();
}
RESUME[L1] = brannocLesson;
RESUME[L2] = gateLift;
RESUME[L3] = kesLesson;
RESUME[L4] = gateHall;

const riddleOpts = (goLabel: string) => ({
  lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel,
  freeHints: hero().talents.includes('patience') ? 3 : 2,
});
async function sideRiddle(q: Riddle, context: string): Promise<void> {
  const r = await askRiddle(q, { ...riddleOpts('Answer'), offerHint: takeHintOffer(learner(), q.skill) });
  recordRiddle(q, r, context, true);
}

/* ---------------- people ---------------- */
const TALK: Record<string, () => Promise<void>> = {
  async 'ch3-brannoc'() {
    if (!lessonDone(L1)) { await brannocLesson(); return; }
    if (flag('ch3:restored')) { await say('ch3-brannoc', 'Listen to her roar! Best fire this forge has had in a hundred years. You’re welcome at my anvil any time, {name}.'); return; }
    if (!questState('ch3-floor')) {
      await say('ch3-brannoc', 'One more thing, while you’re here. I’m laying a new floor in my forge: 14 tiles one way, 23 the other.');
      const c = await ask('ch3-brannoc', 'How many tiles do I need? It’s a grid, like the ones Kes draws.', ['Sure, let’s count them!', 'Maybe later']);
      endTalk();
      if (c !== 0) { await say('ch3-brannoc', 'The floor will wait. The Wyrm won’t!'); return; }
      startQuest('ch3-floor');
      await say('echo', 'A floor 14 by 23 is an *area model* already! Split 14 into 10 + 4 and 23 into 20 + 3.');
      endTalk();
      await sideRiddle({ ...mult2Riddle(14, 23, 'grid'), title: 'Tile the Forge Floor', prompt: 'Brannoc’s floor is 14 tiles by 23 tiles. Fill each part of the floor, then add them.' }, 'npc:ch3-brannoc');
      await say('ch3-brannoc', '322 tiles! The area model *is* the floor. Here, for your trouble.');
      completeQuest('ch3-floor');
      return;
    }
    await say('ch3-brannoc', 'The mine’s east, over the grate. Kes is down below. Tell her to stop reading by the lava!');
  },
  async 'ch3-kes'() {
    if (!lessonDone(L3)) { await kesLesson(); return; }
    await say('ch3-kes', flag('ch3:restored') ? 'The forge is hot again! Brannoc says I can cast the Lumen’s new stand myself.' : 'Split, hit each part, add them up. You’ve got it!');
  },
  async 'ch3-hilde'() {
    if (!questState('ch3-rivets')) {
      await say('ch3-hilde', 'Hello, traveler! Hilde, shieldwright. With the forge cold, I’m stuck counting rivets instead of making shields.');
      const c = await ask('ch3-hilde', 'I need rivets for 24 shields, 36 rivets each. Can you help me count?', ['Sure, I’ll help!', 'Maybe later']);
      endTalk();
      if (c !== 0) { await say('ch3-hilde', 'I’ll be here, counting on my fingers.'); return; }
      startQuest('ch3-rivets');
      await sideRiddle({ ...mult2Riddle(24, 36, layout2(learner().skills.mult2x2.tier)), title: 'The Rivet Order', prompt: '24 shields need 36 rivets each. How many rivets in all?' }, 'npc:ch3-hilde');
      await say('ch3-hilde', '864 rivets! But the smithy sells them in boxes of 100…');
      endTalk();
      await sideRiddle(boxesRiddle(864), 'npc:ch3-hilde');
      await say('ch3-hilde', 'Nine boxes, with a few rivets to spare. Better than 64 shields with holes in them!');
      completeQuest('ch3-rivets');
      return;
    }
    const c = await ask('ch3-hilde', flag('ch3:restored') ? 'Shields for everyone, now the forge is lit! Need anything?' : 'Need supplies for the mine?', ['Browse the stall', 'Bye!']);
    endTalk();
    if (c === 0) await shop('Hilde’s Stall', 'Honey Buns from Emberfall, and a few useful things.', [{ kind: 'item', id: 'bun' }, { kind: 'item', id: 'lens' }, { kind: 'item', id: 'feather' }], false);
  },
};

/* ---------------- places and things ---------------- */
const INTERACT: Record<string, () => Promise<void>> = {
  async 'ch3-mineSign'() { await say(null, '→ Emberdeep Mine. Mind the lava. ← Anvilridge'); },
  async 'ch3-forgeHouse'() { await say(null, flag('ch3:restored') ? 'Brannoc’s forge roars, white-hot.' : 'Brannoc’s forge. The hearth glows, but only just.'); },
  async 'ch3-cottage'() { await say(null, 'A stone cottage with a slate roof. Everyone’s out by the forge.'); },
  async 'ch3-smallAnvil'() { await say(null, 'Brannoc’s anvil, worn smooth by a thousand hammer blows.'); },
  async 'ch3-stall'() { await say(null, 'Hilde’s stall: shields, buns and Lenses of Clues.'); },
  async 'ch3-wheel'() { await say(null, 'The waterwheel turns in the snowmelt and drives Brannoc’s trip hammer.'); },
  async 'ch3-lumen'() { await say(null, flag('ch3:restored') ? 'The Forge’s Lumen shines, warm and whole.' : 'The Forge’s Lumen stand. Its crystal is gone, carried to the Great Anvil long ago.'); },
  async 'ch3-chest1'() {
    if (flag('ch3:chest1')) { await say(null, 'The chest is empty.'); return; }
    setFlag('ch3:chest1'); sfx('open'); giveItem('lens'); giveGlimmer(15);
    await say(null, 'You found a *Lens of Clues* and some Glimmer!');
  },
  async 'ch3-chest2'() {
    if (flag('ch3:chest2')) { await say(null, 'The chest is empty.'); return; }
    setFlag('ch3:chest2'); sfx('open'); giveItem('feather'); giveGlimmer(20);
    await say(null, 'You found a *Phoenix Feather* and some Glimmer!');
  },
  async 'ch3-gateLift'() { await gateLift(); },
  async 'ch3-gateHall'() { await gateHall(); },
  async 'ch3-slag'() {
    await say(null, 'A wall of cooled slag, still glowing in the cracks.');
    await say('echo', 'Too hot to climb. Kes runs the casting pit; maybe she can cool it.');
  },
  async 'ch3-vein'() {
    if (checkPassed('ch3-vein')) { await say(null, 'Only bare rock is left where the starsilver was.'); return; }
    if (checkLocked('ch3-vein')) { await lockedLine(); return; }
    await say(null, 'A seam of shiny ore runs through the rock. Some of it glints blue.');
    endTalk();
    const r = await check(CHECKS3.vein);
    if (r === 'pass') { sfx('open'); giveGlimmer(25); giveInspiration(1, 'real starsilver'); if (checkCrit('ch3-vein')) giveItem('lens'); await say(null, 'It rings like a bell! Real starsilver. You chip out a few pieces to sell.'); }
    else if (r === 'fail') await say(null, 'Just fool’s ore, glittering. Look again after your next battle win.');
    else if (r === 'locked') await lockedLine();
  },
  async 'ch3-bellows'() {
    if (checkPassed('ch3-bellows')) { await say(null, 'The Great Bellows wheezes happily. The old lift hums.'); return; }
    if (!questState('ch3-bellows')) startQuest('ch3-bellows');
    if (checkLocked('ch3-bellows')) { await lockedLine(); return; }
    await say('echo', 'The *Great Bellows*! Seven times as many puffs as the little one, Brannoc said. It’s torn, and its hinge is bent.');
    endTalk();
    const r = await check(CHECKS3.bellows);
    if (r === 'pass') {
      sfx('open'); giveGlimmer(30); if (checkCrit('ch3-bellows')) giveItem('lens');
      completeQuest('ch3-bellows'); W().refresh();
      await say(null, 'WHOOOSH. The Great Bellows breathes, and the old lift cage rattles to life. A shortcut up to Anvilridge!');
    } else if (r === 'fail') await say(null, 'The patch tears loose with a sad wheeze. Try again after your next battle win.');
    else if (r === 'locked') await lockedLine();
  },
  async 'ch3-cage'() { if (!checkPassed('ch3-bellows')) { await say(null, 'An old lift cage, chained shut. No power.'); await say('echo', 'Something deep in the mine must have run it once.'); } },
  async 'ch3-cage2'() { if (!checkPassed('ch3-bellows')) { await say(null, 'An old lift cage, its cables slack.'); await say('echo', 'The Great Bellows next to it must power it. If only it weren’t torn…'); } },
  async 'ch3-proof'() {
    if (flag('ch3:trial')) { await say(null, 'The Anvil of Proof glows teal. Its seals are broken.'); return; }
    await say('echo', 'The *Anvil of Proof*! Three seals, one for each kind of multiplying we learned. It’s a mastery check.');
    const c = await ask('echo', 'Ready to face the trial?', ['Face the trial', 'Not yet']);
    endTalk();
    if (c === 0) await battle('ch3-proof', 'ch3-hall');
  },
  async 'ch3-anvil'() {
    if (!flag('ch3:boss')) { await say('echo', 'The Wyrm is curled around it!'); return; }
    if (flag('ch3:heart')) { await say(null, 'The Great Anvil is empty and warm.'); return; }
    await say('echo', 'The Forge’s Lumen, cold in the Great Anvil. Its cradle has 12 rows of 34 rune-studs. Light every single one!');
    endTalk();
    await sideRiddle({ ...mult2Riddle(12, 34, layout2(learner().skills.mult2x2.tier)), title: 'Relight the Lumen', prompt: 'The cradle has 12 rows of 34 rune-studs. How many studs must glow?' }, 'finale:ch3');
    setFlag('ch3:heart'); sfx('lvl'); W().refresh();
    setStep('ch3-main', 8);
    await say('echo', '408 studs, all glowing! The Lumen is warm again. Let’s carry it home to Brannoc.');
    endTalk();
    await finale();
  },
};

/* ---------------- moving around ---------------- */
async function canLeave(to: string): Promise<boolean> {
  if (to === 'ch3-mine' && !lessonDone(L1)) { await say('echo', 'Hoo, wait! Let’s talk to Brannoc at his forge first. He’s the big one. Very big.'); endTalk(); return false; }
  return true;
}

/** Brannoc is a giant: scale his sprite and lift his quest marker. */
function giant(): void {
  const w = W(), n = w.npcs.get('ch3-brannoc'), mk = w.marks.get('ch3-brannoc');
  if (!n) return;
  n.spr.setScale(1.6);
  if (mk) { w.tweens.killTweensOf(mk); mk.y = n.spr.y - 160; w.tweens.add({ targets: mk, y: mk.y - 6, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
}

async function onEnter(map: string): Promise<void> {
  if (map === 'ch3-village') giant();
  if (map === 'ch3-mine' && !flag('ch3:mine')) {
    setFlag('ch3:mine');
    G.mode = 'script';
    await say('echo', 'Emberdeep Mine. Warm in here! Those little flames are *Cinder Imps*. They fight with comparisons, so read every card carefully.');
    await say('echo', 'And look east: a rune gate on the ore lift. Gates are lessons.');
    endTalk();
    G.mode = 'explore';
  }
  if (map === 'ch3-hall' && !flag('ch3:hall')) {
    setFlag('ch3:hall');
    G.mode = 'script';
    await say('echo', 'The Great Anvil Hall. It’s so quiet… And another rune gate. This one is the checkpoint before the Wyrm.');
    endTalk();
    G.mode = 'explore';
  }
  autosave('map');
}

async function onStep(map: string, _x: number, y: number): Promise<void> {
  if (map !== 'ch3-hall' || flag('ch3:boss') || y > 8) return;
  if (!flag('ch3:trial')) {
    await W().run(async () => {
      await say('echo', 'Hoo, not yet! The Wyrm is too strong. Let’s prove ourselves at the *Anvil of Proof* first. It’s on the left side of the hall.');
      endTalk();
      W().stepBack();
    });
    return;
  }
  await W().run(bossScene);
}

function bossPortraits(): void {
  const art = getArt();
  const crop = (key: string, sx: number, sy: number, sw: number, sh: number): HTMLCanvasElement => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const src = art.canvases[key];
    if (src) c.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, 96, 96);
    return c;
  };
  art.portraits['ch3-wyrm'] ??= crop('ch3-wyrm', 20, 0, 90, 90);
  art.portraits['ch3-proof'] ??= crop('ch3-proofB', 60, 80, 170, 170);
}

async function bossScene(): Promise<void> {
  bossPortraits();
  await say('ch3-wyrm', 'HHHHFFF… WHO DISTURBS MY NEST? THIS FIRE IS *MINE*. I BREATHE IT TEN TIMES, A HUNDRED TIMES, A THOUSAND!');
  await say('echo', 'It aims its fire with *powers of ten*! Count the zeros, {name}. Then watch out for its scales.');
  endTalk();
  await battle('ch3-wyrm', 'ch3-hall');
}

/* ---------------- battle hooks ---------------- */
BATTLE_INTRO['ch3-imp'] = async () => {
  if (flag('ch3:tutImp')) return; setFlag('ch3:tutImp');
  await say('echo', 'A Cinder Imp! Its health is a number of sparks. Choose *Spark Strike*, then pick a card.');
  await say('echo', 'A card that makes *exactly* its health is a *Perfect Strike*. Careful: some cards say "more than", and that means add!');
  endTalk();
};
BATTLE_INTRO['ch3-gremlin'] = async () => {
  if (flag('ch3:tutGremlin')) return; setFlag('ch3:tutGremlin');
  await say('echo', 'A Zero Gremlin! It hides behind zeros. Multiply the digits, then count the zeros to find the card that matches its health.');
  endTalk();
};
BATTLE_INTRO['ch3-golem'] = async () => {
  if (flag('ch3:tutGolem')) return; setFlag('ch3:tutGolem');
  await say('echo', 'An Ingot Golem, covered in armor plates! *Break Strike*: every right partial product cracks a plate, and the total finishes it.');
  endTalk();
};
BATTLE_INTRO['ch3-mimic'] = async () => {
  if (flag('ch3:tutMimic')) return; setFlag('ch3:tutMimic');
  await say('echo', 'That’s no anvil, it’s a *Slag Mimic*! Its grid has a wrong cell, so its number is a lie. *Find the Flaw* first.');
  endTalk();
};
BATTLE_INTRO['ch3-proof'] = async () => {
  bossPortraits();
  await say('ch3-proof', 'CLANG. PROVE YOUR CRAFT, SMITH-FRIEND. BREAK THREE SEALS.');
  await say('echo', 'Each seal is a riddle. Take your time: there’s no clock. But every miss gives the Anvil a turn to strike.');
  endTalk();
};
BATTLE_INTRO['ch3-wyrm'] = async () => { bossPortraits(); };
AFTER['ch3-imp'] = async () => {
  if (flag('ch3:tutImpB')) return; setFlag('ch3:tutImpB');
  await say('echo', 'Nice! Perfect Strikes drop *Shard Dust*, and every two earn *Inspiration* ✦ for dice rolls.');
  endTalk();
};
AFTER['ch3-proof'] = async () => {
  setFlag('ch3:trial'); raiseStat('Logic', 'Anvil of Proof');
  setStep('ch3-main', 6);
  hero().hp = hero().maxHp; changed();
  W().refresh();
  await new Promise(r => setTimeout(r, 500));
  await say('ch3-proof', 'PROVEN. MY WARMTH IS YOURS.');
  await say('echo', 'Logic went up, and the Anvil healed you all the way! Now the Wyrm. It’s at the top of the hall.');
  endTalk();
};
AFTER['ch3-wyrm'] = async () => {
  setFlag('ch3:boss'); raiseStat('Artifice', 'Bellows Wyrm defeated');
  setStep('ch3-main', 7);
  W().refresh();
  await new Promise(r => setTimeout(r, 500));
  await say('echo', 'It shrank back into a little old bellows! Artifice went up: you out-built a Wyrm. Now, the Great Anvil. Walk up to it.');
  endTalk();
};

/* ---------------- finale ---------------- */
async function finale(): Promise<void> {
  G.mode = 'script';
  setFlag('ch3:restored');
  await W().goMap('ch3-village', 15, 11, 'up');
  const w = W();
  w.moveNpc('ch3-brannoc', 14, 11, 'right');
  w.moveNpc('ch3-hilde', 16, 12, 'up');
  giant();
  w.refresh();
  sfx('lvl');
  await say('ch3-brannoc', 'By my beard… the Forge’s Lumen! {name}, you brought back our fire!');
  await say('ch3-hilde', 'I can hear the forge roaring from here. Shields for the whole valley!');
  await say('ch3-brannoc', 'You didn’t just swing a hammer. You split big numbers into parts and put them back together. That’s real smithing.');
  await say('echo', 'Hoo! Times as many, tens of tens, the Ingot Grid and the Great Anvil. We learned them all.');
  endTalk();
  completeQuest('ch3-main');
  giveGlimmer(60);
  autosave('chapter');
  await new Promise(r => setTimeout(r, 400));
  await showReport();
}

/* ---------------- props that change with the story ---------------- */
Object.assign(PROP_STATE, {
  'ch3-gateLift': () => (lessonDone(L2) ? 'runegateOpen' : 'runegate'),
  'ch3-gateHall': () => (lessonDone(L4) ? 'runegateOpen' : 'runegate'),
  'ch3-slag': () => (lessonDone(L3) ? null : 'ch3-slagWall'),
  'ch3-proof': () => (flag('ch3:trial') ? 'ch3-anvilProofLit' : 'ch3-anvilProof'),
  'ch3-anvil': () => (flag('ch3:heart') ? 'ch3-greatAnvilLit' : 'ch3-greatAnvil'),
  'ch3-lumen': () => (flag('ch3:restored') ? 'ch3-lumenLit' : 'ch3-lumenDim'),
  'ch3-bellows': () => (checkPassed('ch3-bellows') ? 'ch3-greatBellowsFixed' : 'ch3-greatBellows'),
  'ch3-cage': () => (checkPassed('ch3-bellows') ? 'ch3-liftCageOpen' : 'ch3-liftCage'),
  'ch3-cage2': () => (checkPassed('ch3-bellows') ? 'ch3-liftCageOpen' : 'ch3-liftCage'),
  'ch3-vein': () => (checkPassed('ch3-vein') ? 'ch3-oreVeinMined' : 'ch3-oreVein'),
  'ch3-chest1': () => (flag('ch3:chest1') ? 'chestOpen' : 'chest'),
  'ch3-chest2': () => (flag('ch3:chest2') ? 'chestOpen' : 'chest'),
});

/* ---------------- the chapter module ---------------- */
export const CH3: ChapterModule = {
  id: 'ch3', grade: 4, road: 'math', n: 3, title: 'The Smith’s Arrays', region: 'Anvilridge Forge',
  maps: ['ch3-village', 'ch3-mine', 'ch3-hall'],
  start: { map: 'ch3-village', x: 15, y: 17, dir: 'up' },
  mainQuest: 'ch3-main',
  talk: TALK,
  async interact(id) { await INTERACT[id]?.(); endTalk(); autosave('interact'); },
  canLeave, onEnter, onStep,
  async opening() {
    startQuest('ch3-main', true);
    await say('echo', 'Anvilridge! Hoo, it’s chilly up here. The Forge’s Lumen should make this whole valley warm…');
    await say('ch3-brannoc', 'HOY! Down here! Well, up here. I’m Brannoc, the smith. Our Lumen went cold, and a *Bellows Wyrm* has nested in the Great Anvil Hall, gulping up the forge fire.');
    await say('ch3-brannoc', 'Come up to my forge, little hero. If you’re going into that mine, you’ll need to think like a smith.');
    endTalk();
    setFlag('ch3:met');
    setStep('ch3-main', 1);
    autosave('opening');
  },
  npcMark(id) {
    if (id === 'ch3-brannoc') return !lessonDone(L1) || !questState('ch3-floor');
    if (id === 'ch3-kes') return lessonDone(L2) && !lessonDone(L3);
    if (id === 'ch3-hilde') return !questState('ch3-rivets');
    return false;
  },
  backdrop: map => MAPS[map]?.battle ?? 'ch3-forge',
  lessonSpots: LESSON_SPOTS_CH3,
  minimap: [
    { id: 'ch3-village', x: 20, y: 46, seen: () => true },
    { id: 'ch3-mine', x: 370, y: 66, seen: () => flag('ch3:mine') },
    { id: 'ch3-hall', x: 800, y: 46, seen: () => flag('ch3:hall') },
  ],
  complete: () => isDone('ch3-main'),
  report: { skills: SKILLS3, heading: 'The Forge burns bright again' },
  doneFlags: {
    'ch3:met': true, 'ch3:mine': true, 'ch3:hall': true, 'ch3:sluice': true, 'ch3:trial': true, 'ch3:boss': true, 'ch3:heart': true, 'ch3:restored': true,
    [`lesson:${L1}`]: true, [`lesson:${L2}`]: true, [`lesson:${L3}`]: true, [`lesson:${L4}`]: true,
  },
  demo() {
    // A level 5 hero who finished Whisperwood (chapter 1) and Brightwater Docks (chapter 2).
    const h = hero(), w = world();
    Object.assign(w.flags, { met: true, wren: true, trial: true, boss: true, heart: true, restored: true, 'lesson:true-names': true, 'ch2:complete': true, 'ch3:unlocked': true });
    w.quests.lumen = { status: 'done', step: QUESTS.lumen!.steps.length };
    h.level = 5; h.xp = 380; h.stats.Logic = 4; h.stats.Grit = 2;
    h.powers.push('True Sight', 'Twin Strike');
    Object.assign(h.items, { bun: 3, lens: 2, feather: 1 });
    h.glimmer = 120; h.talents = ['lucky', 'hearty'];
    for (const g of ['pebble', 'hat-crown']) if (!h.owned.includes(g)) h.owned.push(g);
    equip(h, 'pebble');
  },
};
registerChapter(CH3);
