import { playRoadEncounter } from '../chapters/story1/encounters';
import { playStoryLesson } from '../chapters/story1/reader';
import { previewStoryLesson } from '../chapters/story1';
import { STORY_LESSONS } from '../chapters/story1/content';
/** Boots Runewise: saves, art, Phaser scenes, story hooks, title screen. */
import './style.css';
import * as Phaser from 'phaser';
import { MAPS } from '../content/maps';
import { LEVEL_XP, learnTalent, refreshMaxHp } from '../hero/hero';
import { Saves } from '../save/saves';
import { browserKV } from '../save/store';
import { setPortraits, setTextSpeed } from '../ui/dialog';
import { $ } from '../ui/markup';
import { sfx } from './audio';
import { battle, ref } from './battle/battle';
import { initInput, initTouch, onAction } from './input';
import { portraitsFor, setArt } from './portraits';
import * as quests from './quests';
import { BattleScene } from './scenes/BattleScene';
import { WorldScene } from './scenes/WorldScene';
import { G, changed, freshSave, hero, onLevelUp, saveNow, setFlag, setToaster, toast } from './state';
import { bindWorld, opening } from './story/chapter1';
import './chapterList';
import { CHAPTERS, installChapters, travelTo, type ChapterModule } from './chapters';
import { buildArt } from './textures';
import { loadMods, modGearIds } from '../content/mods';
import { ensureHeroArt, watchHeroArt } from './heroArt';
import { initHud, renderHud, toastUI } from './ui/hud';
import { heroSheet, journal, toggleBrain } from './ui/panels';
import { openMap } from './ui/realmMap';
import { showReport } from './ui/report';
import { titleScreen } from './ui/title';
import { install as installTestHooks } from './testHooks';
import { installCloud, takeSetupLink } from './cloud';

const TOUCH = matchMedia('(pointer: coarse)').matches;

function fit(): void {
  const stage = $('#stage'), touch = $('#touch'), help = $('#help');
  const reserve = (TOUCH ? touch.offsetHeight + 12 : help.offsetHeight + 8) + 16;
  const aw = Math.max(280, window.innerWidth - 32), ah = Math.max(160, window.innerHeight - reserve);
  const w = Math.floor(Math.min(aw, (ah * 16) / 9));
  stage.style.width = `${w}px`;
  stage.style.height = `${Math.round((w * 9) / 16)}px`;
  stage.style.setProperty('--u', `${w / 640}px`);
}

async function boot(): Promise<void> {
  takeSetupLink(); // a #sync=… setup link, before anything reads the hash
  if (TOUCH) { $('#touch').hidden = false; $('#help').hidden = true; document.body.classList.add('touch'); }
  fit();
  window.addEventListener('resize', fit);
  initInput();
  initTouch($('#touch'));
  setToaster(toastUI);
  initHud();

  const { kv, persistent } = await browserKV();
  G.saves = new Saves(kv);
  G.persistent = persistent;
  try { G.muted = (await G.saves.loadSettings()).muted; } catch { /* defaults */ }

  const modProblems = loadMods();
  if (modProblems.length) console.warn('Mod packs skipped:', modProblems);
  const art = await buildArt((d, t) => { const m = document.getElementById('loadMsg'); if (m) m.textContent = `Painting the world… ${Math.round((100 * d) / t)}%`; });
  setArt(art);
  await ensureHeroArt();
  watchHeroArt();
  setPortraits(portraitsFor());
  if ((window as unknown as Record<string, unknown>).__RW_TEST__) setTextSpeed('fast');

  const startMap = MAPS.village!.start;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1280,
    height: 720,
    backgroundColor: '#14122a',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, roundPixels: true },
    banner: false,
    // Headless test browsers don't run animation frames on virtual time; a timer loop keeps tests moving.
    fps: (window as unknown as Record<string, unknown>).__RW_TEST__ ? { target: 20, forceSetTimeOut: true } : { target: 60 },
    scene: [],
  });
  ref.game = game;
  game.scene.add('world', WorldScene, false);
  game.scene.add('battle', BattleScene, false);
  await new Promise<void>(res => { game.events.once('world-ready', () => res()); game.scene.start('world', { map: 'village', x: startMap.x, y: startMap.y, dir: startMap.dir }); });
  bindWorld(() => game.scene.getScene('world') as WorldScene);
  installChapters();
  $('#loading').hidden = true;

  onAction(a => {
    if (a === 'mute') { G.muted = !G.muted; void G.saves?.saveSettings({ muted: G.muted, textSpeed: 'normal', reducedMotion: false }); renderHud(); return; }
    if (a === 'brain' && (G.mode === 'explore' || G.mode === 'battle' || G.mode === 'script')) { toggleBrain(); return; }
    if (G.mode !== 'explore') return;
    if (a === 'sheet') { sfx('open'); void heroSheet(); }
    if (a === 'journal') { sfx('open'); void journal(); }
    if (a === 'map') { sfx('open'); void openMap(); }
  });
  onLevelUp(() => { if (G.mode === 'explore') toast('Talent ready! Open your Hero sheet (C).', 'gold'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void saveNow('hidden'); });
  installCloud();

  const W = (): WorldScene => game.scene.getScene('world') as WorldScene;
  const hash = location.hash.slice(1);
  const mathPreview:Record<string,{chapter:string;foe:string;bg:string}>={
    'math-fractions':{chapter:'ch1',foe:'e2',bg:'forest'},
    'math-crab':{chapter:'ch2',foe:'ch2crab',bg:'ch2wharf'},
    'math-wyrm':{chapter:'ch3',foe:'ch3-wyrm',bg:'ch3-forge'},
    'math-chunks':{chapter:'ch4',foe:'ch4golem',bg:'ch4-granary'},
  };
  if(mathPreview[hash]){
    const p=mathPreview[hash]!,c=CHAPTERS.find(c=>c.id===p.chapter);
    if(c){
      if(p.chapter==='ch1')await demoJump('forest',W);else await chapterDemo(c,true);
      // Battle previews skip the teaching stops; grant only the move this preview needs.
      const power=p.chapter==='ch3'?'Break Strike':p.chapter==='ch4'?'Chunk Cleave':undefined;
      if(power&&!hero().powers.includes(power))hero().powers.push(power);
      await battle(p.foe,p.bg);if(G.mode==='script')G.mode='explore';return;
    }
  }
  if (['forest', 'cave', 'report'].includes(hash)) { await demoJump(hash, W); return; }
  if (['inkimp','bookmark','mimic','mimic-veteran','encounter'].includes(hash)) {
    const chapter = CHAPTERS.find(c => c.id === 'story1')!;
    await chapterDemo(chapter, true);
    if(hash==='mimic-veteran'){hero().level=11;hero().xp=LEVEL_XP[10]!;refreshMaxHp(hero());hero().hp=hero().maxHp;hero().glimmer=50;hero().items['honey-cake']=2;changed();}
    if(hash==='encounter')await playRoadEncounter('story-bookmark','preview');
    else if(hash==='inkimp')await playStoryLesson(STORY_LESSONS[0]!);
    else await previewStoryLesson(hash==='bookmark'?1:2);
    if(G.mode==='script')G.mode='explore';
    return;
  }
  const demoCh = CHAPTERS.find(c => c.id === hash && c.demo);
  if (demoCh) { await chapterDemo(demoCh); return; }

  const r = await titleScreen();
  G.save = r.save;
  G.slot = r.slot;
  G.mode = 'script'; // A real session is selected; saves may now persist it.
  for (const id of modGearIds()) if (!G.save.hero.owned.includes(id)) G.save.hero.owned.push(id); // mod items are yours to wear
  G.sessionStart = Date.now();
  $('#hud').hidden = false;
  changed();
  const w = r.save.world;
  await W().goMap(w.map, w.x, w.y, w.dir);
  if (r.isNew && w.map === 'village') { await saveNow('new'); await opening(); }
  else G.mode = 'explore';
  renderHud();
}

