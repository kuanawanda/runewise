/**
 * Placeholder pixel art, ported from the browser demo. Everything is drawn into
 * canvases in code so the game runs with zero image files. When real art
 * arrives, BootScene loads PNG spritesheets under the same texture keys and this
 * file can be deleted: nothing else refers to how the pixels were made.
 */
import { makeRng, type Rng } from '../../learning/rng';

export const TILE = 16;

type G = CanvasRenderingContext2D;
const canvas = (w = TILE, h = TILE): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: w, height: h });
const ctx2d = (c: HTMLCanvasElement): G => c.getContext('2d')!;
const P = (g: G, x: number, y: number, col: string): void => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
const R = (g: G, x: number, y: number, w: number, h: number, col: string): void => { g.fillStyle = col; g.fillRect(x, y, w, h); };
function disc(g: G, cx: number, cy: number, r: number, col: string): void {
  g.fillStyle = col;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) g.fillRect(cx + x, cy + y, 1, 1);
}

/* ---------- sprites from character templates ---------- */
const TPL: Record<string, string[]> = {
  down: ['...kkkkkk...', '..khhhhhhk..', '.khhhhhhhhk.', '.khHhhhhHhk.', '.khsssssshk.', '.kssessessk.', '.kssssssssk.', '..kssssssk..',
    '..kaccccak..', '.kcccccccck.', 'ksccccccccsk', '.kCaaaaaaCk.', '.kppppppppk.', '..kppkkppk..', '..kbbkkbbk..', '..kkk..kkk..'],
  side: ['...kkkkkk...', '..khhhhhhk..', '.khhhhhhhhk.', '.khHhhhhhhk.', '.khhhsssssk.', '.khhssssesk.', '.khhssssssk.', '..kHssssk...',
    '..kaccccak..', '..kccccccck.', '..kccccsck..', '..kCaaaaCk..', '..kppppppk..', '..kppkkppk..', '..kbbkkbbk..', '..kkk..kkk..'],
  owl: ['..k......k..', '.kfk....kfk.', '.kffkkkkffk.', 'kffffffffffk', 'kfWWffffWWfk', 'kWeWkffkWeWk',
    'kfWWfyyfWWfk', 'kffFffyfFffk', '.kfFfFFfFfk.', '.kffFfFFffk.', '..kfffffffk.', '...kyk..kyk.'],
  shard: ['......kk......', '.....kllk.....', '....kllmdk....', '...kllmmddk...', '..kllmmmmddk..', '.kllwemmewddk.',
    '.kllmmmmmmddk.', '..kllmmmmddk..', '...kllmmddk...', '....klmmdk....', '.....kmdk.....', '......kk......'],
  crystal: ['....kk....', '...kllk...', '..kllmdk..', '..klmmdk..', '.kllmmddk.', '.klmmmddk.', '.kllmmddk.', '.klmmmddk.', '..klmmdk..', '..kllmdk..', '...klmk...', '....kk....'],
  broken: ['..........', '..........', '..........', '..........', '..........', '...k..k...', '..kmk.kdk.', '.klmdkmdk.', '.kllmmddk.', '..klmmdk..', '...klmk...', '....kk....'],
};
TPL.up = TPL.down!.map((r, i) => (i === 4 || i === 5 ? '.khhhhhhhhk.' : i === 6 ? '.kHhhhhhhHk.' : i === 7 ? '..kHHHHHHk..' : r));
const LEGS_B = ['..kppkkppk..', '...kbbbbk...', '...kkkkkk...'];
const BASE: Record<string, string> = { k: '#1a1426', s: '#f6c8a0', S: '#d9a07a', e: '#1a1426', W: '#f6efdc', y: '#f4c24f', w: '#ffffff' };
export const PAL: Record<string, Record<string, string>> = {
  hero: { h: '#e0603a', H: '#a8402a', c: '#2f9e8f', C: '#1f6e64', a: '#f4c24f', p: '#3b3f74', b: '#5a3a24' },
  hollis: { h: '#e4e0d8', H: '#aaa49a', c: '#6a4fa0', C: '#4a3578', a: '#f4c24f', p: '#4a3578', b: '#3a2a1a' },
  wren: { h: '#7a4a2a', H: '#5a3418', c: '#e07a8a', C: '#b0566a', a: '#f6efdc', p: '#7a5a7a', b: '#3a2a1a' },
  tamsin: { h: '#2a2238', H: '#151020', c: '#f0c040', C: '#c09020', a: '#e0603a', p: '#3b6aa0', b: '#3a2a1a' },
  fennick: { h: '#8a6a4a', H: '#5a4a3a', c: '#5a8a3a', C: '#3a6a2a', a: '#c9a46a', p: '#5a4a3a', b: '#3a2a1a' },
  owl: { f: '#c8a070', F: '#9a7048' },
  teal: { k: '#102a30', l: '#c8fff6', m: '#57d9c9', d: '#2a8a8a' },
  veil: { k: '#1a1030', l: '#c9b8f0', m: '#7a5ab8', d: '#3e2a70' },
  gold: { k: '#2a1a08', l: '#fff4c8', m: '#f4c24f', d: '#b07a20' },
  whole: { k: '#123a40', l: '#effffc', m: '#7fe8dc', d: '#2fa89c' },
  dull: { k: '#1a1e2c', l: '#9aa8b8', m: '#6a7890', d: '#46506a' },
};

