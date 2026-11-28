/**
 * Props. Buildings, the well, fences, signs and the Lumen pedestal are rebuilt
 * as low-poly toon meshes in the 2D art's palette (they read better in 3D than
 * flat cards). Trees and bushes come two ways: toon meshes, or the game's own
 * SVG art as camera-facing billboards. Both are built; T toggles.
 */
import * as THREE from 'three';
import { FOOTPRINT, type MapDef, type PropDef } from '../../content/maps';
import type { PropKind } from '../../art/world';
import type { Art } from './art';
import type { Ground } from './terrain';
import { Merge, ball, blob, box, cone, cyl, hipRoof, mat } from './toon';

/* palette, lifted from src/art/world.ts */
const P = {
  wall: '#f4e2bb', timber: '#9a6a3c', door: '#8a5a2e', glass: '#ffd98a', chimney: '#a99c8a', stone: '#b9b1a1', stoneLt: '#d8cfbd',
  wood: '#a8743f', woodLt: '#c99a5a', board: '#e3bd80', paper: '#fff6dd', gold: '#f5c451', water: '#2a3a66', teal: '#79e4ff',
  leaf: ['#4fae4f', '#5bbd55'], pine: ['#5bbd55', '#3f9a48'], trunk: '#9a6a3c', berry: '#ff6f6f',
  roof: { house: '#d4573f', bakery: '#e07a5a', elderhouse: '#7a6ab8' } as Record<string, string>,
};

export interface Props {
  structures: THREE.Group;
  vegMesh: THREE.Group;
  vegCards: THREE.Group;
  /** Instanced billboards that need re-facing when the camera turns. */
  cards: THREE.InstancedMesh[];
  /** Lumen crystal (spins), pedestal position. */
  crystal: THREE.Mesh;
  lumen: THREE.Vector3;
  /** Chimney tops, for smoke. */
  chimneys: THREE.Vector3[];
}

const rng = (seed: number): (() => number) => { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; };

export function buildProps(m: MapDef, g: Ground, art: Art): Props {
  const S = new Merge(0.026);
  const V = new Merge(0.03);
  const r = rng(101);
  let lumen = new THREE.Vector3();
  const chimneys: THREE.Vector3[] = [];
  const cardSpots: Record<'tree' | 'pine' | 'bush', THREE.Matrix4[]> = { tree: [], pine: [], bush: [] };
  for (const p of m.props) {
    const y0 = g.h[p.y]![p.x]!;
    const cx = p.x + 0.5, cz = p.y + 0.5;
    switch (p.kind) {
      case 'house': case 'bakery': case 'elderhouse': chimneys.push(house(S, p, y0)); break;
      case 'well': well(S, cx, y0, cz); break;
      case 'fence': fence(S, cx, y0, cz); break;
      case 'sign': sign(S, cx, y0, cz); break;
      case 'board': board(S, cx, y0, cz); break;
      case 'pedestal': pedestal(S, cx, y0, cz); lumen = new THREE.Vector3(cx, y0, cz); break;
      case 'tree': case 'pine': case 'bush': {
        const jx = (r() - 0.5) * 0.22, jz = (r() - 0.5) * 0.22, s = p.kind === 'bush' ? 0.9 + r() * 0.2 : 0.88 + r() * 0.3, rot = r() * Math.PI * 2;
        if (p.kind === 'tree') tree(V, cx + jx, y0, cz + jz, s, rot, r);
        else if (p.kind === 'pine') pine(V, cx + jx, y0, cz + jz, s, rot, r);
        else bush(V, cx + jx * 0.4, y0, cz + jz * 0.4, s, rot);
        cardSpots[p.kind as 'tree' | 'pine' | 'bush'].push(new THREE.Matrix4().compose(new THREE.Vector3(cx + jx * 0.5, y0, cz + jz * 0.5), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
        break;
      }
      default: break;
    }
  }
  const structures = S.build('structures');
  const vegMesh = V.build('vegetation-mesh');

  // billboard version of the same vegetation
  const vegCards = new THREE.Group(); vegCards.name = 'vegetation-cards';
  const cards: THREE.InstancedMesh[] = [];
  for (const k of ['tree', 'pine', 'bush'] as const) {
    const a = art.props.get(k as PropKind)!;
    const geo = cardGeo(a.w, a.h, a.baseY);
    const im = new THREE.InstancedMesh(geo, cardMat(a.tex), cardSpots[k].length);
    im.userData.base = cardSpots[k];
    im.castShadow = true;
    vegCards.add(im); cards.push(im);
  }

  // the Lumen crystal: whole and glowing (the spike shows the restored village)
  const crystal = new THREE.Mesh(crystalGeo(), new THREE.MeshToonMaterial({ color: '#7fe8dc', emissive: '#2fa89c', emissiveIntensity: 0.9 }));
  crystal.position.set(lumen.x, lumen.y + 1.05, lumen.z);
  crystal.castShadow = true;
  const ink = new THREE.Mesh(crystalGeo(0.035), new THREE.MeshBasicMaterial({ color: '#1b1530', side: THREE.BackSide }));
  crystal.add(ink);
  return { structures, vegMesh, vegCards, cards, crystal, lumen, chimneys };
}

/** Plane anchored at its feet, with an upward normal so the sun lights it like the ground. */
export function cardGeo(w: number, h: number, baseY = 0): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(0, h / 2 - baseY * h, 0);
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
export function cardMat(map: THREE.Texture): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.12 });
}

