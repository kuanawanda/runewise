/**
 * Overworld characters: chibi walkers (64×96), drawn front, back and side with
 * three frames each (stand, step A, step B). Left-facing uses the side view flipped.
 */
import { cel, flat, glint, INK, line, shadowBlob, svg } from './cel';
import type { Appearance, HatStyle, HeldStyle, ModSvg, Pair } from '../hero/appearance';

export type Facing = 'down' | 'up' | 'right';
export type Frame = 0 | 1 | 2;

export interface Look {
  skin: [string, string];
  hair: [string, string];
  top: [string, string];
  bottom: [string, string];
  boot: [string, string];
  eye: string;
  hairStyle: 'spiky' | 'bun' | 'pigtails' | 'elder' | 'hat' | 'short' | 'curly' | 'long';
  outfit: 'tunic' | 'dress' | 'robe' | 'coat' | 'vest';
  cape?: [string, string];
  apron?: boolean;
  pack?: boolean;
  beard?: boolean;
  belt?: [string, string];
  /** Worn things (the hero's gear; NPCs can use them too). */
  hat?: { style: HatStyle; colors: Pair; trim?: string };
  held?: { style: HeldStyle; colors: Pair; gem?: string };
  pattern?: 'stars' | 'stripes' | 'dots';
  trim?: string;
  /** Sanitized SVG from mod packs, drawn on top for each view. */
  mods?: ModSvg[];
}

/** The hero's walker look from their appearance (base look + what they wear). */
export function heroLook(a: Appearance): Look {
  const b = a.body;
  const hair = a.base.hairStyle;
  return {
    skin: a.base.skin, hair: a.base.hair, eye: a.base.eye,
    hairStyle: hair, outfit: b.style, top: b.colors, bottom: b.bottom ?? ['#3a3f7a', '#232552'], boot: ['#7a4a2a', '#4a2a18'],
    cape: a.cape?.colors, belt: b.style === 'robe' || b.style === 'dress' ? undefined : ['#f5c451', '#b8862a'],
    hat: a.head ? { style: a.head.style, colors: a.head.colors, trim: a.head.trim } : undefined,
    held: a.hand ? { style: a.hand.style, colors: a.hand.colors, gem: a.hand.gem } : undefined,
    pattern: b.pattern, trim: b.trim,
    mods: [a.head?.svg, a.body.svg, a.cape?.svg, a.hand?.svg].filter((m): m is ModSvg => !!m),
  };
}

export const LOOKS: Record<string, Look> = {
  hero: {
    skin: ['#f8cfa6', '#d99a78'], hair: ['#e8643c', '#a93d25'], top: ['#2fa595', '#1b6b63'], bottom: ['#3a3f7a', '#232552'],
    boot: ['#7a4a2a', '#4a2a18'], eye: '#36b7a8', hairStyle: 'spiky', outfit: 'tunic', cape: ['#d94a4a', '#922a35'], belt: ['#f5c451', '#b8862a'],
  },
  hollis: {
    skin: ['#f3c9a0', '#cf9670'], hair: ['#f1eee6', '#bdb6a8'], top: ['#6a4fa0', '#46317a'], bottom: ['#6a4fa0', '#46317a'],
    boot: ['#4a3426', '#2e1f16'], eye: '#3a2a50', hairStyle: 'elder', outfit: 'robe', beard: true, belt: ['#f5c451', '#b8862a'],
  },
  wren: {
    skin: ['#e9b48c', '#c08562'], hair: ['#7a4a2a', '#4f2e18'], top: ['#e07a8a', '#b0566a'], bottom: ['#e07a8a', '#b0566a'],
    boot: ['#5a3a2a', '#3a2418'], eye: '#5a3418', hairStyle: 'bun', outfit: 'dress', apron: true,
  },
  tamsin: {
    skin: ['#a8704a', '#7f5034'], hair: ['#2a2238', '#151020'], top: ['#f0c040', '#c09020'], bottom: ['#3b6aa0', '#284a74'],
    boot: ['#e0603a', '#a8402a'], eye: '#2a1f45', hairStyle: 'pigtails', outfit: 'tunic',
  },
  fennick: {
    skin: ['#f0c39a', '#c9906a'], hair: ['#8a6a4a', '#5a4a3a'], top: ['#5a8a3a', '#3a6a2a'], bottom: ['#5a4a3a', '#3a2e24'],
    boot: ['#3a2a1a', '#22180e'], eye: '#3a2a1a', hairStyle: 'hat', outfit: 'coat', pack: true, belt: ['#c9a46a', '#8a6a3a'],
  },
};

/** Cape colors the hero can buy (cosmetic). */
export const CAPES: Record<string, [string, string]> = {
  ember: ['#d94a4a', '#922a35'], tide: ['#3aa0c8', '#246a8a'], royal: ['#8a52cf', '#56307f'], sun: ['#f2b23c', '#b87a1e'],
};

