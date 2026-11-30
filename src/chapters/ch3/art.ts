/**
 * Chapter 3 art: Anvilridge's volcanic ground (basalt, cinder paths, lava
 * channels, iron grates, mine floors, the anvil hall), the smithy props, the
 * foes, three battle backdrops and the NPC looks. Cel-shaded like
 * src/art/world.ts: ink outlines, one hard shadow tone, light from the upper left.
 *
 * Terrain codes are single characters shared by every chapter, so chapter 3
 * uses Greek letters that nobody else is likely to pick.
 */
import { cel, fill, flat, glint, INK, line, shadowBlob, svg } from '../../art/cel';
import { FACES } from '../../art/depth';
import { defineBackdrop } from '../../art/battlers';
import { defineSprite } from '../../art/registry';
import { LOOKS } from '../../art/walkers';
import { defineGround, defineProp, type PropArt } from '../../art/world';
import { defineTerrain } from '../../content/terrain';
import { FOOTPRINT, WALKABLE_PROPS } from '../../content/maps';

/** Ground codes used by the chapter 3 maps. */
export const G3 = {
  basalt: 'β', cinder: 'κ', lava: 'λ', grate: 'ι', ridge: 'Ρ', mine: 'μ', rail: 'ρ', wall: 'Ξ', hall: 'η', dais: 'δ',
} as const;

const rnd = (seed: number): (() => number) => { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; };
function dots(seed: number, n: number, color: string, r: number, pad = 4): string {
  const R = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(pad + R() * (64 - 2 * pad)).toFixed(1)}" cy="${(pad + R() * (64 - 2 * pad)).toFixed(1)}" r="${(r * (0.7 + R() * 0.6)).toFixed(1)}" fill="${color}"/>`;
  return s;
}
const hexPts = (cx: number, cy: number, r: number): string => [0, 1, 2, 3, 4, 5].map(k => `${(cx + r * Math.cos((k * Math.PI) / 3)).toFixed(1)},${(cy + r * Math.sin((k * Math.PI) / 3)).toFixed(1)}`).join(' ');

/* ---------------- ground tiles ---------------- */
function basalt(v: number): string {
  // the tops of basalt columns: hexagons, lit on the upper-left edge
  const sets = [[[18, 18, 12], [44, 22, 11], [28, 44, 13], [54, 50, 8]], [[14, 34, 11], [38, 14, 10], [44, 42, 13]], [[22, 22, 10], [48, 30, 12], [20, 50, 9], [42, 56, 6]]][v]!;
  let b = `<rect width="64" height="64" fill="#5d586b"/>`;
  for (const [x, y, r] of sets) {
    b += `<polygon points="${hexPts(x!, y!, r!)}" fill="#68637a" stroke="#48445a" stroke-width="2"/>`;
    b += `<polyline points="${hexPts(x!, y!, r! - 2).split(' ').slice(2, 5).join(' ')}" fill="none" stroke="#7d7894" stroke-width="2" stroke-linecap="round"/>`;
  }
  return b + dots(11 + v * 7, 4, '#4a4658', 1.4) + dots(5 + v, 1, '#ff8a3a', 1.1, 10);
}
function cinder(v: number): string {
  return `<rect width="64" height="64" fill="#7b4c40"/>` + dots(21 + v * 13, 9, '#5c372d', 2.4) + dots(3 + v * 5, 6, '#9a6955', 1.9) + dots(41 + v, 2, '#ffa04a', 1.2, 8);
}
function lava(v: number): string {
  const o = v * 14;
  return `<rect width="64" height="64" fill="#ff6a24"/>` +
    `<path d="M${-4 + o} 18 q12 -8 24 0 t24 0 t24 0 M${-10 + o} 44 q12 -7 24 0 t24 0 t24 0" fill="none" stroke="#ffc23a" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M${8 + o / 2} 28 l9 -4 l8 3 l-2 7 l-10 2 Z M${40 - o / 2} 52 l7 -3 l7 4 l-3 5 l-9 0 Z" fill="#b23c1a" stroke="#6a1f10" stroke-width="1.6" stroke-linejoin="round"/>` +
    dots(77 + v, 3, '#fff0a0', 1.4, 6);
}
function grate(): string {
  let b = `<rect width="64" height="64" fill="#a8381a"/><rect width="64" height="64" fill="#ff8a3a" opacity=".35"/>`;
  for (const y of [8, 24, 40, 56]) b += `<rect x="0" y="${y - 4}" width="64" height="8" fill="#4d4a5a"/><rect x="0" y="${y - 4}" width="64" height="2.5" fill="#706b82"/>`;
  for (const x of [10, 54]) b += `<rect x="${x - 4}" y="0" width="8" height="64" fill="#3d3a48"/><rect x="${x - 4}" y="0" width="2.5" height="64" fill="#5e5a70"/>`;
  for (const y of [8, 24, 40, 56]) for (const x of [10, 54]) b += `<circle cx="${x}" cy="${y}" r="2.2" fill="#9a96ac" stroke="${INK}" stroke-width="1"/>`;
  return b;
}
function ridge(v: number): string {
  return `<rect width="64" height="64" fill="#4a4558"/>` +
    `<path d="${v ? 'M6 10 L26 6 L32 20 L14 26 Z M36 34 L58 30 L60 50 L40 54 Z' : 'M10 30 L28 24 L36 40 L16 46 Z M38 8 L56 12 L52 26 L36 22 Z'}" fill="#57516a" stroke="#3a3648" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="${v ? 'M40 6 q8 -3 14 2 q-4 6 -12 4 Z M8 44 q8 -4 16 1 q-6 7 -14 4 Z' : 'M8 6 q9 -4 16 2 q-6 6 -14 3 Z M44 40 q8 -3 14 3 q-6 5 -12 2 Z'}" fill="#e9eef7" stroke="#c4cddf" stroke-width="1.5"/>` +
    dots(91 + v, 4, '#3c3848', 1.6);
}
function mineFloor(v: number): string {
  return `<rect width="64" height="64" fill="#57473f"/>` + dots(13 + v * 9, 6, '#463832', 2.2) + dots(61 + v * 3, 5, '#6c5a50', 1.8) +
    (v ? `<path d="M40 14 l6 -2 l4 4 l-5 4 Z" fill="#6c5a50" stroke="#3a2e28" stroke-width="1.4"/>` : `<path d="M12 46 l7 -2 l3 5 l-6 3 Z" fill="#6c5a50" stroke="#3a2e28" stroke-width="1.4"/>`);
}
function mineWall(v: number): string {
  return `<rect width="64" height="64" fill="#2b2430"/>` +
    `<path d="${v ? 'M4 8 Q20 2 32 10 Q34 24 20 28 Q6 24 4 8 Z M36 36 Q52 30 60 42 Q56 58 42 56 Q34 50 36 36 Z' : 'M8 34 Q24 28 34 36 Q30 52 16 54 Q4 48 8 34 Z M36 6 Q54 4 58 18 Q48 26 38 20 Z'}" fill="#372e3e"/>` +
    `<path d="${v ? 'M30 30 l6 6 l-2 8 l6 6' : 'M12 12 l8 4 l2 8 l8 2'}" fill="none" stroke="#ff7a2a" stroke-width="2" stroke-linecap="round" opacity=".75"/>` + dots(29 + v, 3, '#1f1924', 1.6);
}
function rail(): string {
  let b = mineFloor(0);
  for (const x of [6, 22, 38, 54]) b += `<rect x="${x - 4}" y="14" width="8" height="36" rx="1.5" fill="#7a5032" stroke="#3e2818" stroke-width="1.6"/>`;
  for (const y of [20, 44]) b += `<rect x="0" y="${y - 3}" width="64" height="6" fill="#9c9cae"/><rect x="0" y="${y - 3}" width="64" height="2" fill="#cfcfdc"/><path d="M0 ${y + 3} H64" stroke="${INK}" stroke-width="1.4" opacity=".7"/>`;
  return b;
}
function hallFloor(v: number): string {
  const o = v ? 32 : 0;
  return `<rect width="64" height="64" fill="#4d4960"/>` +
    `<path d="M0 0 H64 M0 32 H64 M${o} 0 V32 M${(o + 32) % 64} 32 V64" stroke="#38344a" stroke-width="2.5"/>` +
    `<path d="M3 3 H29 M35 3 H61 M3 35 H29 M35 35 H61" stroke="#625d78" stroke-width="2"/>` +
    `<circle cx="${o}" cy="32" r="2.6" fill="#c9a46a" stroke="${INK}" stroke-width="1"/>` + dots(17 + v, 2, '#3e3a50', 1.6);
}
function dais(): string {
  return `<rect width="64" height="64" fill="#5f5774"/><rect x="4" y="4" width="56" height="56" rx="3" fill="none" stroke="#c9a46a" stroke-width="2.4"/>` +
    `<path d="M32 14 L50 32 L32 50 L14 32 Z" fill="none" stroke="#79e4ff" stroke-width="2" opacity=".55"/>` + `<path d="M8 8 H30" stroke="#7a7290" stroke-width="2"/>`;
}