function paint(tpl: string[], pal: Record<string, string>): HTMLCanvasElement {
  const c = canvas(tpl[0]!.length, tpl.length), g = ctx2d(c);
  tpl.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const col = pal[ch] ?? BASE[ch]; if (col) P(g, x, y, col); }));
  return c;
}
function flip(c: HTMLCanvasElement): HTMLCanvasElement {
  const o = canvas(c.width, c.height), g = ctx2d(o);
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return o;
}

export const PEOPLE = ['hero', 'hollis', 'wren', 'tamsin', 'fennick'] as const;
export type Person = (typeof PEOPLE)[number];
export type Facing = 'down' | 'up' | 'left' | 'right';

/** Texture key for a walking frame: person-dir-frame. */
export const personKey = (who: string, dir: Facing, frame: 0 | 1): string => `${who}-${dir}-${frame}`;

/** All sprite canvases keyed by texture key. */
export function buildSprites(): Record<string, HTMLCanvasElement> {
  const out: Record<string, HTMLCanvasElement> = {};
  const legs = (t: string[]): string[] => [...t.slice(0, 13), ...LEGS_B];
  for (const who of PEOPLE) {
    const pal = PAL[who]!;
    const down = [paint(TPL.down!, pal), paint(legs(TPL.down!), pal)];
    const up = [paint(TPL.up!, pal), paint(legs(TPL.up!), pal)];
    const right = [paint(TPL.side!, pal), paint(legs(TPL.side!), pal)];
    const frames: Record<Facing, HTMLCanvasElement[]> = { down, up, right, left: right.map(flip) };
    for (const dir of Object.keys(frames) as Facing[]) frames[dir].forEach((c, f) => (out[personKey(who, dir, f as 0 | 1)] = c));
  }
  out.owl = paint(TPL.owl!, PAL.owl!);
  for (const hue of ['teal', 'veil', 'gold']) out[`shard-${hue}`] = paint(TPL.shard!, PAL[hue]!);
  out['crystal-whole'] = paint(TPL.crystal!, PAL.whole!);
  out['crystal-broken'] = paint(TPL.broken!, PAL.dull!);
  return out;
}

