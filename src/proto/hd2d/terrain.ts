/**
 * Ground as a diorama: one merged mesh of tile tops (the game's own ground
 * tiles from an atlas), cliff sides only where a tile is higher than its
 * neighbor, water sunk below the banks, the forest border raised in terraces,
 * and the whole map sitting on a slab of earth.
 */
import * as THREE from 'three';
import type { MapDef } from '../../content/maps';
import type { GroundKey } from '../../art/world';
import { SIDE_SPAN, type Art } from './art';
import { toonMat } from './toon';

const GROUND: Record<string, GroundKey[]> = {
  '.': ['grass', 'grass2', 'grass3', 'grass'], ',': ['flowers'], '"': ['flowers2'], g: ['forest', 'forest2'], '=': ['path', 'path2'],
  s: ['stone'], p: ['plaza'], '~': ['water'], c: ['cave', 'cave2'], C: ['cavewall', 'cavewall2'],
};
export const LEVEL = { water: -0.2, low: 0, grass: 0.12, terrace: 0.4, ridge: 0.72, slab: -1.7 };
const TREES = new Set(['tree', 'pine']);

export interface Ground {
  h: number[][];
  key: GroundKey[][];
  group: THREE.Group;
  water: THREE.Mesh;
  /** Raised forest tiles (no grass tufts there). */
  forest: boolean[][];
}

export function heightOf(ch: string): number {
  if (ch === '~') return LEVEL.water;
  if (ch === '=' || ch === 'p' || ch === 's' || ch === 'c') return LEVEL.low;
  return LEVEL.grass;
}

export function buildGround(m: MapDef, art: Art): Ground {
  const treeAt = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
  for (const p of m.props) if (TREES.has(p.kind)) treeAt[p.y]![p.x] = true;
  const ring = (x: number, y: number, k: number): boolean => x === k || y === k || x === m.w - 1 - k || y === m.h - 1 - k;
  const h: number[][] = [], key: GroundKey[][] = [], forest: boolean[][] = [];
  for (let y = 0; y < m.h; y++) {
    h.push([]); key.push([]); forest.push([]);
    for (let x = 0; x < m.w; x++) {
      const ch = m.ground[y]![x]!;
      let lv = heightOf(ch);
      let opts = GROUND[ch] ?? GROUND['.']!;
      let f = false;
      // the tree wall around the village stands on raised ground, in two terraces
      if (ch !== '=' && ring(x, y, 0)) { lv = LEVEL.ridge; f = true; }
      else if (ch !== '=' && ring(x, y, 1) && treeAt[y]![x]) { lv = LEVEL.terrace; f = true; }
      if (f) opts = GROUND.g!;
      h[y]!.push(lv); forest[y]!.push(f);
      key[y]!.push(opts[(x * 7 + y * 13) % opts.length]!);
    }
  }

  const top = new Acc(), turf = new Acc(), earth = new Acc(), water = new Acc();
  const at = (x: number, y: number): number | null => (x < 0 || y < 0 || x >= m.w || y >= m.h ? null : h[y]![x]!);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const hh = h[y]![x]!, ch = m.ground[y]![x]!;
    if (ch === '~') water.quadUp(x, y, hh, [0, 0, 1, 1]);
    else top.quadUp(x, y, hh, art.uv[key[y]![x]!]!);
    const side = ch === '=' || ch === 'p' || ch === 's' ? earth : turf;
    for (const d of DIRS) {
      const n = at(x + d.dx, y + d.dy);
      const lo = n === null ? LEVEL.slab : n;
      if (lo < hh - 1e-4) side.quadSide(x, y, d, hh, lo);
    }
  }

  const group = new THREE.Group(); group.name = 'ground';
  const mk = (a: Acc, mat: THREE.Material): THREE.Mesh => { const me = new THREE.Mesh(a.geometry(), mat); me.receiveShadow = true; me.castShadow = true; group.add(me); return me; };
  mk(top, toonMat({ map: art.atlas }));
  mk(turf, toonMat({ map: art.sideTurf }));
  mk(earth, toonMat({ map: art.sideEarth }));
  const wm = mk(water, toonMat({ map: art.water[0], emissive: 0x1d3a6a, emissiveIntensity: 0.35 }));
  wm.castShadow = false;
  return { h, key, group, water: wm, forest };
}

interface DirDef { dx: number; dy: number; n: [number, number, number]; e: (x: number, z: number) => [[number, number], [number, number]] }
// Each side's edge goes left→right as seen from outside the tile.
const DIRS: DirDef[] = [
  { dx: 0, dy: 1, n: [0, 0, 1], e: (x, z) => [[x, z + 1], [x + 1, z + 1]] },
  { dx: 0, dy: -1, n: [0, 0, -1], e: (x, z) => [[x + 1, z], [x, z]] },
  { dx: 1, dy: 0, n: [1, 0, 0], e: (x, z) => [[x + 1, z + 1], [x + 1, z]] },
  { dx: -1, dy: 0, n: [-1, 0, 0], e: (x, z) => [[x, z], [x, z + 1]] },
];

class Acc {
  pos: number[] = []; nor: number[] = []; uv: number[] = [];
  private v(p: [number, number, number], n: [number, number, number], t: [number, number]): void { this.pos.push(...p); this.nor.push(...n); this.uv.push(...t); }
  quadUp(x: number, z: number, y: number, [u0, v0, u1, v1]: [number, number, number, number]): void {
    const n: [number, number, number] = [0, 1, 0];
    const A: [number, number, number] = [x, y, z], B: [number, number, number] = [x + 1, y, z], C: [number, number, number] = [x + 1, y, z + 1], D: [number, number, number] = [x, y, z + 1];
    // north edge = top of the tile image, so it reads upright from the default camera
    this.v(A, n, [u0, v1]); this.v(D, n, [u0, v0]); this.v(C, n, [u1, v0]);
    this.v(A, n, [u0, v1]); this.v(C, n, [u1, v0]); this.v(B, n, [u1, v1]);
  }
  quadSide(x: number, z: number, d: DirDef, hi: number, lo: number): void {
    const [[x0, z0], [x1, z1]] = d.e(x, z);
    const vb = 1 - (hi - lo) / SIDE_SPAN;
    const BL: [number, number, number] = [x0, lo, z0], BR: [number, number, number] = [x1, lo, z1], TR: [number, number, number] = [x1, hi, z1], TL: [number, number, number] = [x0, hi, z0];
    this.v(BL, d.n, [0, vb]); this.v(BR, d.n, [1, vb]); this.v(TR, d.n, [1, 1]);
    this.v(BL, d.n, [0, vb]); this.v(TR, d.n, [1, 1]); this.v(TL, d.n, [0, 1]);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}