/** Re-aims instanced billboards at the camera's yaw, leaning back by `tilt`. */
export function faceCards(cards: THREE.InstancedMesh[], yaw: number, tilt: number): void {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, yaw, 0, 'YXZ'));
  const p = new THREE.Vector3(), s = new THREE.Vector3(), q0 = new THREE.Quaternion(), mm = new THREE.Matrix4();
  for (const im of cards) {
    const base = im.userData.base as THREE.Matrix4[];
    base.forEach((b, i) => { b.decompose(p, q0, s); im.setMatrixAt(i, mm.compose(p, q, s)); });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }
}

/* ---------------- buildings ---------------- */
function house(S: Merge, p: PropDef, y0: number): THREE.Vector3 {
  const [fw, fh] = FOOTPRINT[p.kind] ?? [5, 3];
  const ox = p.x, oz = p.y;
  const x0 = ox + 0.3, x1 = ox + fw - 0.3, z0 = oz + 0.5, z1 = oz + fh - 0.22;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, WH = 1.42;
  const roof = P.roof[p.kind]!;
  // stone plinth, walls, corner posts and timber bands
  S.add(box(W + 0.12, 0.2, D + 0.12), P.stone, mat(cx, y0, cz), { boxy: true });
  S.add(box(W, WH, D), P.wall, mat(cx, y0 + 0.2, cz), { boxy: true });
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) S.add(box(0.14, WH, 0.14), P.timber, mat(px, y0 + 0.2, pz), { ink: 0.018, boxy: true });
  S.add(box(W + 0.04, 0.09, D + 0.04), P.timber, mat(cx, y0 + 0.2 + WH - 0.09, cz), { ink: 0.016, boxy: true });
  for (const fx of [0.18, 0.82]) S.add(box(0.1, WH - 0.09, 0.04), P.timber, mat(x0 + W * fx, y0 + 0.2, z1 + 0.02), { ink: 0.014, boxy: true });
  // door with an arched top, knob, step
  const dx = ox + fw / 2;
  S.add(box(0.66, 0.72, 0.08), P.door, mat(dx, y0 + 0.2, z1 + 0.03), { ink: 0.018, boxy: true });
  S.add(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 12, 1, false, -Math.PI / 2, Math.PI), P.door, mat(dx, y0 + 0.92, z1 + 0.03, 0, 1, -Math.PI / 2), { ink: 0.018 });
  S.add(box(0.04, 0.95, 0.03), '#5a3818', mat(dx, y0 + 0.2, z1 + 0.08), { ink: false });
  S.add(ball(0.04, 6), P.gold, mat(dx + 0.2, y0 + 0.55, z1 + 0.09), { ink: 0.01 });
  S.add(box(1.0, 0.1, 0.4), P.stone, mat(dx, y0 - 0.02, z1 + 0.24), { boxy: true });
  // windows: warm glass, timber cross, sill
  for (const wx of [dx - 1.08, dx + 1.08]) {
    S.add(box(0.62, 0.5, 0.04), P.glass, mat(wx, y0 + 0.62, z1 + 0.01), { glow: true, ink: 0.018, boxy: true });
    S.add(box(0.06, 0.5, 0.05), P.timber, mat(wx, y0 + 0.62, z1 + 0.03), { ink: false });
    S.add(box(0.62, 0.06, 0.05), P.timber, mat(wx, y0 + 0.84, z1 + 0.03), { ink: false });
    S.add(box(0.74, 0.07, 0.14), P.timber, mat(wx, y0 + 0.56, z1 + 0.06), { ink: 0.014, boxy: true });
  }
  // back and side windows so turning the camera still finds a face
  for (const wx of [dx - 1.08, dx + 1.08]) {
    S.add(box(0.62, 0.5, 0.04), P.glass, mat(wx, y0 + 0.62, z0 - 0.01), { glow: true, ink: 0.018, boxy: true });
    S.add(box(0.74, 0.07, 0.14), P.timber, mat(wx, y0 + 0.56, z0 - 0.06), { ink: 0.014, boxy: true });
  }
  for (const sx of [x0 - 0.01, x1 + 0.01]) S.add(box(0.04, 0.44, 0.5), P.glass, mat(sx, y0 + 0.66, cz), { glow: true, ink: 0.016, boxy: true });
  // roof: eave slab + hip roof + ridge cap, chimney
  const ry = y0 + 0.2 + WH;
  S.add(box(W + 0.5, 0.1, D + 0.56), shade(roof, 0.78), mat(cx, ry - 0.04, cz), { boxy: true });
  S.add(hipRoof(x0 - 0.25, x1 + 0.25, z0 - 0.28, z1 + 0.28, 1.2, 0.95), roof, mat(0, ry + 0.06, 0), { flat: true, ink: 0.032 });
  S.add(box(W - 1.25, 0.08, 0.14), shade(roof, 0.7), mat(cx, ry + 1.22, cz), { ink: 0.016, boxy: true });
  S.add(box(0.34, 1.25, 0.34), P.chimney, mat(x1 - 0.85, ry + 0.25, z0 + 0.45), { boxy: true });
  S.add(box(0.44, 0.1, 0.44), shade(P.chimney, 0.8), mat(x1 - 0.85, ry + 1.48, z0 + 0.45), { boxy: true });
  if (p.kind === 'bakery') {
    S.add(box(0.8, 0.3, 0.06), P.gold, mat(dx, y0 + 1.19, z1 + 0.08), { boxy: true, ink: 0.018 });
    S.add(ball(0.12, 8), '#c98a4a', mat(dx, y0 + 1.34, z1 + 0.12, 0, [1.4, 0.7, 0.6]), { ink: 0.012 });
  }
  if (p.kind === 'elderhouse') S.add(ball(0.13, 10), P.teal, mat(dx, y0 + 1.3, z1 + 0.14), { glow: true, ink: 0.016 });
  return new THREE.Vector3(x1 - 0.85, ry + 1.6, z0 + 0.45);
}

