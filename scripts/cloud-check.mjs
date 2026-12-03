// End-to-end check of cloud backup against an inbox (a local fake by default).
//   VITE_SYNC_URL=http://127.0.0.1:8765/exec npx vite build --mode game && node scripts/cloud-check.mjs
//   GAME=<url or path of a built game> INBOX=real node scripts/cloud-check.mjs   (CLOUD_TEST_KEY must be set: the "test" player's key)
// Opens the game with a #sync= setup link in a fresh browser, starts a new game,
// and checks that a backup arrives with the right shape.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const real = process.env.INBOX === 'real';
const key = process.env.CLOUD_TEST_KEY || 'local-fake-key-0123456789';
const game = process.env.GAME || 'file://' + resolve('dist/game.html');
let failed = false;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed = true; };

const got = [];
let server;
if (!real) {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      if (req.method === 'POST') got.push({ type: req.headers['content-type'], body });
      res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
      res.end(JSON.stringify({ ok: true, name: `fake-${got.length}.json` }));
    });
  });
  await new Promise(r => server.listen(8765, '127.0.0.1', r));
}

const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath: process.env.CHROME || (existsSync(guess) ? guess : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [], warns = [];
try {
  const p = await browser.newPage({ viewport: { width: 1300, height: 820 } });
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning' && /cloud/.test(m.text())) warns.push(m.text()); });
  await p.addInitScript(`window.__RW_TEST__ = true;`);
  await p.goto(`${game}#sync=test.${key}`, { timeout: 120000 });
  await p.waitForSelector('#title:not([hidden]) [data-new]', { timeout: 120000 });
  const note = await p.textContent('#title');
  check(/Cloud backup is on for test/.test(note ?? ''), 'the setup link turns backup on and says so');
  check(await p.evaluate(() => location.hash === ''), 'the key leaves the address bar');
  await p.click('#title [data-new] >> nth=0');
  await p.fill('#nameIn', 'Cloudy');
  await p.click('#startBtn');
  if (real) {
    await p.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('rw-cloud-state') ?? '{}').lastTryAt; } catch { return false; } }, null, { timeout: 90000 });
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('rw-cloud-state')));
    check(!!st.lastOkAt && !st.lastError, `the real inbox took the backup${st.lastError ? ` (error: ${st.lastError})` : ''}`);
  } else {
    const t0 = Date.now();
    while (!got.length && Date.now() - t0 < 90000) await p.waitForTimeout(250);
    check(got.length >= 1, 'a backup was sent when the game started');
    if (got.length) {
      const m = JSON.parse(got[0].body);
      check(/^text\/plain/.test(got[0].type ?? ''), `sent as text/plain, so there's no CORS preflight (${got[0].type})`);
      check(m.app === 'runewise' && m.player === 'test' && m.key === key && m.reason === 'start', `envelope: player ${m.player}, reason ${m.reason}`);
      check(m.data?.kind === 'save-export' && m.data?.save?.hero?.name === 'Cloudy' && Array.isArray(m.data?.log), 'the full backup is inside (save + learning log)');
    }
    await p.waitForTimeout(500);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('rw-cloud-state') ?? '{}'));
    check(!!st.lastOkAt && st.slot === 0, 'the game remembers the backup went through');
  }
  check(!warns.length, `no backup warnings${warns.length ? `: ${warns.join(' | ')}` : ''}`);
} catch (e) { failed = true; console.log('FAIL', e.message.split('\n')[0]); }
check(!errors.length, `no console or page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
server?.close();
process.exit(failed ? 1 : 0);
