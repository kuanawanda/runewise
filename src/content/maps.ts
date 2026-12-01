/**
 * Chapter 1 maps. Each map is a ground grid (one character per 64px tile) plus
 * props (trees, houses, chests...), NPCs, foes, exits and triggers. Later these
 * become Tiled (.tmj) files painted in the Tiled editor; MapDef is the shape the
 * game expects either way.
 *
 * Ground legend: . grass  , flowers  " more flowers  g forest floor  = path
 *                s stone  p plaza  ~ water  c cave floor  C cave wall
 *                H high ground (a raised, tree-covered border; 3/4 view draws its cliff)
 */
import { makeRng } from '../learning/rng';
import type { PropKind } from '../art/world';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface PropDef {
  kind: PropKind;
  x: number;
  y: number;
  /** Stable id for interactive props (chests, checks, signs). */
  id?: string;
}
export interface NpcDef { id: string; x: number; y: number; look: string; dir: Dir }
export interface FoeDef { id: string; key: string; x: number; y: number }
export interface ExitDef { x: number; y: number; to: string; tx: number; ty: number; dir: Dir }

export interface MapDef {
  id: string;
  name: string;
  w: number;
  h: number;
  ground: string[][];
  props: PropDef[];
  npcs: NpcDef[];
  foes: FoeDef[];
  exits: ExitDef[];
  dark?: boolean;
  /** Battle backdrop key (see art/battlers.ts defineBackdrop). */
  battle: string;
  /** A boss standing on the map until its flag is set. It blocks the 3×3 tiles around it. */
  boss?: { x: number; y: number; sprite: string; flag: string; minis?: string; scale?: number };
  start: { x: number; y: number; dir: Dir };
}

/** Footprint in tiles (w×h from x,y) for props bigger than one tile. */
export const FOOTPRINT: Partial<Record<PropKind, [number, number]>> = { house: [5, 3], bakery: [5, 3], elderhouse: [5, 3] };
/** Props you can walk over or through. */
export const WALKABLE_PROPS = new Set<PropKind>(['bridge', 'caveMouth', 'chestOpen', 'runegateOpen']);

function newMap(id: string, name: string, w: number, h: number, fill: string, battle: MapDef['battle']): MapDef {
  return { id, name, w, h, ground: Array.from({ length: h }, () => Array<string>(w).fill(fill)), props: [], npcs: [], foes: [], exits: [], battle, start: { x: 1, y: 1, dir: 'down' } };
}
const inb = (m: MapDef, x: number, y: number): boolean => x >= 0 && y >= 0 && x < m.w && y < m.h;
const put = (m: MapDef, x: number, y: number, c: string): void => { if (inb(m, x, y)) m.ground[y]![x] = c; };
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

/** Grid of booleans for "a prop already stands here". */
function occupied(m: MapDef): boolean[][] {
  const o = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
  for (const p of m.props) {
    const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inb(m, p.x + i, p.y + j)) o[p.y + j]![p.x + i] = true;
  }
  return o;
}
function scatterProps(m: MapDef, kinds: PropKind[], p: number, seed: number, ok: (x: number, y: number) => boolean): void {
  const r = makeRng(seed), o = occupied(m);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++)
    if (!o[y]![x] && ok(x, y) && r.next() < p) { m.props.push({ kind: r.pick(kinds), x, y }); o[y]![x] = true; }
}
function scatterGround(m: MapDef, from: string, to: string, p: number, seed: number): void {
  const r = makeRng(seed);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y]![x] === from && r.next() < p) m.ground[y]![x] = to;
}
const ring = (m: MapDef, x: number, y: number): boolean => x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1;
/** Raises the tree-covered map border into high ground, except at exits and cave rock. */
function raiseBorder(m: MapDef): void {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++)
    if (ring(m, x, y) && m.ground[y]![x] !== 'C' && !m.exits.some(e => e.x === x && e.y === y)) m.ground[y]![x] = 'H';
}

