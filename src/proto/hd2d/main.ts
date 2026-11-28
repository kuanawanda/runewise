/**
 * HD-2D rendering spike: Emberfall Village from the real map data as a 3D
 * diorama with the game's 2D characters standing in it. Standalone; nothing in
 * the game imports this. Open /prototypes/hd2d/ (dev) or dist/hd2d.html (built).
 */
import * as THREE from 'three';
import { FOOTPRINT, MAPS, WALKABLE_PROPS, type Dir, type MapDef } from '../../content/maps';
import { buildArt, setAniso, toonRamp, type Art, type Face } from './art';
import { DV, IDX_DIR, SHADOW_LAYER, makeActor, makeBlobs, placeBlobs, startMove, updateActor, type Actor, type View } from './actors';
import { makePost } from './post';
import { buildProps, cardGeo, cardMat, faceCards } from './props';
import { buildGround, type Ground } from './terrain';
import { setRamp } from './toon';

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const deg = (d: number): number => (d * Math.PI) / 180;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MODES = {
  hd2d: { pitch: deg(40), fov: 30, dist: 21, focus: 0.47, blur: 2.4 },
  top: { pitch: deg(84), fov: 22, dist: 28, focus: 0.5, blur: 0 },
};
/** Sun from the upper left of the screen and a little toward the viewer, like the 2D art's light. */
const SUN = new THREE.Vector3(-0.52, 0.78, 0.38).normalize();

