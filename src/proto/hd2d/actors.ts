/**
 * Characters: the game's walker frames as upright cards that turn to face the
 * camera (HD-2D style). Facing is stored in world terms and converted to the
 * screen-relative frame (down, up, right, left) every frame, so turning the
 * camera turns the sprite. Each card has an invisible twin that faces the sun
 * and only draws into the shadow map, so the shadow keeps its silhouette.
 */
import * as THREE from 'three';
import type { Dir } from '../../content/maps';
import type { Art, Face } from './art';
import { cardGeo } from './props';

export const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_IDX: Record<Dir, number> = { up: 0, right: 1, down: 2, left: 3 };
export const IDX_DIR: Dir[] = ['up', 'right', 'down', 'left'];
export const MOVE_MS = 170;
/** Caster layer: seen by the shadow camera only. */
export const SHADOW_LAYER = 1;

export interface Actor {
  look: string;
  x: number; y: number; dir: Dir;
  pos: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3;
  t: number; moving: boolean; step: number;
  hover: number;
  shadowR: number;
  sprite: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  caster: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
}

const SCALE = 1.12;

export function makeActor(art: Art, look: string, x: number, y: number, dir: Dir, ground: number): Actor {
  const owl = look === 'owl';
  const tex = owl ? art.owl.get('owl-0')! : art.walker.get(`${look}-down-0`)!;
  const w = (owl ? 0.75 : 1) * SCALE, h = (owl ? 0.75 : 1.5) * SCALE;
  const geo = cardGeo(w, h, 0.045);
  const sprite = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.16 }));
  const caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
  caster.castShadow = true;
  caster.layers.set(SHADOW_LAYER);
  const pos = new THREE.Vector3(x + 0.5, ground, y + 0.5);
  return { look, x, y, dir, pos, from: pos.clone(), to: pos.clone(), t: 1, moving: false, step: 0, hover: owl ? 0.62 : 0, shadowR: owl ? 0.36 : 0.56, sprite, caster };
}

/** Screen-relative facing for a world direction, given which world direction the camera looks along. */
export function screenFace(dir: Dir, lookIdx: number): Face {
  return IDX_DIR[(DIR_IDX[dir] - lookIdx + 4) % 4] as Face;
}

export function startMove(a: Actor, tx: number, ty: number, groundTo: number): void {
  a.x = tx; a.y = ty;
  a.from.copy(a.pos);
  a.to.set(tx + 0.5, groundTo, ty + 0.5);
  a.t = 0; a.moving = true; a.step ^= 1;
}

export interface View { yaw: number; tilt: number; lookIdx: number; sunYaw: number; right: THREE.Vector3; time: number }

export function updateActor(a: Actor, art: Art, dt: number, v: View, faceOverride?: Face): void {
  if (a.moving) {
    a.t = Math.min(1, a.t + dt / (a.look === 'owl' ? MOVE_MS + 30 : MOVE_MS));
    a.pos.lerpVectors(a.from, a.to, a.t);
    if (a.t >= 1) a.moving = false;
  }
  let tex: THREE.Texture;
  if (a.look === 'owl') {
    const f = Math.floor(v.time / 260) % 2;
    tex = art.owl.get(`owl-${f}${faceOverride === 'left' ? 'L' : ''}`)!;
  } else {
    const face = faceOverride ?? screenFace(a.dir, v.lookIdx);
    const frame = a.moving ? (a.step ? 1 : 2) : 0;
    tex = art.walker.get(`${a.look}-${face}-${frame}`)!;
  }
  if (a.sprite.material.map !== tex) {
    a.sprite.material.map = tex; a.sprite.material.emissiveMap = tex;
    a.caster.material.map = tex;
  }
  const bob = a.look === 'owl' ? Math.sin(v.time / 240) * 0.05 : 0;
  a.sprite.position.set(a.pos.x, a.pos.y + a.hover + bob, a.pos.z);
  // Echo hovers a little to the side so it never fully covers the hero (in 2D it sat up and behind)
  if (a.look === 'owl') a.sprite.position.addScaledVector(v.right, faceOverride === 'left' ? 0.28 : -0.28);
  a.sprite.rotation.set(-v.tilt, v.yaw, 0, 'YXZ');
  a.caster.position.copy(a.sprite.position);
  a.caster.rotation.set(0, v.sunYaw, 0);
}

/** Soft contact shadows under every actor, one instanced draw. */
export function makeBlobs(art: Art, n: number): THREE.InstancedMesh {
  const g = new THREE.PlaneGeometry(1, 0.62).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ map: art.blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const im = new THREE.InstancedMesh(g, m, n);
  im.renderOrder = 1;
  im.frustumCulled = false;
  return im;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function placeBlobs(im: THREE.InstancedMesh, actors: Actor[], groundAt: (x: number, z: number) => number, yaw: number): void {
  _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  actors.forEach((a, i) => {
    const gy = a.look === 'owl' ? groundAt(a.pos.x, a.pos.z) : a.pos.y;
    const k = a.look === 'owl' ? 0.8 + Math.sin(performance.now() / 240) * 0.05 : 1;
    _p.set(a.pos.x, gy + 0.012, a.pos.z);
    _s.set(a.shadowR * 2 * k, 1, a.shadowR * 2 * k);
    im.setMatrixAt(i, _m.compose(_p, _q, _s));
  });
  im.instanceMatrix.needsUpdate = true;
}
