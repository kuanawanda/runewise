// Release check against the live server (a fresh headless browser, so no real saves are touched).
//   node scripts/live-check.mjs <url-of-versioned-game-or-stable-folder> [chapterDemo]
// Checks: the title screen renders; a chapter's demo link loads its map; a riddle takes an
// answer after a free hint; the console stays clean.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const base = process.argv[2];
const demo = process.argv[3] || 'ch2';
if (!base) { console.log('usage: node scripts/live-check.mjs <url> [chapterDemo]'); process.exit(2); }
const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath: process.env.CHROME || (existsSync(guess) ? guess : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let failed = false;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed = true; };
async function open(url) {
  const p = await browser.newPage({ viewport: { width: 1300, height: 820 } });
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript(`window.__RW_TEST__ = true;`);
  await p.goto(url, { timeout: 120000 });
  return p;
}
try {
  const p = await open(base);
  await p.waitForSelector('#title:not([hidden]) [data-new], #title:not([hidden]) [data-cont]', { timeout: 120000 });
  check(true, `title screen renders at ${p.url()}`);
  const q = await open(base + '#' + demo);
  await q.waitForFunction(() => window.__rwg && window.__rwg.G.mode !== 'boot' && window.__rwg.G.mode !== 'title', null, { timeout: 120000 });
  const map = await q.evaluate(() => window.__rwg.G.save.world.map);
  check(map.startsWith(demo) || (demo === 'cave' && map === 'cave'), `#${demo} opens its chapter (map ${map}); the hash survives redirects`);
  // walk up to the first lesson: answer one riddle after a free hint
  for (let i = 0; i < 300; i++) {
    const s = await q.evaluate(() => ({ quiz: !document.querySelector('#quiz').hidden, dialog: !document.querySelector('#dialog').hidden, choices: document.querySelectorAll('#choices .mbtn').length, mode: window.__rwg.G.mode }));
    if (s.quiz) break;
    if (s.choices) await q.click('#choices .mbtn >> nth=0');
    else if (s.dialog) await q.keyboard.press('Space');
    else if (i === 5 || i === 60) await q.evaluate(() => { const L = window.__rwg; const w = L.world(); const spot = Object.values(L.chapters.currentChapter()?.lessonSpots ?? {})[0]; if (spot) { w.place(spot.x, spot.y, spot.dir); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); } });
    await q.waitForTimeout(150);
  }
  const quiz = await q.isVisible('#quiz');
  check(quiz, 'a lesson riddle opens');
  if (quiz) {
    await q.click('#qHint'); await q.waitForTimeout(300);
    check(await q.isVisible('.qhint'), 'Echo gives a free hint');
    const r = await q.evaluate(() => window.__rwRiddle);
    const vals = r.solution ?? [r.answer];
    if (r.choices?.length) await q.click(`#quiz [data-c="${r.answer.n}"]`);
    else {
      await q.evaluate(v => v.forEach((f, i) => { const n = document.getElementById(`qn${i}`), d = document.getElementById(`qd${i}`); if (n) n.value = d ? String(f.n) : (f.d === 1 ? String(f.n) : String(f.n / f.d)); if (d) d.value = String(f.d); }), vals);
      await q.click('#qGo');
    }
    await q.waitForTimeout(600);
    check(await q.evaluate(() => document.querySelector('#qfb')?.classList.contains('ok')), 'the right answer is accepted');
  }
} catch (e) { failed = true; console.log('FAIL', e.message.split('\n')[0]); }
check(!errors.length, `no console or page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
process.exit(failed ? 1 : 0);
