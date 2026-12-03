/**
 * Chapter 4 maps, in the 3/4 view: Millbrook Village (the watermill, the twins'
 * boat landing, the market), Millbrook Fields (tilled rows and wheat, the
 * granary with its rune gate, the windmill and the orchard planted in rows) and
 * the Granary inside (the Miller's Scales, the Rat King's hoard, the Lumen).
 */
import { MAPS, type Dir, type MapDef, type PropDef } from '../../content/maps';
import { makeRng } from '../../learning/rng';
import { FLOOR, ORCHARD, POND, TILLED, WALL, WHEAT } from './art';

function newMap(id: string, name: string, w: number, h: number, fill: string, battle: string): MapDef {
  return { id, name, w, h, ground: Array.from({ length: h }, () => Array<string>(w).fill(fill)), props: [], npcs: [], foes: [], exits: [], battle, start: { x: 1, y: 1, dir: 'down' } };
}
const put = (m: MapDef, x: number, y: number, c: string): void => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.ground[y]![x] = c; };
const fillR = (m: MapDef, x: number, y: number, w: number, h: number, c: string): void => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(m, i, j, c); };
const prop = (m: MapDef, kind: string, x: number, y: number, id?: string): void => { m.props.push({ kind, x, y, ...(id ? { id } : {}) } as PropDef); };
const ring = (m: MapDef, x: number, y: number): boolean => x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1;
/** A tree-covered raised border, open at the exits. */
function border(m: MapDef, seed: number): void {
  const r = makeRng(seed);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (!ring(m, x, y) || m.exits.some(e => e.x === x && e.y === y)) continue;
    m.ground[y]![x] = 'H';
    m.props.push({ kind: r.next() < 0.5 ? 'tree' : r.next() < 0.5 ? 'pine' : 'ch4-apple', x, y });
  }
}
function scatter(m: MapDef, code: string, to: string, p: number, seed: number): void {
  const r = makeRng(seed);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y]![x] === code && r.next() < p) m.ground[y]![x] = to;
}

/* ---------------- Millbrook Village ---------------- */
function village(): MapDef {
  const m = newMap('ch4-mill', 'Millbrook Village', 30, 20, '.', 'ch4-farm');
  fillR(m, 2, 2, 8, 6, POND);
  fillR(m, 1, 10, 29, 1, '=');                                // the lane, west to east
  fillR(m, 13, 5, 1, 5, '=');                                 // up to the mill door
  fillR(m, 3, 8, 6, 2, '=');                                  // the boat landing
  fillR(m, 10, 13, 6, 4, TILLED);                             // Tamm's vegetable patch
  fillR(m, 18, 14, 7, 3, WHEAT);
  m.props.push({ kind: 'ch4-mill', x: 10, y: 2, id: 'ch4-mill' });
  prop(m, 'ch4-boat', 5, 7); prop(m, 'ch4-boat', 7, 6);
  prop(m, 'ch4-pietable', 7, 9, 'ch4-pie');
  prop(m, 'house', 21, 2, 'ch4-house'); prop(m, 'house', 2, 13, 'ch4-house');
  m.props.push({ kind: 'ch4-stall', x: 17, y: 7, id: 'ch4-stall' });
  prop(m, 'ch4-sacks', 16, 4); prop(m, 'ch4-sacks', 17, 5); prop(m, 'ch4-hay', 26, 6); prop(m, 'ch4-hay', 27, 13); prop(m, 'ch4-cart', 15, 5);
  prop(m, 'ch4-scarecrow', 13, 14); prop(m, 'sign', 27, 9, 'ch4-signFields');
  for (let x = 10; x <= 15; x++) prop(m, 'fence', x, 12);
  for (const [x, y] of [[1, 9], [26, 3], [11, 18], [27, 17]] as const) prop(m, 'bush', x, y);
  scatter(m, '.', ',', 0.1, 41); scatter(m, '.', '"', 0.03, 42);
  m.npcs = [
    { id: 'ch4-tamm', x: 14, y: 6, look: 'ch4-tamm', dir: 'down' },
    { id: 'ch4-pip', x: 4, y: 9, look: 'ch4-pip', dir: 'right' },
    { id: 'ch4-poppy', x: 6, y: 9, look: 'ch4-poppy', dir: 'left' },
    { id: 'ch4-bess', x: 19, y: 8, look: 'ch4-bess', dir: 'left' },
  ];
  m.foes = [{ id: 'ch4-mill:s1', key: 'ch4sprite', x: 21, y: 12 }, { id: 'ch4-mill:s2', key: 'ch4sprite', x: 25, y: 11 }];
  m.exits = [{ x: 29, y: 10, to: 'ch4-fields', tx: 1, ty: 10, dir: 'right' },
    { x: 0, y: 10, to: 'ch3-village', tx: 30, ty: 17, dir: 'left' }];
  put(m, 0, 10, '='); prop(m, 'sign', 2, 11, 'ch4-forgeSign');
  m.start = { x: 2, y: 10, dir: 'right' };
  border(m, 43);
  return m;
}