async function main(): Promise<void> {
  const m = MAPS.village!;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const pr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  $('app').appendChild(renderer.domElement);
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  setRamp(toonRamp());

  const art = await buildArt();
  const scene = new THREE.Scene();
  scene.background = art.sky;
  scene.fog = new THREE.Fog('#efcfa8', 30, 64);

  // ---- world ----
  const ground = buildGround(m, art);
  scene.add(ground.group);
  const props = buildProps(m, ground, art);
  scene.add(props.structures, props.vegMesh, props.vegCards, props.crystal);
  props.vegCards.visible = false;
  const deco = decorations(m, ground, art);
  scene.add(deco.group);
  const cards = [...props.cards, ...deco.cards];

  // ---- light ----
  scene.add(new THREE.HemisphereLight('#d0ccff', '#ffd8b0', 1.32));
  const sun = new THREE.DirectionalLight('#fff0d6', 2.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 80;
  sc.layers.enable(SHADOW_LAYER);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);
  const sunYaw = Math.atan2(SUN.x, SUN.z);
  // the Lumen: teal point light, flat glow card and a light beam (style.md: flat translucent beam, not a blur)
  const L = props.lumen;
  // high and short-ranged, so the toon ramp never draws a hard ring on the plaza; a soft decal does the pool
  const lamp = new THREE.PointLight('#9ffff0', 6, 3.8, 1);
  lamp.position.set(L.x, L.y + 2.3, L.z);
  scene.add(lamp);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: art.glow, color: '#4fd8c8', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pool.position.set(L.x, L.y + 0.01, L.z);
  scene.add(pool);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: art.glow, color: '#bffff4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.7, 1.7, 1); glow.position.set(L.x, L.y + 1.08, L.z);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 3.4, 18, 1, true).translate(0, 1.7, 0),
    new THREE.MeshBasicMaterial({ map: art.beam, color: '#9ffff0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(L.x, L.y + 0.55, L.z);
  const motes = makeMotes(art, L);
  const smoke = makeSmoke(art, props.chimneys);
  scene.add(glow, beam, motes, smoke);

  // ---- characters ----
  const H = (x: number, y: number): number => ground.h[Math.max(0, Math.min(m.h - 1, y))]![Math.max(0, Math.min(m.w - 1, x))]!;
  const groundAt = (x: number, z: number): number => H(Math.floor(x), Math.floor(z));
  const hero = makeActor(art, 'hero', m.start.x, m.start.y, m.start.dir, H(m.start.x, m.start.y));
  const [sdx, sdy] = DV[m.start.dir];
  const owl = makeActor(art, 'owl', m.start.x - sdx, m.start.y - sdy, 'down', H(m.start.x - sdx, m.start.y - sdy));
  const npcs = m.npcs.map(n => ({ id: n.id, home: n.dir, a: makeActor(art, n.look, n.x, n.y, n.dir, H(n.x, n.y)) }));
  const actors: Actor[] = [hero, owl, ...npcs.map(n => n.a)];
  for (const a of actors) scene.add(a.sprite, a.caster);
  const blobs = makeBlobs(art, actors.length);
  scene.add(blobs);

  // ---- collisions, same rules as WorldScene ----
  const solid = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
  for (const p of m.props) {
    const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (solid[p.y + j]) solid[p.y + j]![p.x + i] = !WALKABLE_PROPS.has(p.kind);
  }
  const npcAt = (x: number, y: number): (typeof npcs)[number] | undefined => npcs.find(n => n.a.x === x && n.a.y === y);
  const walkable = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    const ch = m.ground[y]![x]!;
    if (ch === '~' || ch === 'C') return false;
    return !solid[y]![x] && !npcAt(x, y);
  };

  // ---- camera ----
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.5, 200);
  let mode: keyof typeof MODES = 'hd2d';
  const cam = { yaw: 0, yawT: 0, pitch: MODES.hd2d.pitch, fov: MODES.hd2d.fov, dist: MODES.hd2d.dist, target: hero.pos.clone(), blur: MODES.hd2d.blur };
  const quarter = (): number => Math.round(cam.yawT / (Math.PI / 2));
  const lookIdx = (): number => (((-quarter()) % 4) + 4) % 4;

  const post = makePost(renderer, scene, camera);
  post.setSize(innerWidth, innerHeight, pr);
  let postOn = true;
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    post.setSize(innerWidth, innerHeight, pr);
  });

  // ---- input ----
  const KEYDIR: Record<string, number> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  const held: string[] = [];
  let vegMode: 'mesh' | 'cards' = 'mesh';
  addEventListener('keydown', e => {
    if (e.code in KEYDIR) { if (!held.includes(e.code)) held.push(e.code); e.preventDefault(); return; }
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyQ': cam.yawT -= Math.PI / 2; break;
      case 'KeyE': cam.yawT += Math.PI / 2; break;
      case 'KeyV': case 'KeyC': mode = mode === 'hd2d' ? 'top' : 'hd2d'; break;
      case 'KeyT': vegMode = vegMode === 'mesh' ? 'cards' : 'mesh'; props.vegMesh.visible = vegMode === 'mesh'; props.vegCards.visible = vegMode === 'cards'; break;
      case 'KeyF': postOn = !postOn; break;
      case 'KeyH': $('legend').hidden = !$('legend').hidden; break;
      case 'Space': case 'Enter': talk(); e.preventDefault(); break;
      default: return;
    }
    hud();
  });
  addEventListener('keyup', e => { const i = held.indexOf(e.code); if (i >= 0) held.splice(i, 1); });
  addEventListener('blur', () => { held.length = 0; });

  let toastT = 0;
  const toast = (html: string): void => { const t = $('toast'); t.innerHTML = html; t.hidden = false; toastT = 2600; };
  const NAMES: Record<string, string> = { hollis: 'Elder Hollis', wren: 'Wren', tamsin: 'Tamsin' };
  function talk(): void {
    const [dx, dy] = DV[hero.dir];
    const n = npcAt(hero.x + dx, hero.y + dy);
    if (n) toast(`<b>${NAMES[n.id] ?? n.id}</b><br><span class="dim">Talk scenes reuse the game's DOM dialog unchanged; this spike only renders.</span>`);
  }

  function tryMove(d: Dir): void {
    hero.dir = d;
    const [dx, dy] = DV[d];
    const tx = hero.x + dx, ty = hero.y + dy;
    if (!walkable(tx, ty)) return;
    startMove(owl, hero.x, hero.y, H(hero.x, hero.y));
    startMove(hero, tx, ty, H(tx, ty));
    const ex = m.exits.find(e => e.x === tx && e.y === ty);
    if (ex) toast(`<b>To ${ex.to === 'forest' ? 'Whisperwood' : ex.to}</b><br><span class="dim">Only the village is built in this spike.</span>`);
  }

  // ---- HUD ----
  function hud(): void {
    $('modes').innerHTML = `view <b>${mode === 'hd2d' ? 'HD-2D' : 'top-down'}</b> · trees <b>${vegMode}</b> · post <b>${postOn ? 'on' : 'off'}</b> · camera faces <b>${['north', 'east', 'south', 'west'][lookIdx()]}</b>`;
  }
  hud();

  // ---- loop ----
  let last = performance.now(), acc = 0, frames = 0, fps = 0, lastYaw = 1e9, lastTilt = 1e9, waterT = 0, waterF = 0;
  const stats = { fps: 0, calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0 };
  const right = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  function frame(now: number): void {
    const raw = now - last; last = now;
    const dt = Math.min(50, raw);
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt / 90);
    const M = MODES[mode];

    // movement: arrow keys are screen-relative, so "up" always walks away from the camera
    if (!hero.moving && held.length) {
      const sd = KEYDIR[held[held.length - 1]!]!;
      tryMove(IDX_DIR[(sd + lookIdx()) % 4]!);
    }

    // camera easing
    cam.yaw += (cam.yawT - cam.yaw) * k;
    cam.pitch += (M.pitch - cam.pitch) * k;
    cam.fov += (M.fov - cam.fov) * k;
    cam.dist += (M.dist - cam.dist) * k;
    cam.blur += (M.blur - cam.blur) * k;
    const follow = reduceMotion ? 1 : 1 - Math.exp(-dt / 140);
    tmp.set(THREE.MathUtils.clamp(hero.pos.x, 7.5, m.w - 7.5), hero.pos.y + 0.5, THREE.MathUtils.clamp(hero.pos.z, 4.5, m.h - 3.2));
    cam.target.lerp(tmp, follow);
    const cp = Math.cos(cam.pitch);
    camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + Math.sin(cam.pitch) * cam.dist, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist);
    camera.lookAt(cam.target);
    if (Math.abs(camera.fov - cam.fov) > 1e-3) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    right.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));

    // sun and its shadow box follow the view
    const tx = Math.round(cam.target.x * 16) / 16, tz = Math.round(cam.target.z * 16) / 16;
    sun.target.position.set(tx, 0, tz);
    sun.position.set(tx + SUN.x * 40, SUN.y * 40, tz + SUN.z * 40);

    // cards lean back as the camera looks down, so top-down still shows the art face-on
    const tilt = Math.max(0, cam.pitch - deg(36)) * 0.95;
    if (Math.abs(cam.yaw - lastYaw) > 1e-4 || Math.abs(tilt - lastTilt) > 1e-4) { faceCards(cards, cam.yaw, tilt); lastYaw = cam.yaw; lastTilt = tilt; }

    // NPCs turn to look at the hero when close
    for (const n of npcs) {
      const dx = hero.x - n.a.x, dy = hero.y - n.a.y;
      n.a.dir = Math.abs(dx) + Math.abs(dy) <= 2 ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')) : n.home;
    }
    const view: View = { yaw: cam.yaw, tilt, lookIdx: (((-Math.round(cam.yaw / (Math.PI / 2))) % 4) + 4) % 4, sunYaw, right, time: now };
    for (const a of actors) {
      let face: Face | undefined;
      if (a === owl) face = tmp.subVectors(owl.pos, hero.pos).dot(right) > 0.05 ? 'left' : 'right';
      updateActor(a, art, dt, view, face);
    }
    placeBlobs(blobs, actors, groundAt, cam.yaw);

    // the Lumen breathes; water swaps frames like the 2D tilemap
    props.crystal.rotation.y = now / 1400;
    props.crystal.position.y = L.y + 1.05 + Math.sin(now / 700) * 0.05;
    lamp.intensity = 6 + Math.sin(now / 500) * 0.7;
    (pool.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(now / 500) * 0.06;
    glow.material.opacity = 0.75 + Math.sin(now / 500) * 0.1;
    animateMotes(motes, dt);
    animateSmoke(smoke, now);
    waterT += dt;
    if (waterT > 560) { waterT = 0; waterF ^= 1; (ground.water.material as THREE.MeshToonMaterial).map = art.water[waterF]!; }

    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').hidden = true; }

    renderer.info.reset();
    if (postOn) { post.setFocus(M.focus, cam.blur); post.composer.render(dt / 1000); }
    else renderer.render(scene, camera);

    frames++; acc += raw;
    if (acc >= 500) {
      fps = Math.round((frames * 1000) / acc); frames = 0; acc = 0;
      const i = renderer.info;
      Object.assign(stats, { fps, calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0 });
      $('stats').innerHTML = `<b>${fps}</b> fps<br>${stats.calls} draw calls<br>${(stats.triangles / 1000).toFixed(1)}k triangles`;
    }
    requestAnimationFrame(frame);
  }
  $('loading').remove();
  requestAnimationFrame(frame);

  (window as unknown as { __hd2d: unknown }).__hd2d = {
    ready: true, stats,
    hero: () => ({ x: hero.x, y: hero.y, dir: hero.dir, moving: hero.moving }),
    view: () => ({ mode, yaw: cam.yaw, vegMode, postOn }),
    scene, camera, renderer,
    /** Draw calls / triangles of one frame split into scene, shadow map and post passes. */
    measure: () => {
      const i = renderer.info, sm = renderer.shadowMap;
      i.reset(); renderer.render(scene, camera); const all = { calls: i.render.calls, tris: i.render.triangles };
      sm.autoUpdate = false; sm.needsUpdate = false;
      i.reset(); renderer.render(scene, camera); const main = { calls: i.render.calls, tris: i.render.triangles };
      sm.autoUpdate = true;
      i.reset(); post.composer.render(0); const withPost = { calls: i.render.calls, tris: i.render.triangles };
      return { scene: main, shadow: { calls: all.calls - main.calls, tris: all.tris - main.tris }, framePostOn: withPost };
    },
  };
}

