// Renders the current in-game code art (src/art/walkers.ts) so the gallery can show it next to the
// new directions. Reads the TypeScript sources and runs them with Node's built-in type stripping.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export async function baselineArt() {
  try {
    const cel = readFileSync(join(root, 'src/art/cel.ts'), 'utf8');
    const walkers = readFileSync(join(root, 'src/art/walkers.ts'), 'utf8').replace(/^import .*$/m, '');
    const js = stripTypeScriptTypes(cel + '\n' + walkers);
    const m = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
    const strip = s => s.replace(/<svg[^>]*viewBox="([^"]*)"[^>]*>/, '<svg viewBox="$1" xmlns="http://www.w3.org/2000/svg">');
    return {
      heroDown: strip(m.walkerSvg(m.LOOKS.hero, 'down', 0)),
      heroRight: strip(m.walkerSvg(m.LOOKS.hero, 'right', 0)),
      heroUp: strip(m.walkerSvg(m.LOOKS.hero, 'up', 0)),
      wren: strip(m.walkerSvg(m.LOOKS.wren, 'down', 0)),
      hollis: strip(m.walkerSvg(m.LOOKS.hollis, 'down', 0)),
      owl: strip(m.owlWalkerSvg(0)),
      shard: strip(m.shardlingSvg('teal')),
      boss: strip(m.gloomshardSvg()),
    };
  } catch (e) {
    console.warn('baseline art unavailable:', e.message);
    return null;
  }
}
