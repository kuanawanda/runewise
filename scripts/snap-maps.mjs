// Screenshots of the world at chosen spots, for checking art and maps.
//   START=ch2 SPOTS=ch2-docks:15:10:up,ch2-hold:11:12:up node scripts/snap-maps.mjs [out-dir]
// START is the demo link to open (#forest, #cave, #ch2...). Each spot is map:x:y:dir.
// FX=1 keeps camera effects on (they're off by default for software rendering).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const executablePath = process.env.CHROME || (existsSync(guess) ? guess : undefined);
const out = resolve(process.argv[2] || 'dist/shots-maps');
mkdirSync(out, { recursive: true });
const spots = (process.env.SPOTS || 'village:15:11:up').split(',');
const b = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1300, height: 820 } });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
await p.addInitScript(`window.__RW_TEST__ = true; try { localStorage.setItem('rw-fx', '${process.env.FX ?? '0'}'); } catch {}`);
await p.goto('file://' + resolve('dist/game.html') + '#' + (process.env.START || 'forest'), { timeout: 180000 });
await p.waitForFunction(() => window.__rwg && window.__rwg.G.mode !== 'boot' && window.__rwg.G.mode !== 'title', null, { timeout: 120000 });
await p.waitForTimeout(1500);
for (const s of spots) {
  const [map, x, y, dir] = s.split(':');
  // goMap only resolves after the map's enter scene, which waits for input: don't await it here.
  await p.evaluate(([map, x, y, dir]) => { const w = window.__rwg.world(); if (w.def.id === map) w.place(+x, +y, dir); else void w.goMap(map, +x, +y, dir); }, [map, x, y, dir]);
  await p.waitForFunction(m => window.__rwg.world()?.def?.id === m, map, { timeout: 60000 });
  await p.waitForTimeout(1500);
  // entering a map for the first time may start a scene: click through it
  for (let i = 0; i < 150; i++) {
    const st = await p.evaluate(() => ({ mode: window.__rwg.G.mode, dialog: !document.querySelector('#dialog').hidden, choices: document.querySelectorAll('#choices .mbtn').length, quiz: !document.querySelector('#quiz').hidden }));
    if (st.mode === 'explore' && !st.dialog) break;
    if (st.quiz) break; // a lesson riddle: leave it on screen
    if (st.choices) await p.click('#choices .mbtn >> nth=0'); else await p.keyboard.press('Space');
    await p.waitForTimeout(120);
  }
  await p.evaluate(([x, y, dir]) => window.__rwg.world().place(+x, +y, dir), [x, y, dir]);
  await p.waitForTimeout(700);
  await p.evaluate(() => { for (const id of ['#dialog', '#toasts']) { const e = document.querySelector(id); if (e) e.style.visibility = 'hidden'; } });
  await p.screenshot({ path: `${out}/${s.replace(/:/g, '_')}.png`, timeout: 150000 });
  await p.evaluate(() => { for (const id of ['#dialog', '#toasts']) { const e = document.querySelector(id); if (e) e.style.visibility = ''; } });
  console.log('shot', s);
}
console.log(errs.length ? `page errors: ${errs.slice(0, 3).join(' | ')}` : 'no page errors');
await b.close();
