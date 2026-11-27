/**
 * The demo's three maps, built in code. Each map is a grid of characters (see
 * the tile legend in game/art/placeholder.ts) plus NPCs, foes and exits.
 * Later these become Tiled (.tmj) files that Sue can paint in the Tiled editor;
 * MapDef is the shape the game expects either way.
 */
import { makeRng } from '../learning/rng';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface NpcDef { id: string; x: number; y: number; sprite: string; dir: Dir }
export interface FoeDef { id: string; x: number; y: number; hue: 'teal' | 'veil' | 'gold' }
export interface ExitDef { x: number; y: number; to: string; tx: number; ty: number; dir: Dir }

export interface MapDef {
  id: string;
  name: string;
  w: number;
  h: number;
  /** rows of tile characters */
  tiles: string[][];
  npcs: NpcDef[];
  foes: FoeDef[];
  exits: ExitDef[];
  crystal?: { x: number; y: number };
  dark?: boolean;
  start: { x: number; y: number; dir: Dir };
}

function newMap(id: string, name: string, w: number, h: number, fill: string): MapDef {
  return { id, name, w, h, tiles: Array.from({ length: h }, () => Array<string>(w).fill(fill)), npcs: [], foes: [], exits: [], start: { x: 1, y: 1, dir: 'down' } };
}
const put = (m: MapDef, x: number, y: number, c: string): void => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y]![x] = c; };
const fillR = (m: MapDef, x: number, y: number, w: number, h: number, c: string): void => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(m, i, j, c); };
function line(m: MapDef, pts: [number, number][], c: string): void {
  for (let k = 1; k < pts.length; k++) {
    let [x0, y0] = pts[k - 1]!;
    const [x1, y1] = pts[k]!;
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
    put(m, x0, y0, c);
    while (x0 !== x1 || y0 !== y1) { x0 += dx; y0 += dy; put(m, x0, y0, c); }
  }
}
function house(m: MapDef, x: number, y: number): void { fillR(m, x, y, 5, 2, 'R'); ['W', 'w', 'D', 'w', 'W'].forEach((c, i) => put(m, x + i, y + 2, c)); }
function border(m: MapDef, c: string): void { fillR(m, 0, 0, m.w, 1, c); fillR(m, 0, m.h - 1, m.w, 1, c); fillR(m, 0, 0, 1, m.h, c); fillR(m, m.w - 1, 0, 1, m.h, c); }
function scatter(m: MapDef, c: string, p: number, seed: number, ok?: (x: number, y: number) => boolean): void {
  const r = makeRng(seed);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.tiles[y]![x] === '.' && (!ok || ok(x, y)) && r.next() < p) m.tiles[y]![x] = c;
}

function village(): MapDef {
  const m = newMap('village', 'Brightwater Village', 32, 20, '.');
  border(m, '#');
  scatter(m, '#', 0.55, 11, (x, y) => x === 1 || y === 1 || x === 30 || y === 18);
  house(m, 3, 2); house(m, 23, 2); house(m, 3, 13);
  fillR(m, 11, 7, 10, 6, 's'); put(m, 15, 9, 'P'); put(m, 19, 11, 'O');
  scatter(m, ',', 0.12, 12); scatter(m, '"', 0.03, 13);
  line(m, [[5, 5], [5, 8], [10, 8]], '='); line(m, [[25, 5], [25, 7], [21, 7]], '='); line(m, [[21, 10], [31, 10]], '=');
  line(m, [[5, 16], [5, 17], [15, 17], [15, 13]], '=');
  fillR(m, 9, 14, 4, 2, '"'); line(m, [[9, 13], [12, 13]], 'f');
  fillR(m, 23, 14, 6, 4, '~'); put(m, 8, 4, 'T');
  ([[9, 2], [20, 3], [28, 8], [2, 10], [29, 12]] as const).forEach(([x, y]) => put(m, x, y, 'b'));
  for (let y = 9; y <= 11; y++) put(m, 30, y, y === 10 ? '=' : '.');
  put(m, 31, 10, '=');
  m.npcs = [
    { id: 'hollis', x: 14, y: 10, sprite: 'hollis', dir: 'down' },
    { id: 'wren', x: 7, y: 5, sprite: 'wren', dir: 'down' },
    { id: 'tamsin', x: 21, y: 12, sprite: 'tamsin', dir: 'left' },
  ];
  m.exits = [{ x: 31, y: 10, to: 'forest', tx: 1, ty: 9, dir: 'right' }];
  m.crystal = { x: 15, y: 9 };
  m.start = { x: 15, y: 11, dir: 'up' };
  return m;
}