function legs(L: Look, f: Frame, side: boolean): string {
  if (L.outfit === 'robe' || L.outfit === 'dress') {
    const sway = f === 1 ? -2 : f === 2 ? 2 : 0;
    const feet = side
      ? cel(`<ellipse cx="${36 + sway}" cy="89" rx="8" ry="4"/>`, L.boot[0], L.boot[1], { w: 2 })
      : cel(`<ellipse cx="${25 + sway}" cy="89" rx="6" ry="4"/>`, L.boot[0], L.boot[1], { w: 2 }) + cel(`<ellipse cx="${39 - sway}" cy="89" rx="6" ry="4"/>`, L.boot[0], L.boot[1], { w: 2 });
    return feet;
  }
  if (side) {
    const a = f === 1 ? 6 : f === 2 ? -6 : 0;
    const back = `<g transform="translate(${-a} 0)">${cel(`<rect x="27" y="66" width="9" height="20" rx="4"/>`, L.bottom[1], L.bottom[1], { w: 2 })}${cel(`<path d="M25 82 H38 Q42 86 41 91 H25 Z"/>`, L.boot[1], L.boot[1], { w: 2 })}</g>`;
    const front = `<g transform="translate(${a} 0)">${cel(`<rect x="28" y="66" width="9" height="20" rx="4"/>`, L.bottom[0], L.bottom[1], { w: 2 })}${cel(`<path d="M26 82 H39 Q44 86 43 91 H26 Z"/>`, L.boot[0], L.boot[1], { w: 2 })}</g>`;
    return back + front;
  }
  const lUp = f === 1 ? -3 : 0, rUp = f === 2 ? -3 : 0;
  return `<g transform="translate(0 ${lUp})">${cel(`<rect x="22" y="64" width="9" height="22" rx="4"/>`, L.bottom[0], L.bottom[1], { w: 2 })}${cel(`<rect x="20" y="82" width="12" height="9" rx="4"/>`, L.boot[0], L.boot[1], { w: 2 })}</g>` +
    `<g transform="translate(0 ${rUp})">${cel(`<rect x="33" y="64" width="9" height="22" rx="4"/>`, L.bottom[0], L.bottom[1], { w: 2 })}${cel(`<rect x="32" y="82" width="12" height="9" rx="4"/>`, L.boot[0], L.boot[1], { w: 2 })}</g>`;
}

function torso(L: Look, dir: Facing): string {
  const long = L.outfit === 'robe' || L.outfit === 'dress';
  const side = dir === 'right';
  const shape = side
    ? (long ? `<path d="M22 46 Q33 41 43 46 L47 88 Q34 92 19 88 Z"/>` : `<path d="M22 46 Q33 41 43 46 L44 69 Q33 72 21 69 Z"/>`)
    : (long ? `<path d="M19 46 Q32 41 45 46 L51 88 Q32 93 13 88 Z"/>` : L.outfit === 'coat' ? `<path d="M18 46 Q32 41 46 46 L48 74 Q32 78 16 74 Z"/>` : `<path d="M19 46 Q32 41 45 46 L47 69 Q32 73 17 69 Z"/>`);
  let s = cel(shape, L.top[0], L.top[1], { dx: -4, dy: -2 });
  if (L.apron && dir === 'down') s += cel(`<path d="M24 52 H40 L42 84 Q32 87 22 84 Z"/>`, '#fffaf0', '#e6dcc8', { w: 2 });
  if (L.belt && dir !== 'up' && !long) s += cel(side ? `<rect x="21" y="61" width="23" height="5" rx="2"/>` : `<rect x="17" y="61" width="30" height="5" rx="2"/>`, L.belt[0], L.belt[1], { w: 1.8, dy: -1 });
  if (L.belt && long && dir === 'down') s += cel(`<rect x="19" y="60" width="26" height="5" rx="2"/>`, L.belt[0], L.belt[1], { w: 1.8, dy: -1 });
  if (!side && dir === 'down' && L.outfit === 'tunic') s += line('M32 47 V61', 1.6, '#00000055');
  if (L.outfit === 'vest' && dir !== 'up') s += side ? cel(`<path d="M24 47 L33 46 L34 68 L23 67 Z"/>`, L.top[1], L.top[1], { w: 1.8 })
    : cel(`<path d="M19 47 L28 47 L29 68 Q22 68 18 66 Z"/>`, L.top[1], L.top[1], { w: 1.8 }) + cel(`<path d="M45 47 L36 47 L35 68 Q42 68 46 66 Z"/>`, L.top[1], L.top[1], { w: 1.8 });
  if (L.outfit === 'coat' && dir === 'down' && L.trim) s += line('M32 48 V73 M26 47 L32 56 L38 47', 2.2, L.trim);
  if (L.pattern === 'stars' && dir !== 'right') for (const [x, y] of [[24, 56], [38, 62], [30, 74], [42, 80], [21, 80]] as const) if (long || y < 68) s += `<path d="M${x} ${y - 3} L${x + 1} ${y - 1} L${x + 3} ${y} L${x + 1} ${y + 1} L${x} ${y + 3} L${x - 1} ${y + 1} L${x - 3} ${y} L${x - 1} ${y - 1} Z" fill="${L.trim ?? '#f5c451'}"/>`;
  if (L.pattern === 'stripes' && dir !== 'right') s += line('M20 54 H44 M19 60 H45', 2.4, L.trim ?? '#ffffff88');
  if (L.pattern === 'dots' && dir !== 'right') for (const [x, y] of [[25, 53], [39, 55], [31, 62]] as const) s += `<circle cx="${x}" cy="${y}" r="1.8" fill="${L.trim ?? '#ffffffaa'}"/>`;
  if (L.trim && long && dir !== 'right') s += line(dir === 'down' ? 'M14 87 Q32 91 50 87' : 'M14 87 Q32 91 50 87', 2.4, L.trim);
  return s;
}

