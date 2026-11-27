// Turns the built level prototypes into one self-contained HTML file (JS and CSS inlined),
// plus a body-only fragment for publishing as a claude.ai artifact.
// Usage: node scripts/inline.mjs  (after `vite build`)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const page = resolve('dist/prototypes/levels/index.html');
let html = readFileSync(page, 'utf8');
const base = dirname(page);
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, src) =>
  `<script type="module">${readFileSync(join(base, src), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g, (_, href) =>
  `<style>${readFileSync(join(base, href), 'utf8')}</style>`);
writeFileSync('dist/runewise-levels.html', html);

// Artifact fragment: no doctype/html/head/body; title + fonts + style first, then body content and script.
const title = html.match(/<title>.*?<\/title>/s)[0];
const fonts = html.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/)[0];
const styles = [...html.matchAll(/<style>.*?<\/style>/gs)].map(m => m[0]).join('\n');
const scripts = [...html.matchAll(/<script type="module">.*?<\/script>/gs)].map(m => m[0]).join('\n');
const body = html.match(/<body>(.*?)<\/body>/s)[1].replace(/<script type="module">.*?<\/script>/gs, '').trim();
const frag = `${title}\n<meta name="claude:viewport-fit-sides" content="cover">\n${fonts}\n${styles}\n${body}\n${scripts}\n`;
writeFileSync('dist/levels-artifact.html', frag);
console.log('wrote dist/runewise-levels.html and dist/levels-artifact.html', (frag.length / 1024).toFixed(0) + ' KB');
