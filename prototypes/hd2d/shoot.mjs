// Screenshots of the HD-2D spike in headless Chromium (software GL, so FPS is not representative).
//   npx vite build --mode hd2d && node scripts/inline.mjs hd2d && node prototypes/hd2d/shoot.mjs
// Env: CHROME=/path/to/chromium, SHOTS=dir (default dist/shots-hd2d), W/H viewport,
//      GL=metal to use the real GPU instead of SwiftShader (then it only samples FPS, no shots).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const guess = join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const executablePath = process.env.CHROME || (existsSync(guess) ? guess : undefined);
const shots = resolve(process.env.SHOTS || 'dist/shots-hd2d');
mkdirSync(shots, { recursive: true });
const W = Number(process.env.W || 1300), H = Number(process.env.H || 820);

const gpu = process.env.GL === 'metal';
const args = gpu ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ executablePath, args });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall due to ReadPixels/.test(m.text())) errors.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', e => errors.push('pageerror: ' + String(e)));
await page.goto('file://' + resolve('dist/hd2d.html'));
await page.waitForFunction(() => window.__hd2d?.ready, null, { timeout: 60000 });

const wait = ms => page.waitForTimeout(ms);
const sampleFps = async label => { const f = []; for (let i = 0; i < 5; i++) { await wait(1000); f.push(await page.evaluate(() => window.__hd2d.stats.fps)); } console.log(label, f.join(',')); };
console.log('GL:', await page.evaluate(() => { const gl = window.__hd2d.renderer.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }));
if (gpu) {
  await wait(1500);
  await sampleFps('fps post on, mesh trees:'); await page.keyboard.press('KeyF');
  await sampleFps('fps post off, mesh trees:'); await page.keyboard.press('KeyT');
  await sampleFps('fps post off, card trees:'); await page.keyboard.press('KeyF');
  await sampleFps('fps post on, card trees:');
  await browser.close(); process.exit(0);
}
const stats = () => page.evaluate(() => ({ ...window.__hd2d.stats, hero: window.__hd2d.hero(), view: window.__hd2d.view() }));
const snap = async name => { await wait(2600); const s = await stats(); await page.screenshot({ path: join(shots, `${name}.png`) }); console.log(name, JSON.stringify(s)); };
const press = async key => { await page.keyboard.press(key); };
/** Holds a direction until the hero has taken n steps. */
const walk = async (key, n) => {
  for (let i = 0; i < n; i++) {
    const before = await page.evaluate(() => window.__hd2d.hero());
    await page.keyboard.down(key);
    await page.waitForFunction(b => { const h = window.__hd2d.hero(); return h.x !== b.x || h.y !== b.y; }, before, { timeout: 4000 }).catch(() => {});
    await page.keyboard.up(key);
    await page.waitForFunction(() => !window.__hd2d.hero().moving, null, { timeout: 4000 }).catch(() => {});
  }
};

await wait(2500);
await snap('01-start');
await walk('ArrowLeft', 3); await walk('ArrowUp', 3);
await snap('02-walked');
await press('KeyE');
await snap('03-rotated');
await press('KeyE');
await snap('04-rotated-180');
await press('KeyQ'); await press('KeyQ');
await press('KeyV');
await snap('05-topdown');
await press('KeyV'); await press('KeyT');
await snap('06-tree-cards');
await press('KeyT');
await walk('ArrowDown', 3); await walk('ArrowRight', 8); await walk('ArrowDown', 2); await walk('ArrowRight', 2);
await snap('07-well-pond');
await press('KeyT');
await snap('07b-pond-tree-cards');
await press('KeyT');
await press('KeyF');
await snap('08-no-post');
await press('KeyF');
// a mid-step frame, to see the walk cycle
await page.keyboard.down('ArrowDown'); await wait(60); await page.screenshot({ path: join(shots, '09-midstep.png') }); await page.keyboard.up('ArrowDown');
console.log('measure', JSON.stringify(await page.evaluate(() => window.__hd2d.measure())));
await sampleFps('fps post on:'); await page.keyboard.press('KeyF'); await sampleFps('fps post off:'); await page.keyboard.press('KeyF');
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
