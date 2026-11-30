/**
 * Chapter 4 art: Millbrook's ground (tilled fields, wheat, orchard grass, the
 * mill pond, granary planks), its props (watermill, windmill, granary, sacks,
 * carts, bins, fruit trees in rows, scarecrows...), its foes, battle
 * backdrops and people. Cel-shaded like src/art/world.ts: ink outlines, one
 * hard shadow tone, light from the upper left.
 */
import { cel, fill, flat, glint, INK, line, shadowBlob, svg } from '../../art/cel';
import { defineGround, defineProp, type PropArt } from '../../art/world';
import { defineSprite } from '../../art/registry';
import { defineBackdrop } from '../../art/battlers';
import { LOOKS } from '../../art/walkers';
import { FACES } from '../../art/depth';
import { FOOTPRINT, WALKABLE_PROPS } from '../../content/maps';
import { defineTerrain } from '../../content/terrain';

/* ---------------- ground ---------------- */
function rnd(seed: number): () => number { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }
function dots(seed: number, n: number, color: string, r = 1.8): string {
  const g = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(g() * 60 + 2).toFixed(1)}" cy="${(g() * 60 + 2).toFixed(1)}" r="${r}" fill="${color}"/>`;
  return s;
}
const tilled = (o: number): string => {
  let b = `<rect width="64" height="64" fill="#a8743f"/>`;
  for (let y = 6; y < 64; y += 16) b += `<path d="M0 ${y + 6} H64" stroke="#7d5229" stroke-width="5"/><path d="M0 ${y + 1} H64" stroke="#c99a5a" stroke-width="3"/>`;
  b += dots(17 + o, 5, '#8a5f30', 2);
  if (o) for (const x of [10, 30, 50]) b += `<path d="M${x} 13 q-3 -6 -6 -6 M${x} 13 q3 -6 6 -7 M${x + 4} 45 q-3 -6 -6 -6 M${x + 4} 45 q3 -6 6 -7" stroke="#5fae4f" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return b;
};
const wheat = (o: number): string => {
  let b = `<rect width="64" height="64" fill="#e2b752"/>`;
  const g = rnd(31 + o);
  for (let i = 0; i < 11; i++) {
    const x = g() * 58 + 3, y = g() * 46 + 16;
    b += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(g() * 4 - 2).toFixed(1)} -14" stroke="#b8862a" stroke-width="2" stroke-linecap="round"/>` +
      `<ellipse cx="${x.toFixed(1)}" cy="${(y - 15).toFixed(1)}" rx="2.6" ry="5" fill="#f7d77a" stroke="#9a6a20" stroke-width="1.2"/>`;
  }
  return b;
};
const orchardGrass = (o: number): string => `<rect width="64" height="64" fill="#7ccb62"/>` + dots(5 + o, 4, '#9be27f', 2.2) +
  `<path d="M${8 + o * 20} 40 l4 -8 l2 7 l3 -9 l3 10" fill="none" stroke="#4f9a48" stroke-width="2" stroke-linejoin="round"/>` +
  (o ? `<circle cx="44" cy="20" r="2.4" fill="#ffffff" stroke="${INK}" stroke-width="1"/><circle cx="14" cy="52" r="2.2" fill="#ffc8d8" stroke="${INK}" stroke-width="1"/>` : `<circle cx="48" cy="48" r="3.2" fill="#e24a4a" stroke="${INK}" stroke-width="1.2"/>`);
const pond = (o: number): string => `<rect width="64" height="64" fill="#3a9aa8"/>` +
  `<path d="M${6 + o * 8} 18 q6 -4 12 0 M${36 - o * 6} 40 q6 -4 12 0" fill="none" stroke="#a8e8e0" stroke-width="2.6" stroke-linecap="round"/>` +
  (o ? `<path d="M40 14 a7 5 0 1 0 0.1 0 Z" fill="#5fae4f" stroke="${INK}" stroke-width="1.4"/><path d="M40 14 l6 -2" stroke="${INK}" stroke-width="1.4"/>`
    : `<path d="M16 46 a8 5.5 0 1 0 0.1 0 Z" fill="#5fae4f" stroke="${INK}" stroke-width="1.4"/><circle cx="20" cy="44" r="2.4" fill="#ff9fb6"/>`);
const planks = (o: number): string => {
  let b = `<rect width="64" height="64" fill="#c99a5a"/>`;
  for (let y = 0; y < 64; y += 16) b += `<rect y="${y}" width="64" height="16" fill="${(y / 16 + o) % 2 ? '#c2914f' : '#cfa262'}"/><path d="M0 ${y + 15.5} H64" stroke="#8a5f30" stroke-width="2"/><path d="M${(y * 3 + o * 20) % 56 + 4} ${y} V${y + 16}" stroke="#8a5f30" stroke-width="2"/>`;
  return b + dots(9 + o, 3, '#f5d58a', 1.6);
};
const beam = (): string => `<rect width="64" height="64" fill="#5a3a22"/><path d="M0 16 H64 M0 48 H64" stroke="#3a2414" stroke-width="3"/><path d="M0 4 H64" stroke="#7a5232" stroke-width="3"/><path d="M8 24 l4 4 M40 56 l4 4" stroke="#3a2414" stroke-width="2"/>`;

defineGround('ch4-tilled', () => tilled(0)); defineGround('ch4-tilled2', () => tilled(1));
defineGround('ch4-wheat', () => wheat(0)); defineGround('ch4-wheat2', () => wheat(1));
defineGround('ch4-orchard', () => orchardGrass(0)); defineGround('ch4-orchard2', () => orchardGrass(1));
defineGround('ch4-pond', () => pond(0)); defineGround('ch4-pond2', () => pond(1));
defineGround('ch4-planks', () => planks(0)); defineGround('ch4-planks2', () => planks(1));
defineGround('ch4-beam', beam);

