// Screenshots of the concept gallery in headless Chromium.
//   node concept/shoot.mjs [outdir]   (run from the repo root or anywhere)
// Env: W (viewport width, default 1440), SECTIONS=1 to also capture each section on its own.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const executablePath = process.env.CHROME || (existsSync(guess) ? guess : undefined);
const out = resolve(process.argv[2] || join(here, 'shots'));
mkdirSync(out, { recursive: true });
const W = Number(process.env.W || 1440);
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: W, height: 900 }, deviceScaleFactor: Number(process.env.DPR || 1) });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('file://' + join(here, 'index.html'), { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family));
console.log('fonts loaded:', [...new Set(fonts)].join(', ') || 'none');
const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
console.log('viewport', W, 'scrollWidth', scrollW, scrollW > W ? 'HORIZONTAL OVERFLOW' : 'ok');
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const ids = await page.evaluate(() => [...document.querySelectorAll('[data-shot]')].map(e => e.dataset.shot));
for (const id of ids) {
  if (only && !only.some(o => id.startsWith(o))) continue;
  const el = await page.$(`[data-shot="${id}"]`);
  await el.screenshot({ path: join(out, `${W}-${id}.png`) });
}
if (!only) { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(2500); await page.screenshot({ path: join(out, `${W}-top.png`) }); }
if (process.env.FULL) await page.screenshot({ path: join(out, `${W}-full.png`), fullPage: true });
console.log('errors:', errors.length ? errors.slice(0, 5) : 'none', '| shots in', out);
await browser.close();
