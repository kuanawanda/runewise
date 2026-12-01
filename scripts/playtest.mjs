// Real-time automated playthrough: opens the built game in headless Chromium, runs
// scripts/gamebot.js inside the page, streams its log, and saves screenshots the bot asks for.
//   npx vite build --mode game && node scripts/inline.mjs game && node scripts/playtest.mjs
// Env: CHROME=/path/to/chromium (defaults to Playwright's cached build), SHOTS=dir (default dist/shots),
//      SNAP=label1,label2 (moments to screenshot; default: a standard set), STOP=label (halt there),
//      SCENARIO=cave (start from the #cave shortcut: gate lesson, boss, Lumen puzzle, finale, report),
//      SCENARIO=defeat (like cave, but lose to the boss first: rewind, respawn, a different lesson variant).
//      SCENARIO=ch2 (or any scripts/bots/<name>.js): a chapter's own bot, starting from the #<name> demo link.
//      EXPORT=file.json: after a full run, write slot 1's backup there (what "Back up a save" gives), e.g. for playtest saves.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const executablePath = process.env.CHROME || (existsSync(guess) ? guess : undefined);
const shots = resolve(process.env.SHOTS || 'dist/shots');
mkdirSync(shots, { recursive: true });
const snapList = (process.env.SNAP ?? 'village,dialog,battlemenu,runes,riddle:addLike,dice,diceResult,shop,talents,cave,map,realm,defeat,puzzle,report').split(',').filter(Boolean);

const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1300, height: 820 } });
const errors = [];
page.on('console', m => { const t = m.text(); if (t.startsWith('BOT')) console.log(t); else if (m.type() === 'error') errors.push(t); });
page.on('pageerror', e => { errors.push(String(e)); console.log('PAGE ERROR', String(e).slice(0, 300)); });
let snapped = 0;
await page.exposeFunction('__snap', async label => {
  if (!snapList.includes(label)) return;
  const i = snapList.indexOf(label);
  snapList[i] = `done:${label}`;
  await page.screenshot({ path: join(shots, `${String(++snapped).padStart(2, '0')}-${label.replace(/[^a-z0-9]+/gi, '_')}.png`) });
});
await page.addInitScript(`window.__RW_TEST__ = true; window.__BOT_STOP = ${JSON.stringify(process.env.STOP || '')}; window.__BOT_SCENARIO = ${JSON.stringify(process.env.SCENARIO || '')};`);
const scen = process.env.SCENARIO || '';
const plugFile = scen && existsSync(`scripts/bots/${scen}.js`) ? `scripts/bots/${scen}.js` : '';
await page.goto('file://' + resolve('dist/game.html') + (['cave', 'defeat'].includes(scen) ? '#cave' : plugFile ? `#${scen}` : ''));
if (plugFile) await page.addScriptTag({ content: readFileSync(plugFile, 'utf8') });
const done = new Promise(res => page.on('console', m => { if (/^BOT (DONE|FAILED|STOPPED)/.test(m.text())) res(m.text()); }));
await page.addScriptTag({ content: readFileSync('scripts/gamebot.js', 'utf8') });
const result = await Promise.race([done, new Promise(r => setTimeout(() => r('TIMEOUT'), Number(process.env.TIMEOUT || 900000)))]);
if (String(result).startsWith('BOT STOPPED')) await page.screenshot({ path: join(shots, 'stopped.png') });
if (process.env.EXPORT && String(result).startsWith('BOT DONE')) {
  const text = await page.evaluate(() => window.__rwg.G.saves.exportSlot(0));
  writeFileSync(process.env.EXPORT, text);
  console.log('EXPORTED', process.env.EXPORT, `${text.length} chars`);
}
console.log('RESULT', result, '| page errors:', errors.length ? errors.slice(0, 5) : 'none');
await browser.close();
process.exit(String(result).startsWith('BOT DONE') && !errors.length ? 0 : 1);
