/**
 * Toon look for the 3D parts: MeshToonMaterial with a 3-step ramp (lit, mid,
 * shadow, like the 2D art's single hard shadow tone) and inverted-hull ink
 * outlines in the art's INK color. Static props are merged into one mesh per
 * material with vertex colors, so a whole village of houses is two draw calls.
 */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK } from '../../art/cel';

let ramp: THREE.Texture | null = null;
export const setRamp = (t: THREE.Texture): void => { ramp = t; };

export function toonMat(o: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ gradientMap: ramp, ...o });
}
export const inkMat = (): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

/** Matrix from position, Y/X/Z rotation and scale. */
export function mat(x: number, y: number, z: number, ry = 0, s: number | [number, number, number] = 1, rx = 0, rz = 0): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, sc);
}

interface AddOpts {
  /** Ink outline thickness in world units; false for none. */
  ink?: number | false;
  /** Recompute flat (faceted) normals. */
  flat?: boolean;
  /** Unlit (glowing windows, crystal core). */
  glow?: boolean;
  /** Box-like parts: smooth hull normals shrink at corners, so push further. */
  boxy?: boolean;
}

/** Accumulates parts in world space; build() returns one toon mesh, one unlit mesh and one ink hull. */
export class Merge {
  private toon: THREE.BufferGeometry[] = [];
  private glow: THREE.BufferGeometry[] = [];
  private hull: THREE.BufferGeometry[] = [];
  constructor(private defaultInk = 0.028) {}

  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, m: THREE.Matrix4, o: AddOpts = {}): this {
    let p = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k);
    if (o.flat || !p.getAttribute('normal')) p.computeVertexNormals();
    p.applyMatrix4(m);
    const c = new THREE.Color(color);
    const n = p.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    p.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (o.glow ? this.glow : this.toon).push(p);
    const w = o.ink === false ? 0 : (o.ink ?? this.defaultInk) * (o.boxy ? 1.7 : 1);
    if (w > 0) this.hull.push(hullOf(g, m, w));
    g.dispose();
    return this;
  }

  build(name: string): THREE.Group {
    const grp = new THREE.Group(); grp.name = name;
    if (this.toon.length) {
      const mesh = new THREE.Mesh(mergeGeometries(this.toon), toonMat({ vertexColors: true }));
      mesh.castShadow = mesh.receiveShadow = true;
      grp.add(mesh);
    }
    if (this.glow.length) grp.add(new THREE.Mesh(mergeGeometries(this.glow), new THREE.MeshBasicMaterial({ vertexColors: true })));
    if (this.hull.length) grp.add(new THREE.Mesh(mergeGeometries(this.hull), inkMat()));
    return grp;
  }
}

/** Inverted hull: the part pushed out along smoothed normals (computed in world space so thickness is even). */
function hullOf(g: THREE.BufferGeometry, m: THREE.Matrix4, w: number): THREE.BufferGeometry {
  let p = new THREE.BufferGeometry();
  p.setAttribute('position', g.getAttribute('position').clone());
  if (g.index) p.setIndex(g.index.clone());
  p = mergeVertices(p, 1e-4);
  p.computeVertexNormals();
  p.applyMatrix4(m);
  const pos = p.getAttribute('position'), nor = p.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * w, pos.getY(i) + nor.getY(i) * w, pos.getZ(i) + nor.getZ(i) * w);
  p.deleteAttribute('normal');
  return p.toNonIndexed();
}

/* ---------- primitive helpers (bottom-anchored where it makes sense) ---------- */
export const box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
export const cyl = (rt: number, rb: number, h: number, seg = 10): THREE.BufferGeometry => new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(0, h / 2, 0);
export const cone = (r: number, h: number, seg = 7): THREE.BufferGeometry => new THREE.ConeGeometry(r, h, seg, 1).translate(0, h / 2, 0);
export const blob = (r: number, detail = 1): THREE.BufferGeometry => new THREE.IcosahedronGeometry(r, detail);
export const ball = (r: number, seg = 10): THREE.BufferGeometry => new THREE.SphereGeometry(r, seg, Math.max(4, seg * 0.7 | 0));

/** Hip roof over [x0,x1]×[z0,z1] at height 0, ridge `rh` up, inset `ri` from each end. */
export function hipRoof(x0: number, x1: number, z0: number, z1: number, rh: number, ri: number): THREE.BufferGeometry {
  const zm = (z0 + z1) / 2;
  const A = [x0, 0, z0], B = [x1, 0, z0], C = [x1, 0, z1], D = [x0, 0, z1];
  const R0 = [x0 + ri, rh, zm], R1 = [x1 - ri, rh, zm];
  const tris = [
    D, C, R1, D, R1, R0, // front (south)
    B, A, R0, B, R0, R1, // back (north)
    A, D, R0, // west
    C, B, R1, // east
    A, B, C, A, C, D, // bottom
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  return g;
}
