// Restores a backup file the way a person would (title screen → Restore a save → choose file),
// continues it, and optionally travels to a chapter from the realm map. Fresh browser: no real saves touched.
//   node scripts/save-check.mjs <game url | dist/game.html> <backup.json> [chapter e.g. ch2] [realm-map road e.g. math-2]
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const [gameArg, file, chapter, road] = process.argv.slice(2);
if (!gameArg || !file) { console.log('usage: node scripts/save-check.mjs <game> <backup.json> [chapter] [road]'); process.exit(2); }
const game = /^https?:|^file:/.test(gameArg) ? gameArg : 'file://' + resolve(gameArg);
let failed = false;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed = true; };
const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath: process.env.CHROME || (existsSync(guess) ? guess : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function settle(p) {
  for (let i = 0; i < 400; i++) {
    const s = await p.evaluate(() => ({ mode: window.__rwg.G.mode, dialog: !document.querySelector('#dialog').hidden, choices: document.querySelectorAll('#choices .mbtn').length }));
    if (s.mode === 'explore' && !s.dialog) return;
    if (s.choices) await p.click('#choices .mbtn >> nth=0'); else await p.keyboard.press('Space');
    await p.waitForTimeout(120);
  }
  throw new Error('never got back to exploring');
}
try {
  const p = await browser.newPage({ viewport: { width: 1300, height: 820 } });
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript('window.__RW_TEST__ = true;');
  await p.goto(game, { timeout: 180000 });
  await p.waitForSelector('#title:not([hidden]) #tRestore', { timeout: 120000 });
  await p.click('#tRestore');
  await p.setInputFiles('#rsFile', resolve(file));
  await p.waitForFunction(() => document.querySelector('#rsText')?.value.length > 100, null, { timeout: 10000 });
  await p.selectOption('#rsSlot', '0');
  await p.click('#rsGo');
  await p.waitForSelector('#title [data-cont="0"]', { timeout: 20000 });
  const slot = (await p.textContent('#title .slot')) ?? '';
  check(true, `restored into slot 1: ${slot.replace(/\s+/g, ' ').replace(/Continue.*$/, '').trim()}`);
  await p.click('#title [data-cont="0"]');
  await p.waitForFunction(() => window.__rwg && window.__rwg.G.mode !== 'title' && window.__rwg.G.mode !== 'boot', null, { timeout: 120000 });
  await settle(p);
  const st = await p.evaluate(() => { const C = window.__rwg.chapters; return { map: window.__rwg.G.save.world.map, done: C.doneChapterIds(), quest: document.querySelector('#hud .qline')?.textContent ?? '' }; });
  check(true, `continues on ${st.map}; finished: ${st.done.join(', ') || 'none'}; HUD: "${st.quest}"`);
  if (chapter) {
    await p.keyboard.press('KeyM'); await p.waitForTimeout(600);
    await p.click('.ptabs [data-t="realm"]'); await p.waitForTimeout(400);
    await p.click(`[data-ch="${road}"]`); await p.waitForTimeout(300);
    const btn = p.locator(`[data-travel="${chapter}"]`);
    check(await btn.count() === 1, `${chapter} shows "Travel here" on the realm map`);
    await btn.click();
    await p.waitForFunction(id => window.__rwg.chapters.currentChapter()?.id === id, chapter, { timeout: 30000 });
    await settle(p);
    const at = await p.evaluate(() => ({ map: window.__rwg.G.save.world.map, quest: document.querySelector('#hud .qline')?.textContent ?? '' }));
    check(at.map.startsWith(chapter), `traveled into ${chapter} (map ${at.map}); HUD: "${at.quest}"`);
  }
} catch (e) { failed = true; console.log('FAIL', e.message.split('\n')[0]); }
check(!errors.length, `no console or page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
process.exit(failed ? 1 : 0);