function forest(): MapDef {
  const m = newMap('forest', 'Whisperwood', 48, 18, '.');
  border(m, '#');
  const path: [number, number][] = [[0, 9], [8, 9], [8, 5], [18, 5], [18, 12], [28, 12], [28, 7], [38, 7], [38, 10], [42, 10]];
  const keep = newMap('keep', '', 48, 18, '');
  line(keep, path, '1');
  const clear: [number, number, number, number][] = [[20, 8, 7, 4], [11, 6, 3, 3], [30, 4, 5, 3]];
  clear.forEach(([x, y, w, h]) => fillR(keep, x, y, w, h, '1'));
  const near = (x: number, y: number): boolean => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (keep.tiles[y + j]?.[x + i] === '1') return true;
    return false;
  };
  scatter(m, '#', 0.62, 21, (x, y) => !near(x, y));
  scatter(m, ',', 0.16, 22); scatter(m, '"', 0.05, 23);
  scatter(m, 'b', 0.05, 24, (x, y) => !near(x, y)); scatter(m, 'r', 0.03, 25, (x, y) => !near(x, y));
  clear.forEach(([x, y, w, h]) => fillR(m, x, y, w, h, '.'));
  line(m, path, '=');
  fillR(m, 21, 9, 5, 3, 's'); put(m, 23, 9, 'S'); put(m, 12, 8, 'X');
  fillR(m, 43, 6, 5, 8, 'C'); put(m, 43, 10, 'E');
  m.npcs = [{ id: 'fennick', x: 32, y: 5, sprite: 'fennick', dir: 'down' }];
  m.foes = [
    { id: 'forest:e1', x: 13, y: 5, hue: 'teal' },
    { id: 'forest:e2', x: 18, y: 9, hue: 'veil' },
    { id: 'forest:e3', x: 33, y: 7, hue: 'gold' },
    { id: 'forest:e4', x: 38, y: 9, hue: 'veil' },
  ];
  m.exits = [
    { x: 0, y: 9, to: 'village', tx: 30, ty: 10, dir: 'left' },
    { x: 43, y: 10, to: 'cave', tx: 11, ty: 13, dir: 'up' },
  ];
  m.start = { x: 1, y: 9, dir: 'right' };
  return m;
}

function cave(): MapDef {
  const m = newMap('cave', 'Glimmerdeep Cave', 22, 15, 'c');
  border(m, 'C'); fillR(m, 0, 0, 22, 2, 'C');
  const r = makeRng(31);
  for (let y = 2; y < 14; y++) for (let x = 1; x < 21; x++) {
    const edge = x === 1 || x === 20 || y === 2 || y === 13;
    if (edge && r.next() < 0.35) put(m, x, y, 'x');
  }
  fillR(m, 9, 3, 5, 2, 'c'); put(m, 11, 3, 'P'); put(m, 11, 14, 'E'); fillR(m, 10, 12, 3, 2, 'c');
  m.dark = true;
  m.exits = [{ x: 11, y: 14, to: 'forest', tx: 42, ty: 10, dir: 'left' }];
  m.crystal = { x: 11, y: 3 };
  m.start = { x: 11, y: 13, dir: 'up' };
  return m;
}

export const MAPS: Record<string, MapDef> = { village: village(), forest: forest(), cave: cave() };
export const START_MAP = 'village';
