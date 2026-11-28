/** Overworld ground tiles (64×64) and props (trees, houses, shrine...) in the cel-shaded style. */
import { cel, fill, flat, glint, INK, line, shadowBlob, svg } from './cel';

const T = 64;

/* ---------------- ground tiles ---------------- */
function speckle(seed: number, n: number, color: string, r = 1.6): string {
  let s = '', a = seed;
  for (let i = 0; i < n; i++) {
    a = (a * 9301 + 49297) % 233280;
    const x = (a / 233280) * 60 + 2;
    a = (a * 9301 + 49297) % 233280;
    const y = (a / 233280) * 60 + 2;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${color}"/>`;
  }
  return s;
}
function tufts(seed: number, n: number, color: string): string {
  let s = '', a = seed;
  for (let i = 0; i < n; i++) {
    a = (a * 9301 + 49297) % 233280; const x = (a / 233280) * 52 + 6;
    a = (a * 9301 + 49297) % 233280; const y = (a / 233280) * 50 + 8;
    s += `<path d="M${x - 4} ${y + 3} L${x - 1} ${y - 4} L${x} ${y + 2} L${x + 2} ${y - 5} L${x + 4} ${y + 3}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  return s;
}
function flowers(seed: number, n: number, cols: string[]): string {
  let s = '', a = seed;
  for (let i = 0; i < n; i++) {
    a = (a * 9301 + 49297) % 233280; const x = (a / 233280) * 48 + 8;
    a = (a * 9301 + 49297) % 233280; const y = (a / 233280) * 48 + 8;
    const c = cols[i % cols.length]!;
    s += `<g stroke="${INK}" stroke-width="1.2">${[0, 72, 144, 216, 288].map(d => `<circle cx="${(x + 3.4 * Math.cos((d * Math.PI) / 180)).toFixed(1)}" cy="${(y + 3.4 * Math.sin((d * Math.PI) / 180)).toFixed(1)}" r="2.6" fill="${c}"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="2" fill="#f5c451"/>`;
  }
  return s;
}

export type GroundKey = 'grass' | 'grass2' | 'grass3' | 'flowers' | 'flowers2' | 'forest' | 'forest2' | 'path' | 'path2' | 'stone' | 'plaza'
  | 'water' | 'water2' | 'cave' | 'cave2' | 'cavewall' | 'cavewall2' | (string & {});

/** Ground tiles added by chapters (see defineGround). */
const EXTRA_GROUND: Record<string, () => string> = {};
/** Adds a 64×64 ground tile. Call at module load, before the art is built. */
export function defineGround(key: string, svgBody: () => string): void {
  EXTRA_GROUND[key] = () => svg(T, T, svgBody());
  if (!GROUND_KEYS.includes(key)) GROUND_KEYS.push(key);
}

export function groundSvg(k: GroundKey): string {
  if (EXTRA_GROUND[k]) return EXTRA_GROUND[k]!();
  let b = '';
  switch (k) {
    case 'grass': b = `<rect width="64" height="64" fill="#72c45e"/>${tufts(7, 3, '#4f9a48')}${speckle(3, 5, '#93db74')}`; break;
    case 'grass2': b = `<rect width="64" height="64" fill="#72c45e"/>${tufts(91, 2, '#4f9a48')}${speckle(41, 4, '#93db74')}`; break;
    case 'grass3': b = `<rect width="64" height="64" fill="#6dbd59"/>${tufts(33, 4, '#4f9a48')}`; break;
    case 'flowers': b = `<rect width="64" height="64" fill="#72c45e"/>${tufts(17, 1, '#4f9a48')}${flowers(5, 3, ['#ffffff', '#ff9fb6', '#c9b8f0'])}`; break;
    case 'flowers2': b = `<rect width="64" height="64" fill="#72c45e"/>${flowers(77, 5, ['#ffffff', '#ff9fb6', '#f5c451', '#c9b8f0'])}`; break;
    case 'forest': b = `<rect width="64" height="64" fill="#5aa64e"/>${tufts(13, 3, '#3f8240')}${speckle(8, 4, '#79c062')}`; break;
    case 'forest2': b = `<rect width="64" height="64" fill="#57a04b"/>${tufts(57, 2, '#3f8240')}${speckle(28, 3, '#79c062')}`; break;
    case 'path': b = `<rect width="64" height="64" fill="#e3bd80"/>${speckle(11, 6, '#c99a5a', 2.4)}${speckle(23, 4, '#f3d7a4', 1.8)}`; break;
    case 'path2': b = `<rect width="64" height="64" fill="#e3bd80"/>${speckle(61, 5, '#c99a5a', 2.6)}${speckle(83, 3, '#f3d7a4', 2)}`; break;
    case 'stone':
    case 'plaza': {
      const base = k === 'plaza' ? '#d8cfbd' : '#cdc4b2';
      b = `<rect width="64" height="64" fill="${base}"/>` +
        `<path d="M0 0 H64 M0 32 H64 M0 0 V32 M32 0 V32 M16 32 V64 M48 32 V64" stroke="#9c9384" stroke-width="2.5"/>` +
        `<path d="M3 4 H29 M35 4 H61 M19 36 H45 M51 36 H64 M0 36 H13" stroke="#eee7d8" stroke-width="2"/>`;
      break;
    }
    case 'water':
    case 'water2': {
      const o = k === 'water' ? 0 : 10;
      b = `<rect width="64" height="64" fill="#3d93db"/>` +
        `<path d="M${6 + o} 16 q6 -5 12 0 M${34 - o} 34 q6 -5 12 0 M${12 + o} 52 q6 -5 12 0" fill="none" stroke="#bfe6ff" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M${44 - o} 12 h8 M${4 + o} 40 h6" stroke="#6fb4ee" stroke-width="3" stroke-linecap="round"/>`;
      break;
    }
    case 'cave': b = `<rect width="64" height="64" fill="#4a4068"/>${speckle(19, 6, '#5a4f7c', 2.2)}${speckle(37, 4, '#3a3156', 1.8)}`; break;
    case 'cave2': b = `<rect width="64" height="64" fill="#463c63"/>${speckle(71, 5, '#5a4f7c', 2.4)}`; break;
    case 'cavewall':
    case 'cavewall2': {
      // the top of a cave wall, seen from above; its rock face is drawn on the floor tile below (art/depth.ts)
      const o = k === 'cavewall' ? 0 : 1;
      b = `<rect width="64" height="64" fill="#2b2443"/>` +
        `<path d="${o ? 'M6 14 Q20 6 34 12 Q40 24 28 30 Q12 30 6 14 Z M38 40 Q52 34 60 44 Q58 58 44 58 Q34 52 38 40 Z' : 'M10 8 Q28 2 40 10 Q44 26 26 30 Q8 26 10 8 Z M4 42 Q18 38 26 48 Q22 60 8 60 Q2 52 4 42 Z M44 36 Q58 34 60 46 Q52 52 44 36 Z'}" fill="#352d52"/>` +
        speckle(o ? 53 : 29, 5, '#443a66', 2) + speckle(o ? 17 : 61, 3, '#1f1a33', 1.6);
      break;
    }
  }
  return svg(T, T, b);
}

export const GROUND_KEYS: GroundKey[] = ['grass', 'grass2', 'grass3', 'flowers', 'flowers2', 'forest', 'forest2', 'path', 'path2', 'stone', 'plaza', 'water', 'water2', 'cave', 'cave2', 'cavewall', 'cavewall2'];

/* ---------------- props ---------------- */
export interface PropArt { w: number; h: number; svg: string }

function tree(variant: number): PropArt {
  const g = variant === 0 ? ['#4fae4f', '#2f7a3a'] : ['#5bbd55', '#348a3c'];
  const body = shadowBlob(48, 122, 30, 0.35) +
    cel(`<path d="M40 122 L43 84 L53 84 L56 122 Q48 126 40 122 Z"/>`, '#9a6a3c', '#62401f', { w: 2.6 }) +
    (variant === 0
      ? cel(`<circle cx="28" cy="66" r="22"/>`, g[0]!, g[1]!) + cel(`<circle cx="68" cy="66" r="22"/>`, g[0]!, g[1]!) + cel(`<circle cx="48" cy="44" r="32"/>`, g[0]!, g[1]!, { dx: -8, dy: -7 }) +
        glint(`<path d="M30 30 Q40 18 54 18 Q42 24 36 36 Z"/>`, '#9be27f', 0.95) + glint(`<circle cx="22" cy="60" r="4"/>`, '#9be27f', 0.9)
      : cel(`<path d="M48 6 L78 56 L62 54 L86 92 L10 92 L34 54 L18 56 Z"/>`, g[0]!, g[1]!, { dx: -8, dy: -4 }) + glint(`<path d="M46 16 L32 46 L40 46 Z"/>`, '#9be27f', 0.95));
  return { w: 96, h: 128, svg: svg(96, 128, body) };
}

/**
 * Houses in 3/4 view: the roof seen from above takes the top, the front wall
 * with its door and windows below. The 5x3 footprint is the bottom 192px; the
 * roof rises about a tile above it, so walking behind a house hides you.
 */
function house(kind: 'plain' | 'bakery' | 'elder'): PropArt {
  const roof = kind === 'bakery' ? ['#e8874a', '#b0582a', '#f7b483'] : kind === 'elder' ? ['#7a6ab8', '#4f4386', '#a99be0'] : ['#d4573f', '#97392a', '#ef8f72'];
  const wall = ['#f4e2bb', '#d4bd8e'];
  const W = 320, H = 300;
  let b = shadowBlob(160, 294, 152, 0.32);
  // front wall, timber frame, stone base
  b += cel(`<rect x="22" y="172" width="276" height="120" rx="3"/>`, wall[0]!, wall[1]!, { dx: -16, dy: 0 });
  b += line('M22 206 H298', 3.4, '#8a5a2e');
  b += cel(`<rect x="22" y="172" width="13" height="98"/>`, '#a8743f', '#73491f', { w: 2.4 }) + cel(`<rect x="285" y="172" width="13" height="98"/>`, '#a8743f', '#73491f', { w: 2.4 });
  b += cel(`<rect x="16" y="268" width="288" height="26" rx="3"/>`, '#bdb5a5', '#878070', { dx: 0, dy: -7 });
  b += line('M58 268 V294 M104 268 V294 M216 268 V294 M262 268 V294 M16 281 H134 M186 281 H304', 2, '#878070');
  // windows with warm light and flower boxes
  for (const x of [58, 214]) {
    b += cel(`<rect x="${x}" y="222" width="48" height="40" rx="4"/>`, '#ffd77a', '#e8a94a', { w: 3, dx: -8, dy: -6 });
    b += line(`M${x + 24} 222 V262 M${x} 242 H${x + 48}`, 2.6, '#8a5a2e') + glint(`<path d="M${x + 5} 226 h10 l-8 10 Z"/>`, '#fff6dd');
    b += cel(`<rect x="${x - 5}" y="261" width="58" height="10" rx="2"/>`, '#a8743f', '#73491f', { w: 2.4 });
    for (let i = 0; i < 5; i++) b += flat(`<circle cx="${x + 2 + i * 11}" cy="${259 - (i % 2) * 2}" r="3.6"/>`, i % 2 ? '#ff9fb6' : '#ffffff', 1.4);
    if (kind === 'bakery') {
      let st = '';
      for (let i = 0; i < 6; i++) st += `<rect x="${x - 7 + i * 10.3}" y="208" width="10.3" height="14" fill="${i % 2 ? '#fff6dd' : '#e24a4a'}"/>`;
      b += `<g>${st}</g>` + line(`M${x - 7} 208 H${x + 55} M${x - 7} 222 q5 5 10 0 q5 5 10 0 q5 5 10 0 q5 5 10 0 q5 5 10 0 q5 5 12 0`, 2.4);
    }
  }
  // door and step
  b += cel(`<path d="M136 294 V238 Q160 212 184 238 V294 Z"/>`, '#8a5a2e', '#5a3818', { w: 3 }) + line('M160 224 V294 M139 264 H181', 2.2, '#5a3818') + flat(`<circle cx="173" cy="270" r="3.4"/>`, '#f5c451', 1.6);
  b += cel(`<rect x="126" y="290" width="68" height="9" rx="2"/>`, '#d6cdbb', '#9c9384', { w: 2.4, dy: -3, dx: 0 });
  if (kind === 'bakery') b += line('M160 206 V214', 2.4) + cel(`<ellipse cx="160" cy="222" rx="22" ry="11"/>`, '#f5c451', '#b8862a', { w: 2.6 }) + flat(`<ellipse cx="160" cy="222" rx="10" ry="5.5"/>`, '#c98a4a', 1.8);
  if (kind === 'elder') b += flat(`<path d="M160 216 l3 6 l6 1 l-4.5 4 l1.2 6 l-5.7 -3 l-5.7 3 l1.2 -6 l-4.5 -4 l6 -1 Z"/>`, '#79e4ff', 1.6);
  // roof: the eave's edge, the front slope seen from above, a sliver of the back slope, the ridge
  b += cel(`<path d="M2 178 L318 178 L318 193 L2 193 Z"/>`, roof[1]!, '#4a2018', { dy: -5, dx: 0 });
  b += cel(`<path d="M2 180 L30 46 L290 46 L318 180 Z"/>`, roof[0]!, roof[1]!, { dx: 0, dy: -28, w: 3.5 });
  for (let y = 68, row = 0; y < 178; y += 22, row++) {
    const inset = ((180 - y) * 28) / 134;
    b += line(`M${(2 + inset + 4).toFixed(1)} ${y} H${(318 - inset - 4).toFixed(1)}`, 2, '#00000030');
    for (let x = 30 + (row % 2) * 13; x < 300; x += 26) if (x > 2 + inset + 8 && x < 318 - inset - 8) b += line(`M${x} ${y - 20} V${y - 2}`, 1.6, '#00000022');
  }
  b += cel(`<path d="M30 46 L54 26 L266 26 L290 46 Z"/>`, roof[2]!, roof[0]!, { dx: 0, dy: 8, w: 3 });
  b += line('M30 46 H290', 4.4);
  if (kind === 'elder') {
    // a dormer with a round star window
    b += cel(`<rect x="138" y="96" width="44" height="40" rx="2"/>`, wall[0]!, wall[1]!, { w: 3, dx: -6, dy: 0 });
    b += cel(`<circle cx="160" cy="118" r="12"/>`, '#79e4ff', '#3aa0c8', { w: 2.6 }) + glint(`<path d="M154 112 h6 l-5 6 Z"/>`);
    b += cel(`<path d="M128 100 L160 70 L192 100 Z"/>`, roof[0]!, roof[1]!, { w: 3, dy: -8, dx: 0 });
  }
  b += cel(`<rect x="226" y="6" width="30" height="54" rx="3"/>`, '#b0a491', '#7a6e5e', { w: 3 }) + cel(`<rect x="221" y="2" width="40" height="11" rx="2"/>`, '#948875', '#6a5f50', { w: 2.6 });
  return { w: W, h: H, svg: svg(W, H, b) };
}

export type PropKind = 'tree' | 'pine' | 'bush' | 'rock' | 'house' | 'bakery' | 'elderhouse' | 'fence' | 'well' | 'sign' | 'board' | 'pedestal'
  | 'lumen' | 'lumenCracked' | 'shrine' | 'shrineLit' | 'chest' | 'chestOpen' | 'caveMouth' | 'crystals' | 'bridge' | 'bridgeBroken'
  | 'thicket' | 'glowcap' | 'monolith' | 'runebox' | 'runeboxOpen' | 'stump' | 'runegate' | 'runegateOpen' | (string & {});

/** Props added by chapters (see defineProp). */
const EXTRA_PROPS: Record<string, () => PropArt> = {};
/** Adds a prop's art. Big props also need a FOOTPRINT entry (content/maps.ts). Call at module load. */
export function defineProp(kind: string, art: () => PropArt): void {
  EXTRA_PROPS[kind] = art;
  if (!PROP_KINDS.includes(kind)) PROP_KINDS.push(kind);
}

export function propArt(k: PropKind): PropArt {
  if (EXTRA_PROPS[k]) return EXTRA_PROPS[k]!();
  switch (k) {
    case 'tree': return tree(0);
    case 'pine': return tree(1);
    case 'house': return house('plain');
    case 'bakery': return house('bakery');
    case 'elderhouse': return house('elder');
    case 'bush': return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 24, 0.3) + cel(`<circle cx="20" cy="40" r="15"/>`, '#4fae4f', '#2f7a3a') + cel(`<circle cx="44" cy="40" r="15"/>`, '#4fae4f', '#2f7a3a') + cel(`<circle cx="32" cy="28" r="17"/>`, '#5bbd55', '#348a3c') + flat(`<circle cx="24" cy="30" r="3"/>`, '#ff6f6f', 1.4) + flat(`<circle cx="40" cy="24" r="3"/>`, '#ff6f6f', 1.4) + flat(`<circle cx="44" cy="42" r="3"/>`, '#ff6f6f', 1.4)) };
    case 'rock': return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 56, 24, 0.3) + cel(`<path d="M8 54 L14 30 L30 16 L50 22 L58 46 L48 56 Z"/>`, '#a3a0b0', '#6f6c80', { dx: -6 }) + glint(`<path d="M18 30 L28 22 L24 32 Z"/>`, '#d6d3e0')) };
    case 'stump': return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 54, 20, 0.3) + cel(`<path d="M14 50 V30 H50 V50 Q32 56 14 50 Z"/>`, '#9a6a3c', '#62401f') + cel(`<ellipse cx="32" cy="30" rx="18" ry="7"/>`, '#e3bd80', '#c99a5a', { w: 2.4 })) };
    case 'fence': return { w: 64, h: 64, svg: svg(64, 64, cel(`<rect x="2" y="26" width="60" height="8" rx="2"/>`, '#c99a5a', '#8a6a3a', { w: 2.2 }) + cel(`<rect x="2" y="42" width="60" height="8" rx="2"/>`, '#c99a5a', '#8a6a3a', { w: 2.2 }) + cel(`<rect x="8" y="16" width="10" height="44" rx="2"/>`, '#a8743f', '#73491f', { w: 2.2 }) + cel(`<rect x="46" y="16" width="10" height="44" rx="2"/>`, '#a8743f', '#73491f', { w: 2.2 })) };
    case 'well': return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 74, 28, 0.3) + cel(`<path d="M6 44 Q32 30 58 44 V66 Q32 80 6 66 Z"/>`, '#b9b1a1', '#857d6d') + cel(`<ellipse cx="32" cy="44" rx="26" ry="10"/>`, '#2a3a66', '#1a2648', { w: 3 }) + glint(`<path d="M16 42 q8 -4 16 0"/>`, '#6fb4ee') + line('M14 54 H50 M10 62 H54', 2, '#857d6d')) };
    case 'sign': return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 14, 0.3) + cel(`<rect x="28" y="36" width="8" height="40" rx="2"/>`, '#a8743f', '#73491f', { w: 2.4 }) + cel(`<rect x="6" y="10" width="52" height="30" rx="4"/>`, '#e3bd80', '#b48c56') + line('M14 21 H50 M14 30 H40', 3, '#8a5a2e')) };
    case 'board': return { w: 96, h: 96, svg: svg(96, 96, shadowBlob(48, 92, 34, 0.3) + cel(`<rect x="12" y="20" width="8" height="72" rx="2"/>`, '#a8743f', '#73491f', { w: 2.4 }) + cel(`<rect x="76" y="20" width="8" height="72" rx="2"/>`, '#a8743f', '#73491f', { w: 2.4 }) + cel(`<rect x="6" y="12" width="84" height="56" rx="5"/>`, '#c98a4a', '#8a5a2e') + flat(`<rect x="14" y="20" width="22" height="26" rx="1"/>`, '#fff6dd', 1.8) + flat(`<rect x="40" y="18" width="20" height="22" rx="1"/>`, '#fff6dd', 1.8) + flat(`<rect x="64" y="24" width="20" height="26" rx="1"/>`, '#fff6dd', 1.8) + flat(`<circle cx="25" cy="20" r="2.4"/>`, '#e24a4a', 1.2) + flat(`<circle cx="50" cy="18" r="2.4"/>`, '#3aa0c8', 1.2) + flat(`<circle cx="74" cy="24" r="2.4"/>`, '#f5c451', 1.2) + line('M18 28 h14 M18 34 h10 M44 26 h12 M68 32 h12 M68 38 h8', 1.8, '#8a7a6a')) };
    case 'pedestal': return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 26, 0.35) + cel(`<path d="M10 76 L14 52 H50 L54 76 Z"/>`, '#b9b1a1', '#857d6d') + cel(`<rect x="6" y="44" width="52" height="12" rx="3"/>`, '#d8cfbd', '#a79e8c', { w: 2.6 })) };
    case 'lumen':
    case 'lumenCracked': {
      const whole = k === 'lumen';
      const H = whole ? { l: '#effffc', m: '#7fe8dc', d: '#2fa89c' } : { l: '#c8d0dc', m: '#8a96aa', d: '#5a6478' };
      return { w: 64, h: 112, svg: svg(64, 112, (whole ? `<ellipse cx="32" cy="52" rx="30" ry="46" fill="#9ffff0" opacity=".22"/>` : '') +
        cel(`<path d="M32 4 L50 40 L44 92 L20 92 L14 40 Z"/>`, H.m, H.d, { dx: -6, dy: -2 }) + glint(`<path d="M30 12 L20 40 L28 40 Z"/>`, H.l) +
        (whole ? '' : line('M30 20 L36 36 L28 50 L38 66 M44 46 L36 58', 2.4))) };
    }
    case 'shrine':
    case 'shrineLit': {
      const glow = k === 'shrineLit' ? '#79e4ff' : '#f5c451';
      return { w: 64, h: 128, svg: svg(64, 128, shadowBlob(32, 124, 26, 0.35) + cel(`<rect x="4" y="104" width="56" height="18" rx="3"/>`, '#b9b1a1', '#857d6d') + cel(`<path d="M14 106 L18 22 L32 6 L46 22 L50 106 Z"/>`, '#8f8ca8', '#5f5c78', { dx: -6 }) +
        `<g stroke="${glow}" stroke-width="3.4" fill="none" stroke-linecap="round"><path d="M32 30 V48 M24 40 H40 M26 62 L32 72 L38 62 M32 84 V96"/></g>` +
        (k === 'shrineLit' ? `<ellipse cx="32" cy="60" rx="30" ry="56" fill="#79e4ff" opacity=".16"/>` : '')) };
    }
    case 'chest':
    case 'chestOpen': {
      const open = k === 'chestOpen';
      return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 24, 0.3) + cel(`<rect x="8" y="28" width="48" height="28" rx="4"/>`, '#b07a3a', '#7a4f22') +
        (open ? cel(`<path d="M8 28 L14 8 H50 L56 28 Z"/>`, '#c98a4a', '#8a5a2e') + fill(`<rect x="12" y="28" width="40" height="8"/>`, '#2a1a0a') + glint(`<path d="M20 30 l6 -10 l6 10 Z"/>`, '#f5c451')
          : cel(`<path d="M8 30 Q8 14 32 14 Q56 14 56 30 Z"/>`, '#c98a4a', '#8a5a2e') + line('M8 30 H56', 3) + flat(`<rect x="27" y="26" width="10" height="12" rx="2"/>`, '#f5c451', 2))) };
    }
    case 'runegate':
    case 'runegateOpen': {
      // A lesson gate: two stone posts and a lintel. Closed, a violet rune barrier fills it; open, the runes glow teal.
      const open = k === 'runegateOpen';
      const rune = open ? '#79e4ff' : '#f5c451';
      return { w: 64, h: 120, svg: svg(64, 120, shadowBlob(32, 116, 30, 0.32) +
        (open ? '' : fill(`<rect x="14" y="30" width="36" height="84"/>`, '#a98ae0', 0.55) + `<g stroke="#efe4ff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".9"><path d="M24 52 H40 M32 44 V48 M32 56 V60 M24 82 H40 M28 74 h2 M34 74 h2 M28 90 h2 M34 90 h2"/></g>` + glint(`<path d="M18 34 L22 34 L18 70 Z"/>`, '#ffffff', 0.45)) +
        cel(`<rect x="2" y="26" width="14" height="90" rx="3"/>`, '#9a97b4', '#625f7c', { dx: -4 }) +
        cel(`<rect x="48" y="26" width="14" height="90" rx="3"/>`, '#9a97b4', '#625f7c', { dx: -4 }) +
        cel(`<path d="M0 30 L4 10 H60 L64 30 Z"/>`, '#b3afc8', '#7a7694', { dy: -4 }) +
        `<g stroke="${rune}" stroke-width="2.8" stroke-linecap="round" fill="none"><path d="M14 20 H24 M19 15 V25 M32 14 V26 M28 20 H36 M40 20 H50 M45 15 V25"/></g>` +
        (open ? `<ellipse cx="32" cy="20" rx="30" ry="12" fill="#79e4ff" opacity=".18"/>` : '')) };
    }
    case 'caveMouth': return { w: 64, h: 96, svg: svg(64, 96, cel(`<path d="M0 96 V30 Q32 -4 64 30 V96 Z"/>`, '#4a4068', '#2a2340') + fill(`<path d="M10 96 V44 Q32 18 54 44 V96 Z"/>`, '#0d0a1c')) };
    case 'crystals': return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 76, 22, 0.3) + cel(`<path d="M12 76 L16 40 L24 30 L30 76 Z"/>`, '#57d9c9', '#2a8a8a', { w: 2.4 }) + cel(`<path d="M24 76 L30 16 L38 6 L44 76 Z"/>`, '#7fe8dc', '#2fa89c', { w: 2.4 }) + cel(`<path d="M40 76 L44 44 L52 38 L56 76 Z"/>`, '#b48cf0', '#6a3fb0', { w: 2.4 }) + glint(`<path d="M32 18 L28 46 L32 46 Z"/>`, '#effffc')) };
    case 'bridge':
    case 'bridgeBroken': {
      const broken = k === 'bridgeBroken';
      let b = cel(`<rect x="0" y="6" width="64" height="6" rx="2"/>`, '#a8743f', '#73491f', { w: 2 }) + cel(`<rect x="0" y="52" width="64" height="6" rx="2"/>`, '#a8743f', '#73491f', { w: 2 });
      for (let x = 2; x < 64; x += 12) if (!broken || x < 14 || x > 44) b += cel(`<rect x="${x}" y="10" width="10" height="44" rx="2"/>`, '#c99a5a', '#8a6a3a', { w: 2 });
      if (broken) b += line('M24 12 L28 22 M40 50 L44 40', 2.4, '#73491f');
      return { w: 64, h: 64, svg: svg(64, 64, b) };
    }
    case 'thicket': return { w: 64, h: 80, svg: svg(64, 80, shadowBlob(32, 74, 26, 0.3) + cel(`<path d="M4 74 Q2 44 16 34 Q14 16 32 14 Q50 16 48 34 Q62 44 60 74 Z"/>`, '#4a7a3a', '#2e5224') +
      `<g stroke="${INK}" stroke-width="2" fill="#a8743f">${[[14, 40], [30, 26], [46, 42], [22, 58], [42, 60]].map(([x, y]) => `<path d="M${x} ${y} l-5 -3 l5 -1 l1 -5 l2 5 l5 0 l-4 3 Z"/>`).join('')}</g>` + line('M10 60 Q24 48 34 56 Q44 64 56 52 M14 42 Q30 34 50 40', 2.4, '#6a3a1a')) };
    case 'glowcap': return { w: 64, h: 64, svg: svg(64, 64, `<ellipse cx="32" cy="34" rx="26" ry="22" fill="#79e4ff" opacity=".22"/>` + shadowBlob(32, 56, 16, 0.3) + cel(`<rect x="27" y="34" width="10" height="22" rx="4"/>`, '#fff6dd', '#d8cfbd', { w: 2.2 }) + cel(`<path d="M10 38 Q12 14 32 14 Q52 14 54 38 Q32 44 10 38 Z"/>`, '#79e4ff', '#3aa0c8') + flat(`<circle cx="24" cy="26" r="3.4"/>`, '#effffc', 1.4) + flat(`<circle cx="40" cy="22" r="2.6"/>`, '#effffc', 1.4)) };
    case 'monolith': return { w: 64, h: 112, svg: svg(64, 112, shadowBlob(32, 108, 24, 0.35) + cel(`<path d="M12 108 L10 30 Q32 2 54 30 L52 108 Z"/>`, '#9a9ab0', '#6a6a84', { dx: -6 }) +
      `<g stroke="#5a5a74" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M22 40 h20 M24 50 l8 8 l8 -8 M22 70 h8 m4 0 h8 M26 82 l12 10"/></g>` + fill(`<path d="M12 96 Q20 84 30 96 Q40 88 52 98 V108 H12 Z"/>`, '#5bbd55')) };
    case 'runebox':
    case 'runeboxOpen': {
      const open = k === 'runeboxOpen';
      return { w: 64, h: 64, svg: svg(64, 64, shadowBlob(32, 58, 24, 0.3) + cel(`<rect x="6" y="20" width="52" height="38" rx="4"/>`, '#8f8ca8', '#5f5c78') +
        (open ? fill(`<rect x="12" y="20" width="40" height="8"/>`, '#1a1428') + glint(`<path d="M22 22 l10 -12 l10 12 Z"/>`, '#f5c451')
          : `<g stroke="#79e4ff" stroke-width="3" fill="none" stroke-linecap="round"><circle cx="32" cy="39" r="10"/><path d="M32 29 V49 M22 39 H42"/></g>` + line('M6 28 H58', 2.4))) };
    }
    default: throw new Error(`no art for prop "${k}"`);
  }
}

export const PROP_KINDS: PropKind[] = ['tree', 'pine', 'bush', 'rock', 'stump', 'house', 'bakery', 'elderhouse', 'fence', 'well', 'sign', 'board', 'pedestal', 'lumen', 'lumenCracked', 'shrine', 'shrineLit',
  'chest', 'chestOpen', 'caveMouth', 'crystals', 'bridge', 'bridgeBroken', 'thicket', 'glowcap', 'monolith', 'runebox', 'runeboxOpen', 'runegate', 'runegateOpen'];
