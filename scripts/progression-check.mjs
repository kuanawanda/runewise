// Release check: the real path through the Number Road, not demo links.
// A real save finishes chapter 1 (marked done), travels to chapters 2, 3 and 4
// from the realm map, saves and reloads in each, and a hero code carries the
// hero (and the finished chapters) into a fresh browser.
//   npx vite build --mode game && node scripts/inline.mjs game && node scripts/progression-check.mjs
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const executablePath = process.env.CHROME || (existsSync(guess) ? guess : undefined);
const url = 'file://' + resolve('dist/game.html');
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let failed = false;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed = true; };

async function open(ctx) {
  const p = await ctx.newPage({ viewport: { width: 1300, height: 820 } });
  p.on('pageerror', e => errors.push(String(e)));
  await p.addInitScript(`window.__RW_TEST__ = true; try { localStorage.setItem('rw-fx','0'); } catch {}`);
  await p.goto(url, { timeout: 180000 });
  await p.waitForFunction(() => window.__rwg && document.querySelector('#title:not([hidden])'), null, { timeout: 90000 });
  return p;
}
/** Clicks through dialog until the hero can walk again. */
async function settle(p) {
  for (let i = 0; i < 200; i++) {
    const s = await p.evaluate(() => ({ mode: window.__rwg.G.mode, dialog: !document.querySelector('#dialog').hidden, choices: document.querySelectorAll('#choices .mbtn').length }));
    if (s.mode === 'explore' && !s.dialog) return;
    if (s.choices) await p.click('#choices .mbtn >> nth=0'); else await p.keyboard.press('Space');
    await p.waitForTimeout(120);
  }
  throw new Error('never got back to exploring');
}
async function travel(p, roadId, chapterId) {
  await p.keyboard.press('KeyM'); await p.waitForTimeout(600);
  await p.click('.ptabs [data-t="realm"]'); await p.waitForTimeout(400);
  await p.click(`[data-ch="${roadId}"]`); await p.waitForTimeout(300);
  const btn = p.locator(`[data-travel="${chapterId}"]`);
  check(await btn.count() === 1, `${chapterId} shows "Travel here" on the realm map`);
  await btn.click();
  await p.waitForFunction(id => window.__rwg.chapters.currentChapter()?.id === id, chapterId, { timeout: 30000 });
  await settle(p);
}
/** Puts the hero at a tile and walks one step; returns the map they end up on and any dialog shown. */
async function step(p, map, x, y, key) {
  const dir = key === 'ArrowLeft' ? 'left' : 'right';
  // goMap only resolves after the map's enter scene, which waits for input: don't await it here.
  await p.evaluate(([m, x, y, d]) => { const w = window.__rwg.world(); if (w.def.id === m) w.place(x, y, d); else void w.goMap(m, x, y, d); }, [map, x, y, dir]);
  await p.waitForFunction(m => window.__rwg.world()?.def?.id === m, map, { timeout: 60000 });
  await settle(p);
  await p.evaluate(([x, y, d]) => window.__rwg.world().place(x, y, d), [x, y, dir]);
  await p.keyboard.down(key); await p.waitForTimeout(450); await p.keyboard.up(key);
  await p.waitForTimeout(1500);
  const said = await p.evaluate(() => (document.querySelector('#dialog')?.hidden ? '' : document.querySelector('#dialog')?.textContent ?? ''));
  const at = await p.evaluate(() => window.__rwg.G.save.world.map);
  return { at, said };
}
async function markDone(p, chapterId) {
  await p.evaluate(id => { const R = window.__rwg; const c = R.chapters.chapterById(id); for (const [k, v] of Object.entries(c.doneFlags ?? {})) R.setFlag(k, v); R.setFlag(`${id}:complete`); R.changed(); }, chapterId);
}