function well(S: Merge, x: number, y: number, z: number): void {
  S.add(cyl(0.38, 0.4, 0.46, 12), P.stone, mat(x, y, z), { ink: 0.026 });
  S.add(cyl(0.3, 0.3, 0.02, 12), P.water, mat(x, y + 0.42, z), { ink: false });
  for (const sx of [-0.34, 0.34]) S.add(box(0.07, 0.95, 0.07), P.wood, mat(x + sx, y + 0.3, z), { boxy: true, ink: 0.016 });
  S.add(box(0.8, 0.06, 0.06), P.wood, mat(x, y + 1.08, z), { boxy: true, ink: 0.014 });
  S.add(box(0.95, 0.05, 0.4), '#d4573f', mat(x, y + 1.22, z + 0.12, 0, 1, 0.8), { boxy: true, ink: 0.016 });
  S.add(box(0.95, 0.05, 0.4), '#d4573f', mat(x, y + 1.22, z - 0.12, 0, 1, -0.8), { boxy: true, ink: 0.016 });
  S.add(cyl(0.08, 0.07, 0.12, 8), P.woodLt, mat(x + 0.08, y + 0.72, z), { ink: 0.012 });
}

function fence(S: Merge, x: number, y: number, z: number): void {
  for (const px of [-0.3, 0.3]) S.add(box(0.1, 0.56, 0.1), P.wood, mat(x + px, y, z), { boxy: true, ink: 0.014 });
  for (const ry of [0.2, 0.4]) S.add(box(1.0, 0.07, 0.05), P.woodLt, mat(x, y + ry, z + 0.04), { boxy: true, ink: 0.012 });
}

function sign(S: Merge, x: number, y: number, z: number): void {
  S.add(box(0.08, 0.7, 0.08), P.wood, mat(x, y, z), { boxy: true, ink: 0.014 });
  S.add(box(0.7, 0.4, 0.06), P.board, mat(x, y + 0.5, z + 0.05), { boxy: true, ink: 0.018 });
  S.add(box(0.48, 0.035, 0.02), P.door, mat(x - 0.02, y + 0.76, z + 0.09), { ink: false });
  S.add(box(0.32, 0.035, 0.02), P.door, mat(x - 0.1, y + 0.64, z + 0.09), { ink: false });
}