/** #ch2, #ch3...: start a later chapter with a plausible hero. Nothing is saved. */
async function chapterDemo(c: ChapterModule, skipOpening = false): Promise<void> {
  G.demo = true;
  G.save = freshSave('Juniper', 0);
  c.demo!();
  if (skipOpening) { setFlag(`${c.id}:started`); quests.startQuest(c.mainQuest); }
  refreshMaxHp(hero()); hero().hp = hero().maxHp;
  $('#hud').hidden = false;
  changed();
  await travelTo(c);
  G.mode = 'explore';
  renderHud();
}

/** Demo shortcuts for showing the game: #forest, #cave, #report. Nothing is saved. */
async function demoJump(where: string, W: () => WorldScene): Promise<void> {
  G.demo = true;
  G.save = freshSave('Juniper', 0);
  const h = hero();
  Object.assign(G.save.world.flags, { met: true, wren: true, forest: true, boardTip: true, fennick: true, 'lesson:true-names': true });
  h.powers.push('True Sight');
  h.items.bun = 3; h.items.lens = 2; h.glimmer = 60;
  quests.startQuest('lumen', true); quests.setStep('lumen', 3); quests.startQuest('glowcaps', true); quests.startQuest('dust', true);
  if (where !== 'forest') {
    Object.assign(G.save.world.flags, { trial: true, cave: true, keysTip: true, 'lesson:rune-combo': true, 'lesson:twin-strike': true });
    h.powers.push('Twin Strike'); h.stats.Logic = 2; h.level = 3; h.xp = 150; h.talentPicks = 2; learnTalent(h, 'lucky'); refreshMaxHp(h); h.hp = h.maxHp;
    quests.setStep('lumen', 5);
  }
  $('#hud').hidden = false;
  changed();
  if (where === 'forest') await W().goMap('forest', 3, 9, 'right');
  else await W().goMap('cave', 11, 12, 'up');
  G.mode = 'explore';
  if (where === 'report') {
    Object.assign(G.save.world.counters, { riddles: 17, firstTry: 11, hints: 6, perfects: 3, wins: 7, checksPassed: 4, checksFailed: 2, crits: 1, glimmerEarned: 210, glimmerSpent: 95 });
    const L = G.save.learner.skills;
    Object.assign(L.simplify, { attempts: 6, correct: 5, mastery: 0.62, tier: 2, hintsUsed: 2 });
    Object.assign(L.addLike, { attempts: 7, correct: 6, mastery: 0.58, tier: 2, hintsUsed: 3 });
    Object.assign(L.addUnlike, { attempts: 5, correct: 4, mastery: 0.41, tier: 1, hintsUsed: 1 });
    h.stats.Logic = 3; h.stats.Grit = 2; h.level = 5; setFlag('restored');
    await showReport();
  }
  renderHud();
}

if ((window as unknown as Record<string, unknown>).__RW_TEST__) installTestHooks();
void boot().catch(e => { console.error(e); const m = document.getElementById('loadMsg'); if (m) m.textContent = `Something went wrong: ${(e as Error).message}`; });
