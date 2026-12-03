/**
 * Chapter 2 maps: Brightwater Docks (the town), the Long Wharf (boardwalks over
 * the harbor) and the hold of the Gilded Gull (the boss). Terrain codes are
 * single characters; chapter 2 uses Latin letters outside ASCII so they never
 * clash with another chapter's codes.
 */
import { FOOTPRINT, MAPS, WALKABLE_PROPS, type MapDef } from '../../content/maps';
import { defineTerrain } from '../../content/terrain';
import { makeRng } from '../../learning/rng';
import { PROP_STATE } from '../../game/propState';
import { flag } from '../../game/state';

export const SAND = 'ʂ', PLANK = 'ǂ', DEEP = 'ɯ', HULL = 'ħ', DECK = 'đ', BILGE = 'ƀ';
defineTerrain(SAND, { tiles: ['ch2sand', 'ch2sand2'], height: 1, color: '#ecd49a', face: 'ch2bank' });
defineTerrain(PLANK, { tiles: ['ch2planks', 'ch2planks2'], height: 1, color: '#c48d57', face: 'ch2pier' });
defineTerrain(DEEP, { tiles: ['ch2deep'], height: -3, solid: true, color: '#2b6cb0' });
defineTerrain(HULL, { tiles: ['ch2hull'], height: 6, solid: true, color: '#2e1c10', face: 'ch2wall' });
defineTerrain(DECK, { tiles: ['ch2deck', 'ch2deck2'], height: 0, color: '#9a6a40' });
defineTerrain(BILGE, { tiles: ['ch2bilge'], height: 0, color: '#3d7fb8' });

Object.assign(FOOTPRINT, {
  ch2counting: [5, 3], ch2customs: [5, 3], ch2lighthouse: [2, 2], ch2crane: [2, 2], ch2ship: [6, 2],
  ch2stall: [2, 1], ch2boat: [2, 1], ch2oldboat: [2, 1], ch2breach: [3, 1],
});
void WALKABLE_PROPS; // the crane's gate uses the shared runegate/runegateOpen props

function newMap(id: string, name: string, w: number, h: number, fill: string, battle: string): MapDef {
  return { id, name, w, h, ground: Array.from({ length: h }, () => Array<string>(w).fill(fill)), props: [], npcs: [], foes: [], exits: [], battle, start: { x: 1, y: 1, dir: 'down' } };
}
const put = (m: MapDef, x: number, y: number, c: string): void => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.ground[y]![x] = c; };
const fillR = (m: MapDef, x: number, y: number, w: number, h: number, c: string): void => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(m, i, j, c); };
const prop = (m: MapDef, kind: string, x: number, y: number, id?: string): void => { m.props.push(id ? { kind, x, y, id } : { kind, x, y }); };

