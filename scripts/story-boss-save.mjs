// Make a review save at the Margin Mimic, using the game's real save serializer.
// Usage: node scripts/story-boss-save.mjs [output.json]
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? resolve(root, 'dist/story-road-before-mimic.json'));
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom' });
try {
  const { freshSave } = await vite.ssrLoadModule('/src/game/state.ts');
  const { gainXP } = await vite.ssrLoadModule('/src/hero/hero.ts');
  const { STORY_LESSONS } = await vite.ssrLoadModule('/src/chapters/story1/content.ts');
  const { LESSON_SPOTS, STORY_MAPS } = await vite.ssrLoadModule('/src/chapters/story1/maps.ts');
  const { MAPS } = await vite.ssrLoadModule('/src/content/maps.ts');
  const { Saves } = await vite.ssrLoadModule('/src/save/saves.ts');
  const { memoryKV } = await vite.ssrLoadModule('/src/save/store.ts');
  const { makeCheckpoint } = await vite.ssrLoadModule('/src/save/checkpoint.ts');
  const save = freshSave('Robin', 0), boss = STORY_LESSONS[2];
  gainXP(save.hero, 140);
  save.hero.hp = save.hero.maxHp;
  save.hero.glimmer = 20;
  save.hero.items.bun = 3;
  Object.assign(save.world, LESSON_SPOTS[boss.id]);
  Object.assign(save.world.flags, {
    'story1:started': true, 'story:met-dot': true, 'story:starter-items': true,
    'story:grove-intro': true, 'story:heart-intro': true,
    'story:lantern:received': true, 'story:lantern:taught': true,
    'story:review-save': true,
  });
  for (const map of STORY_MAPS) save.world.flags[`story:seen:${map}`] = true;
  for (const lesson of STORY_LESSONS.slice(0, 2)) {
    save.world.flags[`lesson:${lesson.id}`] = true;
    save.world.flags[`story:combat:v2:${lesson.id}:won`] = true;
    save.world.counters[`story:read:${lesson.text.id}`] = lesson.text.pages.length;
    save.world.counters[`story:beat:${lesson.id === 'story-first-thread' ? 'guided-v3:' : 'active-v1:'}${lesson.id}`] = lesson.beats.length;
    save.lessons[lesson.id] = { seen: ['A'], done: 1 };
    if (!save.hero.powers.includes(lesson.reward)) save.hero.powers.push(lesson.reward);
  }
  Object.assign(save.world.counters, { 'story:lantern:charges': 3, lessons: 2, wins: 2, glimmerEarned: 20 });
  save.world.quests['story1-main'] = { status: 'active', step: 2 };
  save.world.notes = {};
  // This is a prepared playtest checkpoint, not a claim about Robin's learning.
  // Keep the learner state and attempt log fresh, and do not invent journal answers.
  save.checkpoint = makeCheckpoint(save, boss.id, 'Before the Margin Mimic');

  const saves = new Saves(memoryKV());
  await saves.save(0, save);
  const text = await saves.exportSlot(0);
  const restored = await saves.importSlot(2, text);
  assert.deepEqual(restored.world, save.world);
  assert.equal(restored.hero.hp, 42);
  assert.equal(restored.world.flags[`lesson:${boss.id}`], undefined);
  assert.equal(restored.world.flags[`story:combat:v2:${boss.id}:won`], undefined);
  assert.equal((await saves.readLog(2)).length, 0);
  const mimic = MAPS[restored.world.map].props.find(p => p.id === 'story-mimic');
  assert.equal(mimic.x, restored.world.x);
  assert.equal(mimic.y, restored.world.y - 1);
  assert.equal(restored.world.dir, 'up');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(JSON.parse(text), null, 2) + '\n');
  console.log(`Verified save: ${output}\nRobin Lv 3, 42/42 HP, 3 Honey Buns, 3 Lantern charges, 20 Glimmer. Face the Mimic and press Space.`);
} finally {
  await vite.close();
}
