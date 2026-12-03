import { FOOTPRINT, MAPS, type MapDef } from '../../content/maps';
import type { Spot } from '../../game/chapters';
import './art';
import { ROAD_ENEMIES } from './encounters';

export const STORY_MAPS = ['story-courtyard', 'story-grove', 'story-heart'];
export const STORY_START: Spot = { map: 'story-courtyard', x: 13, y: 10, dir: 'up' };
export const LESSON_SPOTS: Record<string, Spot> = {
  'story-first-thread': { map: 'story-courtyard', x: 13, y: 10, dir: 'up' },
  'story-small-ally': { map: 'story-grove', x: 30, y: 9, dir: 'up' },
  'story-cloak-gate': { map: 'story-heart', x: 20, y: 9, dir: 'up' },
};
Object.assign(FOOTPRINT, { 'story-library': [5, 3], 'story-stall': [2, 1], 'story-bench': [2, 1], 'story-loom': [2, 1] });

function area(id: string, name: string, w: number, h: number, ground: string): MapDef {
  return { id, name, w, h, ground: Array.from({ length: h }, () => Array<string>(w).fill(ground)),
    props: [], npcs: [], foes: [], exits: [], battle: 'forest', start: { x: 1, y: 10, dir: 'right' } };
}
function fill(m: MapDef, x: number, y: number, w: number, h: number, tile: string): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.ground[yy]![xx] = tile;
}
function path(m: MapDef, points: [number, number][]): void {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]!, [xx, yy] = points[i]!;
    fill(m, Math.min(x, xx), Math.min(y, yy), Math.abs(xx - x) + 1, Math.abs(yy - y) + 1, '=');
  }
}
function prop(m: MapDef, kind: string, x: number, y: number, id?: string): void { m.props.push({ kind, x, y, ...(id ? { id } : {}) }); }
function border(m: MapDef): void {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (x !== 0 && y !== 0 && x !== m.w - 1 && y !== m.h - 1) continue;
    if (m.exits.some(e => e.x === x && e.y === y)) continue;
    m.ground[y]![x] = 'H'; prop(m, (x + y) % 3 ? 'tree' : 'pine', x, y);
  }
}
function foes(m: MapDef, region: number, spots: [number, number][]): void {
  m.foes = spots.map(([x, y], i) => ({ id: `story-road-${region}-${i}`, key: ROAD_ENEMIES[(region + i) % ROAD_ENEMIES.length]!.key, x, y }));
}

/** A safe arrival, like Emberfall: the player chooses when to approach the guide. */
function courtyard(): MapDef {
  const m = area('story-courtyard', 'The Bookbinder’s Courtyard', 30, 20, '.');
  fill(m, 10, 7, 10, 7, 'p');
  path(m, [[6, 7], [6, 10], [10, 10]]);
  path(m, [[19, 10], [29, 10]]);
  path(m, [[13, 13], [13, 18]]);
  fill(m, 4, 13, 4, 3, '"'); fill(m, 21, 13, 6, 4, '~'); fill(m, 21, 6, 5, 2, ',');
  prop(m, 'story-library', 4, 4, 'story-library'); prop(m, 'house', 21, 3, 'story-bindery');
  prop(m, 'story-loom', 14, 8, 'story-loom-0'); prop(m, 'story-stall', 8, 12, 'story-supplies');
  prop(m, 'story-bench', 17, 13, 'story-rest'); prop(m, 'well', 18, 10, 'story-well');
  prop(m, 'board', 10, 8, 'story-journal'); prop(m, 'sign', 26, 9, 'story-directions');
  for (const [x, y] of [[10, 7], [19, 7], [24, 10]] as const) prop(m, 'story-lantern', x, y);
  for (const [x, y] of [[3, 9], [7, 16], [20, 16], [26, 12], [21, 8]] as const) prop(m, 'bush', x, y);
  for (let x = 3; x < 9; x++) prop(m, 'fence', x, 17);
  m.npcs = [{ id: 'story-dot', x: 13, y: 9, look: 'story-dot', dir: 'down' }];
  m.exits = [{ x: 29, y: 10, to: 'story-grove', tx: 1, ty: 10, dir: 'right' }];
  m.start = { x: STORY_START.x, y: STORY_START.y, dir: STORY_START.dir };
  border(m); return m;
}