defineGround('ch3-basalt', () => basalt(0)); defineGround('ch3-basalt2', () => basalt(1)); defineGround('ch3-basalt3', () => basalt(2));
defineGround('ch3-cinder', () => cinder(0)); defineGround('ch3-cinder2', () => cinder(1));
defineGround('ch3-lava', () => lava(0)); defineGround('ch3-lava2', () => lava(1));
defineGround('ch3-grate', grate);
defineGround('ch3-ridge', () => ridge(0)); defineGround('ch3-ridge2', () => ridge(1));
defineGround('ch3-mine', () => mineFloor(0)); defineGround('ch3-mine2', () => mineFloor(1));
defineGround('ch3-wall', () => mineWall(0)); defineGround('ch3-wall2', () => mineWall(1));
defineGround('ch3-rail', rail);
defineGround('ch3-hall', () => hallFloor(0)); defineGround('ch3-hall2', () => hallFloor(1));
defineGround('ch3-dais', dais);

defineTerrain(G3.basalt, { tiles: ['ch3-basalt', 'ch3-basalt2', 'ch3-basalt3'], height: 1, color: '#5e596c', face: 'rock' });
defineTerrain(G3.cinder, { tiles: ['ch3-cinder', 'ch3-cinder2'], height: 1, color: '#8a5a4a', steps: true, face: 'rock' });
defineTerrain(G3.lava, { tiles: ['ch3-lava', 'ch3-lava2'], height: -3, solid: true, color: '#ff6a2a' });
defineTerrain(G3.grate, { tiles: ['ch3-grate'], height: 1, color: '#6a6070', face: 'rock' });
defineTerrain(G3.ridge, { tiles: ['ch3-ridge', 'ch3-ridge2'], height: 6, solid: true, color: '#3a3646', face: 'rock' });
defineTerrain(G3.mine, { tiles: ['ch3-mine', 'ch3-mine2'], height: 0, color: '#5a4a44', face: 'rock' });
defineTerrain(G3.rail, { tiles: ['ch3-rail'], height: 0, color: '#77665a', face: 'rock' });
defineTerrain(G3.wall, { tiles: ['ch3-wall', 'ch3-wall2'], height: 6, solid: true, color: '#221c28', face: 'rock' });
defineTerrain(G3.hall, { tiles: ['ch3-hall', 'ch3-hall2'], height: 0, color: '#4d4960', face: 'stone' });
defineTerrain(G3.dais, { tiles: ['ch3-dais'], height: 2, color: '#6a5e7a', face: 'stone' });
// rock walls down into lava and water, and the ridge's tall face over basalt
FACES.push(['rock', 32, true], ['rock', 24, true], ['rock', 40, false]);

/* ---------------- props ---------------- */
/** Stone buildings in 3/4 view (5×3 footprint): slate roof on top, the front wall below. */
function stoneBuilding(kind: 'forge' | 'cottage'): PropArt {
  const W = 320, H = 300;
  const stone = kind === 'forge' ? ['#8e8ca2', '#646278'] : ['#a49e9a', '#77706c'];
  const roof = ['#55607e', '#363e58', '#7884a6'];
  let b = shadowBlob(160, 294, 152, 0.32);
  b += cel(`<rect x="22" y="168" width="276" height="124" rx="3"/>`, stone[0]!, stone[1]!, { dx: -16, dy: 0 });
  for (let row = 0, y = 168; y < 290; y += 21, row++) {
    b += line(`M22 ${y + 21} H298`, 2, '#00000030');
    for (let x = 44 + (row % 2) * 22; x < 292; x += 44) b += line(`M${x} ${y} V${y + 21}`, 2, '#00000026');
  }
  b += cel(`<rect x="16" y="270" width="288" height="24" rx="3"/>`, '#6e6a80', '#4c4960', { dx: 0, dy: -6 });
  if (kind === 'forge') {
    // the open hearth, glowing, with a flat beam of light on the ground
    b += cel(`<path d="M104 294 V226 Q160 172 216 226 V294 Z"/>`, '#3a2622', '#22140f', { w: 3.6 });
    b += fill(`<path d="M116 294 V232 Q160 190 204 232 V294 Z"/>`, '#ff7a2a', 0.95);
    b += fill(`<path d="M130 294 V246 Q160 212 190 246 V294 Z"/>`, '#ffd04a', 0.95);
    b += fill(`<path d="M138 294 V262 Q160 238 182 262 V294 Z"/>`, '#fff2b0', 0.9);
    for (const [x, y] of [[132, 286], [150, 280], [170, 284], [188, 282]]) b += flat(`<path d="M${x! - 8} ${y! + 6} L${x! - 2} ${y! - 6} L${x! + 7} ${y! + 6} Z"/>`, '#3a2018', 1.6);
    b += line('M104 226 Q160 172 216 226', 7, '#4a4860') + line('M104 226 Q160 172 216 226', 3, '#77748e');
    b += fill(`<path d="M116 294 L84 300 H236 L204 294 Z"/>`, '#ffb04a', 0.35);
    // tool rack and a hanging sign with a hammer
    for (const x of [48, 236]) {
      b += cel(`<rect x="${x}" y="200" width="40" height="34" rx="4"/>`, '#ffd77a', '#e8a94a', { w: 3, dx: -6, dy: -5 });
      b += line(`M${x + 20} 200 V234 M${x} 217 H${x + 40}`, 2.6, '#4a3a2e');
    }
    b += line('M246 150 V164', 2.6) + cel(`<rect x="226" y="164" width="44" height="30" rx="4"/>`, '#c98a4a', '#8a5a2e', { w: 2.6 });
    b += flat(`<path d="M240 186 L252 174 L256 178 L244 190 Z"/>`, '#a8743f', 1.6) + flat(`<rect x="248" y="168" width="16" height="10" rx="2" transform="rotate(45 256 173)"/>`, '#8a8ca0', 1.6);
  } else {
    for (const x of [52, 220]) {
      b += cel(`<rect x="${x}" y="206" width="48" height="40" rx="4"/>`, '#ffd77a', '#e8a94a', { w: 3, dx: -8, dy: -6 });
      b += line(`M${x + 24} 206 V246 M${x} 226 H${x + 48}`, 2.6, '#4a3a2e') + glint(`<path d="M${x + 5} 210 h10 l-8 10 Z"/>`, '#fff6dd');
      b += cel(`<rect x="${x - 5}" y="245" width="58" height="9" rx="2"/>`, '#6e6a80', '#4c4960', { w: 2.4 });
    }
    b += cel(`<path d="M136 294 V238 Q160 214 184 238 V294 Z"/>`, '#7a4a2a', '#4f2e18', { w: 3 }) + line('M160 226 V294', 2.2, '#4f2e18') + flat(`<circle cx="173" cy="268" r="3.4"/>`, '#f5c451', 1.6);
  }
  // slate roof: the eave's edge, the slope seen from above, the ridge
  b += cel(`<path d="M2 174 L318 174 L318 189 L2 189 Z"/>`, roof[1]!, '#22283a', { dy: -5, dx: 0 });
  b += cel(`<path d="M2 176 L30 46 L290 46 L318 176 Z"/>`, roof[0]!, roof[1]!, { dx: 0, dy: -28, w: 3.5 });
  for (let y = 66, row = 0; y < 174; y += 18, row++) {
    const inset = ((176 - y) * 28) / 130;
    b += line(`M${(6 + inset).toFixed(1)} ${y} H${(314 - inset).toFixed(1)}`, 2, '#00000038');
    for (let x = 24 + (row % 2) * 14; x < 300; x += 28) if (x > 6 + inset + 6 && x < 314 - inset - 6) b += line(`M${x} ${y - 16} V${y - 2}`, 1.6, '#00000026');
  }
  b += cel(`<path d="M30 46 L54 28 L266 28 L290 46 Z"/>`, roof[2]!, roof[0]!, { dx: 0, dy: 8, w: 3 });
  b += line('M30 46 H290', 4.4);
  // chimney (the forge's is big, with smoke)
  if (kind === 'forge') {
    b += cel(`<rect x="214" y="0" width="52" height="82" rx="3"/>`, '#7a7890', '#545268', { w: 3 }) + cel(`<rect x="208" y="0" width="64" height="14" rx="2"/>`, '#5e5c72', '#3e3c50', { w: 2.6 });
    b += fill(`<rect x="220" y="4" width="40" height="6"/>`, '#ff8a3a', 0.9);
  } else b += cel(`<rect x="60" y="8" width="30" height="54" rx="3"/>`, '#948e8a', '#6a645f', { w: 3 }) + cel(`<rect x="55" y="4" width="40" height="11" rx="2"/>`, '#7a746f', '#57514c', { w: 2.6 });
  return { w: W, h: H, svg: svg(W, H, b) };
}

