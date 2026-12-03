/**
 * Chapter 3 maps: Anvilridge (the smithy village), Emberdeep Mine (the ore
 * lift and the lower galleries) and the Great Anvil Hall. Ground codes are in
 * art.ts (G3). Map ids, prop ids and foe keys all start with ch3.
 */
import { G3 } from './art';
import { MAPS, type MapDef } from '../../content/maps';
import { makeRng } from '../../learning/rng';
import type { PropKind } from '../../art/world';

const { basalt: B, cinder: K, lava: L, grate: I, ridge: R, mine: M, rail: Q, wall: X, hall: H, dais: D } = G3;

function newMap(id: string, name: string, w: number, h: number, fill: string, battle: string): MapDef {
  return { id, name, w, h, ground: Array.from({ length: h }, () => Array<string>(w).fill(fill)), props: [], npcs: [], foes: [], exits: [], battle, start: { x: 1, y: 1, dir: 'down' } };
}
const put = (m: MapDef, x: number, y: number, c: string): void => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.ground[y]![x] = c; };
const rect = (m: MapDef, x: number, y: number, w: number, h: number, c: string): void => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(m, i, j, c); };
function path(m: MapDef, pts: [number, number][], c: string): void {
  for (let k = 1; k < pts.length; k++) {
    let [x, y] = pts[k - 1]!;
    const [x1, y1] = pts[k]!;
    put(m, x, y, c);
    while (x !== x1 || y !== y1) { x += Math.sign(x1 - x); y += Math.sign(y1 - y); put(m, x, y, c); }
  }
}
const prop = (m: MapDef, kind: PropKind, x: number, y: number, id?: string): void => { m.props.push(id ? { kind, x, y, id } : { kind, x, y }); };
/** Scenery on free ground tiles of one code, seeded so the map is the same every time. */
function scatter(m: MapDef, kinds: PropKind[], p: number, seed: number, ok: (x: number, y: number) => boolean): void {
  const r = makeRng(seed), used = new Set(m.props.map(q => `${q.x},${q.y}`));
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (ok(x, y) && !used.has(`${x},${y}`) && r.next() < p) { m.props.push({ kind: r.pick(kinds), x, y }); used.add(`${x},${y}`); }
}