/** Terrain codes (one character; unusual letters so other chapters don't collide). */
export const TILLED = 'ŧ', WHEAT = 'ŵ', ORCHARD = 'ő', POND = 'ṕ', FLOOR = 'ƿ', WALL = 'Ƿ';
defineTerrain(TILLED, { tiles: ['ch4-tilled', 'ch4-tilled2'], height: 1, color: '#a8743f' });
defineTerrain(WHEAT, { tiles: ['ch4-wheat', 'ch4-wheat2'], height: 1, color: '#e2b752' });
defineTerrain(ORCHARD, { tiles: ['ch4-orchard', 'ch4-orchard2', 'ch4-orchard'], height: 1, color: '#7ccb62' });
defineTerrain(POND, { tiles: ['ch4-pond', 'ch4-pond2'], height: -3, solid: true, color: '#3a9aa8' });
defineTerrain(FLOOR, { tiles: ['ch4-planks', 'ch4-planks2'], height: 0, color: '#c99a5a' });
defineTerrain(WALL, { tiles: ['ch4-beam'], height: 6, solid: true, color: '#3a2414', face: 'stone' });
FACES.push(['stone', 48, false]);

/* ---------------- props ---------------- */
const P = (w: number, h: number, body: string): PropArt => ({ w, h, svg: svg(w, h, body) });
const wood = ['#a8743f', '#73491f'] as const, plank = ['#c99a5a', '#8a6a3a'] as const, burlap = ['#d9b779', '#a8844a'] as const;

function sackShape(x: number, y: number, s = 1): string {
  const t = (px: number, py: number): string => `${(x + px * s).toFixed(1)} ${(y + py * s).toFixed(1)}`;
  return cel(`<path d="M${t(6, 8)} Q${t(0, 26)} ${t(2, 34)} Q${t(4, 40)} ${t(16, 40)} Q${t(28, 40)} ${t(30, 34)} Q${t(32, 26)} ${t(26, 8)} Z"/>`, burlap[0], burlap[1], { w: 2.4 }) +
    cel(`<path d="M${t(8, 8)} Q${t(16, 3)} ${t(24, 8)} L${t(22, 12)} Q${t(16, 9)} ${t(10, 12)} Z"/>`, '#b8955a', '#8a6a3a', { w: 2 });
}
/** Big buildings in 3/4 view: a front wall with a door, and a roof seen from above. */
function building(W: number, H: number, wallTop: number, roof: [string, string, string], extra = ''): string {
  let b = shadowBlob(W / 2, H - 6, W / 2 - 8, 0.32);
  b += cel(`<rect x="16" y="${wallTop}" width="${W - 32}" height="${H - wallTop - 8}" rx="3"/>`, '#f0dcb0', '#cdb68a', { dx: -14, dy: 0 });
  for (let x = 16; x < W - 20; x += 40) b += line(`M${x + 20} ${wallTop + 4} V${H - 30}`, 2, '#c8ac78');
  b += cel(`<rect x="10" y="${H - 34}" width="${W - 20}" height="26" rx="3"/>`, '#bdb5a5', '#878070', { dx: 0, dy: -7 });
  b += extra;
  b += cel(`<path d="M2 ${wallTop + 6} L26 ${wallTop - 110} L${W - 26} ${wallTop - 110} L${W - 2} ${wallTop + 6} Z"/>`, roof[0], roof[1], { dx: 0, dy: -24, w: 3.5 });
  for (let y = wallTop - 88; y < wallTop; y += 22) b += line(`M${14 + (wallTop - y) * 0.2} ${y} H${W - 14 - (wallTop - y) * 0.2}`, 2, '#00000030');
  b += cel(`<path d="M26 ${wallTop - 110} L44 ${wallTop - 126} L${W - 44} ${wallTop - 126} L${W - 26} ${wallTop - 110} Z"/>`, roof[2], roof[0], { dx: 0, dy: 6, w: 3 });
  return b;
}
const door = (cx: number, bottom: number, w = 52): string =>
  cel(`<path d="M${cx - w / 2} ${bottom} V${bottom - 56} Q${cx} ${bottom - 84} ${cx + w / 2} ${bottom - 56} V${bottom} Z"/>`, '#8a5a2e', '#5a3818', { w: 3 }) + line(`M${cx} ${bottom - 70} V${bottom} M${cx - w / 2 + 4} ${bottom - 30} H${cx + w / 2 - 4}`, 2.2, '#5a3818');
const win = (x: number, y: number): string => cel(`<rect x="${x}" y="${y}" width="40" height="34" rx="4"/>`, '#ffd77a', '#e8a94a', { w: 3, dx: -6, dy: -5 }) + line(`M${x + 20} ${y} V${y + 34} M${x} ${y + 17} H${x + 40}`, 2.4, '#8a5a2e');

