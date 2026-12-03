import { claimMimicReward } from './rewards';
import './maps';
import { playRoadEncounter } from './encounters';
import { definePower } from '../../hero/hero';
import { registerChapter, type ChapterModule } from '../../game/chapters';
import { QUESTS, completeQuest, setStep, startQuest } from '../../game/quests';
import { PROP_STATE } from '../../game/propState';
import { G, bump, changed, counter, flag, giveGlimmer, giveItem, hero, saveNow, setFlag, toast, world } from '../../game/state';
import { NAMES, ask, endTalk, say } from '../../game/talk';
import { STORY_LESSONS } from './content';
import { makeCheckpoint } from '../../save/checkpoint';
import { RECOVERY_NOTES, RESUME } from '../../game/lessons';
import { LESSON_SPOTS, STORY_MAPS, STORY_START } from './maps';
import { playStoryLesson, showStoryJournal } from './reader';
import { shop, paidRest } from '../../game/ui/panels';

const MAIN = 'story1-main';
Object.assign(NAMES, { 'story-dot': 'Dot the Bookbinder', 'story-moss':'Moss the Bookseller', 'story-mimic': 'The Margin Mimic' });
definePower('Quote Blade', 'Use a sentence from a story to challenge a false claim on the Story Road.');
definePower('Thread Link', 'Connect a character’s action to an idea it supports on the Story Road.');
QUESTS[MAIN] = { id: MAIN, kind: 'main', title: 'The First Lumen Thread', giver: 'Dot', steps: [
  'Talk to Dot beside the loom. Face her and press Space or Enter.',
  'Explore east through Promise Grove. Find the Bookmark beyond the brook.',
  'Head east to the Cloak Gate. Face the Mimic on the stone terrace.',
], reward: { glimmer: 20 } };
PROP_STATE['story-mimic'] = () => flag('story1:complete') ? 'story-book-kind' : 'story-book';
PROP_STATE['story-bookmark'] = () => flag('lesson:story-small-ally') ? 'story-bookmark-kind' : 'story-bookmark';
PROP_STATE['story-grove-chest'] = () => flag('story:grove-chest') ? 'chestOpen' : 'chest';