/* ---------- worn things ---------- */
function hatSvg(L: Look, dir: Facing): string {
  const h = L.hat;
  if (!h) return '';
  const c = h.colors, cx = dir === 'right' ? 34 : 32, side = dir === 'right';
  switch (h.style) {
    case 'wizard': {
      const tip = side ? `Q${cx - 2} -4 ${cx - 14} -12` : `Q${cx + 2} -6 ${cx + 12} -14`;
      return cel(`<ellipse cx="${cx}" cy="15" rx="${side ? 22 : 24}" ry="5.5"/>`, c[0], c[1], { w: 2.2, dy: -2 }) +
        cel(`<path d="M${cx - 13} 14 Q${cx - 8} 2 ${cx} -4 ${tip} Q${cx + 4} 2 ${cx + 13} 14 Z"/>`, c[0], c[1], { w: 2.2 }) +
        (h.trim ? `<rect x="${cx - 13}" y="10" width="26" height="3.6" rx="1" fill="${h.trim}"/>` + glint(`<path d="M${cx - 3} 3 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 Z"/>`, h.trim, 1) : '');
    }
    case 'cap':
      return cel(`<path d="M${cx - 17} 22 Q${cx - 16} 6 ${cx} 6 Q${cx + 16} 6 ${cx + 17} 22 Z"/>`, c[0], c[1], { w: 2.2 }) +
        (dir === 'down' ? cel(`<path d="M${cx - 15} 21 Q${cx} 27 ${cx + 15} 21 Q${cx} 24 ${cx - 15} 21 Z"/>`, c[1], c[1], { w: 2 }) : side ? cel(`<path d="M${cx + 10} 18 Q${cx + 22} 18 ${cx + 25} 22 L${cx + 12} 23 Z"/>`, c[1], c[1], { w: 2 }) : line(`M${cx - 12} 20 H${cx + 12}`, 2, c[1])) +
        flat(`<circle cx="${cx}" cy="6.5" r="2.4"/>`, c[1], 1.4);
    case 'hood':
      if (dir === 'up') return cel(`<path d="M13 36 Q10 8 32 6 Q54 8 51 36 Q42 46 32 46 Q22 46 13 36 Z"/>`, c[0], c[1], { w: 2.2, dx: -3 });
      if (side) return cel(`<path d="M17 38 Q12 10 32 7 Q50 8 52 24 Q46 18 38 19 Q30 21 28 34 Q24 30 22 42 Q12 36 6 40 Q14 34 17 38 Z"/>`, c[0], c[1], { w: 2.2 });
      return cel(`<path d="M10 36 Q8 6 32 5 Q56 6 54 36 Q52 24 46 19 Q32 15 18 19 Q12 24 10 36 Z"/>`, c[0], c[1], { w: 2.2 });
    case 'crown': {
      const y = 15;
      return cel(`<path d="M${cx - 15} ${y + 3} L${cx - 15} ${y - 5} L${cx - 9} ${y - 1} L${cx - 4} ${y - 9} L${cx} ${y - 2} L${cx + 4} ${y - 9} L${cx + 9} ${y - 1} L${cx + 15} ${y - 5} L${cx + 15} ${y + 3} Z"/>`, c[0], c[1], { w: 2, dy: -1 }) +
        (dir !== 'up' ? flat(`<circle cx="${side ? cx + 6 : cx}" cy="${y}" r="2.6"/>`, h.trim ?? '#7ff0e6', 1.4) : '');
    }
    case 'flowers': {
      let f = '';
      const pts = dir === 'up' ? [[16, 20], [24, 14], [32, 12], [40, 14], [48, 20]] : side ? [[22, 13], [30, 10], [38, 10], [46, 13]] : [[14, 22], [20, 15], [27, 11], [37, 11], [44, 15], [50, 22]];
      pts.forEach(([x, y], i) => { f += flat(`<circle cx="${x}" cy="${y}" r="3.6"/>`, i % 2 ? c[1] : c[0], 1.3) + `<circle cx="${x}" cy="${y}" r="1.3" fill="#f5c451"/>`; });
      return f;
    }
    case 'bandana':
      return cel(`<path d="M${cx - 17} 20 Q${cx} 12 ${cx + 17} 20 L${cx + 17} 25 Q${cx} 17 ${cx - 17} 25 Z"/>`, c[0], c[1], { w: 2 }) + (dir !== 'down' ? cel(`<path d="M${side ? cx - 16 : cx - 4} 22 L${side ? cx - 26 : cx - 8} 32 L${side ? cx - 18 : cx + 2} 28 Z"/>`, c[0], c[1], { w: 1.8 }) : '');
    case 'beret':
      return cel(`<ellipse cx="${cx + (side ? -3 : 3)}" cy="10" rx="18" ry="7" transform="rotate(${side ? -8 : 8} ${cx} 10)"/>`, c[0], c[1], { w: 2.2 }) + flat(`<circle cx="${cx + 3}" cy="3.5" r="2"/>`, c[1], 1.2);
  }
  return '';
}