function watermill(): PropArt {
  const W = 320, H = 300;
  let wheel = '';
  const cx = 38, cy = 200;
  wheel += cel(`<circle cx="${cx}" cy="${cy}" r="62"/>`, '#9a6a3c', '#62401f', { w: 3.4 });
  wheel += fill(`<circle cx="${cx}" cy="${cy}" r="48"/>`, '#3a9aa8');
  for (let a = 0; a < 360; a += 30) { const r = (a * Math.PI) / 180; wheel += line(`M${cx} ${cy} L${(cx + 60 * Math.cos(r)).toFixed(1)} ${(cy + 60 * Math.sin(r)).toFixed(1)}`, 5, '#73491f'); }
  for (let a = 15; a < 360; a += 30) { const r = (a * Math.PI) / 180; wheel += flat(`<rect x="${(cx + 56 * Math.cos(r) - 7).toFixed(1)}" y="${(cy + 56 * Math.sin(r) - 7).toFixed(1)}" width="14" height="14" rx="2"/>`, '#c99a5a', 2); }
  wheel += cel(`<circle cx="${cx}" cy="${cy}" r="12"/>`, '#7a7694', '#4a4762', { w: 2.6 }) + `<path d="M${cx - 50} ${cy + 40} q10 10 20 0 q10 10 20 0" stroke="#bfe6ff" stroke-width="3" fill="none"/>`;
  const extra = win(110, 196) + win(236, 196) + door(190, 266) + cel(`<rect x="160" y="150" width="60" height="22" rx="3"/>`, '#e3bd80', '#b48c56', { w: 2.4 }) + line('M170 161 H210', 3, '#8a5a2e');
  const body = building(W, H, 166, ['#c0504d', '#97392a', '#ef8f72'], extra);
  return { w: W, h: H, svg: svg(W, H, body + wheel) };
}
function granary(): PropArt {
  const W = 320, H = 380;
  const extra = cel(`<path d="M114 372 V270 Q160 236 206 270 V372 Z"/>`, '#6a4122', '#4a2a14', { w: 3.4 }) + line('M160 252 V372 M118 300 L202 340 M118 340 L202 300', 3, '#3a2414') +
    win(46, 250) + win(234, 250) + cel(`<rect x="40" y="206" width="240" height="14" rx="3"/>`, '#a8743f', '#73491f', { w: 2.4 });
  let b = building(W, H, 200, ['#b8862a', '#8a5f1a', '#e8b860'], extra);
  b += cel(`<circle cx="160" cy="120" r="24"/>`, '#8a96aa', '#5a6478', { w: 3 }) + line('M148 110 L172 130 M172 110 L148 130', 2, '#5a6478');
  return { w: W, h: H, svg: svg(W, H, b) };
}
function windmill(): PropArt {
  const W = 192, H = 320;
  let b = shadowBlob(96, 312, 70, 0.32);
  b += cel(`<path d="M46 312 L64 120 H128 L146 312 Z"/>`, '#e8dcc0', '#bfae8a', { dx: -14 });
  b += line('M52 250 H140 M58 190 H134', 2.4, '#bfae8a') + cel(`<path d="M80 312 V270 Q96 252 112 270 V312 Z"/>`, '#8a5a2e', '#5a3818');
  b += cel(`<path d="M54 124 Q96 70 138 124 Z"/>`, '#c0504d', '#97392a', { w: 3 });
  const hub = [96, 112] as const;
  for (const a of [35, 125, 215, 305]) {
    const r = (a * Math.PI) / 180, ex = hub[0] + 92 * Math.cos(r), ey = hub[1] + 92 * Math.sin(r), px = -Math.sin(r) * 12, py = Math.cos(r) * 12;
    b += cel(`<path d="M${hub[0] + 16 * Math.cos(r)} ${hub[1] + 16 * Math.sin(r)} L${(ex).toFixed(1)} ${(ey).toFixed(1)} L${(ex + px).toFixed(1)} ${(ey + py).toFixed(1)} L${(hub[0] + 20 * Math.cos(r) + px).toFixed(1)} ${(hub[1] + 20 * Math.sin(r) + py).toFixed(1)} Z"/>`, '#fff6dd', '#d8cfbd', { w: 2.4 });
    b += line(`M${hub[0]} ${hub[1]} L${ex.toFixed(1)} ${ey.toFixed(1)}`, 3.4, '#73491f');
  }
  b += cel(`<circle cx="${hub[0]}" cy="${hub[1]}" r="9"/>`, '#7a7694', '#4a4762', { w: 2.4 });
  return { w: W, h: H, svg: svg(W, H, b) };
}
function appleTree(): PropArt {
  let b = shadowBlob(48, 122, 30, 0.35) + cel(`<path d="M42 122 L44 86 L52 86 L54 122 Q48 126 42 122 Z"/>`, '#9a6a3c', '#62401f', { w: 2.6 });
  b += cel(`<circle cx="48" cy="58" r="34"/>`, '#5bbd55', '#348a3c', { dx: -8, dy: -7 }) + glint(`<path d="M28 36 Q38 24 52 24 Q40 30 34 40 Z"/>`, '#9be27f', 0.95);
  for (const [x, y] of [[32, 56], [58, 44], [66, 70], [44, 76], [52, 60]]) b += flat(`<circle cx="${x}" cy="${y}" r="4.6"/>`, '#e24a4a', 1.8) + glint(`<circle cx="${x! - 1.5}" cy="${y! - 1.5}" r="1.2"/>`);
  return P(96, 128, b);
}
function scarecrow(): PropArt {
  let b = shadowBlob(32, 108, 18, 0.3) + cel(`<rect x="29" y="40" width="6" height="68" rx="2"/>`, wood[0], wood[1], { w: 2.2 });
  b += cel(`<rect x="4" y="46" width="56" height="6" rx="2"/>`, wood[0], wood[1], { w: 2.2 });
  b += cel(`<path d="M16 48 H48 L44 84 H20 Z"/>`, '#5a8acf', '#3a5a9a', { w: 2.4 }) + flat(`<rect x="26" y="58" width="10" height="8" rx="1"/>`, '#e24a4a', 1.6);
  b += line('M8 52 l-4 6 M10 52 l-2 7 M56 52 l4 6 M54 52 l2 7', 2.2, '#c99a5a');
  b += cel(`<circle cx="32" cy="32" r="13"/>`, '#e3bd80', '#c99a5a', { w: 2.4 }) + line('M26 30 l3 3 M29 30 l-3 3 M35 30 l3 3 M38 30 l-3 3 M26 38 Q32 42 38 38', 1.8);
  b += cel(`<path d="M12 24 Q32 18 52 24 L44 20 Q40 6 32 6 Q24 6 20 20 Z"/>`, '#b8862a', '#8a5f1a', { w: 2.4 });
  return P(64, 112, b);
}
function stall(): PropArt {
  let b = shadowBlob(64, 122, 56, 0.3) + cel(`<rect x="10" y="40" width="7" height="82" rx="2"/>`, wood[0], wood[1], { w: 2.2 }) + cel(`<rect x="111" y="40" width="7" height="82" rx="2"/>`, wood[0], wood[1], { w: 2.2 });
  b += cel(`<rect x="6" y="80" width="116" height="40" rx="3"/>`, plank[0], plank[1]);
  let stripes = '';
  for (let i = 0; i < 8; i++) stripes += `<rect x="${4 + i * 15}" y="18" width="15" height="26" fill="${i % 2 ? '#fff6dd' : '#3aa0c8'}"/>`;
  b += `<g>${stripes}</g>` + line('M4 18 H124 V44 H4 Z', 2.6) + line('M4 44 q7 7 15 0 q7 7 15 0 q7 7 15 0 q7 7 15 0 q7 7 15 0 q7 7 15 0 q7 7 15 0 q7 7 15 0', 2.4);
  for (const [x, c] of [[22, '#e24a4a'], [34, '#e24a4a'], [28, '#ff8f8f'], [58, '#f5c451'], [70, '#f5c451'], [94, '#96e7a0'], [106, '#5fae4f']] as const) b += flat(`<circle cx="${x}" cy="76" r="6"/>`, c, 1.8);
  return P(128, 128, b);
}
function cart(): PropArt {
  let b = shadowBlob(64, 90, 54, 0.3) + cel(`<rect x="10" y="44" width="104" height="26" rx="3"/>`, wood[0], wood[1]);
  for (const x of [16, 52, 84]) b += cel(`<rect x="${x}" y="14" width="30" height="30" rx="2"/>`, plank[0], plank[1], { w: 2.4 }) + line(`M${x} 29 H${x + 30} M${x + 15} 14 V44`, 1.8, '#8a6a3a');
  for (const x of [32, 96]) b += cel(`<circle cx="${x}" cy="74" r="14"/>`, '#8a5a2e', '#5a3818', { w: 2.6 }) + line(`M${x - 14} 74 H${x + 14} M${x} 60 V88`, 2, '#5a3818');
  b += line('M114 56 L126 64', 4, '#73491f');
  return P(128, 96, b);
}
const PROPS: Record<string, () => PropArt> = {
  'ch4-mill': watermill,
  'ch4-granary': granary,
  'ch4-windmill': windmill,
  'ch4-apple': appleTree,
  'ch4-scarecrow': scarecrow,
  'ch4-stall': stall,
  'ch4-cart': cart,
  'ch4-sacks': () => P(64, 64, shadowBlob(32, 58, 26, 0.3) + sackShape(2, 16, 0.9) + sackShape(30, 16, 0.9) + sackShape(16, 2, 0.9)),
  'ch4-crates': () => P(64, 80, shadowBlob(32, 74, 26, 0.3) + [[6, 40], [34, 40], [20, 10]].map(([x, y]) => cel(`<rect x="${x}" y="${y}" width="26" height="30" rx="2"/>`, plank[0], plank[1], { w: 2.4 }) + line(`M${x} ${y! + 15} H${x! + 26} M${x! + 13} ${y} V${y! + 30}`, 1.8, '#8a6a3a')).join('')),
  'ch4-bin': () => P(64, 96, shadowBlob(32, 90, 26, 0.3) + cel(`<path d="M8 30 H56 L52 88 H12 Z"/>`, wood[0], wood[1]) + line('M10 50 H54 M11 70 H53', 3, '#5a3818') + cel(`<ellipse cx="32" cy="30" rx="24" ry="8"/>`, '#f7d77a', '#d8a83a', { w: 2.6 }) + fill(`<path d="M18 28 Q32 12 46 28 Z"/>`, '#f7d77a') + line('M18 28 Q32 12 46 28', 2.4)),
  'ch4-hay': () => P(64, 64, shadowBlob(32, 58, 26, 0.3) + cel(`<path d="M6 56 Q4 26 32 18 Q60 26 58 56 Z"/>`, '#f0c85a', '#c8962a') + line('M14 40 l6 -6 M30 30 l4 -6 M44 42 l6 -5 M22 50 l4 -4', 2, '#a87a1a')),
  'ch4-boat': () => P(64, 64, cel(`<path d="M2 26 H62 L54 50 H10 Z"/>`, wood[0], wood[1]) + fill(`<path d="M8 30 H56 L52 44 H12 Z"/>`, '#73491f') + line('M24 30 V44 M40 30 V44', 2.6, '#a8743f') + `<path d="M4 56 q8 -4 16 0 q8 4 16 0 q8 -4 16 0" stroke="#bfe6ff" stroke-width="2.4" fill="none"/>`),
  'ch4-sieve': () => {
    let b = shadowBlob(32, 74, 26, 0.3) + cel(`<path d="M12 74 L16 44 H48 L52 74 Z"/>`, '#b9b1a1', '#857d6d') + cel(`<ellipse cx="32" cy="40" rx="28" ry="12"/>`, '#c99a5a', '#8a6a3a', { w: 3 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) if ((i - 1.5) ** 2 / 4 + (j - 3) ** 2 / 12 < 1) b += `<circle cx="${12 + j * 6.6}" cy="${34 + i * 4}" r="1.4" fill="${INK}"/>`;
    return P(64, 80, b);
  },
  'ch4-scales': () => {
    let b = shadowBlob(48, 122, 34, 0.32) + cel(`<rect x="24" y="108" width="48" height="16" rx="3"/>`, '#b9b1a1', '#857d6d') + cel(`<rect x="44" y="26" width="8" height="86" rx="2"/>`, wood[0], wood[1], { w: 2.4 });
    b += cel(`<rect x="6" y="22" width="84" height="8" rx="3"/>`, '#d8a83a', '#9a6a20', { w: 2.4 }) + line('M12 30 L4 66 M12 30 L20 66 M84 30 L76 66 M84 30 L92 66', 1.6);
    b += cel(`<path d="M0 66 H24 Q12 80 0 66 Z"/>`, '#e8b860', '#b8862a', { w: 2.2 }) + cel(`<path d="M72 66 H96 Q84 80 72 66 Z"/>`, '#e8b860', '#b8862a', { w: 2.2 });
    b += cel(`<circle cx="48" cy="20" r="10"/>`, '#79e4ff', '#2f9fbf', { w: 2.4 }) + `<circle cx="48" cy="20" r="18" fill="#79e4ff" opacity=".18"/>`;
    return P(96, 128, b);
  },
  'ch4-bars': () => P(64, 96, shadowBlob(32, 92, 30, 0.3) + [8, 24, 40].map(x => cel(`<rect x="${x}" y="14" width="14" height="80" rx="3"/>`, wood[0], wood[1], { w: 2.4 })).join('') + cel(`<rect x="2" y="30" width="60" height="10" rx="2"/>`, plank[0], plank[1], { w: 2.4 }) + cel(`<rect x="2" y="66" width="60" height="10" rx="2"/>`, plank[0], plank[1], { w: 2.4 }) + flat(`<circle cx="32" cy="53" r="8"/>`, '#b48cf0', 2)),
  'ch4-doorway': () => P(64, 64, ''),
  'ch4-gate': () => P(64, 80, shadowBlob(32, 74, 28, 0.3) + cel(`<rect x="2" y="20" width="8" height="56" rx="2"/>`, wood[0], wood[1], { w: 2.2 }) + cel(`<rect x="54" y="20" width="8" height="56" rx="2"/>`, wood[0], wood[1], { w: 2.2 }) + [30, 52].map(y => cel(`<rect x="8" y="${y}" width="48" height="8" rx="2"/>`, '#fff6dd', '#d8cfbd', { w: 2.2 })).join('') + line('M12 36 L52 56', 5, '#d8cfbd') + line('M12 36 L52 56', 2)),
  'ch4-gateOpen': () => P(64, 80, shadowBlob(32, 74, 28, 0.3) + cel(`<rect x="2" y="20" width="8" height="56" rx="2"/>`, wood[0], wood[1], { w: 2.2 }) + cel(`<rect x="54" y="20" width="8" height="56" rx="2"/>`, wood[0], wood[1], { w: 2.2 }) + cel(`<rect x="10" y="24" width="10" height="48" rx="2"/>`, '#fff6dd', '#d8cfbd', { w: 2.2 })),
  'ch4-hedge': () => P(64, 80, shadowBlob(32, 74, 30, 0.3) + cel(`<rect x="2" y="16" width="60" height="60" rx="12"/>`, '#4fae4f', '#2f7a3a', { dx: -6, dy: -6 }) + dots(77, 5, '#79c062', 2.4)),
  'ch4-pietable': () => P(64, 72, shadowBlob(32, 68, 26, 0.3) + cel(`<rect x="10" y="38" width="6" height="30" rx="2"/>`, wood[0], wood[1], { w: 2 }) + cel(`<rect x="48" y="38" width="6" height="30" rx="2"/>`, wood[0], wood[1], { w: 2 }) + cel(`<ellipse cx="32" cy="38" rx="30" ry="10"/>`, plank[0], plank[1]) + cel(`<ellipse cx="32" cy="32" rx="16" ry="7"/>`, '#e8a94a', '#b8762a', { w: 2.2 }) + fill(`<ellipse cx="32" cy="31" rx="9" ry="3.6"/>`, '#b0566a') + line('M32 25 V38 M18 32 H46', 1.4, '#f3d7a4')),
  'ch4-hoard': () => P(64, 64, shadowBlob(32, 58, 28, 0.3) + cel(`<path d="M2 58 Q8 22 32 16 Q56 22 62 58 Z"/>`, '#f7d77a', '#d8a83a') + dots(41, 7, '#b8862a', 1.8) + flat(`<circle cx="44" cy="44" r="5"/>`, '#f5c451', 1.6) + flat(`<circle cx="20" cy="48" r="4"/>`, '#e8e4ff', 1.6)),
  'ch4-lumenDim': () => lumen(false),
  'ch4-lumenLit': () => lumen(true),
};
function lumen(lit: boolean): PropArt {
  const H = lit ? { l: '#fff8d8', m: '#ffd86a', d: '#d8a030' } : { l: '#c8d0dc', m: '#8a96aa', d: '#5a6478' };
  let b = shadowBlob(32, 122, 26, 0.35) + cel(`<path d="M10 122 L14 96 H50 L54 122 Z"/>`, wood[0], wood[1]) + cel(`<rect x="6" y="88" width="52" height="12" rx="3"/>`, plank[0], plank[1], { w: 2.6 });
  if (lit) b += `<ellipse cx="32" cy="52" rx="32" ry="50" fill="#ffe9a0" opacity=".3"/>`;
  b += cel(`<path d="M32 8 L50 44 L44 90 L20 90 L14 44 Z"/>`, H.m, H.d, { dx: -6, dy: -2 }) + glint(`<path d="M30 16 L20 44 L28 44 Z"/>`, H.l);
  if (!lit) b += line('M30 24 L36 40 L28 54 L38 70', 2.4);
  return P(64, 128, b);
}
for (const [k, f] of Object.entries(PROPS)) defineProp(k, f);
Object.assign(FOOTPRINT, { 'ch4-mill': [5, 3], 'ch4-granary': [5, 4], 'ch4-windmill': [3, 3], 'ch4-stall': [2, 1], 'ch4-cart': [2, 1] });
for (const k of ['ch4-doorway', 'ch4-gateOpen']) WALKABLE_PROPS.add(k);

/* ---------------- foes ---------------- */
const eyes = (x1: number, x2: number, y: number, r = 4, angry = false): string =>
  flat(`<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r * 1.35}"/>`, INK, 0) + flat(`<ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r * 1.35}"/>`, INK, 0) +
  glint(`<circle cx="${x1 - r * 0.35}" cy="${y - r * 0.5}" r="${r * 0.4}"/>`) + glint(`<circle cx="${x2 - r * 0.35}" cy="${y - r * 0.5}" r="${r * 0.4}"/>`) +
  (angry ? line(`M${x1 - r * 1.4} ${y - r * 2} L${x1 + r} ${y - r * 1.3} M${x2 + r * 1.4} ${y - r * 2} L${x2 - r} ${y - r * 1.3}`, 2.2) : '');

function sackSprite(angry: boolean): string {
  return [
    shadowBlob(32, 68, 18, 0.3),
    cel(`<path d="M16 24 Q8 48 10 60 Q12 68 32 68 Q52 68 54 60 Q56 48 48 24 Z"/>`, burlap[0], burlap[1], { dx: -6, dy: -3 }),
    line('M20 40 l4 2 M22 52 l5 -1 M44 48 l-4 3', 1.6, '#8a6a3a'),
    cel(`<path d="M18 24 Q32 15 46 24 L44 30 Q32 25 20 30 Z"/>`, '#b8955a', '#8a6a3a', { w: 2.2 }),
    line('M32 18 L30 4 M32 18 L36 6 M32 18 L26 8', 2.2, '#9a6a20'),
    flat(`<ellipse cx="30" cy="4" rx="2.6" ry="4.6"/>`, '#f7d77a', 1.4), flat(`<ellipse cx="36.5" cy="6" rx="2.6" ry="4.6"/>`, '#f7d77a', 1.4), flat(`<ellipse cx="25.5" cy="8" rx="2.6" ry="4.6"/>`, '#f7d77a', 1.4),
    cel(`<ellipse cx="8" cy="46" rx="5" ry="7"/>`, burlap[0], burlap[1], { w: 2 }), cel(`<ellipse cx="56" cy="46" rx="5" ry="7"/>`, burlap[0], burlap[1], { w: 2 }),
    eyes(25, 39, 42, 3.6, angry), `<ellipse cx="20" cy="50" rx="3" ry="1.6" fill="#ff8f8f" opacity=".5"/><ellipse cx="44" cy="50" rx="3" ry="1.6" fill="#ff8f8f" opacity=".5"/>`,
    line(angry ? 'M28 53 Q32 50 36 53' : 'M28 51 Q32 54 36 51', 2),
  ].join('');
}
function mouse(angry: boolean): string {
  return [
    shadowBlob(32, 60, 20, 0.3),
    line('M48 50 Q62 48 58 36 Q56 28 62 24', 2.6, '#c88a8a'),
    cel(`<ellipse cx="32" cy="44" rx="18" ry="15"/>`, '#b8a8a0', '#7d6d68', { dx: -5, dy: -3 }),
    cel(`<circle cx="18" cy="20" r="9"/>`, '#b8a8a0', '#7d6d68', { w: 2.2 }), fill(`<circle cx="18" cy="21" r="5"/>`, '#ff9fb6'),
    cel(`<circle cx="46" cy="20" r="9"/>`, '#b8a8a0', '#7d6d68', { w: 2.2 }), fill(`<circle cx="46" cy="21" r="5"/>`, '#ff9fb6'),
    cel(`<ellipse cx="32" cy="30" rx="14" ry="12"/>`, '#c8b8b0', '#8d7d78', { w: 2.4 }),
    eyes(26, 38, 28, 2.8, angry), flat(`<circle cx="32" cy="36" r="2.4"/>`, '#ff6f8f', 1.4),
    line('M20 36 L10 34 M20 38 L10 40 M44 36 L54 34 M44 38 L54 40', 1.2),
    cel(`<path d="M22 50 Q20 42 30 42 Q40 42 40 50 Q32 56 22 50 Z"/>`, '#e3bd80', '#c99a5a', { w: 2 }),
  ].join('');
}
function golem(): string {
  return [
    shadowBlob(40, 92, 30, 0.35),
    cel(`<rect x="16" y="66" width="18" height="26" rx="5"/>`, burlap[0], burlap[1]), cel(`<rect x="46" y="66" width="18" height="26" rx="5"/>`, burlap[0], burlap[1]),
    cel(`<rect x="2" y="34" width="14" height="34" rx="6"/>`, burlap[0], burlap[1]), cel(`<rect x="64" y="34" width="14" height="34" rx="6"/>`, burlap[0], burlap[1]),
    cel(`<rect x="12" y="28" width="56" height="44" rx="8"/>`, '#d9b779', '#a8844a', { dx: -7, dy: -4 }),
    line('M16 50 H64 M40 30 V70', 2, '#8a6a3a'),
    `<circle cx="40" cy="50" r="11" fill="#f5c451" opacity=".35"/>`, line('M33 50 H47', 3, '#f5c451'), flat(`<circle cx="40" cy="44" r="2.2"/>`, '#f5c451', 1), flat(`<circle cx="40" cy="56" r="2.2"/>`, '#f5c451', 1),
    cel(`<rect x="24" y="6" width="32" height="24" rx="6"/>`, '#c9a868', '#9a7a48', { dx: -5, dy: -3 }),
    line('M28 6 L24 -2 M40 6 L40 -3 M52 6 L56 -2', 2.2, '#b8862a'),
    `<rect x="29" y="14" width="8" height="5" rx="2" fill="#f5c451"/><rect x="43" y="14" width="8" height="5" rx="2" fill="#f5c451"/>`, line('M32 24 H48', 2.2),
  ].join('');
}
function wisp(hue: 'gold' | 'veil' | 'true'): string {
  const C = hue === 'gold' ? ['#ffd86a', '#e09a30', '#fff4c8'] : ['#b48cf0', '#6a3fb0', '#e2d4ff'];
  if (hue === 'true') return [
    shadowBlob(32, 68, 20, 0.25),
    ...[[18, 40, 14], [46, 38, 13], [32, 22, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r! + 6}" fill="${C[0]}" opacity=".2"/>` + cel(`<circle cx="${x}" cy="${y}" r="${r}"/>`, C[0]!, C[1]!, { w: 2.4 }) + eyes(x! - 4, x! + 4, y!, 2.2, true)),
  ].join('');
  return [
    shadowBlob(32, 68, 14, 0.22), `<ellipse cx="32" cy="38" rx="28" ry="32" fill="${C[0]}" opacity=".22"/>`,
    cel(`<path d="M32 4 Q44 20 50 34 Q56 52 44 62 Q32 70 20 62 Q8 52 14 34 Q20 20 32 4 Z"/>`, C[0]!, C[1]!, { dx: -6, dy: -3 }),
    glint(`<path d="M30 12 Q22 26 22 36 Q26 26 32 18 Z"/>`, C[2], 0.95),
    hue === 'veil' ? cel(`<path d="M12 34 Q32 26 52 34 L50 44 Q32 38 14 44 Z"/>`, '#3e2a70', '#2a1a50', { w: 2 }) + `<ellipse cx="25" cy="38" rx="3" ry="2.4" fill="#f5c451"/><ellipse cx="39" cy="38" rx="3" ry="2.4" fill="#f5c451"/>` : eyes(26, 38, 40, 3.2),
    line('M28 52 Q32 55 36 52', 2),
  ].join('');
}
function rat(): string {
  return [shadowBlob(16, 29, 10, 0.3), line('M24 24 Q32 22 30 14', 2, '#c88a8a'), cel(`<ellipse cx="15" cy="20" rx="11" ry="8"/>`, '#8a7a7a', '#5a4a4a', { w: 2 }), cel(`<circle cx="9" cy="12" r="4"/>`, '#8a7a7a', '#5a4a4a', { w: 1.8 }), `<circle cx="7" cy="18" r="1.6" fill="#ff5d5d"/>`, flat(`<circle cx="3" cy="21" r="1.6"/>`, '#ff9fb6', 1)].join('');
}
function ratKing(): string {
  return [
    shadowBlob(64, 138, 50, 0.4),
    cel(`<path d="M6 138 Q20 100 64 96 Q108 100 122 138 Z"/>`, '#f7d77a', '#d8a83a'), dots(51, 6, '#b8862a', 2.4).replace(/cy="(\d+(\.\d+)?)"/g, (_m, y) => `cy="${100 + Number(y) / 2}"`),
    line('M100 120 Q126 112 122 90 Q118 72 126 62', 4, '#c88a8a'),
    cel(`<path d="M34 120 Q24 70 44 56 L84 56 Q104 70 94 120 Z"/>`, '#c0392b', '#7a1f1a', { dx: 8 }),
    cel(`<ellipse cx="64" cy="94" rx="26" ry="28"/>`, '#8a7a7a', '#5a4a4a', { dx: -6, dy: -4 }),
    cel(`<ellipse cx="64" cy="98" rx="14" ry="16"/>`, '#c8b8b0', '#9d8d88', { line: false }),
    cel(`<circle cx="40" cy="38" r="12"/>`, '#8a7a7a', '#5a4a4a', { w: 2.4 }), fill(`<circle cx="40" cy="39" r="6.6"/>`, '#ff9fb6'),
    cel(`<circle cx="88" cy="38" r="12"/>`, '#8a7a7a', '#5a4a4a', { w: 2.4 }), fill(`<circle cx="88" cy="39" r="6.6"/>`, '#ff9fb6'),
    cel(`<path d="M42 56 Q40 34 64 32 Q88 34 86 56 Q80 74 64 78 Q48 74 42 56 Z"/>`, '#9a8a8a', '#6a5a5a', { dx: -5, dy: -3 }),
    `<circle cx="54" cy="52" r="4" fill="#ff3d5d"/><circle cx="74" cy="52" r="4" fill="#ff3d5d"/>`, glint(`<circle cx="53" cy="50.5" r="1.4"/>`), glint(`<circle cx="73" cy="50.5" r="1.4"/>`),
    line('M46 44 L58 48 M82 44 L70 48', 2.6), flat(`<circle cx="64" cy="64" r="4"/>`, '#ff6f8f', 1.6), flat(`<rect x="60" y="68" width="8" height="7" rx="1"/>`, '#fff6dd', 1.6),
    line('M52 64 L38 60 M52 67 L38 70 M76 64 L90 60 M76 67 L90 70', 1.4),
    cel(`<path d="M44 30 L48 12 L56 24 L64 8 L72 24 L80 12 L84 30 Z"/>`, '#f5c451', '#b07a20', { w: 2.6 }), flat(`<circle cx="64" cy="22" r="3"/>`, '#79e4ff', 1.4),
    cel(`<rect x="100" y="60" width="6" height="66" rx="2"/>`, wood[0], wood[1], { w: 2.2 }), cel(`<rect x="94" y="40" width="18" height="24" rx="4"/>`, '#a8743f', '#73491f', { w: 2.2 }), line('M96 48 H110 M96 56 H110', 1.6),
  ].join('');
}
function scalesBattle(): string {
  return [
    shadowBlob(120, 252, 80),
    cel(`<rect x="70" y="220" width="100" height="30" rx="5"/>`, '#b9b1a1', '#857d6d'),
    cel(`<rect x="108" y="60" width="24" height="164" rx="4"/>`, wood[0], wood[1], { dx: -4 }),
    cel(`<rect x="14" y="56" width="212" height="16" rx="5"/>`, '#d8a83a', '#9a6a20'),
    line('M30 72 L14 150 M30 72 L46 150 M210 72 L194 150 M210 72 L226 150', 2.4),
    cel(`<path d="M2 150 H58 Q30 180 2 150 Z"/>`, '#e8b860', '#b8862a'), cel(`<path d="M182 150 H238 Q210 180 182 150 Z"/>`, '#e8b860', '#b8862a'),
    cel(`<circle cx="120" cy="40" r="30"/>`, '#c9a868', '#9a7a48', { dx: -5, dy: -4 }),
    `<path d="M106 36 L116 40 M134 36 L124 40" stroke="#2f9fbf" stroke-width="6" stroke-linecap="round"/><path d="M106 36 L116 40 M134 36 L124 40" stroke="#79e4ff" stroke-width="2.4" stroke-linecap="round"/>`,
    line('M112 52 H128', 2.6), `<circle cx="120" cy="40" r="44" fill="#79e4ff" opacity=".12"/>`,
    `<text x="30" y="166" font-family="Nunito,sans-serif" font-weight="900" font-size="18" text-anchor="middle" fill="${INK}">÷</text><text x="210" y="166" font-family="Nunito,sans-serif" font-weight="900" font-size="18" text-anchor="middle" fill="${INK}">×</text>`,
  ].join('');
}

const sprite = (key: string, w: number, h: number, vb: string, body: () => string): void => defineSprite(key, () => svg(w, h, body(), vb), w, h);
sprite('ch4-sprite', 64, 72, '0 0 64 72', () => sackSprite(false));
sprite('ch4-spriteB', 205, 230, '0 0 64 72', () => sackSprite(true));
sprite('ch4-mouse', 64, 64, '0 0 64 64', () => mouse(false));
sprite('ch4-mouseB', 200, 200, '0 0 64 64', () => mouse(true));
sprite('ch4-golem', 72, 96, '0 -6 80 104', golem);
sprite('ch4-golemB', 250, 330, '0 -6 80 104', golem);
sprite('ch4-wisp', 64, 72, '0 0 64 72', () => wisp('gold'));
sprite('ch4-wispB', 205, 230, '0 0 64 72', () => wisp('gold'));
sprite('ch4-mimic', 64, 72, '0 0 64 72', () => wisp('veil'));
sprite('ch4-mimicB', 205, 230, '0 0 64 72', () => wisp('veil'));
sprite('ch4-mimicTrueB', 205, 230, '0 0 64 72', () => wisp('true'));
sprite('ch4-king', 128, 144, '0 0 128 144', ratKing);
sprite('ch4-kingB', 300, 338, '0 0 128 144', ratKing);
sprite('ch4-rat', 32, 32, '0 0 32 32', rat);
sprite('ch4-swarmB', 330, 260, '0 0 64 50', () => [[2, 22], [26, 24], [14, 4], [36, 6], [8, 14]].map(([x, y]) => `<g transform="translate(${x} ${y})">${rat()}</g>`).join(''));
sprite('ch4-scalesB', 288, 312, '0 0 240 260', scalesBattle);

/* ---------------- battle backdrops (640×360 design units) ---------------- */
const hills = (y: number, color: string, seed: number, r = 60): string => {
  let s = '', x = -40; const g = rnd(seed);
  while (x < 700) { const rr = r * (0.7 + g() * 0.6); s += `<ellipse cx="${x}" cy="${y}" rx="${rr * 1.6}" ry="${rr}" fill="${color}"/>`; x += rr * 2; }
  return s + `<rect y="${y}" width="640" height="${360 - y}" fill="${color}"/>`;
};
const bd = (body: string): string => svg(1280, 720, body, '0 0 640 360');
defineBackdrop('ch4-farm', () => bd(`<rect width="640" height="360" fill="#bfe4f2"/><rect width="640" height="70" fill="#d8f0f8"/><circle cx="110" cy="64" r="28" fill="#fff6d8"/>` +
  hills(170, '#a8cf7a', 4, 70) + hills(200, '#e2b752', 9, 50) +
  `<g transform="translate(470 74) scale(.5)">${windmill().svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>` +
  `<rect y="214" width="640" height="146" fill="#d9b85a"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
  Array.from({ length: 9 }, (_, i) => `<path d="M${i * 80 - 20} 360 L${i * 80 + 30} 214" stroke="#c8a040" stroke-width="5"/>`).join('') +
  `<ellipse cx="320" cy="300" rx="300" ry="40" fill="#e3bd80"/><ellipse cx="320" cy="300" rx="300" ry="40" fill="none" stroke="#c99a5a" stroke-width="3"/>` +
  [40, 90, 560, 610].map(x => cel(`<rect x="${x}" y="200" width="8" height="40" rx="2"/>`, wood[0], wood[1], { w: 2 })).join('') + line('M36 214 H100 M556 214 H620', 4, '#a8743f')));
defineBackdrop('ch4-orchard', () => bd(`<rect width="640" height="360" fill="#c8ecd8"/><rect width="640" height="80" fill="#dff6e8"/>` + hills(180, '#8cc878', 6, 60) +
  [[40, 150], [140, 160], [240, 150], [400, 150], [500, 160], [600, 150]].map(([x, y]) => `<g transform="translate(${x! - 36} ${y! - 96}) scale(.75)">${appleTree().svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('') +
  `<rect y="214" width="640" height="146" fill="#7ccb62"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` + dots(3, 8, '#9be27f', 4).replace(/cy="(\d+(\.\d+)?)"/g, (_m, y) => `cy="${220 + Number(y) * 2}"`) +
  `<ellipse cx="320" cy="300" rx="300" ry="40" fill="#9be27f" opacity=".6"/>`));
defineBackdrop('ch4-granary', () => bd(`<rect width="640" height="360" fill="#5a3a22"/>` +
  [0, 160, 320, 480].map(x => `<rect x="${x}" y="0" width="160" height="214" fill="${x % 320 ? '#6a4529' : '#71492b'}"/><path d="M${x} 0 V214" stroke="#3a2414" stroke-width="4"/>`).join('') +
  `<path d="M0 40 H640 M0 120 H640" stroke="#3a2414" stroke-width="10"/><path d="M0 36 H640" stroke="#8a5a32" stroke-width="3"/>` +
  `<path d="M300 0 L380 0 L470 214 L210 214 Z" fill="#ffe9a0" opacity=".14"/>` +
  `<rect y="214" width="640" height="146" fill="#c99a5a"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` + Array.from({ length: 6 }, (_, i) => `<path d="M0 ${230 + i * 24} H640" stroke="#a87a42" stroke-width="2"/>`).join('') +
  [[30, 180], [80, 186], [560, 182], [600, 190]].map(([x, y]) => sackShape(x!, y!, 1.4)).join('') +
  cel(`<path d="M150 214 L158 150 H202 L210 214 Z"/>`, wood[0], wood[1]) + cel(`<ellipse cx="180" cy="150" rx="26" ry="8"/>`, '#f7d77a', '#d8a83a') +
  cel(`<path d="M440 214 L448 156 H492 L500 214 Z"/>`, wood[0], wood[1]) + cel(`<ellipse cx="470" cy="156" rx="26" ry="8"/>`, '#f7d77a', '#d8a83a')));

/* ---------------- people ---------------- */
Object.assign(LOOKS, {
  'ch4-tamm': { skin: ['#f3c9a0', '#cf9670'], hair: ['#f1eee6', '#bdb6a8'], top: ['#e8dcc0', '#bfae8a'], bottom: ['#7a5a3a', '#4f3a24'], boot: ['#4a3426', '#2e1f16'], eye: '#3a2a50', hairStyle: 'short', outfit: 'coat', apron: true, beard: true, belt: ['#a8743f', '#73491f'], hat: { style: 'cap', colors: ['#f4ecd8', '#cbbf9c'] } },
  'ch4-pip': { skin: ['#e9b48c', '#c08562'], hair: ['#d9772f', '#a04e1a'], top: ['#5fae4f', '#3a7a30'], bottom: ['#5a4a3a', '#3a2e24'], boot: ['#7a4a2a', '#4a2a18'], eye: '#2a6a5a', hairStyle: 'short', outfit: 'tunic', belt: ['#c9a46a', '#8a6a3a'] },
  'ch4-poppy': { skin: ['#e9b48c', '#c08562'], hair: ['#d9772f', '#a04e1a'], top: ['#ff8fb1', '#c85a80'], bottom: ['#3b6aa0', '#284a74'], boot: ['#7a4a2a', '#4a2a18'], eye: '#2a6a5a', hairStyle: 'pigtails', outfit: 'tunic' },
  'ch4-hazel': { skin: ['#a8704a', '#7f5034'], hair: ['#3a2a20', '#20160f'], top: ['#3f8a4a', '#2a5e32'], bottom: ['#6a4a2a', '#45301a'], boot: ['#4a3426', '#2e1f16'], eye: '#2a1f45', hairStyle: 'bun', outfit: 'coat', pack: true, belt: ['#c9a46a', '#8a6a3a'], hat: { style: 'flowers', colors: ['#ff9fb6', '#ffffff'] } },
  'ch4-bess': { skin: ['#f0c39a', '#c9906a'], hair: ['#b84a2a', '#7a2e1a'], top: ['#7a6ab8', '#4f4386'], bottom: ['#7a6ab8', '#4f4386'], boot: ['#5a3a2a', '#3a2418'], eye: '#3a2a1a', hairStyle: 'curly', outfit: 'dress', apron: true },
});