/** A long outdoor adventure with optional clearings, a brook and a visible story guardian. */
function grove(): MapDef {
  const m = area('story-grove', 'The Promise Grove', 36, 20, 'g');
  path(m, [[0, 10], [7, 10], [7, 7], [14, 7], [14, 10], [24, 10], [24, 8], [30, 8], [30, 10], [35, 10]]);
  path(m, [[9, 10], [9, 15], [15, 15]]); path(m, [[25, 8], [25, 4], [30, 4]]);
  fill(m, 18, 1, 2, 18, '~'); prop(m, 'bridge', 18, 10); prop(m, 'bridge', 19, 10);
  fill(m, 28, 7, 5, 5, 'p'); fill(m, 8, 13, 6, 4, ',');
  prop(m, 'story-bookmark', 30, 8, 'story-bookmark'); prop(m, 'story-loom', 30, 5, 'story-loom-1');
  prop(m, 'board', 3, 9, 'story-journal'); prop(m, 'sign', 5, 9, 'story-directions');
  prop(m, 'chest', 13, 15, 'story-grove-chest');
  prop(m, 'story-lantern', 28, 7); prop(m, 'story-lantern', 32, 7); prop(m, 'story-bench', 2, 13, 'story-rest');
  for (const [x, y] of [[3, 4], [5, 5], [10, 3], [14, 4], [16, 6], [4, 15], [6, 17], [16, 17], [22, 4], [23, 6], [26, 15], [29, 15], [32, 14], [33, 4]] as const) prop(m, 'tree', x, y);
  for (const [x, y] of [[11, 5], [16, 12], [22, 14], [27, 3], [33, 17]] as const) prop(m, 'bush', x, y);
  for (const [x, y] of [[16, 9], [21, 9], [13, 14], [26, 5]] as const) prop(m, 'glowcap', x, y);
  // Entry/return tiles and the Bookmark plaza are outside the two-tile roaming radius.
  foes(m, 1, [[8, 6], [12, 10], [10, 15], [16, 3], [23, 11], [26, 4], [25, 16], [32, 16]]);
  m.exits = [{ x: 0, y: 10, to: 'story-courtyard', tx: 28, ty: 10, dir: 'left' },
    { x: 35, y: 10, to: 'story-heart', tx: 1, ty: 10, dir: 'right' }];
  border(m); return m;
}

function heart(): MapDef {
  const m = area('story-heart', 'The Cloak Gate', 28, 18, 'g'); m.battle = 'shrine';
  path(m, [[0, 10], [8, 10], [8, 7], [15, 7], [15, 10], [23, 10]]);
  fill(m, 17, 5, 8, 7, 'p'); fill(m, 3, 3, 4, 3, '~');
  prop(m, 'story-stall', 20, 12, 'story-heart-supplies');
  m.npcs = [{ id:'story-moss', x:19, y:12, look:'story-moss', dir:'up' }];
  prop(m, 'story-book', 20, 8, 'story-mimic'); prop(m, 'story-loom', 22, 5, 'story-loom-2');
  prop(m, 'board', 3, 9, 'story-journal'); prop(m, 'sign', 6, 9, 'story-directions');
  prop(m, 'story-lantern', 17, 7); prop(m, 'story-lantern', 24, 7); prop(m, 'story-bench', 2, 13, 'story-rest');
  for (const [x, y] of [[7, 3], [10, 4], [13, 3], [4, 15], [9, 15], [25, 14]] as const) prop(m, 'pine', x, y);
  for (const [x, y] of [[16, 4], [25, 4], [17, 13], [23, 13], [12, 13]] as const) prop(m, 'crystals', x, y);
  foes(m, 2, [[8, 6], [12, 10], [8, 13], [15, 15]]);
  m.exits = [{ x: 0, y: 10, to: 'story-grove', tx: 34, ty: 10, dir: 'left' }];
  border(m); return m;
}
for (const m of [courtyard(), grove(), heart()]) MAPS[m.id] = m;
