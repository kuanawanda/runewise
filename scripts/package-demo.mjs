// Build an immutable game file and a tiny stable entry point for any static host.
// Usage: npm run package:demo -- [output-directory]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) throw new Error('Commit or stash source changes before packaging a traceable release.');
const commit = git('rev-parse', 'HEAD');
const run = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit' });
run('node_modules/typescript/bin/tsc', '--noEmit');
run('node_modules/vite/bin/vite.js', 'build', '--mode', 'game');
run('scripts/inline.mjs', 'game');
let html = readFileSync('dist/game.html', 'utf8');
// Use existing system-font fallbacks so the public demo makes no font requests.
html = html.replace(/<link\b[^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '');
// External chunks would break the two-file deployment contract.
if (/<script\b[^>]+src=|<link\b[^>]+(?:rel="(?:stylesheet|modulepreload)"|href="[^"\s]*\.css")/i.test(html)) {
  throw new Error('The bundle still references a script or stylesheet; review the packaging contract.');
}
const hash = data => createHash('sha256').update(data).digest('hex');
const filename = `runewise-${commit.slice(0, 12)}-${hash(html).slice(0, 8)}.html`;
const index = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Play Runewise</title></head>
<body><p>Opening Runewise… <a id="play" href="./${filename}">Play Runewise</a></p>
<script>const target = './${filename}' + location.search + location.hash; document.getElementById('play').href = target; location.replace(target);</script>
<noscript>JavaScript is required to play Runewise.</noscript></body></html>
`;
const output = resolve(process.argv[2] ?? 'dist/publish');
mkdirSync(output, { recursive: true });
const gamePath = resolve(output, filename);
if (existsSync(gamePath) && readFileSync(gamePath, 'utf8') !== html) throw new Error('Refusing to replace an immutable release with different content.');
writeFileSync(gamePath, html);
writeFileSync(resolve(output, 'index.html'), index);
const manifest = { project: 'runewise', commit, chapters: process.env.VITE_CHAPTERS || 'all', cloudBackup: process.env.VITE_SYNC_URL ? 'on' : 'off', entry: 'index.html', game: filename, files: {
  [filename]: { bytes: Buffer.byteLength(html), sha256: hash(html) },
  'index.html': { bytes: Buffer.byteLength(index), sha256: hash(index) },
} };
writeFileSync(resolve(output, 'release.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Release ${commit}\nUpload ${filename} first, then index.html.\nOutput: ${output}`);