function heldSvg(L: Look, dir: Facing, f: Frame): string {
  const h = L.held;
  if (!h) return '';
  const c = h.colors;
  // the hand: right hand when facing down, the near hand when facing right; behind the back when facing up
  const [hx, hy] = dir === 'down' ? [47, 66 - (f === 0 ? 0 : 1)] : dir === 'right' ? [35, 66] : [50, 60];
  const gem = h.gem ?? '#7ff0e6';
  let s = '';
  switch (h.style) {
    case 'staff':
      s += cel(`<rect x="${hx - 2}" y="${hy - 52}" width="4" height="78" rx="2"/>`, c[0], c[1], { w: 1.8, dx: -1, dy: 0 }) +
        cel(`<path d="M${hx} ${hy - 64} L${hx + 6} ${hy - 54} L${hx} ${hy - 44} L${hx - 6} ${hy - 54} Z"/>`, gem, '#2a9d9a', { w: 1.8, dx: -2, dy: -2 }) +
        `<circle cx="${hx}" cy="${hy - 54}" r="9" fill="${gem}" opacity=".18"/>`;
      break;
    case 'wand':
      s += cel(`<rect x="${hx - 1.5}" y="${hy - 26}" width="3" height="28" rx="1.5"/>`, c[0], c[1], { w: 1.6, dx: -1, dy: 0 }) +
        flat(`<path d="M${hx} ${hy - 36} l3 6 l6 1 l-4.5 4 l1.2 6 l-5.7 -3 l-5.7 3 l1.2 -6 l-4.5 -4 l6 -1 Z"/>`, gem, 1.6);
      break;
    case 'sword':
      s += cel(`<path d="M${hx - 3} ${hy - 6} L${hx - 3} ${hy - 40} L${hx} ${hy - 46} L${hx + 3} ${hy - 40} L${hx + 3} ${hy - 6} Z"/>`, c[0], c[1], { w: 1.8, dx: -2, dy: 0 }) +
        cel(`<rect x="${hx - 8}" y="${hy - 7}" width="16" height="4" rx="2"/>`, '#8a5a2e', '#5a3818', { w: 1.6 }) + cel(`<rect x="${hx - 2}" y="${hy - 3}" width="4" height="9" rx="2"/>`, '#5a3818', '#3a2410', { w: 1.4 });
      break;
    case 'slingshot':
      s += cel(`<path d="M${hx - 1.5} ${hy + 4} L${hx - 1.5} ${hy - 10} L${hx - 8} ${hy - 22} L${hx - 5} ${hy - 23} L${hx} ${hy - 14} L${hx + 5} ${hy - 23} L${hx + 8} ${hy - 22} L${hx + 1.5} ${hy - 10} L${hx + 1.5} ${hy + 4} Z"/>`, c[0], c[1], { w: 1.6, dx: -1, dy: 0 }) +
        line(`M${hx - 6} ${hy - 21} Q${hx} ${hy - 15} ${hx + 6} ${hy - 21}`, 1.4, '#e8e4ff');
      break;
    case 'lantern':
      s += line(`M${hx} ${hy} V${hy + 5}`, 1.6) + cel(`<rect x="${hx - 6}" y="${hy + 5}" width="12" height="13" rx="3"/>`, gem, '#e8a94a', { w: 1.8 }) +
        flat(`<rect x="${hx - 7}" y="${hy + 3}" width="14" height="3" rx="1"/>`, c[0], 1.4) + `<circle cx="${hx}" cy="${hy + 11}" r="11" fill="${gem}" opacity=".22"/>`;
      break;
    case 'book':
      s += cel(`<rect x="${hx - 6}" y="${hy - 4}" width="12" height="15" rx="2"/>`, c[0], c[1], { w: 1.8 }) + line(`M${hx - 4} ${hy - 1} V${hy + 9}`, 1.4, '#fff6dd');
      if(h.gem) s += `<path d="m${hx+1} ${hy-1} 2 3 2 2-2 2-2 3-2-3-2-2 2-2Z" fill="${gem}"/>`;
      break;
    case 'net':
      s += cel(`<rect x="${hx - 1.5}" y="${hy - 30}" width="3" height="36" rx="1.5"/>`, c[0], c[1], { w: 1.6, dx: -1, dy: 0 }) +
        `<ellipse cx="${hx}" cy="${hy - 38}" rx="9" ry="8" fill="#ffffff22" stroke="${INK}" stroke-width="1.8"/>` + line(`M${hx - 6} ${hy - 44} L${hx + 6} ${hy - 32} M${hx + 6} ${hy - 44} L${hx - 6} ${hy - 32}`, 1, '#e8e4ffaa');
      break;
    case 'shield':
      s += cel(`<path d="M${hx - 9} ${hy - 10} H${hx + 9} V${hy} Q${hx + 9} ${hy + 10} ${hx} ${hy + 14} Q${hx - 9} ${hy + 10} ${hx - 9} ${hy} Z"/>`, c[0], c[1], { w: 2 }) + flat(`<circle cx="${hx}" cy="${hy}" r="3"/>`, gem, 1.4);
      break;
  }
  // the hand closes over the grip
  if (dir !== 'up' && h.style !== 'shield') s += cel(`<circle cx="${hx}" cy="${hy}" r="4.5"/>`, L.skin[0], L.skin[1], { w: 2 });
  return s;
}