/* ---------------- Brightwater Docks ---------------- */
function docks(): MapDef {
  const m = newMap('ch2-docks', 'Brightwater Docks', 30, 20, '.', 'ch2wharf');
  fillR(m, 0, 0, 30, 1, 'H'); fillR(m, 0, 0, 1, 9, 'H'); fillR(m, 29, 0, 1, 9, 'H');
  fillR(m, 8, 4, 14, 4, 'p');
  fillR(m, 3, 6, 5, 1, '='); put(m, 14, 8, '=');
  fillR(m, 0, 9, 29, 2, SAND); fillR(m, 0, 11, 6, 5, SAND);
  fillR(m, 6, 13, 24, 7, '~'); fillR(m, 0, 16, 6, 4, '~'); fillR(m, 0, 18, 30, 2, DEEP);
  fillR(m, 6, 11, 24, 2, PLANK); fillR(m, 16, 13, 1, 2, PLANK); fillR(m, 29, 9, 1, 2, SAND);
  const r = makeRng(201);
  for (let y = 1; y < 9; y++) for (let x = 1; x < 29; x++) if (m.ground[y]![x] === '.' && r.next() < 0.1) m.ground[y]![x] = ',';
  // buildings and landmarks (the gangway tile goes first so it wins over the ship's footprint)
  prop(m, 'ch2counting', 11, 1, 'ch2counting'); prop(m, 'ch2safe', 16, 3, 'ch2safe'); prop(m, 'ch2stall', 2, 4, 'ch2stall');
  prop(m, 'ch2lighthouse', 1, 12, 'ch2lighthouse'); prop(m, 'ch2ship', 13, 15, 'ch2ship');
  prop(m, 'sign', 27, 10, 'ch2sign'); prop(m, 'ch2lamp', 8, 4); prop(m, 'ch2lamp', 21, 4); prop(m, 'ch2lamp', 10, 11); prop(m, 'ch2lamp', 22, 11);
  for (const [k, x, y] of [['ch2crates', 23, 9], ['ch2crate', 24, 9], ['ch2barrel', 25, 9], ['ch2net', 27, 9], ['ch2anchor', 19, 9], ['ch2barrel', 7, 9],
    ['ch2bollard', 8, 12], ['ch2bollard', 12, 12], ['ch2bollard', 20, 12], ['ch2bollard', 25, 12], ['ch2boat', 8, 14], ['ch2boat', 22, 14], ['ch2buoy', 11, 17], ['ch2buoy', 26, 16],
    ['bush', 3, 2], ['bush', 25, 2], ['bush', 6, 8], ['bush', 23, 7], ['rock', 0, 15], ['rock', 5, 15]] as const) prop(m, k, x, y);
  for (let x = 0; x < 30; x++) prop(m, x % 3 ? 'pine' : 'tree', x, 0);
  for (let y = 1; y < 9; y++) { prop(m, 'pine', 0, y); prop(m, 'pine', 29, y); }
  // Add the uphill road after scatter and border scenery, preserving the rest of town.
  fillR(m, 26, 0, 1, 11, '=');
  m.props = m.props.filter(p => !(p.x === 26 && p.y === 0));
  prop(m, 'sign', 25, 6, 'ch2forgeSign');
  m.npcs = [
    { id: 'ch2harbor', x: 12, y: 5, look: 'ch2harbor', dir: 'down' },
    { id: 'ch2clerk', x: 9, y: 5, look: 'ch2clerk', dir: 'down' },
    { id: 'ch2nettie', x: 4, y: 4, look: 'ch2nettie', dir: 'down' },
    { id: 'ch2keeper', x: 4, y: 13, look: 'ch2keeper', dir: 'left' },
    { id: 'ch2carp', x: 15, y: 12, look: 'ch2carp', dir: 'right' },
  ];
  m.exits = [
    { x: 29, y: 11, to: 'ch2-wharf', tx: 1, ty: 8, dir: 'right' },
    { x: 16, y: 14, to: 'ch2-hold', tx: 11, ty: 14, dir: 'up' },
    // the shore road west, back to Whisperwood (chapter 1)
    { x: 0, y: 10, to: 'forest', tx: 46, ty: 15, dir: 'left' },
    { x: 26, y: 0, to: 'ch3-village', tx: 15, ty: 18, dir: 'up' },
  ];
  m.start = { x: 27, y: 11, dir: 'left' };
  return m;
}

/* ---------------- The Long Wharf ---------------- */
function wharf(): MapDef {
  const m = newMap('ch2-wharf', 'The Long Wharf', 44, 18, '~', 'ch2wharf');
  fillR(m, 0, 0, 44, 1, DEEP); fillR(m, 0, 15, 44, 3, DEEP);
  fillR(m, 0, 8, 37, 2, PLANK); put(m, 0, 9, '~');
  fillR(m, 4, 4, 5, 4, PLANK);           // the crane's platform
  fillR(m, 10, 12, 7, 4, SAND); fillR(m, 13, 10, 1, 2, PLANK); // the southwest sandbar
  fillR(m, 18, 2, 1, 6, PLANK);          // the north pier, to the old boat
  fillR(m, 24, 2, 7, 4, SAND); fillR(m, 27, 6, 1, 2, PLANK);   // the northeast sandbar
  fillR(m, 35, 2, 9, 12, PLANK);         // the Customs House pier
  prop(m, 'ch2crane', 5, 5); prop(m, 'runegate', 9, 8, 'ch2craneGate'); prop(m, 'ch2crates', 9, 9);
  prop(m, 'ch2oldboat', 17, 1, 'ch2oldboat'); prop(m, 'chest', 16, 12, 'ch2chest1'); prop(m, 'chest', 30, 2, 'ch2chest2');
  prop(m, 'ch2customs', 37, 3, 'ch2customs'); prop(m, 'sign', 35, 7, 'ch2customsSign');
  for (const [k, x, y] of [['ch2lamp', 36, 6], ['ch2lamp', 42, 6], ['ch2crates', 36, 11], ['ch2barrel', 37, 12], ['ch2crate', 42, 11], ['ch2net', 43, 9],
    ['ch2barrel', 4, 4], ['ch2crate', 8, 4], ['ch2bollard', 20, 9], ['ch2bollard', 30, 9], ['ch2buoy', 6, 13], ['ch2buoy', 33, 4], ['ch2boat', 21, 12],
    ['ch2barrel', 24, 2], ['ch2crate', 29, 5], ['rock', 10, 15], ['rock', 16, 15]] as const) prop(m, k, x, y);
  m.foes = [
    { id: 'ch2-wharf:c1', key: 'ch2crab', x: 11, y: 13 },
    { id: 'ch2-wharf:c2', key: 'ch2crab', x: 15, y: 14 },
    { id: 'ch2-wharf:w1', key: 'ch2wisp', x: 15, y: 8 },
    { id: 'ch2-wharf:w2', key: 'ch2wisp', x: 24, y: 9 },
    { id: 'ch2-wharf:v1', key: 'ch2wispV', x: 18, y: 4 },
    { id: 'ch2-wharf:b1', key: 'ch2brute', x: 27, y: 3 },
    { id: 'ch2-wharf:b2', key: 'ch2brute', x: 32, y: 8 },
  ];
  m.exits = [{ x: 0, y: 8, to: 'ch2-docks', tx: 28, ty: 11, dir: 'left' }];
  m.start = { x: 1, y: 8, dir: 'right' };
  return m;
}

