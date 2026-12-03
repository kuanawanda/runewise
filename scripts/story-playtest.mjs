import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: process.env.CHROME || join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.addInitScript(() => { window.__RW_TEST__ = true; });
const shots = resolve(process.env.SHOTS || 'dist/story-shots'); mkdirSync(shots, { recursive: true });
const base = process.env.URL || 'http://127.0.0.1:5173/?road=reading';
async function dialog() {
  for (let i = 0; i < 30; i++) {
    if (await page.locator('#dialog').isVisible()) await page.locator('#dialog').click();
    else if (await page.evaluate(() => window.__rwg?.G.mode === 'explore')) return;
    await page.waitForTimeout(70);
  }
  assert.equal(await page.evaluate(() => window.__rwg.G.mode), 'explore', 'dialog should release exploration');
}
async function walkTo(x, y, dir) {
  await page.evaluate(async ({ x, y, dir }) => {
    const W = window.__rwg.world(), moves = [[0,-1,'up'],[1,0,'right'],[0,1,'down'],[-1,0,'left']];
    const queue = [[W.player.x, W.player.y, []]], seen = new Set(); let route;
    while (queue.length) {
      const [a,b,path] = queue.shift(), key = `${a},${b}`;
      if (seen.has(key)) continue; seen.add(key);
      if (a === x && b === y) { route = path; break; }
      for (const [dx,dy,d] of moves) if (W.walkable(a+dx,b+dy)) queue.push([a+dx,b+dy,[...path,d]]);
    }
    if (!route) throw new Error(`No walkable route to ${x},${y}`);
    for (const d of route) { W.tryMove(d); while (W.player.moving) await new Promise(r => setTimeout(r,25)); }
    if (dir) W.faceSprite(W.player, dir, 0);
  }, { x, y, dir });
}
async function use(x,y,dir) { await walkTo(x,y,dir); await page.keyboard.press('Enter'); await page.locator('.story-reader').waitFor(); }
const answers = { 'mouse-timid': 1, 'lion-expectation': 0, 'mouse-proof': 0, 'wind-evidence': 1, 'wind-vain': 2, 'sun-inference': 1 };
let paused = false, rescued = false, guardTested = false, rollResults = [];
async function playDuel() {
  const keys = { 'imp-spell':1, 'imp-narrow':0, 'imp-pebbles':2, 'imp-rose':0, 'imp-link-result':2, 'imp-link-trait':0, 'imp-claim-empty':1, 'imp-claim-five':2, 'imp-claim-pebbles':0, 'imp-claim-short':1 };
  const proof = { 'imp-link-result':2, 'imp-link-trait':1, 'imp-claim-empty':0, 'imp-claim-pebbles':1, 'imp-claim-short':0 };
  for(let i=0;i<60;i++) {
    const duel = page.locator('.sr-duel');
    const phase = Number(await duel.getAttribute('data-phase')), id = await duel.getAttribute('data-card');
    if(await page.locator('#duel-ready').count()){await page.locator('#duel-ready').click();continue;}
    if(phase === 0) await page.locator(`[data-move="${await page.locator('[data-move="thread"]').isEnabled() ? 'thread' : 'spark'}"]`).click();
    else if([1,2,4,5].includes(phase)) {
      await page.locator(`[data-duel-answer="${[2,5].includes(phase) ? proof[id] : keys[id]}"]`).click();
      await page.locator('#duel-cast').click();
    } else if(phase === 3 || phase === 6) await page.locator('#duel-next').click();
    else if(phase === 7) {
      assert.equal(await page.locator('[aria-label="Enemy HP"]').getAttribute('aria-valuenow'),'0');
      await page.screenshot({path:join(shots,'02-active-duel.png')});
      await page.locator('#duel-finish').click(); await duel.waitFor({state:'detached'}); return;
    } else throw new Error(`Unexpected duel phase ${phase}`);
  }
  throw new Error('Active duel did not finish');
}
async function playLesson(n) {
  for (let step = 0; step < 100; step++) {
    const root = page.locator('.story-reader:visible');
    if (!await root.count()) break;
    if (await page.locator('.sr-duel').count()) { await playDuel(); await page.locator('#sr-roll').waitFor(); continue; }
    const kind = await root.getAttribute('data-kind'), q = await root.getAttribute('data-question');
    if (kind === 'question') {
      if (await page.locator('[data-stance]').count()) await page.locator(`[data-stance="${q === 'mouse-proof' ? 1 : 0}"]`).click();
      if (q === 'mouse-timid' && !paused) {
        await page.locator('[data-answer="0"]').click(); await page.locator('#sr-cast').click();
        assert(await page.locator('.sr-feedback').innerText());
        await page.locator('#sr-hint').click();
        const beat = await root.getAttribute('data-beat');
        await page.locator('#sr-close').click(); await page.locator('.story-reader').waitFor({ state: 'detached' });
        await page.reload(); await page.locator('[data-cont="0"]').waitFor(); await page.locator('[data-cont="0"]').click(); await dialog();
        await use(7,9,'up');
        assert.equal(await page.locator('.story-reader').getAttribute('data-beat'), beat, 'resume at the same reading beat');
        assert.equal(await page.locator('.sr-hint').count(), 1, 'support survives reload');
        paused = true;
      }
      if (q === 'mouse-proof' && !guardTested) {
        const before = await page.evaluate(() => window.__rwg.hero().hp);
        await page.locator('[data-answer="1"]').click(); await page.locator('#sr-cast').click();
        assert.equal(await page.evaluate(() => window.__rwg.hero().hp), before, 'guard blocks the first counterattack');
        guardTested = true;
      }
      if (q === 'mouse-timid' && !rescued) {
        await page.evaluate(() => { window.__rwg.hero().hp = 1; });
        await page.locator('[data-answer="0"]').click(); await page.locator('#sr-cast').click();
        assert.match(await page.locator('.sr-feedback').innerText(), /pages and progress are safe/);
        await page.locator('#sr-hint').click();
        assert(await page.evaluate(() => window.__rwg.hero().hp > 0)); rescued = true;
      }
      if (q === 'wind-vain') {
        await page.locator('.sr-reading-tools > summary').click();
        await page.locator('#sr-glossary summary').click();
        await page.waitForTimeout(50);
      }
      if (await page.locator('#sr-cast').count()) {
        await page.locator(`[data-answer="${answers[q]}"]`).click();
        if (q === 'wind-evidence') {
          await page.screenshot({ path: join(shots, '04-cloak-battle.png') });
          await page.setViewportSize({ width: 390, height: 844 });
          assert(await page.evaluate(() => document.querySelector('.story-reader').scrollWidth <= document.querySelector('.story-reader').clientWidth + 2), 'no horizontal overflow on mobile');
          await page.screenshot({ path: join(shots, '05-mobile-reading.png') });
          await page.setViewportSize({ width: 1280, height: 820 });
        }
        if (q === 'crow-obstacle') await page.screenshot({ path: join(shots, '02-reading-evidence.png') });
        await page.locator('#sr-cast').click();
      }
      await page.locator('#sr-next').click();
    } else if (kind === 'battle') {
      await page.locator('#sr-battle').click(); await playDuel();
    } else if (kind === 'choice') {
      if (await page.locator('[data-choice]').count()) await page.locator('[data-choice="1"]').click();
      await page.locator('#sr-next').click();
    } else if (kind === 'save') {
      // Deterministically exercise a failed and a successful saving throw.
      await page.evaluate(n => { const r = window.__rwg.G.rng; const original = r.int.bind(r); let once = true; r.int = (a,b) => { if (once && a === 1 && b === 20) { once = false; r.int = original; return n === 0 ? 1 : 20; } return original(a,b); }; }, n);
      await page.locator('#sr-roll').click();
      rollResults.push(await page.locator('.sr-feedback').innerText());
      await page.locator('#sr-next').click();
    } else if (kind === 'reflect') {
      await page.locator('#sr-note').fill(['The Crow made the water rise.', 'The Mouse kept her promise by freeing the Lion.', 'The Wind made him hold tighter; the Sun made him too hot.'][n]);
      await page.locator('#sr-next').click();
    } else if (kind === 'complete') {
      await page.screenshot({ path: join(shots, `complete-${n+1}.png`) });
      await page.locator('#sr-finish').click(); await page.locator('.story-reader').waitFor({ state: 'detached' }); await dialog(); return;
    } else await page.locator('#sr-next').click();
  }
  throw new Error(`Lesson ${n+1} did not finish`);
}
try {
  await page.goto(base); await page.locator('[data-new="0"]').waitFor(); await page.locator('[data-new="0"]').click();
  await page.locator('#nameIn').fill('Robin'); await page.locator('#startRoad').selectOption('reading'); await page.locator('#startBtn').click(); await dialog();
  assert.equal(await page.evaluate(() => window.__rwg.G.save.world.map), 'story-courtyard');
  await page.screenshot({ path: join(shots, '01-courtyard.png') });
  await use(6,9,'up'); await playLesson(0);
  // Every exit is reached by walking; test the real collision/transition path.
  await walkTo(22,10); await dialog();
  assert.equal(await page.evaluate(() => window.__rwg.G.save.world.map), 'story-grove');
  await page.screenshot({ path: join(shots, '03-promise-grove.png') });
  await use(7,9,'up'); await playLesson(1);
  await walkTo(22,10); await dialog(); await use(11,9,'up'); await playLesson(2);
  const summary = await page.evaluate(() => ({ flags: window.__rwg.G.save.world.flags, notes: window.__rwg.G.save.world.notes, stats: window.__rwg.hero().stats, log: window.__rwg.logCache, counters: window.__rwg.G.save.world.counters }));
  assert(summary.flags['story1:complete']); assert.equal(summary.stats.Eloquence, 1, 'practice completion must not claim mastery');
  assert.equal(summary.counters['story:claims'], 6); assert(summary.flags['story:combat:v2:story-first-thread:won']); assert.equal(summary.counters['story:rescues'], 1);
  assert(rollResults[0].includes('It slips')); assert(rollResults[1].includes('You catch it'));
  assert.equal(summary.notes['story:reflection:story-cloak-gate'], 'The Wind made him hold tighter; the Sun made him too hot.');
  const supported = summary.log.filter(a => /mouse-proof|mouse-timid|wind-vain/.test(a.context));
  assert(supported.every(a => !a.independent)); assert(summary.log.some(a => a.independent));
  await page.keyboard.press('m'); await page.locator('[data-go="story-first-thread"]').waitFor();
  await page.screenshot({ path: join(shots, '06-region-map.png') });
  await page.locator('[data-go="story-first-thread"]').click(); await dialog();
  assert.equal(await page.evaluate(() => window.__rwg.G.save.world.map), 'story-courtyard');
  await use(4,10,'down');
  await page.screenshot({ path: join(shots, '07-journal.png') });
  await page.locator('#sj-close').click();
  await page.reload(); await page.locator('[data-cont="0"]').waitFor(); await page.locator('[data-cont="0"]').click(); await dialog();
  assert(await page.evaluate(() => window.__rwg.flag('story1:complete')));
  assert.equal(await page.evaluate(() => window.__rwg.G.save.world.notes['story:reflection:story-cloak-gate']), summary.notes['story:reflection:story-cloak-gate']);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ result:'PASS', lessons:3, activeDuel:true, legacyReadingQuestions:6, pauseReload:true, guard:true, rescue:true, savingThrows:['fail','pass'], journalPersistence:true, fastTravel:true, pageErrors:errors, shots }, null, 2));
} catch (e) { await page.screenshot({ path: join(shots, 'failure.png') }); console.error(e); console.error(errors); process.exitCode = 1; }
finally { await browser.close(); }