function modLayer(L: Look, dir: Facing): string {
  return (L.mods ?? []).map(m => m[dir] ?? '').join('');
}

function arms(L: Look, dir: Facing, f: Frame): string {
  if (dir === 'right') {
    const sw = f === 1 ? 5 : f === 2 ? -5 : 0;
    return `<g transform="rotate(${-sw * 3} 33 49)">${cel(`<path d="M29 48 Q27 58 30 66 L36 66 Q36 58 37 50 Z"/>`, L.top[0], L.top[1], { w: 2 })}${cel(`<circle cx="33" cy="67" r="4.5"/>`, L.skin[0], L.skin[1], { w: 2 })}</g>`;
  }
  const bob = f === 0 ? 0 : 1;
  return cel(`<path d="M19 48 Q13 56 14 ${64 + bob} L20 ${64 + bob} Q20 56 23 50 Z"/>`, L.top[0], L.top[1], { w: 2 }) +
    cel(`<path d="M45 48 Q51 56 50 ${64 - bob} L44 ${64 - bob} Q44 56 41 50 Z"/>`, L.top[0], L.top[1], { w: 2 }) +
    (dir === 'down' ? cel(`<circle cx="17" cy="${66 + bob}" r="4.5"/>`, L.skin[0], L.skin[1], { w: 2 }) + cel(`<circle cx="47" cy="${66 - bob}" r="4.5"/>`, L.skin[0], L.skin[1], { w: 2 }) : '');
}

function cape(L: Look, dir: Facing, f: Frame): string {
  if (!L.cape) return '';
  const fl = f === 0 ? 0 : f === 1 ? 2 : -2;
  if (dir === 'down') return cel(`<path d="M18 46 Q11 68 13 ${86 + fl} L51 ${86 - fl} Q53 68 46 46 Z"/>`, L.cape[0], L.cape[1], { w: 2.2, dx: 4 });
  if (dir === 'up') return cel(`<path d="M17 45 Q32 41 47 45 Q52 68 51 ${88 + fl} Q32 92 13 ${88 - fl} Q12 68 17 45 Z"/>`, L.cape[0], L.cape[1], { w: 2.2, dx: -4 });
  return cel(`<path d="M24 46 Q12 62 ${10 - fl} 84 L24 82 Q24 64 30 48 Z"/>`, L.cape[0], L.cape[1], { w: 2.2, dx: 3 });
}

function pack(L: Look, dir: Facing): string {
  if (!L.pack) return '';
  if (dir === 'up') return cel(`<rect x="18" y="44" width="28" height="30" rx="6"/>`, '#a8743f', '#73491f') + flat(`<rect x="22" y="54" width="20" height="8" rx="3"/>`, '#c99a5a', 1.8);
  if (dir === 'right') return cel(`<rect x="10" y="44" width="16" height="28" rx="6"/>`, '#a8743f', '#73491f');
  return line('M22 47 L24 64 M42 47 L40 64', 3, '#73491f');
}