try {
  const ctx = await browser.newContext();
  let p = await open(ctx);
  await p.click('[data-new="0"]'); await p.fill('#nameIn', 'Casper'); await p.click('#startBtn');
  await settle(p);
  check(await p.evaluate(() => !window.__rwg.G.demo && window.__rwg.G.persistent), 'a real, saving game (not a demo)');
  // Walking: the road from Whisperwood to Brightwater Docks opens when chapter 1 is done.
  const walkable = release => release.includes('ch2');
  if (walkable((process.env.VITE_CHAPTERS || 'ch1,ch2,ch3,ch4').split(','))) {
    const shut = await step(p, 'forest', 46, 15, 'ArrowRight');
    check(shut.at === 'forest' && /leads to Brightwater Docks/.test(shut.said), `before chapter 1 is done, Echo stops you at the road east ("${shut.said.trim().slice(0, 60)}")`);
    await settle(p);
  }
  await markDone(p, 'ch1');
  if (walkable((process.env.VITE_CHAPTERS || 'ch1,ch2,ch3,ch4').split(','))) {
    // markDone only sets flags; finish the main quest too, so the HUD shows the chapter-complete line
    const quest = await p.evaluate(() => { const R = window.__rwg; R.G.save.world.quests.lumen = { status: 'done', step: 8 }; R.changed(); return new Promise(r => setTimeout(() => r(document.querySelector('#hud .qline')?.textContent ?? ''), 300)); });
    check(/south fork/.test(quest), `the chapter-complete line gives the way ("${quest.trim()}")`);
    const there = await step(p, 'forest', 46, 15, 'ArrowRight');
    check(there.at === 'ch2-docks', `walked from Whisperwood into ${there.at}`);
    await settle(p);
    check(await p.evaluate(() => !!window.__rwg.flag('ch2:met')), 'walking in plays chapter 2’s opening (Marisol)');
    const back = await step(p, 'ch2-docks', 1, 10, 'ArrowLeft');
    check(back.at === 'forest', `walked back west into ${back.at}`);
    await settle(p);
  }
  // A release built with VITE_CHAPTERS=ch1,ch2 should open only those; the rest must not be reachable.
  const release = (process.env.VITE_CHAPTERS || 'ch1,ch2,ch3,ch4').split(',').map(s => s.trim());
  const later = [['math-2', 'ch2', 'ch2-docks'], ['math-3', 'ch3', null], ['math-4', 'ch4', null]];
  for (const [road, id] of later.filter(([, id]) => !release.includes(id))) {
    const registered = await p.evaluate(i => !!window.__rwg.chapters.chapterById(i), id);
    check(!registered, `${id} is left out of this release (${road} can't be traveled to)`);
  }
  for (const [road, id, map] of later.filter(([, id]) => release.includes(id))) {
    await travel(p, road, id);
    const at = await p.evaluate(() => window.__rwg.G.save.world.map);
    check(!map || at === map, `traveled into ${id} (map ${at})`);
    await p.evaluate(() => window.__rwg.saveNow('check'));
    await p.reload();
    await p.waitForFunction(() => document.querySelector('[data-cont="0"]'), null, { timeout: 90000 });
    await p.click('[data-cont="0"]');
    await p.waitForFunction(() => window.__rwg.G.mode === 'explore', null, { timeout: 60000 });
    const back = await p.evaluate(() => ({ map: window.__rwg.G.save.world.map, ch: window.__rwg.chapters.currentChapter()?.id, name: window.__rwg.hero().name }));
    check(back.map === at && back.ch === id && back.name === 'Casper', `${id}: save reloads in place (${back.map})`);
    await markDone(p, id);
  }
  // character sheet → a fresh browser
  await p.keyboard.press('KeyC'); await p.waitForTimeout(500);
  await p.click('.ptabs [data-t="sheet"]');
  const code = await p.inputValue('#csCode');
  check(code.startsWith('RWH1-'), 'hero code from the Character sheet tab');
  const p2 = await open(await browser.newContext());
  await p2.click('#tImport'); await p2.fill('#imText', code); await p2.click('#imGo');
  await p2.waitForFunction(() => window.__rwg.G.mode !== 'title', null, { timeout: 60000 });
  await settle(p2);
  const imported = await p2.evaluate(() => { const R = window.__rwg; return { name: R.hero().name, done: R.chapters.doneChapterIds() }; });
  const finished = release;
  check(imported.name === 'Casper' && finished.every(c => imported.done.includes(c)), `imported hero keeps finished chapters (${imported.done.join(', ')})`);
} catch (e) { failed = true; console.log('FAIL', e.message); }
console.log(errors.length ? `FAIL page errors: ${errors.slice(0, 3).join(' | ')}` : 'PASS no page errors');
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