function village(): MapDef {
  const m = newMap('village', 'Emberfall Village', 32, 20, '.', 'village');
  fillR(m, 11, 7, 10, 6, 'p');
  line(m, [[5, 5], [5, 8], [10, 8]], '='); line(m, [[25, 5], [25, 7], [21, 7]], '='); line(m, [[21, 10], [31, 10]], '=');
  line(m, [[5, 16], [5, 17], [15, 17], [15, 13]], '=');
  fillR(m, 9, 14, 4, 2, '"');
  fillR(m, 23, 14, 6, 4, '~');
  m.props.push({ kind: 'bakery', x: 3, y: 2, id: 'bakery' }, { kind: 'elderhouse', x: 23, y: 2, id: 'elderhouse' }, { kind: 'house', x: 3, y: 13, id: 'house' });
  m.props.push({ kind: 'pedestal', x: 15, y: 9, id: 'lumen' }, { kind: 'well', x: 19, y: 11, id: 'well' }, { kind: 'sign', x: 8, y: 4, id: 'bakerySign' }, { kind: 'board', x: 12, y: 8, id: 'board' });
  for (let x = 9; x <= 12; x++) m.props.push({ kind: 'fence', x, y: 13 });
  for (const [x, y] of [[9, 2], [20, 3], [28, 8], [2, 10], [29, 12]] as const) m.props.push({ kind: 'bush', x, y });
  // the border is a wall of trees, thinning inward
  scatterProps(m, ['tree', 'tree', 'pine'], 1, 11, (x, y) => ring(m, x, y) && !(x === 31 && y === 10));
  scatterProps(m, ['tree', 'pine', 'bush'], 0.5, 12, (x, y) => (x === 1 || y === 1 || x === 30 || y === 18) && m.ground[y]![x] === '.' && !(y >= 9 && y <= 11 && x === 30));
  scatterGround(m, '.', ',', 0.12, 13); scatterGround(m, '.', '"', 0.03, 14);
  m.npcs = [
    { id: 'hollis', x: 14, y: 10, look: 'hollis', dir: 'down' },
    { id: 'wren', x: 7, y: 5, look: 'wren', dir: 'down' },
    { id: 'tamsin', x: 21, y: 12, look: 'tamsin', dir: 'left' },
  ];
  m.exits = [{ x: 31, y: 10, to: 'forest', tx: 1, ty: 9, dir: 'right' }];
  m.start = { x: 15, y: 11, dir: 'up' };
  raiseBorder(m);
  return m;
}

/** Where the road to Brightwater Docks leaves Whisperwood: it forks off the cave path at x, and runs east along y. */
export const DOCKS_FORK_X = 40, DOCKS_ROAD_Y = 15;

function forest(): MapDef {
  const m = newMap('forest', 'Whisperwood', 48, 18, 'g', 'forest');
  const path: [number, number][] = [[0, 9], [8, 9], [8, 5], [18, 5], [18, 12], [28, 12], [28, 7], [38, 7], [38, 10], [42, 10]];
  const keep = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
  const mark = (x: number, y: number, w: number, h: number): void => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) keep[j]![i] = true; };
  for (let k = 1; k < path.length; k++) {
    const [x0, y0] = path[k - 1]!, [x1, y1] = path[k]!;
    mark(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1);
  }
  const clearings: [number, number, number, number][] = [[20, 8, 7, 4], [11, 6, 3, 3], [30, 4, 5, 3], [36, 2, 3, 5], [41, 1, 6, 4], [22, 14, 3, 3]];
  for (const c of clearings) mark(...c);
  mark(23, 13, 1, 1);
  const near = (x: number, y: number): boolean => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (keep[y + j]?.[x + i]) return true; return false; };
  line(m, path, '=');
  fillR(m, 21, 9, 5, 3, 's');
  fillR(m, 39, 1, 2, 5, '~');
  fillR(m, 43, 6, 5, 8, 'C');
  scatterGround(m, 'g', ',', 0.1, 22);
  // landmarks and secrets
  m.props.push({ kind: 'shrine', x: 23, y: 9, id: 'shrine' }, { kind: 'chest', x: 12, y: 8, id: 'chest1' });
  m.props.push({ kind: 'caveMouth', x: 43, y: 10, id: 'caveMouth' });
  m.props.push({ kind: 'bridgeBroken', x: 39, y: 3, id: 'bridge' }, { kind: 'bridgeBroken', x: 40, y: 3, id: 'bridge' });
  m.props.push({ kind: 'chest', x: 45, y: 2, id: 'gladeChest' });
  m.props.push({ kind: 'thicket', x: 23, y: 13, id: 'thicket' }, { kind: 'chest', x: 23, y: 15, id: 'nookChest' });
  m.props.push({ kind: 'monolith', x: 34, y: 4, id: 'monolith' });
  for (const [i, [x, y]] of ([[11, 6], [21, 8], [26, 11], [31, 6], [37, 3]] as const).entries()) m.props.push({ kind: 'glowcap', x, y, id: `glowcap${i}` });
  m.props.push({ kind: 'sign', x: 2, y: 8, id: 'forestSign' });
  // the Gate of Sums (lesson + checkpoint) across the path, in a wall of pines
  m.props.push({ kind: 'runegate', x: 4, y: 9, id: 'gateSums' });
  for (let y = 1; y < m.h - 1; y++) if (y !== 9) m.props.push({ kind: y === 8 || y === 10 ? 'rock' : 'pine', x: 4, y });
  // walls of trees: the map edge, and around the two secrets so the only way in is the bridge or the thicket
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++)
    if (ring(m, x, y) && !(x === 0 && y === 9) && m.ground[y]![x] !== 'C') m.props.push({ kind: 'pine', x, y });
  for (const [x, y] of [[41, 5], [42, 5], [39, 6], [40, 6], [41, 6], [42, 6], [22, 13], [24, 13], [21, 14], [21, 15], [21, 16], [25, 14], [25, 15], [25, 16]] as const)
    m.props.push({ kind: 'tree', x, y });
  scatterProps(m, ['tree', 'tree', 'pine', 'pine'], 0.66, 21, (x, y) => !near(x, y) && m.ground[y]![x] !== 'C' && m.ground[y]![x] !== '~');
  scatterProps(m, ['bush', 'rock', 'stump'], 0.08, 24, (x, y) => !keep[y]![x] && m.ground[y]![x] !== 'C' && m.ground[y]![x] !== '~');
  // the road to Brightwater Docks (chapter 2): it forks south just before the cave. Drawn after the
  // scatter so the rest of the wood keeps its layout; it opens when chapter 1 is done (chapters.ts).
  const road: [number, number][] = [[DOCKS_FORK_X, 10], [DOCKS_FORK_X, DOCKS_ROAD_Y], [m.w - 1, DOCKS_ROAD_Y]];
  line(m, road, '=');
  const onRoad = (x: number, y: number): boolean => (x === DOCKS_FORK_X && y >= 10 && y <= DOCKS_ROAD_Y) || (y === DOCKS_ROAD_Y && x >= DOCKS_FORK_X) || (x === DOCKS_FORK_X + 1 && y === 11);
  m.props = m.props.filter(p => !onRoad(p.x, p.y));
  m.props.push({ kind: 'sign', x: DOCKS_FORK_X + 1, y: 11, id: 'docksSign' });
  m.npcs = [{ id: 'fennick', x: 32, y: 5, look: 'fennick', dir: 'down' }];
  m.foes = [
    { id: 'forest:e1', key: 'e1', x: 13, y: 5 },
    { id: 'forest:e2', key: 'e2', x: 18, y: 9 },
    { id: 'forest:e3', key: 'e3', x: 33, y: 7 },
    { id: 'forest:e4', key: 'e4', x: 38, y: 9 },
  ];
  m.exits = [
    { x: 0, y: 9, to: 'village', tx: 30, ty: 10, dir: 'left' },
    { x: 43, y: 10, to: 'cave', tx: 11, ty: 13, dir: 'up' },
    { x: m.w - 1, y: DOCKS_ROAD_Y, to: 'ch2-docks', tx: 1, ty: 10, dir: 'right' },
  ];
  m.start = { x: 1, y: 9, dir: 'right' };
  raiseBorder(m);
  return m;
}