function village(): MapDef {
  const m = newMap('ch3-village', 'Anvilridge', 32, 20, B, 'ch3-forge');
  rect(m, 0, 0, 32, 2, R); rect(m, 0, 0, 1, 20, R); rect(m, 31, 0, 1, 20, R); rect(m, 0, 19, 32, 1, R);
  rect(m, 2, 2, 2, 17, '~');                // snowmelt stream for the waterwheel
  rect(m, 24, 2, 1, 17, L);                 // a lava channel from the forge's spill
  put(m, 24, 10, I);                        // the iron grate across it
  rect(m, 12, 8, 7, 5, 'p');                // the square
  path(m, [[15, 18], [15, 13]], K); path(m, [[19, 10], [23, 10]], K); path(m, [[25, 10], [31, 10]], K);
  path(m, [[15, 7], [15, 6], [11, 6]], K); path(m, [[11, 10], [4, 10]], K); path(m, [[18, 13], [18, 16], [21, 16]], K);
  put(m, 31, 10, K);
  prop(m, 'ch3-forge', 9, 2, 'ch3-forgeHouse'); prop(m, 'ch3-cottage', 17, 2, 'ch3-cottage'); prop(m, 'ch3-cottage', 5, 14, 'ch3-cottage');
  prop(m, 'ch3-anvil', 10, 6, 'ch3-smallAnvil'); prop(m, 'ch3-bellows', 8, 5); prop(m, 'ch3-ingots', 14, 5);
  prop(m, 'ch3-stall', 19, 14, 'ch3-stall'); prop(m, 'ch3-shieldRack', 22, 14);
  prop(m, 'ch3-waterwheel', 2, 9, 'ch3-wheel');
  prop(m, 'ch3-lumenDim', 15, 10, 'ch3-lumen');
  prop(m, 'sign', 28, 9, 'ch3-mineSign'); prop(m, 'chest', 5, 3, 'ch3-chest1');
  prop(m, 'ch3-oreCart', 27, 12); prop(m, 'ch3-ingots', 26, 8); prop(m, 'ch3-liftCage', 28, 2, 'ch3-cage');
  for (const [x, y] of [[21, 7], [7, 8], [9, 17], [27, 16], [29, 6]] as const) prop(m, 'ch3-columns', x, y);
  scatter(m, ['pine', 'pine', 'ch3-boulder'], 0.5, 31, (x, y) => m.ground[y]![x] === B && (y === 2 || y === 18 || x === 1 || x === 30) && !(x === 28 && y < 4) && !(y >= 9 && y <= 11 && x === 30));
  // Walking links are drawn after scatter so their approach tiles stay clear.
  put(m, 15, 19, K);
  path(m, [[21, 16], [21, 17], [31, 17]], K); put(m, 24, 17, I);
  m.props = m.props.filter(p => !(p.y === 17 && p.x >= 21 || p.x === 30 && p.y === 16));
  prop(m, 'sign', 14, 17, 'ch3-docksSign'); prop(m, 'sign', 30, 16, 'ch3-millSign');
  m.npcs = [
    { id: 'ch3-brannoc', x: 12, y: 6, look: 'ch3-brannoc', dir: 'down' },
    { id: 'ch3-hilde', x: 18, y: 15, look: 'ch3-hilde', dir: 'down' },
  ];
  m.exits = [{ x: 31, y: 10, to: 'ch3-mine', tx: 1, ty: 8, dir: 'right' }, { x: 28, y: 2, to: 'ch3-mine', tx: 36, ty: 4, dir: 'down' },
    { x: 15, y: 19, to: 'ch2-docks', tx: 26, ty: 1, dir: 'down' },
    { x: 31, y: 17, to: 'ch4-mill', tx: 1, ty: 10, dir: 'right' }];
  m.start = { x: 15, y: 17, dir: 'up' };
  return m;
}

function mine(): MapDef {
  const m = newMap('ch3-mine', 'Emberdeep Mine', 40, 16, X, 'ch3-mine');
  rect(m, 1, 5, 13, 7, M); path(m, [[0, 8], [13, 8]], Q);     // upper level, with the ore rails
  put(m, 14, 8, M);                                            // the ore lift's rune gate
  rect(m, 15, 2, 13, 12, M); rect(m, 22, 3, 3, 2, L);          // lower galleries; the casting pit
  rect(m, 15, 12, 4, 1, L);
  put(m, 28, 9, M);                                            // the slag wall
  rect(m, 29, 3, 10, 11, M); path(m, [[29, 8], [39, 8]], Q); rect(m, 33, 12, 3, 1, L);
  prop(m, 'runegate', 14, 8, 'ch3-gateLift');
  prop(m, 'ch3-oreVein', 6, 5, 'ch3-vein');
  prop(m, 'ch3-slagWall', 28, 9, 'ch3-slag');
  prop(m, 'ch3-greatBellows', 30, 3, 'ch3-bellows');
  prop(m, 'ch3-liftCage', 36, 3, 'ch3-cage2');
  prop(m, 'chest', 38, 12, 'ch3-chest2');
  prop(m, 'ch3-oreCart', 11, 8); prop(m, 'ch3-oreCart', 34, 8); prop(m, 'ch3-ingots', 20, 4); prop(m, 'ch3-ingots', 25, 5);
  for (const [x, y] of [[2, 5], [12, 5], [16, 2], [27, 2], [29, 12], [38, 4]] as const) prop(m, 'ch3-brazier', x, y);
  scatter(m, ['ch3-emberCrystals', 'ch3-boulder', 'ch3-emberCrystals'], 0.35, 41, (x, y) => m.ground[y]![x] === M && (m.ground[y - 1]?.[x] === X || m.ground[y + 1]?.[x] === X) && y !== 8 && y !== 9 && !(x >= 20 && x <= 22 && y >= 5 && y <= 7) && !(x >= 29 && x <= 31 && y <= 4) && !(x >= 35 && x <= 38 && y <= 5) && !(y >= 11 && x >= 36));
  m.npcs = [{ id: 'ch3-kes', x: 21, y: 6, look: 'ch3-kes', dir: 'down' }];
  m.foes = [
    { id: 'ch3-mine:imp1', key: 'ch3-imp', x: 5, y: 7 },
    { id: 'ch3-mine:imp2', key: 'ch3-imp', x: 9, y: 10 },
    { id: 'ch3-mine:grem1', key: 'ch3-gremlin', x: 18, y: 10 },
    { id: 'ch3-mine:grem2', key: 'ch3-gremlin', x: 25, y: 10 },
    { id: 'ch3-mine:golem1', key: 'ch3-golem', x: 32, y: 6 },
    { id: 'ch3-mine:golem2', key: 'ch3-golem', x: 34, y: 11 },
  ];
  m.exits = [
    { x: 0, y: 8, to: 'ch3-village', tx: 30, ty: 10, dir: 'left' },
    { x: 39, y: 8, to: 'ch3-hall', tx: 11, ty: 16, dir: 'up' },
    { x: 36, y: 3, to: 'ch3-village', tx: 28, ty: 3, dir: 'down' },
  ];
  m.dark = true;
  m.start = { x: 1, y: 8, dir: 'right' };
  return m;
}