/* ---------- tiles ---------- */
function grass(g: G, r: Rng): void {
  R(g, 0, 0, 16, 16, '#4f9a48');
  for (let i = 0; i < 14; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#5fb052');
  for (let i = 0; i < 10; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#3f8240');
  for (let i = 0; i < 3; i++) { const x = (r.next() * 15) | 0, y = 1 + ((r.next() * 13) | 0); P(g, x, y, '#79c965'); P(g, x, y + 1, '#5fb052'); }
}
function flower(g: G, x: number, y: number, col: string): void { P(g, x, y - 1, col); P(g, x - 1, y, col); P(g, x + 1, y, col); P(g, x, y + 1, col); P(g, x, y, '#f4c24f'); }
function dirt(g: G, r: Rng): void { R(g, 0, 0, 16, 16, '#c9a46a'); for (let i = 0; i < 14; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#b48c56'); for (let i = 0; i < 8; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#dcbb84'); }
function stone(g: G): void {
  R(g, 0, 0, 16, 16, '#b9b1a1'); const gr = '#8f8777', hi = '#d2cbbb';
  R(g, 0, 0, 16, 1, gr); R(g, 0, 8, 16, 1, gr); R(g, 0, 0, 1, 8, gr); R(g, 8, 0, 1, 8, gr); R(g, 4, 8, 1, 8, gr); R(g, 12, 8, 1, 8, gr);
  R(g, 1, 1, 6, 1, hi); R(g, 9, 1, 6, 1, hi); R(g, 5, 9, 6, 1, hi); R(g, 13, 9, 3, 1, hi); R(g, 0, 9, 4, 1, hi);
}
function wall(g: G): void { R(g, 0, 0, 16, 16, '#e6d1a6'); R(g, 0, 14, 16, 2, '#c4ac80'); R(g, 0, 0, 16, 2, '#7a5233'); R(g, 0, 0, 2, 16, '#7a5233'); R(g, 14, 0, 2, 16, '#7a5233'); }
function cfloor(g: G, r: Rng): void { R(g, 0, 0, 16, 16, '#3b3452'); for (let i = 0; i < 12; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#463e60'); for (let i = 0; i < 8; i++) P(g, (r.next() * 16) | 0, (r.next() * 16) | 0, '#2f2944'); }
function cwall(g: G, r: Rng): void { R(g, 0, 0, 16, 16, '#221d33'); for (let i = 0; i < 5; i++) { const x = (r.next() * 12) | 0, y = (r.next() * 13) | 0, w = 3 + ((r.next() * 4) | 0); R(g, x, y, w, 3, '#2f2946'); R(g, x, y, w, 1, '#453c64'); } }
function shard3(g: G, x: number, y: number, h: number, l: string, m: string, d: string): void { R(g, x, y + 1, 3, h - 1, m); R(g, x, y + 1, 1, h - 1, l); R(g, x + 2, y + 1, 1, h - 1, d); P(g, x + 1, y, l); }
function chest(g: G, open: boolean): void {
  grass(g, makeRng(5));
  if (open) { R(g, 3, 4, 10, 4, '#a8723a'); R(g, 3, 8, 10, 7, '#8a5a2a'); R(g, 4, 8, 8, 2, '#2a1a0a'); }
  else { R(g, 3, 7, 10, 8, '#8a5a2a'); R(g, 3, 7, 10, 3, '#a8723a'); R(g, 3, 10, 10, 1, '#5a3a1a'); R(g, 7, 9, 2, 3, '#f4c24f'); }
  R(g, 3, 15, 10, 1, '#3a2410');
}
function shrine(g: G, glow: string): void { stone(g); R(g, 4, 1, 8, 15, '#5f5c70'); R(g, 5, 1, 6, 14, '#7d7a8e'); R(g, 5, 1, 6, 1, '#a3a0b4'); R(g, 7, 3, 2, 1, glow); R(g, 6, 5, 4, 1, glow); R(g, 7, 7, 2, 1, glow); R(g, 6, 9, 1, 3, glow); R(g, 9, 9, 1, 3, glow); R(g, 7, 12, 2, 1, glow); }
function water(g: G, f: number): void { R(g, 0, 0, 16, 16, '#3a78cf'); for (let i = 0; i < 4; i++) { const y = 2 + i * 4, x = (i * 5 + f * 3) % 16; R(g, x, y, 4, 1, '#6aa6ea'); R(g, (x + 8) % 16, y + 2, 3, 1, '#5590df'); } }
function roof(g: G, top: boolean): void {
  R(g, 0, 0, 16, 16, '#b5543c');
  for (let y = 3; y < 16; y += 4) { R(g, 0, y, 16, 1, '#8a3a2a'); for (let x = y % 8 === 3 ? 0 : 4; x < 16; x += 8) R(g, x, y - 3, 1, 3, '#9c4632'); }
  if (top) { R(g, 0, 0, 16, 2, '#d9775a'); R(g, 0, 2, 16, 1, '#8a3a2a'); }
}

type Painter = (g: G, r: Rng) => void;
/** Map character → [number of random variants, painter]. */
const TDEF: Record<string, [number, Painter]> = {
  '.': [4, grass],
  ',': [3, (g, r) => { grass(g, r); for (let i = 0; i < 3; i++) flower(g, 2 + ((r.next() * 12) | 0), 2 + ((r.next() * 12) | 0), r.pick(['#ffffff', '#ff8aa0', '#c9b8f0'])); }],
  '"': [3, (g, r) => { grass(g, r); for (let i = 0; i < 6; i++) flower(g, 1 + ((r.next() * 14) | 0), 1 + ((r.next() * 14) | 0), r.pick(['#ffffff', '#ff8aa0', '#f4c24f', '#c9b8f0'])); }],
  '=': [4, dirt],
  s: [1, g => stone(g)],
  '#': [3, (g, r) => { grass(g, r); R(g, 6, 12, 4, 4, '#6b4226'); R(g, 6, 12, 1, 4, '#4e2f1a'); disc(g, 8, 7, 7, '#1b4426'); disc(g, 8, 7, 6, '#2e6b39'); disc(g, 7, 6, 4, '#3d8746'); for (let i = 0; i < 6; i++) P(g, 3 + ((r.next() * 8) | 0), 2 + ((r.next() * 6) | 0), '#58a85a'); for (let i = 0; i < 5; i++) P(g, 5 + ((r.next() * 8) | 0), 8 + ((r.next() * 4) | 0), '#24552f'); }],
  b: [2, (g, r) => { grass(g, r); disc(g, 8, 9, 6, '#1b4426'); disc(g, 8, 9, 5, '#3a7f40'); disc(g, 7, 8, 3, '#4c9a50'); for (let i = 0; i < 3; i++) P(g, 4 + ((r.next() * 8) | 0), 6 + ((r.next() * 6) | 0), '#e0603a'); }],
  r: [1, (g, r) => { grass(g, r); disc(g, 8, 10, 5, '#4a4856'); disc(g, 7, 9, 4, '#7d7a88'); R(g, 5, 7, 3, 1, '#a3a0ac'); }],
  W: [1, g => wall(g)],
  w: [1, g => { wall(g); R(g, 4, 4, 8, 7, '#7a5233'); R(g, 5, 5, 6, 5, '#2b4366'); R(g, 5, 5, 2, 2, '#9cc8ee'); R(g, 8, 5, 1, 5, '#7a5233'); R(g, 5, 7, 6, 1, '#7a5233'); }],
  D: [1, g => { wall(g); R(g, 4, 3, 8, 13, '#5a361e'); R(g, 5, 4, 6, 12, '#7a4a28'); R(g, 7, 4, 1, 12, '#5a361e'); P(g, 10, 10, '#f4c24f'); }],
  f: [1, (g, r) => { grass(g, r); R(g, 1, 5, 2, 10, '#7a5233'); R(g, 13, 5, 2, 10, '#7a5233'); R(g, 0, 7, 16, 2, '#a0703f'); R(g, 0, 11, 16, 2, '#a0703f'); }],
  O: [1, (g, r) => { grass(g, r); disc(g, 8, 9, 7, '#5d5a58'); disc(g, 8, 9, 6, '#8d8a86'); disc(g, 8, 9, 4, '#1d2a44'); P(g, 6, 7, '#4a6a9a'); P(g, 7, 7, '#4a6a9a'); }],
  T: [1, (g, r) => { grass(g, r); R(g, 7, 9, 2, 7, '#6b4226'); R(g, 2, 3, 12, 7, '#7a5233'); R(g, 3, 4, 10, 5, '#c99a5a'); R(g, 4, 5, 8, 1, '#7a5233'); R(g, 4, 7, 6, 1, '#7a5233'); }],
  P: [1, g => { stone(g); R(g, 3, 8, 10, 8, '#7d7668'); R(g, 2, 7, 12, 2, '#a39c8c'); R(g, 4, 11, 8, 1, '#5d574b'); R(g, 4, 13, 8, 1, '#5d574b'); }],
  c: [4, cfloor],
  C: [3, cwall],
  x: [2, (g, r) => { cfloor(g, r); shard3(g, 3, 6, 9, '#c8fff6', '#57d9c9', '#2a8a8a'); shard3(g, 8, 2, 13, '#c8fff6', '#57d9c9', '#2a8a8a'); shard3(g, 12, 8, 7, '#e8c8ff', '#9a5ad8', '#4a2080'); }],
  E: [1, (g, r) => { cwall(g, r); R(g, 3, 5, 10, 11, '#0a0814'); R(g, 4, 4, 8, 1, '#0a0814'); R(g, 5, 3, 6, 1, '#0a0814'); }],
};

/** Tiles the player can't walk through. */
export const SOLID = new Set([...'#b~RWwDfOTPCxSXr']);

/**
 * One tileset image plus a lookup from map characters to tile indices.
 * Special tiles: '~' water (2 animation frames), 'R' roof (plain, ridge),
 * 'S' shrine (dormant, awakened), 'X' chest (closed, open).
 */
export interface Tileset {
  image: HTMLCanvasElement;
  index: Record<string, number[]>;
}

export function buildTileset(): Tileset {
  const tiles: HTMLCanvasElement[] = [];
  const index: Record<string, number[]> = {};
  const add = (ch: string, c: HTMLCanvasElement): void => { (index[ch] ??= []).push(tiles.length); tiles.push(c); };
  for (const [ch, [n, fn]] of Object.entries(TDEF))
    for (let v = 0; v < n; v++) { const c = canvas(); fn(ctx2d(c), makeRng(ch.charCodeAt(0) * 97 + v * 7919)); add(ch, c); }
  for (const f of [0, 1]) { const c = canvas(); water(ctx2d(c), f); add('~', c); }
  for (const top of [false, true]) { const c = canvas(); roof(ctx2d(c), top); add('R', c); }
  for (const glow of ['#f4c24f', '#57d9c9']) { const c = canvas(); shrine(ctx2d(c), glow); add('S', c); }
  for (const open of [false, true]) { const c = canvas(); chest(ctx2d(c), open); add('X', c); }

  const cols = 8, rows = Math.ceil(tiles.length / cols);
  const image = canvas(cols * TILE, rows * TILE), g = ctx2d(image);
  tiles.forEach((t, i) => g.drawImage(t, (i % cols) * TILE, Math.floor(i / cols) * TILE));
  return { image, index };
}