function head(L: Look, dir: Facing): string {
  const cx = dir === 'right' ? 34 : 32;
  let s = '';
  // hair behind the head (back layer)
  if (L.hairStyle === 'bun') s += cel(`<circle cx="${dir === 'right' ? 26 : 32}" cy="${dir === 'up' ? 14 : 9}" r="8"/>`, L.hair[0], L.hair[1], { w: 2.2 });
  if (L.hairStyle === 'pigtails') {
    if (dir === 'right') s += cel(`<ellipse cx="18" cy="34" rx="6" ry="9"/>`, L.hair[0], L.hair[1], { w: 2.2 });
    else s += cel(`<ellipse cx="12" cy="34" rx="6" ry="9"/>`, L.hair[0], L.hair[1], { w: 2.2 }) + cel(`<ellipse cx="52" cy="34" rx="6" ry="9"/>`, L.hair[0], L.hair[1], { w: 2.2 });
  }
  s += cel(`<circle cx="${cx}" cy="28" r="17"/>`, L.skin[0], L.skin[1], { dx: -4, dy: -3 });
  if (dir === 'up') {
    // back of the head is all hair
    const back: Record<Look['hairStyle'], string> = {
      spiky: `<path d="M14 34 Q10 14 20 8 L18 1 L27 6 L32 -1 L37 6 L46 1 L44 8 Q54 14 50 34 Q42 44 32 44 Q22 44 14 34 Z"/>`,
      bun: `<path d="M15 34 Q12 12 32 11 Q52 12 49 34 Q42 44 32 44 Q22 44 15 34 Z"/>`,
      pigtails: `<path d="M15 34 Q12 12 32 11 Q52 12 49 34 Q42 44 32 44 Q22 44 15 34 Z"/>`,
      short: `<path d="M15 32 Q12 12 32 11 Q52 12 49 32 Q42 40 32 40 Q22 40 15 32 Z"/>`,
      curly: `<path d="M12 34 Q6 26 12 18 Q12 8 22 8 Q28 2 36 6 Q46 4 50 12 Q58 18 54 28 Q56 38 48 42 Q40 48 32 46 Q22 48 16 42 Q8 40 12 34 Z"/>`,
      long: `<path d="M12 52 Q8 30 14 16 Q22 8 32 9 Q44 8 50 16 Q56 30 52 52 Q42 56 32 55 Q22 56 12 52 Z"/>`,
      elder: `<path d="M15 32 Q16 20 22 16 Q32 13 42 16 Q48 20 49 32 Q42 40 32 40 Q22 40 15 32 Z"/>`,
      hat: `<path d="M15 32 Q12 16 32 14 Q52 16 49 32 Q42 40 32 40 Q22 40 15 32 Z"/>`,
    };
    s += cel(back[L.hairStyle], L.hair[0], L.hair[1], { dx: -3, dy: -3 });
    if (L.hairStyle === 'elder') s += glint(`<ellipse cx="32" cy="20" rx="8" ry="5"/>`, L.skin[0], 1);
  } else if (dir === 'down') {
    const front: Record<Look['hairStyle'], string> = {
      spiky: `<path d="M14 30 Q12 14 22 8 L20 1 L28 6 L32 -1 L36 6 L44 1 L42 8 Q52 14 50 30 Q46 22 40 20 L38 26 L34 19 L30 26 L26 19 L24 26 Q18 22 14 30 Z"/>`,
      bun: `<path d="M15 28 Q14 12 32 11 Q50 12 49 28 Q44 19 34 19 L32 23 L30 19 Q20 19 15 28 Z"/>`,
      pigtails: `<path d="M15 29 Q14 12 32 11 Q50 12 49 29 Q46 20 38 19 L36 24 L32 19 L28 24 L26 19 Q18 20 15 29 Z"/>`,
      short: `<path d="M15 28 Q14 12 32 11 Q50 12 49 28 Q44 19 32 20 Q20 19 15 28 Z"/>`,
      curly: `<path d="M12 32 Q6 24 13 17 Q12 8 22 8 Q28 2 36 6 Q46 4 50 12 Q58 18 52 30 Q50 22 44 21 Q40 25 36 20 Q32 25 28 20 Q24 25 20 21 Q14 22 12 32 Z"/>`,
      long: `<path d="M13 50 Q9 30 15 16 Q22 9 32 10 Q44 9 50 16 Q56 30 52 50 Q50 40 48 30 Q46 21 38 19 L34 24 L30 19 Q20 20 17 30 Q15 40 13 50 Z"/>`,
      elder: `<path d="M14 32 Q14 20 19 16 L22 30 Z M50 32 Q50 20 45 16 L42 30 Z"/>`,
      hat: `<path d="M15 26 Q16 16 32 16 Q48 16 49 26 Q40 22 32 22 Q24 22 15 26 Z"/>`,
    };
    s += cel(front[L.hairStyle], L.hair[0], L.hair[1], { dx: -3, dy: -3 });
    if (L.hairStyle === 'spiky') s += glint(`<path d="M22 12 Q28 8 34 9 Q28 11 24 16 Z"/>`, '#ffb08a', 0.95);
    // face
    if (L.hairStyle === 'elder') {
      s += line('M22 31 Q25 28 28 31 M36 31 Q39 28 42 31', 2.4);
    } else {
      s += flat(`<ellipse cx="25" cy="31" rx="3.4" ry="4.8"/>`, '#2a1f45', 0) + flat(`<ellipse cx="39" cy="31" rx="3.4" ry="4.8"/>`, '#2a1f45', 0);
      s += `<ellipse cx="25.5" cy="32.5" rx="2.1" ry="2.8" fill="${L.eye}"/><ellipse cx="39.5" cy="32.5" rx="2.1" ry="2.8" fill="${L.eye}"/>`;
      s += glint(`<circle cx="24" cy="29.5" r="1.3"/>`) + glint(`<circle cx="38" cy="29.5" r="1.3"/>`);
    }
    s += `<ellipse cx="20" cy="37" rx="3.2" ry="1.8" fill="#ff8f8f" opacity=".45"/><ellipse cx="44" cy="37" rx="3.2" ry="1.8" fill="#ff8f8f" opacity=".45"/>`;
    if (!L.beard) s += line('M29.5 38.5 Q32 40.5 34.5 38.5', 1.8);
    if (L.beard) s += cel(`<path d="M19 35 Q22 52 32 56 Q42 52 45 35 Q38 41 32 41 Q26 41 19 35 Z"/>`, L.hair[0], L.hair[1], { w: 2.2, dx: -2 }) + line('M29 40 Q32 42 35 40', 1.8);
  } else {
    // side, facing right
    const side: Record<Look['hairStyle'], string> = {
      spiky: `<path d="M17 36 Q12 14 24 8 L22 1 L31 6 L36 0 L40 7 L50 4 L46 12 Q52 18 50 24 Q44 20 38 20 L36 26 L32 19 L28 30 Q22 30 20 40 Z"/>`,
      bun: `<path d="M17 34 Q14 12 34 11 Q50 13 50 24 Q42 19 34 20 L28 32 Q22 30 20 38 Z"/>`,
      pigtails: `<path d="M17 34 Q14 12 34 11 Q50 13 50 24 Q42 19 34 20 L28 32 Q22 30 20 38 Z"/>`,
      short: `<path d="M17 32 Q14 12 34 11 Q50 13 50 24 Q42 19 34 20 L28 30 Q22 28 19 34 Z"/>`,
      curly: `<path d="M14 36 Q8 24 16 14 Q20 6 32 7 Q46 6 50 16 Q54 22 48 26 Q42 20 36 22 L30 32 Q24 30 22 40 Q14 42 14 36 Z"/>`,
      long: `<path d="M14 52 Q10 24 22 12 Q34 6 46 12 Q52 18 50 24 Q42 19 34 20 L28 32 Q24 40 26 54 Q18 56 14 52 Z"/>`,
      elder: `<path d="M17 34 Q16 20 24 16 L28 30 Q22 30 20 38 Z"/>`,
      hat: `<path d="M18 30 Q18 18 34 17 Q48 18 50 26 Q40 22 34 23 Q24 24 18 30 Z"/>`,
    };
    s += cel(side[L.hairStyle], L.hair[0], L.hair[1], { dx: -3, dy: -3 });
    if (L.hairStyle === 'elder') s += line('M40 31 Q43 28 46 31', 2.4);
    else {
      s += flat(`<ellipse cx="42" cy="31" rx="3.2" ry="4.8"/>`, '#2a1f45', 0) + `<ellipse cx="43" cy="32.5" rx="2" ry="2.8" fill="${L.eye}"/>` + glint(`<circle cx="41.5" cy="29.5" r="1.2"/>`);
    }
    s += `<ellipse cx="44" cy="37" rx="3" ry="1.7" fill="#ff8f8f" opacity=".45"/>`;
    if (L.beard) s += cel(`<path d="M30 36 Q34 52 44 52 Q50 46 50 36 Q44 41 38 40 Z"/>`, L.hair[0], L.hair[1], { w: 2.2 });
    else s += line('M45 39 Q47 40 48.5 39', 1.6);
  }
  if (L.hairStyle === 'hat') {
    const cxh = dir === 'right' ? 34 : 32;
    s += cel(`<ellipse cx="${cxh}" cy="17" rx="${dir === 'right' ? 21 : 23}" ry="5"/>`, L.top[0], L.top[1], { w: 2.2, dy: -2 });
    s += cel(`<path d="M${cxh - 12} 17 Q${cxh - 11} 3 ${cxh} 3 Q${cxh + 11} 3 ${cxh + 12} 17 Z"/>`, L.top[0], L.top[1], { w: 2.2 });
    s += flat(`<rect x="${cxh - 12}" y="12" width="24" height="4" rx="1"/>`, '#c9a46a', 1.6);
    s += cel(`<path d="M${cxh + 8} 12 Q${cxh + 20} 0 ${cxh + 24} -2 Q${cxh + 18} 8 ${cxh + 10} 14 Z"/>`, '#e24a4a', '#9e2632', { w: 1.8 });
  }
  return s;
}

