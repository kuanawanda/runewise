// Folds a built page (JS and CSS) into one self-contained HTML file, plus a body-only
// fragment for publishing as a claude.ai artifact.
// Usage: npx vite build --mode <entry> && node scripts/inline.mjs <entry>
//   writes dist/<entry>.html and dist/<entry>-artifact.html
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const PAGES = { game: 'index.html', levels: 'prototypes/levels/index.html', artsheet: 'prototypes/artsheet/index.html', curriculum: 'prototypes/curriculum/index.html', hd2d: 'prototypes/hd2d/index.html' };
const entry = process.argv[2] ?? 'game';
if (!PAGES[entry]) throw new Error(`unknown entry ${entry}`);
const page = join('dist', entry, PAGES[entry]);
let html = readFileSync(page, 'utf8');
const base = dirname(page);
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, src) =>
  `<script type="module">${readFileSync(join(base, src), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g, (_, href) =>
  `<style>${readFileSync(join(base, href), 'utf8')}</style>`);
if (/<script[^>]+src="\.{0,2}\//.test(html)) throw new Error('a local script was not inlined (shared chunk?)');
writeFileSync(`dist/${entry}.html`, html);

// Artifact fragment: no doctype/html/head/body; title, metas, fonts and styles first, then body and scripts.
// Find the real head/body by position: the inlined bundle can itself contain "<body>" text.
const headEnd = html.lastIndexOf('</head>');
const head = html.slice(0, headEnd);
const bodyStart = html.indexOf('>', html.indexOf('<body', headEnd)) + 1;
const bodyRaw = html.slice(bodyStart, html.lastIndexOf('</body>'));
const scriptRe = /<script(?: type="module")?>.*?<\/script>/gs;
const title = head.match(/<title>.*?<\/title>/s)?.[0] ?? '';
const fonts = (head.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/g) ?? []).join('\n');
const styles = [...head.matchAll(/<style>.*?<\/style>/gs)].map(m => m[0]).join('\n');
const headScripts = [...head.matchAll(scriptRe)].map(m => m[0]);
const bodyScripts = [...bodyRaw.matchAll(scriptRe)].map(m => m[0]);
const body = bodyRaw.replace(scriptRe, '').trim();
const frag = [title, '<meta name="claude:viewport-fit-sides" content="cover">', fonts, styles, body, ...bodyScripts, ...headScripts].join('\n');
writeFileSync(`dist/${entry}-artifact.html`, frag);
console.log(`wrote dist/${entry}.html and dist/${entry}-artifact.html (${(frag.length / 1024).toFixed(0)} KB)`);