function stall(): PropArt {
  const W = 192, H = 170;
  let b = shadowBlob(96, 164, 90, 0.3);
  for (const x of [14, 170]) b += cel(`<rect x="${x}" y="40" width="9" height="124" rx="2"/>`, '#a8743f', '#73491f', { w: 2.4 });
  b += cel(`<rect x="8" y="112" width="176" height="50" rx="4"/>`, '#a8743f', '#73491f', { dx: -8, dy: 0 });
  b += line('M8 128 H184', 2.4, '#73491f');
  // shields on the counter
  for (const [x, c] of [[40, '#3a6ab0'], [96, '#d94a4a'], [152, '#f5c451']] as const) {
    b += cel(`<path d="M${x - 18} 84 H${x + 18} V102 Q${x + 16} 120 ${x} 128 Q${x - 16} 120 ${x - 18} 102 Z"/>`, c, '#00000055', { w: 2.6 });
    b += flat(`<circle cx="${x}" cy="102" r="5"/>`, '#e8e4ff', 1.8);
  }
  // striped awning
  let st = '';
  for (let i = 0; i < 8; i++) st += `<path d="M${4 + i * 23} 34 L${27 + i * 23} 34 L${27 + i * 23} 58 L${4 + i * 23} 58 Z" fill="${i % 2 ? '#fff6dd' : '#3a6ab0'}"/>`;
  b += `<g>${st}</g>` + line('M4 34 H188 V58 H4 Z', 3) + cel(`<path d="M0 34 L12 10 H180 L192 34 Z"/>`, '#3a6ab0', '#284a80', { w: 3, dy: -6, dx: 0 });
  b += line('M4 58 q11 8 23 0 q11 8 23 0 q11 8 23 0 q11 8 23 0 q11 8 23 0 q11 8 23 0 q11 8 23 0 q11 8 23 0', 2.4);
  return { w: W, h: H, svg: svg(W, H, b) };
}

const anvilShape = (x: number, y: number, s: number): string =>
  `<path d="M${x - 26 * s} ${y} H${x + 18 * s} Q${x + 30 * s} ${y + 2 * s} ${x + 34 * s} ${y + 8 * s} Q${x + 22 * s} ${y + 10 * s} ${x + 12 * s} ${y + 12 * s} L${x + 8 * s} ${y + 22 * s} H${x + 14 * s} V${y + 30 * s} H${x - 18 * s} V${y + 22 * s} H${x - 10 * s} L${x - 14 * s} ${y + 12 * s} Q${x - 26 * s} ${y + 10 * s} ${x - 26 * s} ${y} Z"/>`;