/** One walker frame as an SVG document (64×96). */
export function walkerSvg(L: Look, dir: Facing, f: Frame, scale = 1): string {
  const bob = f === 0 ? 0 : -1;
  const body = [
    shadowBlob(32, 91, 17),
    dir === 'up' ? heldSvg(L, dir, f) : '',
    dir !== 'up' ? cape(L, dir, f) : '',
    dir === 'up' ? '' : pack(L, dir),
    `<g transform="translate(0 ${bob})">`,
    legs(L, f, dir === 'right'),
    torso(L, dir),
    dir === 'up' ? cape(L, dir, f) + pack(L, dir) : '',
    arms(L, dir, f),
    head(L, dir),
    hatSvg(L, dir),
    dir !== 'up' ? heldSvg(L, dir, f) : '',
    modLayer(L, dir),
    `</g>`,
  ].join('');
  return svg(64 * scale, 96 * scale, body, '-2 -4 68 100');
}

/** Echo the owl, small, for the overworld (48×48). */
export function owlWalkerSvg(f: 0 | 1): string {
  const wing = f === 0 ? 0 : 6;
  const c = ['#c99a62', '#8e6236'] as const;
  return svg(48, 48, [
    cel(`<path d="M6 ${40 - wing} Q-2 ${30 - wing} 8 ${22 - wing} L20 34 Z"/>`, c[0], c[1], { w: 2.4 }),
    cel(`<path d="M74 ${40 - wing} Q82 ${30 - wing} 72 ${22 - wing} L60 34 Z"/>`, c[0], c[1], { w: 2.4 }),
    cel(`<path d="M10 30 L16 6 L28 22 L52 22 L64 6 L70 30 Q76 60 54 74 Q40 80 26 74 Q4 60 10 30 Z"/>`, c[0], c[1], { dx: -4, dy: -3, w: 3 }),
    cel(`<ellipse cx="40" cy="56" rx="17" ry="15"/>`, '#f1dcb4', '#cfb184', { line: false }),
    flat(`<circle cx="28" cy="36" r="11"/>`, '#fff6dd', 2.5), flat(`<circle cx="52" cy="36" r="11"/>`, '#fff6dd', 2.5),
    `<circle cx="29" cy="37" r="6" fill="#f5c451"/><circle cx="53" cy="37" r="6" fill="#f5c451"/>`,
    `<circle cx="29.5" cy="37.5" r="3.6" fill="${INK}"/><circle cx="53.5" cy="37.5" r="3.6" fill="${INK}"/>`,
    glint(`<circle cx="27" cy="34" r="1.8"/>`), glint(`<circle cx="51" cy="34" r="1.8"/>`),
    flat(`<path d="M36 44 L44 44 L40 52 Z"/>`, '#f29a3c', 2),
  ].join(''), '-4 -2 88 84');
}