function board(S: Merge, x: number, y: number, z: number): void {
  for (const px of [-0.4, 0.4]) S.add(box(0.08, 1.1, 0.08), P.wood, mat(x + px, y, z), { boxy: true, ink: 0.014 });
  S.add(box(1.0, 0.62, 0.07), '#c98a4a', mat(x, y + 0.42, z + 0.04), { boxy: true, ink: 0.018 });
  const notes: [number, number, number, number, string][] = [[-0.28, 0.6, 0.24, 0.28, '#e24a4a'], [0.02, 0.66, 0.22, 0.24, '#3aa0c8'], [0.3, 0.56, 0.22, 0.3, P.gold]];
  for (const [nx, ny, w, h, pin] of notes) {
    S.add(box(w, h, 0.02), P.paper, mat(x + nx, y + ny, z + 0.085), { ink: 0.008, boxy: true });
    S.add(ball(0.025, 6), pin, mat(x + nx, y + ny + h - 0.04, z + 0.1), { ink: false });
  }
}

function pedestal(S: Merge, x: number, y: number, z: number): void {
  S.add(cyl(0.5, 0.56, 0.12, 10), P.stone, mat(x, y, z), { ink: 0.022 });
  S.add(cyl(0.3, 0.38, 0.42, 8), P.stone, mat(x, y + 0.12, z), { flat: true, ink: 0.022 });
  S.add(cyl(0.44, 0.44, 0.12, 10), P.stoneLt, mat(x, y + 0.54, z), { ink: 0.022 });
}

function crystalGeo(grow = 0): THREE.BufferGeometry {
  // a cut gem: pointed top, wide shoulder, narrower flat base (the 2D Lumen's outline, spun)
  const pts = [new THREE.Vector2(0, -0.42 - grow), new THREE.Vector2(0.16 + grow, -0.42 - grow), new THREE.Vector2(0.24 + grow, 0.08), new THREE.Vector2(0, 0.5 + grow * 1.5)];
  const g = new THREE.LatheGeometry(pts, 6).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/* ---------------- vegetation ---------------- */
function jitter(hex: string, r: () => number): THREE.Color {
  return new THREE.Color(hex).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06);
}
function tree(V: Merge, x: number, y: number, z: number, s: number, rot: number, r: () => number): void {
  const M = (dx: number, dy: number, dz: number): THREE.Matrix4 => {
    const c = Math.cos(rot), si = Math.sin(rot);
    return mat(x + (dx * c + dz * si) * s, y + dy * s, z + (-dx * si + dz * c) * s, rot, s);
  };
  const leaf = P.leaf[r() < 0.5 ? 0 : 1]!;
  V.add(cyl(0.1, 0.15, 0.8, 7), P.trunk, M(0, 0, 0), { ink: 0.022 });
  V.add(blob(0.44), jitter(leaf, r), M(-0.36, 0.98, 0.08));
  V.add(blob(0.46), jitter(leaf, r), M(0.38, 1.02, -0.04));
  V.add(blob(0.62), jitter(leaf, r), M(0, 1.42, 0));
}
function pine(V: Merge, x: number, y: number, z: number, s: number, rot: number, r: () => number): void {
  const g = P.pine[r() < 0.6 ? 0 : 1]!;
  const M = (dy: number): THREE.Matrix4 => mat(x, y + dy * s, z, rot, s);
  V.add(cyl(0.08, 0.12, 0.5, 6), P.trunk, M(0), { ink: 0.02 });
  V.add(cone(0.62, 0.9), jitter(g, r), M(0.32), { flat: true });
  V.add(cone(0.5, 0.82), jitter(g, r), M(0.8), { flat: true });
  V.add(cone(0.36, 0.72), jitter(g, r), M(1.26), { flat: true });
}
function bush(V: Merge, x: number, y: number, z: number, s: number, rot: number): void {
  const c = Math.cos(rot), si = Math.sin(rot);
  const M = (dx: number, dy: number, dz: number, k = 1): THREE.Matrix4 => mat(x + (dx * c + dz * si) * s, y + dy * s, z + (-dx * si + dz * c) * s, 0, s * k);
  V.add(blob(0.24), P.leaf[0]!, M(-0.18, 0.2, 0.04));
  V.add(blob(0.24), P.leaf[0]!, M(0.18, 0.2, -0.02));
  V.add(blob(0.27), P.leaf[1]!, M(0, 0.34, 0));
  for (const [bx, by, bz] of [[-0.12, 0.42, 0.18], [0.14, 0.5, 0.14], [0.2, 0.24, 0.2]] as const) V.add(ball(0.045, 6), P.berry, M(bx, by, bz), { ink: 0.01 });
}

function shade(hex: string, k: number): string {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString();
}