function anvil(): PropArt {
  return { w: 64, h: 72, svg: svg(64, 72, shadowBlob(32, 66, 24, 0.3) +
    cel(`<path d="M14 66 V44 H50 V66 Q32 70 14 66 Z"/>`, '#9a6a3c', '#62401f') + cel(`<ellipse cx="32" cy="44" rx="18" ry="6"/>`, '#c99a5a', '#9a6a3c', { w: 2.4 }) +
    cel(anvilShape(30, 12, 0.9), '#6e6c84', '#46445a', { dx: -4, dy: -3 }) + glint(`<path d="M10 13 H40 L38 16 H12 Z"/>`, '#b8b6cc', 0.9)) };
}
function bellows(): PropArt {
  return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 24, 0.3) +
    cel(`<path d="M8 40 L44 22 L58 30 L58 38 L44 50 Z"/>`, '#9a5a32', '#6a3a1e') + line('M20 34 L48 26 M22 40 L50 34 M22 46 L48 44', 2, '#4a2a14') +
    cel(`<path d="M4 36 L10 34 L12 44 L6 46 Z"/>`, '#8a8ca0', '#5e6074', { w: 2 }) + cel(`<rect x="50" y="18" width="8" height="34" rx="2"/>`, '#a8743f', '#73491f', { w: 2.2 })) };
}
function greatBellows(fixed: boolean): PropArt {
  const W = 128, H = 128;
  let b = shadowBlob(64, 122, 60, 0.32);
  b += cel(`<rect x="10" y="96" width="108" height="24" rx="3"/>`, '#7a5a3a', '#4f3820', { dy: -4, dx: 0 });
  b += cel(`<path d="M16 96 L28 30 L108 22 L112 96 Z"/>`, fixed ? '#b0663a' : '#8a5a3e', fixed ? '#7a3e1e' : '#5a3622');
  for (let i = 0; i < 4; i++) b += line(`M${22 + i * 2} ${44 + i * 14} L${110 - i * 1} ${38 + i * 14}`, 2.4, '#4a2a14');
  b += cel(`<rect x="22" y="16" width="92" height="12" rx="3"/>`, '#a8743f', '#73491f', { w: 2.6 });
  b += cel(`<path d="M10 70 L22 64 L24 82 L12 86 Z"/>`, '#c9a46a', '#8a6a3a', { w: 2.4 });
  if (fixed) b += flat(`<rect x="52" y="54" width="22" height="16" rx="2"/>`, '#d9a066', 2) + line('M54 58 h18 M54 64 h18', 1.4, '#7a4a2a') + `<path d="M6 76 q-6 -6 -2 -14 M4 84 q-10 -2 -10 -10" stroke="#e8e4ff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>`;
  else b += fill(`<path d="M50 50 L66 46 L60 60 L72 66 L54 70 Z"/>`, '#1a0e08') + line('M104 22 L118 8', 3.2, '#73491f') + line('M84 96 L92 110 L80 112', 2.4, '#4a2a14');
  return { w: W, h: H, svg: svg(W, H, b) };
}
function oreCart(): PropArt {
  return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 26, 0.3) +
    flat(`<circle cx="18" cy="52" r="6"/>`, '#4a4858', 2.4) + flat(`<circle cx="46" cy="52" r="6"/>`, '#4a4858', 2.4) +
    cel(`<path d="M30 26 L36 14 L44 22 Z"/>`, '#8fb8e8', '#4a78b0', { w: 2 }) + cel(`<path d="M16 28 L22 16 L32 24 Z"/>`, '#c0c8d8', '#7a8498', { w: 2 }) + cel(`<path d="M40 28 L48 18 L54 28 Z"/>`, '#8fb8e8', '#4a78b0', { w: 2 }) +
    cel(`<path d="M6 26 H58 L52 50 H12 Z"/>`, '#8a5a3a', '#5a3820', { dx: -6, dy: 0 }) + line('M9 34 H55 M11 42 H53', 2, '#4a2a14') + glint(`<path d="M34 16 l2 -2 l2 4 Z"/>`)) };
}
function ingots(): PropArt {
  const ing = (x: number, y: number): string => cel(`<path d="M${x} ${y} L${x + 4} ${y - 8} H${x + 22} L${x + 26} ${y} Z"/>`, '#f5c451', '#b8862a', { w: 2.2, dx: -3, dy: -2 });
  return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 26, 0.3) + ing(4, 58) + ing(32, 58) + ing(18, 48) + ing(8, 38) + ing(30, 38) + ing(20, 28) + glint(`<path d="M26 20 h8 l-2 3 h-6 Z"/>`, '#fff6c8')) };
}
function waterwheel(): PropArt {
  const W = 128, H = 160, cx = 64, cy = 84;
  let b = shadowBlob(64, 154, 58, 0.3);
  b += cel(`<rect x="88" y="60" width="38" height="96" rx="3"/>`, '#8e8ca2', '#646278', { dx: -6 });
  let paddles = '';
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; paddles += `<line x1="${cx}" y1="${cy}" x2="${(cx + 52 * Math.cos(a)).toFixed(1)}" y2="${(cy + 52 * Math.sin(a)).toFixed(1)}" stroke="#73491f" stroke-width="4"/>`; }
  b += `<g>${paddles}</g>` + `<circle cx="${cx}" cy="${cy}" r="52" fill="none" stroke="${INK}" stroke-width="8"/><circle cx="${cx}" cy="${cy}" r="52" fill="none" stroke="#a8743f" stroke-width="4.5"/>`;
  b += `<circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="#c99a5a" stroke-width="2.4"/>`;
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 + 0.3; b += flat(`<rect x="${(cx + 50 * Math.cos(a) - 7).toFixed(1)}" y="${(cy + 50 * Math.sin(a) - 5).toFixed(1)}" width="14" height="10" rx="2" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${(cx + 50 * Math.cos(a)).toFixed(1)} ${(cy + 50 * Math.sin(a)).toFixed(1)})"/>`, '#c99a5a', 2); }
  b += cel(`<circle cx="${cx}" cy="${cy}" r="10"/>`, '#6e6c84', '#46445a', { w: 2.6 });
  b += `<path d="M14 140 q8 -6 16 0 M40 146 q8 -6 16 0" stroke="#bfe6ff" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return { w: W, h: H, svg: svg(W, H, b) };
}
function lumenStand(lit: boolean): PropArt {
  const C = lit ? { l: '#effffc', m: '#7fe8dc', d: '#2fa89c' } : { l: '#c8d0dc', m: '#8a96aa', d: '#5a6478' };
  return { w: 72, h: 128, svg: svg(72, 128, shadowBlob(36, 122, 28, 0.35) +
    (lit ? `<ellipse cx="36" cy="44" rx="34" ry="44" fill="#9ffff0" opacity=".22"/>` : '') +
    cel(`<path d="M16 122 L22 96 H50 L56 122 Z"/>`, '#6e6c84', '#46445a') + cel(anvilShape(36, 78, 0.85), '#7a7890', '#545268', { dx: -4, dy: -3 }) +
    cel(`<path d="M36 6 L52 40 L46 78 L26 78 L20 40 Z"/>`, C.m, C.d, { dx: -6, dy: -2 }) + glint(`<path d="M34 14 L25 40 L32 40 Z"/>`, C.l) +
    (lit ? flat(`<path d="M36 50 l3 6 l6 1 l-4.5 4 l1.2 6 l-5.7 -3 l-5.7 3 l1.2 -6 l-4.5 -4 l6 -1 Z"/>`, '#ffd04a', 1.4) : line('M34 22 L40 38 L32 52 L42 66', 2.4))) };
}
function greatAnvil(lit: boolean): PropArt {
  const C = lit ? { l: '#effffc', m: '#7fe8dc', d: '#2fa89c' } : { l: '#c8d0dc', m: '#8a96aa', d: '#5a6478' };
  return { w: 128, h: 128, svg: svg(128, 128, shadowBlob(64, 122, 58, 0.35) +
    (lit ? `<ellipse cx="64" cy="40" rx="50" ry="40" fill="#9ffff0" opacity=".2"/>` : '') +
    cel(`<path d="M30 122 L38 92 H90 L98 122 Z"/>`, '#5e5c72', '#3e3c50') + cel(anvilShape(62, 58, 1.9), '#6e6c84', '#46445a', { dx: -6, dy: -4 }) + glint(`<path d="M18 60 H86 L82 65 H22 Z"/>`, '#b8b6cc', 0.85) +
    `<g stroke="#c9a46a" stroke-width="2.4" fill="none"><circle cx="64" cy="98" r="7"/><path d="M50 98 H40 M78 98 H88"/></g>` +
    cel(`<path d="M64 8 L76 32 L72 56 L56 56 L52 32 Z"/>`, C.m, C.d, { dx: -5, dy: -2 }) + glint(`<path d="M62 14 L56 32 L61 32 Z"/>`, C.l)) };
}
function anvilProof(lit: boolean): PropArt {
  const rune = lit ? '#79e4ff' : '#f5c451';
  return { w: 112, h: 112, svg: svg(112, 112, shadowBlob(56, 106, 50, 0.35) +
    cel(`<rect x="22" y="78" width="68" height="28" rx="4"/>`, '#9a97b4', '#625f7c') + cel(anvilShape(54, 34, 1.6), '#a3a0b8', '#6f6c88', { dx: -6, dy: -4 }) +
    `<g stroke="${rune}" stroke-width="2.6" fill="none">${[34, 56, 78].map(x => `<circle cx="${x}" cy="92" r="6"/>`).join('')}<path d="M20 44 H72"/></g>` +
    (lit ? `<ellipse cx="56" cy="56" rx="50" ry="44" fill="#79e4ff" opacity=".14"/>` : '')) };
}
function slagWall(): PropArt {
  return { w: 64, h: 96, svg: svg(64, 96, shadowBlob(32, 90, 30, 0.3) +
    cel(`<path d="M2 92 L4 40 Q10 20 26 18 Q36 6 48 16 Q62 24 60 44 L62 92 Z"/>`, '#5a5060', '#3a3242', { dx: -6 }) +
    line('M12 50 L22 58 L18 70 L28 80 M40 30 L44 46 L54 52 M36 64 L46 74', 3, '#ff7a2a') + line('M12 50 L22 58 L18 70 L28 80 M40 30 L44 46 L54 52 M36 64 L46 74', 1.2, '#fff0a0') +
    glint(`<path d="M18 26 Q24 22 30 24 Q22 30 18 34 Z"/>`, '#8a7e96', 0.9)) };
}
function liftCage(working: boolean): PropArt {
  return { w: 64, h: 128, svg: svg(64, 128, shadowBlob(32, 122, 28, 0.3) +
    cel(`<rect x="4" y="18" width="56" height="104" rx="3"/>`, '#2a2430', '#1a1620', { w: 3 }) +
    `<g stroke="#8a8ca0" stroke-width="3">${[14, 24, 34, 44, 54].map(x => `<path d="M${x} 22 V118"/>`).join('')}</g>` + line('M4 70 H60', 3, '#5e6074') +
    cel(`<rect x="0" y="6" width="64" height="16" rx="3"/>`, '#6e6c84', '#46445a', { w: 2.6 }) + line('M32 0 V6', 3) +
    (working ? `<circle cx="32" cy="14" r="5" fill="#ffd04a" stroke="${INK}" stroke-width="1.6"/><ellipse cx="32" cy="60" rx="30" ry="56" fill="#ffd04a" opacity=".12"/>`
      : line('M6 40 L58 100 M58 40 L6 100', 4, '#9a8a6a') + flat(`<rect x="24" y="62" width="16" height="16" rx="3"/>`, '#c9a46a', 2))) };
}
function oreVein(mined: boolean): PropArt {
  return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 26, 0.3) +
    cel(`<path d="M4 76 L8 30 Q20 10 36 12 Q56 16 60 40 L60 76 Z"/>`, '#5a5060', '#3a3242', { dx: -6 }) +
    (mined ? line('M20 40 L28 48 M40 32 L46 44', 2.4, '#2a2230')
      : cel(`<path d="M16 46 L22 34 L30 44 Z"/>`, '#c8e0ff', '#6a9ad8', { w: 2 }) + cel(`<path d="M34 38 L42 24 L50 38 Z"/>`, '#e8f0ff', '#8ab0e0', { w: 2 }) + cel(`<path d="M26 62 L32 52 L40 62 Z"/>`, '#c8e0ff', '#6a9ad8', { w: 2 }) +
        glint(`<path d="M40 28 l2 -2 l2 5 Z"/>`) + `<ellipse cx="34" cy="44" rx="24" ry="20" fill="#bfe0ff" opacity=".12"/>`)) };
}
function brazier(): PropArt {
  return { w: 64, h: 88, svg: svg(64, 88, shadowBlob(32, 84, 18, 0.3) + `<ellipse cx="32" cy="30" rx="26" ry="26" fill="#ffb04a" opacity=".18"/>` +
    line('M20 82 L28 50 M44 82 L36 50 M32 82 V50', 3.2, '#3a3646') +
    cel(`<path d="M30 10 Q38 22 44 26 Q48 36 40 42 H24 Q16 36 20 26 Q26 22 30 10 Z"/>`, '#ffb43a', '#f0702a', { w: 2.4 }) + fill(`<path d="M32 22 Q36 30 38 34 Q36 40 32 40 Q26 38 28 32 Z"/>`, '#fff0a0') +
    cel(`<path d="M12 40 H52 L46 54 H18 Z"/>`, '#6e6c84', '#46445a', { w: 2.6 })) };
}
function pillar(): PropArt {
  return { w: 64, h: 144, svg: svg(64, 144, shadowBlob(32, 138, 26, 0.35) +
    cel(`<rect x="10" y="20" width="44" height="116" rx="3"/>`, '#8e8ca2', '#646278', { dx: -8 }) + line('M22 24 V132 M42 24 V132', 2, '#00000026') +
    cel(`<rect x="4" y="122" width="56" height="16" rx="3"/>`, '#7a7890', '#545268', { dy: -5, dx: 0 }) + cel(`<rect x="4" y="8" width="56" height="16" rx="3"/>`, '#7a7890', '#545268', { dy: -5, dx: 0 }) +
    cel(`<path d="M16 30 H48 V92 L32 82 L16 92 Z"/>`, '#c0392b', '#862418', { w: 2.6 }) + flat(anvilShape(32, 46, 0.42), '#f5c451', 1.6)) };
}
function columns(): PropArt {
  const col = (x: number, top: number, w: number): string => cel(`<path d="M${x} ${top + 6} L${x + w / 2} ${top} L${x + w} ${top + 6} V92 H${x} Z"/>`, '#5d586b', '#3e3a4c', { dx: -4, dy: 0, w: 2.6 }) + `<polygon points="${x},${top + 6} ${x + w / 2},${top} ${x + w},${top + 6} ${x + w / 2},${top + 11}" fill="#7a7590" stroke="${INK}" stroke-width="1.6"/>`;
  return { w: 64, h: 96, svg: svg(64, 96, shadowBlob(32, 92, 28, 0.3) + col(4, 36, 18) + col(40, 28, 20) + col(20, 14, 22)) };
}
function boulder(): PropArt {
  return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 56, 24, 0.3) + cel(`<path d="M8 54 L12 30 L28 16 L48 20 L58 44 L48 56 Z"/>`, '#5d586b', '#3e3a4c', { dx: -6 }) + glint(`<path d="M18 30 L28 22 L24 32 Z"/>`, '#8a85a0') + line('M30 40 l6 4 l2 8', 1.6, '#ff8a3a')) };
}
function emberCrystals(): PropArt {
  return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 22, 0.3) + `<ellipse cx="32" cy="50" rx="26" ry="26" fill="#ff9a4a" opacity=".14"/>` +
    cel(`<path d="M12 76 L16 44 L24 34 L30 76 Z"/>`, '#ff9a4a', '#c0501e', { w: 2.4 }) + cel(`<path d="M24 76 L30 22 L38 12 L44 76 Z"/>`, '#ffc46a', '#e0782a', { w: 2.4 }) + cel(`<path d="M40 76 L44 48 L52 42 L56 76 Z"/>`, '#ff9a4a', '#c0501e', { w: 2.4 }) + glint(`<path d="M32 24 L28 50 L32 50 Z"/>`, '#fff2c8')) };
}
function shieldRack(): PropArt {
  return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 26, 0.3) + cel(`<rect x="6" y="30" width="52" height="8" rx="2"/>`, '#a8743f', '#73491f', { w: 2.2 }) + line('M12 30 V76 M52 30 V76', 4, '#73491f') +
    cel(`<path d="M10 40 H30 V52 Q28 64 20 68 Q12 64 10 52 Z"/>`, '#3a6ab0', '#284a80', { w: 2.4 }) + cel(`<path d="M34 40 H54 V52 Q52 64 44 68 Q36 64 34 52 Z"/>`, '#d94a4a', '#922a35', { w: 2.4 }) + flat(`<circle cx="20" cy="52" r="3.4"/>`, '#f5c451', 1.4) + flat(`<circle cx="44" cy="52" r="3.4"/>`, '#f5c451', 1.4)) };
}

defineProp('ch3-forge', () => stoneBuilding('forge'));
defineProp('ch3-cottage', () => stoneBuilding('cottage'));
defineProp('ch3-stall', stall);
defineProp('ch3-anvil', anvil);
defineProp('ch3-bellows', bellows);
defineProp('ch3-greatBellows', () => greatBellows(false));
defineProp('ch3-greatBellowsFixed', () => greatBellows(true));
defineProp('ch3-oreCart', oreCart);
defineProp('ch3-ingots', ingots);
defineProp('ch3-waterwheel', waterwheel);
defineProp('ch3-lumenDim', () => lumenStand(false));
defineProp('ch3-lumenLit', () => lumenStand(true));
defineProp('ch3-greatAnvil', () => greatAnvil(false));
defineProp('ch3-greatAnvilLit', () => greatAnvil(true));
defineProp('ch3-anvilProof', () => anvilProof(false));
defineProp('ch3-anvilProofLit', () => anvilProof(true));
defineProp('ch3-slagWall', slagWall);
defineProp('ch3-liftCage', () => liftCage(false));
defineProp('ch3-liftCageOpen', () => liftCage(true));
defineProp('ch3-oreVein', () => oreVein(false));
defineProp('ch3-oreVeinMined', () => oreVein(true));
defineProp('ch3-brazier', brazier);
defineProp('ch3-pillar', pillar);
defineProp('ch3-columns', columns);
defineProp('ch3-boulder', boulder);
defineProp('ch3-emberCrystals', emberCrystals);
defineProp('ch3-shieldRack', shieldRack);
Object.assign(FOOTPRINT, { 'ch3-forge': [5, 3], 'ch3-cottage': [5, 3], 'ch3-stall': [3, 1], 'ch3-greatBellows': [2, 1], 'ch3-greatBellowsFixed': [2, 1], 'ch3-waterwheel': [2, 1] });
WALKABLE_PROPS.add('ch3-liftCageOpen');

/* ---------------- foes ---------------- */
const eyes = (x1: number, x2: number, y: number, r: number, iris: string, angry: boolean): string =>
  flat(`<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r * 1.25}"/>`, '#fff6dd', 1.8) + flat(`<ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r * 1.25}"/>`, '#fff6dd', 1.8) +
  `<circle cx="${x1 + r * 0.25}" cy="${y + r * 0.2}" r="${r * 0.6}" fill="${iris}"/><circle cx="${x2 + r * 0.25}" cy="${y + r * 0.2}" r="${r * 0.6}" fill="${iris}"/>` +
  `<circle cx="${x1 + r * 0.3}" cy="${y + r * 0.25}" r="${r * 0.32}" fill="${INK}"/><circle cx="${x2 + r * 0.3}" cy="${y + r * 0.25}" r="${r * 0.32}" fill="${INK}"/>` +
  glint(`<circle cx="${x1 - r * 0.2}" cy="${y - r * 0.4}" r="${r * 0.25}"/>`) + glint(`<circle cx="${x2 - r * 0.2}" cy="${y - r * 0.4}" r="${r * 0.25}"/>`) +
  (angry ? line(`M${x1 - r} ${y - r * 1.5} L${x1 + r} ${y - r * 0.9} M${x2 + r} ${y - r * 1.5} L${x2 - r} ${y - r * 0.9}`, 2.2) : '');

function imp(angry: boolean): string {
  return shadowBlob(32, 68, 16, 0.3) +
    cel(`<path d="M44 58 Q58 56 58 44 Q60 38 54 36 Q56 44 50 50 Q46 54 42 54 Z"/>`, '#e8582a', '#a8341a', { w: 2.2 }) + fill(`<path d="M52 36 Q50 28 56 24 Q56 32 60 34 Z"/>`, '#ffd04a') +
    cel(`<path d="M18 64 Q14 46 22 40 Q32 34 42 40 Q50 46 46 64 Q32 70 18 64 Z"/>`, '#e8582a', '#a8341a') +
    cel(`<path d="M18 34 Q14 18 24 10 Q24 18 28 18 Q28 4 38 2 Q34 14 40 16 Q46 10 48 14 Q48 26 46 34 Z"/>`, '#ffc23a', '#f0702a', { w: 2.4 }) +
    cel(`<circle cx="32" cy="34" r="14"/>`, '#ff7a3a', '#c8481e') +
    flat(`<path d="M20 24 L16 14 L24 22 Z"/>`, '#3a2430', 1.6) + flat(`<path d="M44 24 L48 14 L40 22 Z"/>`, '#3a2430', 1.6) +
    eyes(26, 38, 32, 3.6, '#ffd04a', angry) +
    flat(`<path d="M25 41 Q32 47 39 41 Q32 44 25 41 Z"/>`, '#5a1a1a', 1.6) + fill(`<path d="M28 42 L30 45 L31 42.6 Z"/>`, '#fff6dd') +
    cel(`<ellipse cx="18" cy="52" rx="4" ry="6"/>`, '#ff7a3a', '#c8481e', { w: 2 }) + cel(`<ellipse cx="46" cy="52" rx="4" ry="6"/>`, '#ff7a3a', '#c8481e', { w: 2 });
}
function gremlin(angry: boolean): string {
  return shadowBlob(32, 68, 18, 0.3) +
    cel(`<path d="M14 36 L0 18 L20 28 Z"/>`, '#7a86a8', '#525c80', { w: 2.4 }) + cel(`<path d="M50 36 L64 18 L44 28 Z"/>`, '#7a86a8', '#525c80', { w: 2.4 }) +
    fill(`<path d="M12 32 L5 22 L17 28 Z"/>`, '#ff9fb6') + fill(`<path d="M52 32 L59 22 L47 28 Z"/>`, '#ff9fb6') +
    cel(`<ellipse cx="32" cy="46" rx="21" ry="21"/>`, '#7a86a8', '#525c80', { dx: -5, dy: -4 }) +
    `<ellipse cx="32" cy="54" rx="9" ry="10" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="32" cy="54" rx="9" ry="10" fill="none" stroke="#f5c451" stroke-width="3.4"/>` +
    eyes(24, 40, 38, 4.4, '#9be27f', angry) + line('M27 46 l2 2 l2 -2 l2 2 l2 -2 l2 2 l2 -2', 1.8) +
    cel(`<ellipse cx="22" cy="66" rx="7" ry="4"/>`, '#525c80', '#3a4060', { w: 2 }) + cel(`<ellipse cx="42" cy="66" rx="7" ry="4"/>`, '#525c80', '#3a4060', { w: 2 });
}
function golem(angry: boolean): string {
  const gold = ['#e8b040', '#a8741e'] as const, iron = ['#8a8ca0', '#5e6074'] as const;
  const ing = (x: number, y: number, w: number, h: number): string => cel(`<path d="M${x} ${y + h} L${x + 5} ${y} H${x + w - 5} L${x + w} ${y + h} Z"/>`, gold[0], gold[1], { w: 2.4 });
  return shadowBlob(40, 92, 28, 0.32) +
    ing(18, 76, 20, 14) + ing(42, 76, 20, 14) +
    ing(2, 40, 18, 30) + ing(60, 40, 18, 30) +
    cel(`<path d="M14 78 L18 36 H62 L66 78 Z"/>`, gold[0], gold[1], { dx: -6, dy: -3 }) +
    cel(`<rect x="22" y="44" width="16" height="14" rx="2"/>`, iron[0], iron[1], { w: 2.2 }) + cel(`<rect x="42" y="44" width="16" height="14" rx="2"/>`, iron[0], iron[1], { w: 2.2 }) + cel(`<rect x="28" y="60" width="24" height="12" rx="2"/>`, iron[0], iron[1], { w: 2.2 }) +
    [[25, 47], [35, 47], [45, 47], [55, 47], [31, 63], [49, 63]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#c8cada"/>`).join('') +
    cel(`<path d="M24 34 L28 12 H52 L56 34 Z"/>`, gold[0], gold[1], { dx: -4, dy: -2 }) +
    `<rect x="30" y="20" width="20" height="6" rx="2" fill="${INK}"/><rect x="31" y="21" width="7" height="4" rx="1" fill="#79e4ff"/><rect x="42" y="21" width="7" height="4" rx="1" fill="#79e4ff"/>` +
    (angry ? line('M30 17 L38 20 M50 17 L42 20', 2) : '') + glint(`<path d="M30 14 H40 L38 17 H30 Z"/>`, '#fff2c0');
}
function mimic(revealed: boolean, angry: boolean): string {
  if (!revealed) return shadowBlob(36, 68, 26, 0.3) +
    cel(`<path d="M10 66 L14 50 H58 L62 66 Q36 70 10 66 Z"/>`, '#5e5468', '#3c3446') +
    cel(anvilShape(34, 22, 1.05), '#77708a', '#4e4862', { dx: -4, dy: -3 }) +
    fill(`<path d="M22 34 Q24 42 22 46 M50 32 Q48 40 52 46"/>`, 'none') + line('M22 33 Q24 41 21 47 M50 33 Q48 41 52 47', 3, '#ff7a2a') +
    `<ellipse cx="28" cy="27" rx="3.2" ry="2" fill="#ffd04a"/><ellipse cx="42" cy="27" rx="3.2" ry="2" fill="#ffd04a"/>` + (angry ? line('M24 23 L31 25 M46 23 L39 25', 1.8) : '');
  return shadowBlob(36, 68, 26, 0.3) +
    cel(`<path d="M8 66 Q4 40 18 26 Q30 12 46 18 Q64 26 64 48 Q66 62 58 66 Q36 72 8 66 Z"/>`, '#ff8a3a', '#c8481e', { dx: -6, dy: -4 }) +
    cel(`<path d="M14 40 Q22 30 34 34 Q24 40 18 50 Z"/>`, '#5e5468', '#3c3446', { w: 2 }) + cel(`<path d="M44 26 Q56 30 58 42 Q50 36 42 36 Z"/>`, '#5e5468', '#3c3446', { w: 2 }) +
    eyes(28, 46, 40, 4.6, '#7a1a1a', angry) + flat(`<path d="M26 52 Q37 60 48 52 Q37 56 26 52 Z"/>`, '#5a1a1a', 1.6) + glint(`<path d="M20 30 Q26 24 32 24 Q24 30 20 36 Z"/>`, '#ffd8a0');
}
function wyrm(phase: 1 | 2, angry: boolean): string {
  const hide = ['#b0663a', '#7a3e1e'] as const, brass = ['#e0b04a', '#a8741e'] as const, rune = '#79e4ff';
  let b = shadowBlob(64, 138, 44, 0.4);
  // coiled bellows body: accordion segments with brass rings
  const segs: [number, number, number][] = [[64, 122, 40], [74, 104, 34], [62, 88, 30], [72, 72, 26]];
  for (const [x, y, r] of segs) {
    b += cel(`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.42}"/>`, hide[0], hide[1], { dx: -6, dy: -2 });
    b += line(`M${x - r * 0.9} ${y + 1} Q${x} ${y + r * 0.42} ${x + r * 0.9} ${y + 1}`, 3.4, brass[1]);
    if (phase === 2) for (const dx of [-0.5, 0, 0.5]) b += flat(`<path d="M${x + dx * r - 6} ${y - 4} L${x + dx * r} ${y - 12} L${x + dx * r + 6} ${y - 4} L${x + dx * r} ${y + 4} Z"/>`, '#8a8ca0', 1.8) + `<path d="M${x + dx * r} ${y - 8} V${y}" stroke="${rune}" stroke-width="1.6"/>`;
  }
  // bellows-board wings
  b += cel(`<path d="M44 66 L6 40 L18 74 Z"/>`, '#a8743f', '#73491f', { w: 2.6 }) + cel(`<path d="M92 60 L124 30 L114 70 Z"/>`, '#a8743f', '#73491f', { w: 2.6 });
  b += line('M14 48 L36 66 M116 40 L98 62', 2, '#4a2a14');
  // neck and head with a brass nozzle snout
  b += cel(`<path d="M60 74 Q50 52 58 34 L78 36 Q82 56 82 72 Z"/>`, hide[0], hide[1]);
  b += cel(`<path d="M44 30 Q48 10 70 8 Q92 10 94 28 Q90 44 70 46 Q50 44 44 30 Z"/>`, hide[0], hide[1], { dx: -5, dy: -3 });
  b += cel(`<path d="M30 30 L46 24 L48 36 L30 36 Z"/>`, brass[0], brass[1], { w: 2.4 }) + flat(`<ellipse cx="30" cy="33" rx="3" ry="4"/>`, '#2a1a10', 1.6);
  b += flat(`<path d="M60 10 L54 0 L66 6 Z"/>`, brass[0], 1.8) + flat(`<path d="M80 10 L86 0 L76 6 Z"/>`, brass[0], 1.8);
  b += `<ellipse cx="62" cy="24" rx="4.5" ry="3.4" fill="#ffd04a" stroke="${INK}" stroke-width="1.6"/><ellipse cx="80" cy="24" rx="4.5" ry="3.4" fill="#ffd04a" stroke="${INK}" stroke-width="1.6"/>`;
  b += `<ellipse cx="63" cy="24" rx="1.4" ry="2.8" fill="${INK}"/><ellipse cx="81" cy="24" rx="1.4" ry="2.8" fill="${INK}"/>`;
  if (angry) b += line('M56 17 L67 21 M86 17 L75 21', 2.2);
  b += `<path d="M24 28 q-8 -4 -12 -12 M22 36 q-10 0 -16 -6" stroke="#d8d4e8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
  b += line('M52 38 L58 42 L64 38 L70 42 L76 38', 2.2);
  return b;
}
function proofGuardian(): string {
  return shadowBlob(120, 252, 92) +
    cel(`<rect x="48" y="196" width="144" height="56" rx="6"/>`, '#7a7790', '#545168') +
    cel(anvilShape(118, 92, 4.2), '#a3a0b8', '#6f6c88', { dx: -10, dy: -6, w: 3.4 }) +
    `<g stroke="#79e4ff" stroke-width="4" fill="none" stroke-linecap="round">${[78, 120, 162].map(x => `<circle cx="${x}" cy="224" r="13"/>`).join('')}<path d="M32 120 H170"/></g>` +
    cel(`<path d="M86 100 H150 L144 132 Q118 142 92 132 Z"/>`, '#e8e4ff', '#b9b4de', { w: 2.6 }) +
    `<path d="M98 112 L110 116 M138 112 L126 116" stroke="#2f9fbf" stroke-width="5" stroke-linecap="round"/><path d="M98 112 L110 116 M138 112 L126 116" stroke="#79e4ff" stroke-width="2" stroke-linecap="round"/>` + line('M108 126 H128', 2.4) +
    glint(`<path d="M20 96 H140 L134 104 H26 Z"/>`, '#d6d3e8', 0.7);
}

const foe = (body: (angry: boolean) => string, w: number, h: number, vw: number, vh: number) => (scale: number, angry: boolean): string => svg(w * scale, h * scale, body(angry), `0 0 ${vw} ${vh}`);
const impSvg = foe(imp, 64, 72, 64, 72), gremlinSvg = foe(gremlin, 64, 72, 64, 72), golemSvg = foe(golem, 80, 96, 80, 96);
const mimicSvg = (revealed: boolean) => foe(a => mimic(revealed, a), 72, 72, 72, 72);
const wyrmSvg = (phase: 1 | 2) => foe(a => wyrm(phase, a), 128, 144, 128, 144);
defineSprite('ch3-imp', () => impSvg(1, false), 64, 72); defineSprite('ch3-impB', () => impSvg(3.2, true), 205, 230);
defineSprite('ch3-gremlin', () => gremlinSvg(1, false), 64, 72); defineSprite('ch3-gremlinB', () => gremlinSvg(3.2, true), 205, 230);
defineSprite('ch3-golem', () => golemSvg(1, false), 80, 96); defineSprite('ch3-golemB', () => golemSvg(2.9, true), 232, 278);
defineSprite('ch3-mimic', () => mimicSvg(false)(1, false), 72, 72); defineSprite('ch3-mimicB', () => mimicSvg(false)(3, true), 216, 216);
defineSprite('ch3-mimicTrueB', () => mimicSvg(true)(3, true), 216, 216);
defineSprite('ch3-wyrm', () => wyrmSvg(1)(1, false), 128, 144); defineSprite('ch3-wyrmB', () => wyrmSvg(1)(2.3, true), 294, 331);
defineSprite('ch3-wyrm2B', () => wyrmSvg(2)(2.3, true), 294, 331);
defineSprite('ch3-proofB', () => svg(288, 312, proofGuardian(), '0 0 240 260'), 288, 312);

/* ---------------- battle backdrops (1280×720, drawn at 640×360) ---------------- */
function peaks(y: number, color: string, seed: number, snow: boolean): string {
  const R = rnd(seed); let d = `M-20 ${y}`, caps = '';
  for (let x = -20; x < 680;) { const w = 70 + R() * 70, h = 50 + R() * 70; d += ` L${(x + w / 2).toFixed(0)} ${(y - h).toFixed(0)} L${(x + w).toFixed(0)} ${y}`; if (snow) caps += `<path d="M${(x + w / 2 - w * 0.16).toFixed(0)} ${(y - h * 0.68).toFixed(0)} L${(x + w / 2).toFixed(0)} ${(y - h).toFixed(0)} L${(x + w / 2 + w * 0.16).toFixed(0)} ${(y - h * 0.68).toFixed(0)} L${(x + w / 2).toFixed(0)} ${(y - h * 0.6).toFixed(0)} Z" fill="#f2f0ff"/>`; x += w * 0.8; }
  return `<path d="${d} V360 H-20 Z" fill="${color}"/>` + caps;
}
function bgForge(): string {
  return `<rect width="640" height="360" fill="#f3a46a"/><rect width="640" height="90" fill="#e98a5e"/><circle cx="500" cy="80" r="28" fill="#ffe2a8"/>` +
    peaks(190, '#7a6a96', 3, true) + peaks(214, '#5d5878', 11, false) +
    `<path d="M120 40 q20 -20 40 0 q20 -16 34 4 M430 56 q16 -14 30 0" stroke="#d8c8d8" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>` +
    `<rect y="214" width="640" height="146" fill="#5d586b"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="300" rx="300" ry="40" fill="#7b4c40"/><ellipse cx="320" cy="300" rx="300" ry="40" fill="none" stroke="#5c372d" stroke-width="3"/>` +
    `<path d="M0 250 Q80 240 120 262 L110 276 Q60 262 0 268 Z" fill="#ff6a24" stroke="${INK}" stroke-width="2.4"/><path d="M10 258 q20 -6 40 0" stroke="#ffc23a" stroke-width="3" fill="none"/>` +
    cel(anvilShape(580, 236, 1.4), '#6e6c84', '#46445a') + cel(`<path d="M560 290 V280 H600 V290 Z"/>`, '#9a6a3c', '#62401f');
}
function bgMine(): string {
  let beams = '';
  for (const [x, s] of [[40, 1], [600, 1], [150, 0.7], [490, 0.7]] as const) beams += cel(`<rect x="${x - 10 * s}" y="${60 + (1 - s) * 60}" width="${20 * s}" height="${170 - (1 - s) * 40}"/>`, '#7a5032', '#4a2e18', { w: 2.6 });
  return `<rect width="640" height="360" fill="#241c26"/>` +
    `<path d="M0 0 H640 V70 Q560 100 480 76 Q400 108 320 82 Q220 110 140 76 Q70 100 0 72 Z" fill="#33283a" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="170" rx="120" ry="70" fill="#ff8a3a" opacity=".16"/>` + beams +
    cel(`<rect x="20" y="52" width="600" height="18"/>`, '#7a5032', '#4a2e18', { w: 2.6 }) +
    `<path d="M300 120 L330 140 L310 160 M520 150 l20 10" stroke="#ff7a2a" stroke-width="3" fill="none"/>` +
    `<rect y="214" width="640" height="146" fill="#57473f"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M250 214 L80 360 M390 214 L560 360" stroke="#9c9cae" stroke-width="6"/><path d="M250 214 L80 360 M390 214 L560 360" stroke="${INK}" stroke-width="1.6" opacity=".6"/>` +
    [232, 262, 300, 345].map((y, i) => `<path d="M${250 - (y - 214) * 1.2 - 10 + i} ${y} H${390 + (y - 214) * 1.2 + 10}" stroke="#7a5032" stroke-width="${5 + i * 2}"/>`).join('') +
    cel(`<path d="M580 250 L600 230 L620 252 Z"/>`, '#8fb8e8', '#4a78b0', { w: 2 }) + cel(`<path d="M30 260 L44 236 L60 262 Z"/>`, '#ffc46a', '#e0782a', { w: 2 });
}
function bgHall(): string {
  let pil = '';
  for (const x of [60, 200, 440, 580]) pil += cel(`<rect x="${x - 22}" y="40" width="44" height="176"/>`, '#7a7890', '#545268', { dx: -8 }) + cel(`<path d="M${x - 14} 60 H${x + 14} V130 L${x} 120 L${x - 14} 130 Z"/>`, '#c0392b', '#862418', { w: 2.4 });
  return `<rect width="640" height="360" fill="#2a2638"/><rect width="640" height="120" fill="#332e46"/>` +
    `<ellipse cx="320" cy="150" rx="150" ry="80" fill="#79e4ff" opacity=".08"/>` + pil +
    cel(anvilShape(320, 150, 3.2), '#5e5c72', '#3e3c50', { w: 3 }) +
    `<rect y="214" width="640" height="146" fill="#4d4960"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M0 260 H640 M0 310 H640 M120 214 L60 360 M320 214 V360 M520 214 L580 360" stroke="#38344a" stroke-width="3"/>` +
    `<ellipse cx="320" cy="300" rx="260" ry="34" fill="#5f5774"/><ellipse cx="320" cy="300" rx="260" ry="34" fill="none" stroke="#c9a46a" stroke-width="3"/>`;
}
defineBackdrop('ch3-forge', () => svg(1280, 720, bgForge(), '0 0 640 360'));
defineBackdrop('ch3-mine', () => svg(1280, 720, bgMine(), '0 0 640 360'));
defineBackdrop('ch3-hall', () => svg(1280, 720, bgHall(), '0 0 640 360'));

