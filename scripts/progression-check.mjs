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
async function markDone(p, chapterId) {
  await p.evaluate(id => { const R = window.__rwg; const c = R.chapters.chapterById(id); for (const [k, v] of Object.entries(c.doneFlags ?? {})) R.setFlag(k, v); R.setFlag(`${id}:complete`); R.changed(); }, chapterId);
}

try {
  const ctx = await browser.newContext();
  let p = await open(ctx);
  await p.click('[data-new="0"]'); await p.fill('#nameIn', 'Casper'); await p.click('#startBtn');
  await settle(p);
  check(await p.evaluate(() => !window.__rwg.G.demo && window.__rwg.G.persistent), 'a real, saving game (not a demo)');
  await markDone(p, 'ch1');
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
