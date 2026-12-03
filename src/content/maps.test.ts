import { describe, expect, it } from 'vitest';
import { DOCKS_FORK_X, DOCKS_ROAD_Y, FOOTPRINT, MAPS, WALKABLE_PROPS, type MapDef } from './maps';
import { terrainOf } from './terrain';
import '../chapters/ch2/maps';
import '../chapters/ch3/maps';
import '../chapters/ch4/maps';

/** Can the hero stand here? Solid ground, a solid prop (with its footprint) or an NPC says no. */
function free(m: MapDef, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h || terrainOf(m.ground[y]![x]).solid) return false;
  for (const p of m.props) {
    if (WALKABLE_PROPS.has(p.kind)) continue;
    const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
    if (x >= p.x && x < p.x + w && y >= p.y && y < p.y + h) return false;
  }
  return !m.npcs.some(n => n.x === x && n.y === y);
}

describe('maps', () => {
  it('every exit lands on a tile you can stand on', () => {
    for (const m of Object.values(MAPS)) for (const e of m.exits) {
      const to = MAPS[e.to];
      expect(to, `${m.id} → ${e.to}`).toBeDefined();
      expect(free(to!, e.tx, e.ty), `${m.id} (${e.x},${e.y}) → ${e.to} (${e.tx},${e.ty})`).toBe(true);
    }
  });
  it('a road runs from Whisperwood to Brightwater Docks and back', () => {
    const forest = MAPS.forest!, docks = MAPS['ch2-docks']!;
    const out = forest.exits.find(e => e.to === 'ch2-docks')!, back = docks.exits.find(e => e.to === 'forest')!;
    expect(out).toBeDefined(); expect(back).toBeDefined();
    // each side arrives next to the other side's exit, facing away from it
    expect([back.tx + 1, back.ty]).toEqual([out.x, out.y]);
    expect([out.tx - 1, out.ty]).toEqual([back.x, back.y]);
    // the road itself is clear, from the cave path down and east to the map edge
    const road: [number, number][] = [];
    for (let y = 10; y <= DOCKS_ROAD_Y; y++) road.push([DOCKS_FORK_X, y]);
    for (let x = DOCKS_FORK_X; x < forest.w - 1; x++) road.push([x, DOCKS_ROAD_Y]);
    for (const [x, y] of road) expect(free(forest, x, y), `road (${x},${y})`).toBe(true);
    expect(forest.props.some(p => p.id === 'docksSign')).toBe(true);
  });
  it('new chapter roads have clear approaches, safe arrivals and return exits', () => {
    const docks = MAPS['ch2-docks']!, forge = MAPS['ch3-village']!, mill = MAPS['ch4-mill']!;
    for (let y = 0; y <= 10; y++) expect(free(docks, 26, y), `uphill road ${y}`).toBe(true);
    for (let y = 17; y <= 19; y++) expect(free(forge, 15, y), `downhill road ${y}`).toBe(true);
    expect(free(forge, 21, 16)).toBe(true);
    for (let x = 21; x <= 31; x++) expect(free(forge, x, 17), `mill road ${x}`).toBe(true);
    for (let x = 0; x <= 2; x++) expect(free(mill, x, 10)).toBe(true);
    for (const [a,b] of [[docks,forge],[forge,mill]] as const) {
      const out = a.exits.find(e => e.to === b.id)!, back = b.exits.find(e => e.to === a.id)!;
      expect(out).toBeDefined(); expect(back).toBeDefined();
      expect(Math.abs(out.x-back.tx)+Math.abs(out.y-back.ty)).toBe(1);
      expect(Math.abs(back.x-out.tx)+Math.abs(back.y-out.ty)).toBe(1);
    }
  });

});