/* ---------------- people ---------------- */
Object.assign(LOOKS, {
  'ch3-brannoc': {
    skin: ['#d99a6c', '#a86a44'], hair: ['#c4502a', '#8a3018'], top: ['#6a5040', '#46342a'], bottom: ['#3a3a4a', '#24242e'],
    boot: ['#3a2a1a', '#22180e'], eye: '#2a1f45', hairStyle: 'short', outfit: 'coat', apron: true, beard: true, belt: ['#c9a46a', '#8a6a3a'],
  },
  'ch3-kes': {
    skin: ['#9a6644', '#704830'], hair: ['#2a2238', '#151020'], top: ['#e8743a', '#b0502a'], bottom: ['#4a4a6a', '#2e2e4a'],
    boot: ['#5a3a2a', '#3a2418'], eye: '#3a2a1a', hairStyle: 'bun', outfit: 'tunic', apron: true, belt: ['#8a6a3a', '#5a4020'],
  },
  'ch3-hilde': {
    skin: ['#f3c9a0', '#cf9670'], hair: ['#e8d070', '#b89a40'], top: ['#3a6ab0', '#284a80'], bottom: ['#3a6ab0', '#284a80'],
    boot: ['#4a3426', '#2e1f16'], eye: '#2a4a7a', hairStyle: 'pigtails', outfit: 'dress', belt: ['#c9a46a', '#8a6a3a'],
  },
});