function cave(): MapDef {
  const m = newMap('cave', 'Glimmerdeep Cave', 22, 15, 'c', 'cave');
  fillR(m, 0, 0, 22, 2, 'C');
  for (let y = 0; y < m.h; y++) { put(m, 0, y, 'C'); put(m, 21, y, 'C'); }
  for (let x = 0; x < m.w; x++) if (x !== 11) put(m, x, 14, 'C');
  scatterGround(m, 'c', 'c', 0, 1);
  // a rock wall across the cave; the Gate of Wholes (lesson + checkpoint) is the only way through
  for (let x = 1; x < 21; x++) if (x !== 11) put(m, x, 11, 'C');
  const r = makeRng(31);
  for (let y = 2; y < 14; y++) for (let x = 1; x < 21; x++) {
    const edge = x === 1 || x === 20 || y === 2 || y === 13 || y === 10;
    if (edge && m.ground[y]![x] === 'c' && !(x >= 9 && x <= 13) && r.next() < 0.4) m.props.push({ kind: 'crystals', x, y });
  }
  m.props.push({ kind: 'pedestal', x: 11, y: 3, id: 'heart' }, { kind: 'runebox', x: 5, y: 5, id: 'runebox' });
  m.props.push({ kind: 'runegate', x: 11, y: 11, id: 'gateWholes' });
  m.dark = true;
  m.boss = { x: 11, y: 6, sprite: 'boss', flag: 'boss', minis: 'mini-teal', scale: 1.2 };
  m.exits = [{ x: 11, y: 14, to: 'forest', tx: 42, ty: 10, dir: 'left' }];
  m.start = { x: 11, y: 13, dir: 'up' };
  return m;
}

export const MAPS: Record<string, MapDef> = { village: village(), forest: forest(), cave: cave() };
export const START_MAP = 'village';


/** Chapter 1: where the hero stands for each lesson checkpoint (the respawn and fast-travel spot). */
export const LESSON_SPOTS: Record<string, { map: string; x: number; y: number; dir: Dir }> = {
  'true-names': { map: 'village', x: 7, y: 6, dir: 'up' },
  'rune-combo': { map: 'forest', x: 3, y: 9, dir: 'right' },
  'twin-strike': { map: 'forest', x: 23, y: 10, dir: 'up' },
  'one-whole': { map: 'cave', x: 11, y: 12, dir: 'up' },
};