/* ---------------- Millbrook Fields ---------------- */
export const GRANARY_DOOR = { x: 20, y: 4 }, GATE = { x: 20, y: 5 }, ORCHARD_GATE = { x: 29, y: 10 };
function fields(): MapDef {
  const m = newMap('ch4-fields', 'Millbrook Fields', 42, 20, '.', 'ch4-farm');
  for (let y = 2; y <= 7; y++) fillR(m, 3, y, 12, 1, y % 2 ? WHEAT : TILLED);
  for (let y = 13; y <= 17; y++) fillR(m, 3, y, 12, 1, y % 2 ? TILLED : WHEAT);
  fillR(m, 1, 10, 20, 1, '=');                                 // lane from the village
  fillR(m, 20, 6, 1, 4, '=');                                  // up to the granary door
  fillR(m, 21, 10, 8, 1, '=');                                 // on to the orchard gate
  fillR(m, 16, 5, 9, 2, 'p');                                  // the granary yard
  fillR(m, 30, 1, 11, 18, ORCHARD);
  m.props.push({ kind: 'ch4-doorway', x: GRANARY_DOOR.x, y: GRANARY_DOOR.y, id: 'ch4-granaryDoor' });
  m.props.push({ kind: 'ch4-granary', x: 18, y: 1, id: 'ch4-granary' });
  prop(m, 'runegate', GATE.x, GATE.y, 'ch4-gateLong');
  m.props.push({ kind: 'ch4-windmill', x: 24, y: 1, id: 'ch4-windmill' });
  prop(m, 'ch4-sieve', 25, 6, 'ch4-sieve');
  prop(m, 'ch4-bin', 17, 5); prop(m, 'ch4-sacks', 16, 6); prop(m, 'ch4-sacks', 23, 5);
  m.props.push({ kind: 'ch4-cart', x: 16, y: 12, id: 'ch4-crates' });
  prop(m, 'ch4-crates', 18, 12, 'ch4-crates');
  prop(m, 'ch4-scarecrow', 8, 4); prop(m, 'ch4-scarecrow', 10, 15); prop(m, 'ch4-hay', 15, 3); prop(m, 'ch4-hay', 2, 16);
  // the orchard: a hedge with one gate, and fruit trees planted in rows
  for (let y = 1; y <= 18; y++) if (y !== ORCHARD_GATE.y) prop(m, 'ch4-hedge', ORCHARD_GATE.x, y);
  prop(m, 'ch4-gate', ORCHARD_GATE.x, ORCHARD_GATE.y, 'ch4-orchardGate');
  for (const y of [3, 6, 14, 17]) for (let x = 32; x <= 40; x += 2) prop(m, 'ch4-apple', x, y);
  prop(m, 'ch4-crates', 31, 11); prop(m, 'sign', 2, 9, 'ch4-signFields2');
  scatter(m, '.', ',', 0.08, 51);
  m.npcs = [{ id: 'ch4-hazel', x: 28, y: 9, look: 'ch4-hazel', dir: 'down' }];
  m.foes = [
    { id: 'ch4-fields:s1', key: 'ch4sprite', x: 9, y: 12 },
    { id: 'ch4-fields:m1', key: 'ch4mouse', x: 6, y: 8 },
    { id: 'ch4-fields:m2', key: 'ch4mouse', x: 12, y: 9 },
    { id: 'ch4-fields:w1', key: 'ch4wisp', x: 35, y: 8 },
    { id: 'ch4-fields:w2', key: 'ch4mimic', x: 37, y: 12 },
    { id: 'ch4-fields:w3', key: 'ch4wisp', x: 33, y: 15 },
  ];
  m.exits = [
    { x: 0, y: 10, to: 'ch4-mill', tx: 28, ty: 10, dir: 'left' },
    { x: GRANARY_DOOR.x, y: GRANARY_DOOR.y, to: 'ch4-granary', tx: 11, ty: 14, dir: 'up' },
  ];
  m.start = { x: 1, y: 10, dir: 'right' };
  border(m, 53);
  return m;
}