/** Grass tufts and little flowers on open grass: cheap instanced cards that make the ground read as 3D. */
function decorations(m: MapDef, g: Ground, art: Art): { group: THREE.Group; cards: THREE.InstancedMesh[] } {
  const taken = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
  for (const p of m.props) { const [w, h] = FOOTPRINT[p.kind] ?? [1, 1]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (taken[p.y + j]) taken[p.y + j]![p.x + i] = true; }
  for (const n of m.npcs) taken[n.y]![n.x] = true;
  let a = 977;
  const r = (): number => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  const tufts: THREE.Matrix4[] = [], flowers: THREE.Matrix4[] = [];
  const put = (list: THREE.Matrix4[], x: number, y: number, s: number): void => {
    list.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 0.12 + r() * 0.76, g.h[y]![x]!, y + 0.12 + r() * 0.76), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
  };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ch = m.ground[y]![x]!;
    if (taken[y]![x]) { if (g.forest[y]![x] && r() < 0.5) put(tufts, x, y, 0.9 + r() * 0.4); continue; }
    if (ch === '.' && r() < 0.3) put(tufts, x, y, 0.7 + r() * 0.4);
    if (ch === ',') { put(flowers, x, y, 0.8 + r() * 0.3); if (r() < 0.5) put(tufts, x, y, 0.8); }
    if (ch === '"') { put(flowers, x, y, 0.9); put(flowers, x, y, 0.8); if (r() < 0.6) put(flowers, x, y, 0.75); }
  }
  const group = new THREE.Group(); group.name = 'decorations';
  const cards: THREE.InstancedMesh[] = [];
  for (const [list, tex, w, h] of [[tufts, art.tuft, 0.32, 0.2], [flowers, art.flower, 0.24, 0.24]] as const) {
    const im = new THREE.InstancedMesh(cardGeo(w, h, 0.04), cardMat(tex), list.length);
    im.userData.base = list;
    group.add(im); cards.push(im);
  }
  return { group, cards };
}