/* ---------------- The hold of the Gilded Gull ---------------- */
function hold(): MapDef {
  const m = newMap('ch2-hold', 'The Gilded Gull’s Hold', 22, 16, HULL, 'ch2hold');
  fillR(m, 1, 2, 20, 13, DECK); put(m, 11, 15, DECK);
  for (const [x, y] of [[4, 13], [5, 13], [15, 7], [16, 7], [8, 9], [18, 12]] as const) put(m, x, y, BILGE);
  prop(m, 'ch2breach', 10, 1); prop(m, 'ch2lumenstand', 11, 3, 'ch2lumen'); prop(m, 'ch2leak', 5, 2); prop(m, 'ch2leak', 17, 2);
  for (const [k, x, y] of [['ch2holdlamp', 1, 4], ['ch2holdlamp', 20, 4], ['ch2holdlamp', 1, 12], ['ch2holdlamp', 20, 12],
    ['ch2crates', 2, 10], ['ch2barrel', 3, 10], ['ch2crate', 4, 10], ['ch2barrel', 5, 10], ['ch2crates', 6, 10], ['ch2crate', 7, 10],
    ['ch2crate', 14, 10], ['ch2crates', 15, 10], ['ch2barrel', 16, 10], ['ch2crate', 17, 10], ['ch2barrel', 18, 10], ['ch2crates', 19, 10],
    ['ch2barrel', 2, 6], ['ch2crates', 3, 6], ['ch2barrel', 4, 6], ['ch2crate', 6, 6], ['ch2crate', 16, 5], ['ch2barrel', 18, 6], ['ch2crates', 19, 6]] as const) prop(m, k, x, y);
  m.foes = [
    { id: 'ch2-hold:r1', key: 'ch2rat', x: 5, y: 12 },
    { id: 'ch2-hold:r2', key: 'ch2rat', x: 16, y: 13 },
    { id: 'ch2-hold:r3', key: 'ch2rat', x: 12, y: 8 },
  ];
  m.dark = true;
  m.boss = { x: 11, y: 4, sprite: 'ch2-kraken', flag: 'ch2:boss', minis: 'ch2-ink', scale: 1 };
  m.exits = [{ x: 11, y: 15, to: 'ch2-docks', tx: 16, ty: 12, dir: 'up' }];
  m.start = { x: 11, y: 14, dir: 'up' };
  return m;
}

Object.assign(MAPS, { 'ch2-docks': docks(), 'ch2-wharf': wharf(), 'ch2-hold': hold() });

/* ---------------- props that change with the story ---------------- */
const lesson = (id: string): boolean => flag(`lesson:${id}`);
Object.assign(PROP_STATE, {
  ch2lighthouse: () => (flag('ch2:restored') ? 'ch2lighthouseLit' : 'ch2lighthouse'),
  ch2craneGate: () => (lesson('ch2-crane') ? 'runegateOpen' : 'runegate'),
  ch2chest1: () => (flag('ch2:chest1') ? 'chestOpen' : 'chest'),
  ch2chest2: () => (flag('ch2:chest2') ? 'chestOpen' : 'chest'),
  ch2lumen: () => (!flag('ch2:boss') ? null : flag('ch2:lumen') ? 'ch2lumenempty' : 'ch2lumenstand'),
});