function hall(): MapDef {
  const m = newMap('ch3-hall', 'The Great Anvil Hall', 24, 18, X, 'ch3-hall');
  rect(m, 1, 2, 22, 15, H); rect(m, 1, 13, 22, 1, X); put(m, 11, 13, H); put(m, 11, 17, H);
  rect(m, 8, 2, 7, 3, D);
  prop(m, 'runegate', 11, 13, 'ch3-gateHall');
  prop(m, 'ch3-greatAnvil', 11, 3, 'ch3-anvil');
  prop(m, 'ch3-anvilProof', 5, 10, 'ch3-proof');
  for (const [x, y] of [[2, 3], [21, 3], [2, 11], [21, 11], [6, 15], [16, 15]] as const) prop(m, 'ch3-pillar', x, y);
  for (const [x, y] of [[7, 4], [15, 4], [8, 9], [14, 9], [1, 15], [22, 15]] as const) prop(m, 'ch3-brazier', x, y);
  m.foes = [
    { id: 'ch3-hall:mimic1', key: 'ch3-mimic', x: 17, y: 10 },
    { id: 'ch3-hall:mimic2', key: 'ch3-mimic', x: 8, y: 11 },
  ];
  m.boss = { x: 11, y: 6, sprite: 'ch3-wyrm', flag: 'ch3:boss', scale: 1.15 };
  m.exits = [{ x: 11, y: 17, to: 'ch3-mine', tx: 38, ty: 8, dir: 'left' }];
  m.dark = true;
  m.start = { x: 11, y: 16, dir: 'up' };
  return m;
}

Object.assign(MAPS, { 'ch3-village': village(), 'ch3-mine': mine(), 'ch3-hall': hall() });

export const LESSON_SPOTS_CH3 = {
  'ch3-times-as-tall': { map: 'ch3-village', x: 12, y: 7, dir: 'up' },
  'ch3-tens-of-tens': { map: 'ch3-mine', x: 13, y: 8, dir: 'right' },
  'ch3-ingot-grid': { map: 'ch3-mine', x: 21, y: 7, dir: 'up' },
  'ch3-great-anvil': { map: 'ch3-hall', x: 11, y: 14, dir: 'up' },
} as const;