async function bookshop(courtyard=false): Promise<void> {
  await shop(courtyard?'The Bookbinder’s Stall':'Moss’s Traveling Bookshop',courtyard?'Supplies for your first adventure.':'Stories, snacks, and a good hat. The Mimic cannot eat my stock if I keep it down here.',[
    {kind:'item',id:'bun'},{kind:'item',id:'lantern-oil'},{kind:'gear',id:'hat-cap'},{kind:'gear',id:'book'},{kind:'gear',id:'outfit-robe'},
  ],false);
}
async function lesson(index: number): Promise<void> {
  const L = STORY_LESSONS[index]!;
  if (index > 0 && !flag(`lesson:${STORY_LESSONS[index - 1]!.id}`)) {
    toast('Finish the story encounter to the west first.', 'gold'); return;
  }
  if (flag(`lesson:${L.id}`)) {
    const choice = await ask('story-dot', 'This scene is safe. You can read our books and notes whenever you like.', ['Open our reading journal', 'Back to exploring']); endTalk();
    if (choice === 0) await showStoryJournal();
    return;
  }
  endTalk();
  const done = await playStoryLesson(L);
  if (!done) return;
  await finishLesson(index);
}
async function finishLesson(index: number): Promise<void> {
  const L = STORY_LESSONS[index]!;
  if (flag(`lesson:${L.id}`)) return;
  if (!flag(`lesson:${L.id}`)) {
    setFlag(`lesson:${L.id}`); bump('lessons'); bump('wins');
    G.save.lessons[L.id] = { seen: ['A'], done: 1 };
    if (index < 2 && !hero().powers.includes(L.reward)) hero().powers.push(L.reward);
    giveGlimmer(10);
    setStep(MAIN, index + 1);
  }
  if (index === 2) { completeQuest(MAIN); setFlag('story1:complete'); }
  G.save.checkpoint = makeCheckpoint(G.save, L.id, L.title);
  changed(); G.hooks.refreshWorld?.(); await saveNow('story-lesson-complete');
  toast(index===2?'First Lumen Thread restored!':index===0?'Promise Grove is open · follow the path east':'The Cloak Gate is open · keep heading east','teal');
}
/** Disposable shortcuts still use normal completion and can continue east. */
export async function previewStoryLesson(index: number): Promise<void> {
  if(!G.demo || index<1 || index>2)throw new Error('Story preview requires a disposable demo and a later lesson');
  for(const earlier of STORY_LESSONS.slice(0,index))setFlag(`lesson:${earlier.id}`);
  setFlag(index===1?'story:grove-intro':'story:heart-intro');
  setStep(MAIN,index);
  const spot=LESSON_SPOTS[STORY_LESSONS[index]!.id]!;
  await G.hooks.goMap!(spot.map,spot.x,spot.y,spot.dir);
  await lesson(index);
}
async function opening(): Promise<void> {
  startQuest(MAIN, true);
  await saveNow('story-opening');
  toast('Welcome to the Bookbinder’s Courtyard · find Dot by the loom', 'teal');
}
const regionIndex = (): number => Math.max(0, STORY_MAPS.indexOf(world().map));
export const STORY1: ChapterModule = {
  id: 'story1', grade: 4, road: 'reading', n: 1, title: 'The First Lumen Thread', region: 'The Story Loom',
  maps: STORY_MAPS, start: STORY_START, mainQuest: MAIN,
  opening, encounter: playRoadEncounter,
  talk: { 'story-dot': async () => {
    if (flag('lesson:story-first-thread')) {
      await say('story-dot', 'My loom is humming again! The path east leads to Promise Grove. The stall has Honey Buns for the road.'); endTalk(); return;
    }
    const choice = await ask('story-dot', flag('story:met-dot')
      ? 'That Ink Imp is still tangling my loom. Ready to finish our battle?'
      : 'I’m Dot, the bookbinder. An Ink Imp has tangled my loom! Will you help? Echo will show you the spells.',
      [flag('story:met-dot') ? 'Continue the tutorial' : 'Help Dot · start tutorial', 'Explore the courtyard']);
    endTalk();
    if (choice === 0) { setFlag('story:met-dot'); await saveNow('story-met-dot'); await lesson(0); }
  }, 'story-moss': async () => { endTalk(); await bookshop(); } },
  async interact(id) {
    if (id === 'story-journal' || id === 'story-library') await showStoryJournal();
    else if (id === 'story-mimic') await lesson(2);
    else if (id === 'story-bookmark') await lesson(1);
    else if (id === 'story-supplies' || id === 'story-heart-supplies') await bookshop(id==='story-supplies');
    else if (id === 'story-rest' || id === 'story-well') {
      await paidRest('A meal by the Story Loom');
    } else if (id === 'story-grove-chest') {
      if (flag('story:grove-chest')) { toast('This picnic chest is empty.'); return; }
      setFlag('story:grove-chest'); giveItem('bun'); giveGlimmer(5); changed();
      await saveNow('story-picnic-chest'); toast('Picnic supplies · Honey Bun + 5 Glimmer', 'teal');
    } else if (id.startsWith('story-loom-')) {
      toast(regionIndex() === 0 ? flag('lesson:story-first-thread') ? 'Dot’s loom hums with a new thread.' : 'An Ink Imp has tangled the threads. Talk to Dot beside the loom.' : regionIndex() === 1 ? 'The Bookmark guards this loom. Find it on the stone terrace.' : 'The Mimic guards the last thread. Find it on the stone terrace.');
    } else if (id === 'story-bindery') {
      await say(null, 'The bindery smells of paper and warm glue. A sign reads: “Loose pages welcome.”'); endTalk();
    } else {
      await say(null, regionIndex() === 0 ? 'PROMISE GROVE · East\nTalk to Dot by the loom before setting out.' : regionIndex() === 1 ? 'BOOKMARK’S TERRACE · East, across the brook\nWalk close to a monster to battle. Take a wider path to avoid it.' : 'CLOAK GATE · East\nThe book on the stone terrace is the Mimic.'); endTalk();
    }
  },
  async canLeave(to) {
    const target = STORY_MAPS.indexOf(to);
    if (target > regionIndex() && !flag(`lesson:${STORY_LESSONS[target - 1]!.id}`)) {
      toast(target === 1 ? 'Talk to Dot by the loom and finish the tutorial first.' : 'Defeat the Bookmark on the terrace to open the Cloak Gate.', 'gold'); return false;
    }
    return true;
  },
  async onEnter(map) {
    claimMimicReward();
    // Migrate saves left on the removed tutorial reflection/recap screens.
    if (!flag('lesson:story-first-thread') && (flag('story:combat:v2:story-first-thread:won') || counter('story:combat:v2:story-first-thread:damage') >= 30)) {
      setFlag('story:combat:v2:story-first-thread:won');
      await finishLesson(0);
    }
    if(!flag('story:starter-items')){giveItem('bun',2);setFlag('story:starter-items');}
    setFlag(`story:seen:${map}`);
    if (map === STORY_MAPS[1] && !flag('story:grove-intro')) { setFlag('story:grove-intro'); toast('Promise Grove · monsters roam here; the Bookmark waits across the brook', 'teal'); }
    if (map === STORY_MAPS[2] && !flag('story:heart-intro')) { setFlag('story:heart-intro'); toast('The Cloak Gate · Moss sells supplies south of the Mimic’s terrace', 'teal'); }
    await saveNow('story-map');
  },
  npcMark: id => id === 'story-dot' && !flag('lesson:story-first-thread'),
  backdrop: () => 'forest', lessonSpots: LESSON_SPOTS,
  lessonLabels: Object.fromEntries(STORY_LESSONS.map((L, i) => [L.id, { title: L.title, place: ['Dot in the Courtyard', 'The Bookmark in the Promise Grove', 'The Mimic at the Cloak Gate'][i]! }])),
  checkpointNote: 'Benches offer paid recovery. Honey Buns heal anywhere. Restoring a scene saves progress and opens fast travel here. Paused battles resume where you stopped.',
  minimap: STORY_MAPS.map((id, i) => ({ id, x: [20, 370, 790][i]!, y: 40, seen: () => flag(`story:seen:${id}`) })),
  complete: () => flag('story1:complete'),
  doneFlags: { 'lesson:story-first-thread': true, 'lesson:story-small-ally': true, 'lesson:story-cloak-gate': true, 'story1:complete': true },
  report: { skills: ['citeEvidence', 'inference', 'wordContext'], heading: 'The First Lumen Thread shines again' },
  demo() { hero().name = 'Robin'; hero().items.bun=2;setFlag('story:starter-items'); },
};
registerChapter(STORY1);
for (const L of STORY_LESSONS) {
  RECOVERY_NOTES[L.id] = 'Back at the restored Story Loom scene. Your completed reading is safe. Rest, then choose where to adventure next.';
  RESUME[L.id] = async () => { changed(); };
}