/** Lazy chimney smoke: soft puffs that rise, drift and fade (RGBA vertex colors carry the fade). */
function makeSmoke(art: Art, at: THREE.Vector3[]): THREE.Points {
  const per = 7, n = at.length * per;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: art.puff, size: 1.5, transparent: true, depthWrite: false, vertexColors: true }));
  p.userData = { at, per };
  p.frustumCulled = false;
  return p;
}
function animateSmoke(p: THREE.Points, now: number): void {
  const { at, per } = p.userData as { at: THREE.Vector3[]; per: number };
  const pos = p.geometry.getAttribute('position') as THREE.BufferAttribute, col = p.geometry.getAttribute('color') as THREE.BufferAttribute;
  at.forEach((c, j) => {
    for (let i = 0; i < per; i++) {
      const t = ((now / 4200 + i / per + j * 0.37) % 1);
      const k = j * per + i;
      pos.setXYZ(k, c.x + t * 0.9 + Math.sin(t * 6 + i) * 0.08, c.y + t * 1.8, c.z - t * 0.35);
      col.setXYZW(k, 1, 0.98, 0.95, Math.sin(Math.PI * Math.min(1, t * 1.6)) * 0.75 * (1 - t * 0.7));
    }
  });
  pos.needsUpdate = true; col.needsUpdate = true;
}

function makeMotes(art: Art, at: THREE.Vector3): THREE.Points {
  const n = 40, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { seed[i] = Math.random(); pos.set([at.x + (Math.random() - 0.5) * 3, at.y + Math.random() * 3, at.z + (Math.random() - 0.5) * 3], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: art.glow, color: '#e6fff8', size: 0.16, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  p.userData = { at: at.clone(), seed };
  p.frustumCulled = false;
  return p;
}
function animateMotes(p: THREE.Points, dt: number): void {
  const pos = p.geometry.getAttribute('position') as THREE.BufferAttribute, at = p.userData.at as THREE.Vector3, seed = p.userData.seed as Float32Array;
  const t = performance.now() / 1000;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) + dt * 0.00035 * (0.6 + seed[i]!);
    if (y > at.y + 3.2) y = at.y + 0.3;
    const a = seed[i]! * 6.28 + t * 0.3;
    const rad = 0.5 + seed[i]! * 1.4;
    pos.setXYZ(i, at.x + Math.cos(a) * rad, y, at.z + Math.sin(a) * rad);
  }
  pos.needsUpdate = true;
}

main().catch(e => { console.error(e); const l = document.getElementById('loading'); if (l) l.textContent = 'Could not start: ' + String(e); });