export const SHARD_HUES: Record<string, { l: string; m: string; d: string }> = {
  teal: { l: '#c8fff6', m: '#57d9c9', d: '#2a8a8a' },
  veil: { l: '#e2d4ff', m: '#9a74e0', d: '#5a3aa0' },
  gold: { l: '#fff4c8', m: '#f5c451', d: '#b07a20' },
  boss: { l: '#e8c8ff', m: '#8a4ac8', d: '#4a1f80' },
  dull: { l: '#c8d0dc', m: '#8a96aa', d: '#5a6478' },
};

/** A Shardling: a living crystal with a face. 64×72 box. */
export function shardlingSvg(hue: keyof typeof SHARD_HUES, scale = 1, angry = false): string {
  const H = SHARD_HUES[hue]!;
  const veil = hue === 'veil';
  return svg(64 * scale, 72 * scale, [
    shadowBlob(32, 68, 16, 0.3),
    cel(`<path d="M32 4 L54 30 L32 62 L10 30 Z"/>`, H.m, H.d, { dx: -7, dy: -3, w: 3 }),
    glint(`<path d="M32 8 L20 28 L28 28 Z"/>`, H.l, 0.95),
    line('M10 30 L54 30', 1.6, '#00000033'),
    veil ? cel(`<path d="M8 32 Q10 6 32 2 Q54 6 56 32 Q50 24 44 30 Q38 22 32 30 Q26 22 20 30 Q14 24 8 32 Z"/>`, '#6a4ab0', '#3e2a70', { w: 2.4 }) : '',
    flat(`<ellipse cx="25" cy="36" rx="4" ry="5.5"/>`, '#1b1530', 0), flat(`<ellipse cx="39" cy="36" rx="4" ry="5.5"/>`, '#1b1530', 0),
    glint(`<circle cx="23.6" cy="34" r="1.6"/>`), glint(`<circle cx="37.6" cy="34" r="1.6"/>`),
    angry ? line('M20 28 L29 31 M44 28 L35 31', 2.2) : '',
    line(angry ? 'M28 46 Q32 43 36 46' : 'M28 44 Q32 47 36 44', 2),
  ].join(''), '0 0 64 72');
}

/** Gloomshard, the boss, overworld size (128×144). */
export function gloomshardSvg(scale = 1): string {
  const H = SHARD_HUES.boss!;
  return svg(128 * scale, 144 * scale, [
    shadowBlob(64, 138, 40, 0.4),
    cel(`<path d="M64 6 L78 26 L98 14 L94 44 L118 66 L84 82 L64 134 L44 82 L10 66 L34 44 L30 14 L50 26 Z"/>`, H.m, H.d, { dx: -10, dy: -5, w: 3.5 }),
    glint(`<path d="M64 12 L52 40 L60 40 Z"/>`, H.l, 0.9),
    glint(`<path d="M34 50 L22 64 L32 64 Z"/>`, H.l, 0.7),
    flat(`<path d="M44 62 L60 68 L46 74 Z"/>`, '#ffd35a', 2.4), flat(`<path d="M84 62 L68 68 L82 74 Z"/>`, '#ffd35a', 2.4),
    line('M50 92 L56 88 L62 94 L68 88 L74 94 L80 90', 2.6),
  ].join(''), '0 0 128 144');
}