/* ---------------- The Granary (inside) ---------------- */
export const BARS = { x: 11, y: 9 }, SCALES = { x: 13, y: 10 }, LUMEN = { x: 11, y: 2 };
function granary(): MapDef {
  const m = newMap('ch4-granary', 'The Granary', 22, 16, FLOOR, 'ch4-granary');
  fillR(m, 0, 0, 22, 2, WALL);
  for (let y = 0; y < m.h; y++) { put(m, 0, y, WALL); put(m, 21, y, WALL); }
  for (let x = 0; x < m.w; x++) if (x !== 11) put(m, x, 15, WALL);
  for (let x = 1; x < 21; x++) if (x !== BARS.x) put(m, x, BARS.y, WALL);  // the loft wall; the bars are the only way through
  prop(m, 'ch4-bars', BARS.x, BARS.y, 'ch4-bars');
  prop(m, 'ch4-scales', SCALES.x, SCALES.y, 'ch4-scales');
  for (const [x, y] of [[2, 10], [2, 13], [19, 10], [19, 13]] as const) prop(m, 'ch4-bin', x, y);
  for (const [x, y] of [[4, 14], [17, 14], [8, 10], [6, 12]] as const) prop(m, 'ch4-sacks', x, y);
  for (const [x, y] of [[4, 3], [17, 3], [6, 6], [15, 6], [3, 7], [18, 7], [8, 2], [14, 2]] as const) prop(m, 'ch4-hoard', x, y);
  prop(m, 'ch4-lumenDim', LUMEN.x, LUMEN.y, 'ch4-lumen');
  m.foes = [{ id: 'ch4-granary:g1', key: 'ch4golem', x: 5, y: 11 }, { id: 'ch4-granary:g2', key: 'ch4golem', x: 16, y: 12 }];
  m.boss = { x: 11, y: 5, sprite: 'ch4-king', flag: 'ch4:boss', minis: 'ch4-rat', scale: 1.1 };
  m.dark = true;
  m.exits = [{ x: 11, y: 15, to: 'ch4-fields', tx: GATE.x, ty: GATE.y + 2, dir: 'down' }];
  m.start = { x: 11, y: 14, dir: 'up' };
  return m;
}

Object.assign(MAPS, { 'ch4-mill': village(), 'ch4-fields': fields(), 'ch4-granary': granary() });

export const LESSON_SPOTS: Record<string, { map: string; x: number; y: number; dir: Dir }> = {
  'ch4-fair-shares': { map: 'ch4-mill', x: 14, y: 7, dir: 'up' },
  'ch4-left-over': { map: 'ch4-mill', x: 4, y: 10, dir: 'up' },
  'ch4-long-share': { map: 'ch4-fields', x: GATE.x, y: GATE.y + 1, dir: 'up' },
  'ch4-orchard-rows': { map: 'ch4-fields', x: 28, y: 10, dir: 'up' },
};
