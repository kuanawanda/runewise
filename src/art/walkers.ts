/**
 * Overworld characters: chibi walkers (64×96), drawn front, back and side with
 * three frames each (stand, step A, step B). Left-facing uses the side view flipped.
 */
import { cel, flat, glint, INK, line, shadowBlob, svg } from './cel';

export type Facing = 'down' | 'up' | 'right';
export type Frame = 0 | 1 | 2;

export interface Look {
  skin: [string, string];
  hair: [string, string];
  top: [string, string];
  bottom: [string, string];
  boot: [string, string];
  eye: string;
  hairStyle: 'spiky' | 'bun' | 'pigtails' | 'elder' | 'hat' | 'short';
  outfit: 'tunic' | 'dress' | 'robe' | 'coat';
  cape?: [string, string];
  apron?: boolean;
  pack?: boolean;
  beard?: boolean;
  belt?: [string, string];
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
  return s;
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
    dir !== 'up' ? cape(L, dir, f) : '',
    dir === 'up' ? '' : pack(L, dir),
    `<g transform="translate(0 ${bob})">`,
    legs(L, f, dir === 'right'),
    torso(L, dir),
    dir === 'up' ? cape(L, dir, f) + pack(L, dir) : '',
    arms(L, dir, f),
    head(L, dir),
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
