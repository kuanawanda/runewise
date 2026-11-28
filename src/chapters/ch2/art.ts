/**
 * Chapter 2 art, cel-shaded like src/art/world.ts (ink outlines, one hard
 * shadow tone, light from the upper left): harbor ground and the faces of
 * piers and ship walls, dock props, the people of Brightwater, its foes and
 * the Ledger Kraken, and three battle backdrops. Keys all start with ch2.
 */
import { cel, fill, flat, glint, INK, line, shadowBlob, svg } from '../../art/cel';
import { defineFace } from '../../art/depth';
import { defineBackdrop } from '../../art/battlers';
import { defineSprite } from '../../art/registry';
import { LOOKS } from '../../art/walkers';
import { defineGround, defineProp, type PropArt } from '../../art/world';

/* ---------------- ground ---------------- */
function speck(seed: number, n: number, color: string, r = 1.6): string {
  let s = '', a = seed;
  for (let i = 0; i < n; i++) {
    a = (a * 9301 + 49297) % 233280; const x = (a / 233280) * 60 + 2;
    a = (a * 9301 + 49297) % 233280; const y = (a / 233280) * 60 + 2;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${color}"/>`;
  }
  return s;
}
/** Boards running across the tile, with staggered joints and nails. */
function planks(offs: number[], light: string, dark: string, seam: string, hi: string): string {
  let b = `<rect width="64" height="64" fill="${light}"/>`;
  for (let i = 0; i < 4; i++) {
    const y = i * 16, x = offs[i]!;
    if (i % 2) b += `<rect y="${y}" width="64" height="16" fill="${dark}"/>`;
    b += `<path d="M0 ${y + 2} H64" stroke="${hi}" stroke-width="2" opacity=".6"/><path d="M0 ${y + 15} H64" stroke="${seam}" stroke-width="2.4"/>`;
    b += `<path d="M${x} ${y} V${y + 15}" stroke="${seam}" stroke-width="2.2"/><circle cx="${x - 4}" cy="${y + 8}" r="1.4" fill="${seam}"/><circle cx="${x + 4}" cy="${y + 8}" r="1.4" fill="${seam}"/>`;
    b += `<path d="M${(x + 18) % 64} ${y + 7} h9" stroke="${seam}" stroke-width="1.2" opacity=".45"/>`;
  }
  return b;
}
defineGround('ch2sand', () => `<rect width="64" height="64" fill="#efd8a0"/>${speck(5, 7, '#d6b874', 1.8)}${speck(17, 5, '#fbeccb', 1.5)}`);
defineGround('ch2sand2', () => `<rect width="64" height="64" fill="#ecd49a"/>${speck(41, 6, '#d6b874', 2)}${speck(9, 4, '#fbeccb', 1.6)}<path d="M38 46 q5 -8 10 0 z" fill="#f6c6b4" stroke="#1b153066" stroke-width="1.2"/>`);
defineGround('ch2planks', () => planks([20, 48, 8, 36], '#c48d57', '#b5804c', '#6e4622', '#e3b47c'));
defineGround('ch2planks2', () => planks([44, 12, 30, 54], '#c48d57', '#b5804c', '#6e4622', '#e3b47c'));
defineGround('ch2deep', () => `<rect width="64" height="64" fill="#2b6cb0"/><path d="M8 18 q6 -5 12 0 M36 40 q6 -5 12 0 M14 56 q6 -5 12 0" fill="none" stroke="#8cc4f0" stroke-width="2.6" stroke-linecap="round"/><path d="M44 14 h8 M4 38 h6" stroke="#4f8fd0" stroke-width="3" stroke-linecap="round"/>`);
defineGround('ch2deck', () => planks([24, 52, 10, 40], '#9a6a40', '#8c5f38', '#4a2e18', '#b98552'));
defineGround('ch2deck2', () => planks([46, 16, 34, 6], '#9a6a40', '#8c5f38', '#4a2e18', '#b98552'));
defineGround('ch2bilge', () => planks([24, 52, 10, 40], '#9a6a40', '#8c5f38', '#4a2e18', '#b98552') +
  `<path d="M6 30 Q8 14 30 14 Q56 12 58 32 Q60 52 34 54 Q8 54 6 30 Z" fill="#3d7fb8" opacity=".85"/><path d="M16 28 q6 -4 12 0 M34 40 q6 -4 12 0" stroke="#bfe6ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
defineGround('ch2hull', () => `<rect width="64" height="64" fill="#4e3220"/><path d="M0 16 H64 M0 48 H64" stroke="#3a2416" stroke-width="3"/><path d="M0 32 H64" stroke="#6a4630" stroke-width="10"/><path d="M0 27 H64" stroke="#8a5e3e" stroke-width="2"/>`);

/* ---------------- faces: a pier's edge over water, a sandy bank, a ship's wall ---------------- */
const waterLine = (h: number): string => `<rect y="${h - 6}" width="64" height="6" fill="#2a6fb5"/><path d="M2 ${h - 2.5} q6 -3 12 0 M22 ${h - 2.5} q6 -3 12 0 M42 ${h - 2.5} q6 -3 12 0" stroke="#bfe6ff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
defineFace('ch2pier', (h, water) =>
  `<rect width="64" height="${h}" fill="#1d4a7a"/>` +
  [6, 40].map(x => `<rect x="${x}" y="6" width="14" height="${h - 6}" fill="#6a4528"/><rect x="${x + 8}" y="6" width="6" height="${h - 6}" fill="#4a2f1a"/><path d="M${x} 6 V${h} M${x + 14} 6 V${h}" stroke="${INK}" stroke-width="1.6"/>`).join('') +
  `<path d="M20 12 L40 ${h - 6}" stroke="#4a2f1a" stroke-width="3.4"/>` +
  `<rect width="64" height="7" fill="#a8743f"/><path d="M0 1.5 H64" stroke="#e3b47c" stroke-width="2"/><path d="M0 7 H64" stroke="${INK}" stroke-width="2"/>` +
  (water ? waterLine(h) : ''), [[32, true], [24, true], [8, false]]);
defineFace('ch2bank', (h, water) =>
  `<rect width="64" height="${h}" fill="#dcbf7e"/><rect y="${(h * 0.55).toFixed(1)}" width="64" height="${(h * 0.45).toFixed(1)}" fill="#b8955c"/>` +
  speck(h * 3, 4, '#c9a86a', 1.6) +
  `<path d="M0 0 H64 V4 Q56 7 48 4 Q40 7 32 4 Q24 7 16 4 Q8 7 0 4 Z" fill="#f2dcaa"/>` + (water ? waterLine(h) : `<path d="M0 ${h - 1} H64" stroke="${INK}" stroke-width="2" opacity=".7"/>`),
  [[32, true], [24, true]]);
defineFace('ch2wall', h => {
  let b = `<rect width="64" height="${h}" fill="#4e3220"/>`;
  for (let x = 6; x < 64; x += 12) b += `<path d="M${x} 4 V${h}" stroke="#3a2416" stroke-width="2"/>`;
  b += `<rect x="26" y="4" width="12" height="${h - 4}" fill="#6a4630"/><path d="M26 4 V${h} M38 4 V${h}" stroke="${INK}" stroke-width="1.6"/>`;
  b += `<rect width="64" height="5" fill="#8a5e3e"/><path d="M0 5 H64" stroke="${INK}" stroke-width="2"/><rect y="${h - 8}" width="64" height="8" fill="#1a0f08" opacity=".45"/>`;
  return b;
}, [[48, false]]);

/* ---------------- props ---------------- */
const P = (w: number, h: number, body: string): PropArt => ({ w, h, svg: svg(w, h, body) });
const wood = ['#c48a52', '#94602f'] as const, iron = ['#6f7d8c', '#46505e'] as const;

function crate(y0 = 0): string {
  return cel(`<rect x="9" y="${y0 + 28}" width="46" height="30" rx="2"/>`, wood[0], wood[1], { dx: -8, dy: 0 }) +
    line(`M13 ${y0 + 31} L51 ${y0 + 55} M51 ${y0 + 31} L13 ${y0 + 55}`, 2.6, '#7a4f26') + line(`M9 ${y0 + 43} H55`, 1.6, '#7a4f26') +
    cel(`<path d="M9 ${y0 + 28} L14 ${y0 + 15} H59 L55 ${y0 + 28} Z"/>`, '#e0ae70', '#c48a52', { dx: 0, dy: -4 }) +
    flat(`<rect x="27" y="${y0 + 18}" width="12" height="6" rx="1"/>`, '#3aa0c8', 1.4);
}
defineProp('ch2crate', () => P(64, 64, shadowBlob(32, 58, 24, 0.3) + crate()));
defineProp('ch2crates', () => P(64, 96, shadowBlob(32, 90, 26, 0.3) + crate(32) + `<g transform="translate(4 4) scale(.86)">${crate(0)}</g>`));
defineProp('ch2barrel', () => P(64, 72, shadowBlob(32, 68, 20, 0.3) +
  cel(`<path d="M14 24 Q9 45 14 66 Q32 72 50 66 Q55 45 50 24 Z"/>`, '#b77a42', '#7f4f24', { dx: -7, dy: 0 }) +
  line('M12 36 Q32 41 52 36 M12 56 Q32 61 52 56', 3, '#4a4a5a') +
  cel(`<ellipse cx="32" cy="24" rx="18" ry="6"/>`, '#d9a066', '#b77a42', { w: 2.6, dy: -2, dx: 0 }) + glint(`<path d="M18 30 Q16 44 18 58 L21 58 Q19 44 21 30 Z"/>`, '#f3c58e', 0.8)));
defineProp('ch2net', () => P(64, 96, shadowBlob(32, 92, 26, 0.3) +
  cel(`<rect x="7" y="20" width="8" height="72" rx="2"/>`, wood[0], wood[1], { w: 2.4, dx: -3 }) + cel(`<rect x="49" y="20" width="8" height="72" rx="2"/>`, wood[0], wood[1], { w: 2.4, dx: -3 }) +
  cel(`<rect x="3" y="18" width="58" height="7" rx="2"/>`, '#a8743f', '#73491f', { w: 2.2 }) +
  fill(`<path d="M10 25 H54 Q56 52 46 74 Q32 80 18 74 Q8 52 10 25 Z"/>`, '#7a9a8a', 0.55) +
  `<g stroke="#2e4a40" stroke-width="1.6" fill="none">${[16, 24, 32, 40, 48].map(x => `<path d="M${x} 25 Q${x + (x - 32) * 0.1} 52 ${32 + (x - 32) * 0.55} 76"/>`).join('')}${[36, 48, 60].map(y => `<path d="M${10 + (y - 25) * 0.1} ${y} Q32 ${y + 5} ${54 - (y - 25) * 0.1} ${y}"/>`).join('')}</g>` +
  [18, 32, 46].map((x, i) => flat(`<circle cx="${x}" cy="${74 - (i % 2) * 4}" r="4.5"/>`, '#ff8a3c', 1.8)).join('')));
defineProp('ch2boat', () => P(128, 64, `<ellipse cx="64" cy="52" rx="62" ry="10" fill="#bfe6ff" opacity=".45"/>` +
  cel(`<path d="M6 26 Q12 54 40 56 H92 Q118 52 124 26 Z"/>`, '#c0703a', '#8a4a24', { dx: -6, dy: -4 }) +
  fill(`<path d="M14 27 Q22 42 44 44 H90 Q110 42 116 27 Z"/>`, '#e8b47a') + line('M6 26 H124', 3) + line('M46 28 V43 M82 28 V43', 3.4, '#a8743f') +
  line('M30 30 L4 50', 3.4, '#8a5a2e') + flat(`<ellipse cx="6" cy="49" rx="6" ry="3"/>`, '#a8743f', 1.6)));
defineProp('ch2buoy', () => P(64, 72, `<ellipse cx="32" cy="64" rx="22" ry="5" fill="#bfe6ff" opacity=".55"/>` +
  cel(`<path d="M16 62 L22 26 H42 L48 62 Q32 68 16 62 Z"/>`, '#e8483c', '#a82a22', { dx: -6 }) + fill(`<path d="M19 44 H45 L46 52 H18 Z"/>`, '#ffffff') + line('M18 44 H46 M17 52 H47', 2) +
  cel(`<rect x="26" y="12" width="12" height="14" rx="3"/>`, '#f5c451', '#b8862a', { w: 2.4 }) + line('M32 12 V6', 2.4)));
defineProp('ch2bollard', () => P(64, 64, shadowBlob(32, 58, 16, 0.3) + cel(`<path d="M20 58 V30 Q32 24 44 30 V58 Q32 62 20 58 Z"/>`, '#5a5a6e', '#34344a', { dx: -5 }) +
  cel(`<ellipse cx="32" cy="28" rx="15" ry="6"/>`, '#7a7a90', '#5a5a6e', { w: 2.4, dy: -2, dx: 0 }) + line('M18 44 Q32 52 46 44', 3.4, '#c9a46a')));
defineProp('ch2lamp', () => P(64, 128, shadowBlob(32, 124, 14, 0.3) + `<ellipse cx="32" cy="30" rx="24" ry="22" fill="#ffd77a" opacity=".22"/>` +
  cel(`<rect x="28" y="44" width="8" height="80" rx="2"/>`, '#4a4a5e', '#2a2a3a', { w: 2.4, dx: -3 }) + cel(`<rect x="22" y="116" width="20" height="8" rx="2"/>`, '#4a4a5e', '#2a2a3a', { w: 2.2 }) +
  cel(`<path d="M20 20 H44 L42 44 H22 Z"/>`, '#ffe08a', '#f0b040', { w: 2.6, dx: -4 }) + cel(`<path d="M16 20 L32 8 L48 20 Z"/>`, '#4a4a5e', '#2a2a3a', { w: 2.4 }) + glint(`<path d="M25 24 h5 l-4 8 Z"/>`)));
defineProp('ch2safe', () => P(64, 64, shadowBlob(32, 58, 24, 0.3) + cel(`<rect x="10" y="18" width="44" height="40" rx="4"/>`, iron[0], iron[1], { dx: -7 }) +
  cel(`<circle cx="30" cy="38" r="10"/>`, '#d8dde4', '#a6aebb', { w: 2.4 }) + line('M30 30 V34 M38 38 H34 M30 46 V42 M22 38 H26', 2) + flat(`<circle cx="30" cy="38" r="2.6"/>`, '#f5c451', 1.2) +
  cel(`<rect x="44" y="30" width="5" height="16" rx="2"/>`, '#f5c451', '#b8862a', { w: 1.8 }) + [14, 50].flatMap(x => [22, 54].map(y => `<circle cx="${x}" cy="${y}" r="1.8" fill="${INK}"/>`)).join('')));
defineProp('ch2anchor', () => P(64, 80, shadowBlob(32, 76, 20, 0.3) + `<g stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"><path d="M32 18 V66 M14 50 Q16 70 32 70 Q48 70 50 50 M22 28 H42"/></g>` +
  `<g stroke="#6a7484" stroke-width="5.4" fill="none" stroke-linecap="round"><path d="M32 18 V66 M14 50 Q16 70 32 70 Q48 70 50 50 M22 28 H42"/></g>` + flat(`<circle cx="32" cy="13" r="6"/>`, 'none', 4)));
defineProp('ch2stall', () => P(128, 128, shadowBlob(64, 122, 58, 0.3) +
  cel(`<rect x="10" y="40" width="8" height="82" rx="2"/>`, wood[0], wood[1], { w: 2.4 }) + cel(`<rect x="110" y="40" width="8" height="82" rx="2"/>`, wood[0], wood[1], { w: 2.4 }) +
  cel(`<rect x="6" y="80" width="116" height="42" rx="3"/>`, '#b07a44', '#7a4f26', { dx: -10 }) + line('M6 96 H122', 2, '#7a4f26') +
  [24, 46, 68, 90].map((x, i) => cel(`<path d="M${x} 78 Q${x + 9} 68 ${x + 18} 78 Q${x + 9} 84 ${x} 78 Z"/>`, i % 2 ? '#a8c8d8' : '#c8d8e0', '#7894a8', { w: 1.8 })).join('') +
  `<g>${Array.from({ length: 8 }, (_, i) => `<path d="M${4 + i * 15} 22 H${19 + i * 15} V44 Q${11.5 + i * 15} 52 ${4 + i * 15} 44 Z" fill="${i % 2 ? '#ffffff' : '#2fa0a0'}"/>`).join('')}</g>` +
  line('M4 22 H124 M4 44 Q11.5 52 19 44 Q26.5 52 34 44 Q41.5 52 49 44 Q56.5 52 64 44 Q71.5 52 79 44 Q86.5 52 94 44 Q101.5 52 109 44 Q116.5 52 124 44', 2.6) + line('M4 22 V44 M124 22 V44', 2.6) +
  cel(`<path d="M0 22 L10 6 H118 L128 22 Z"/>`, '#2fa0a0', '#1f7070', { dy: -4, dx: 0 })));

function lighthouse(lit: boolean): PropArt {
  let b = shadowBlob(64, 314, 56, 0.35);
  b += cel(`<path d="M14 316 Q12 290 30 284 H98 Q116 290 114 316 Z"/>`, '#a3a0b0', '#6f6c80', { dx: -8 });
  b += cel(`<path d="M34 290 L46 96 H82 L94 290 Z"/>`, '#f4f0e8', '#c8c0b0', { dx: -10, dy: 0 });
  for (const [y0, y1] of [[130, 160], [200, 230], [262, 290]] as const) { const xl = (y: number): number => 46 - ((y - 96) * 12) / 194; b += fill(`<path d="M${xl(y0)} ${y0} H${128 - xl(y0)} L${128 - xl(y1)} ${y1} H${xl(y1)} Z"/>`, '#d9483c'); }
  b += line('M34 290 L46 96 H82 L94 290', 3) + cel(`<rect x="54" y="246" width="20" height="44" rx="8"/>`, '#8a5a2e', '#5a3818', { w: 2.4 });
  b += cel(`<rect x="38" y="86" width="52" height="12" rx="2"/>`, '#4a4a5e', '#2a2a3a', { w: 2.6 }) + line('M40 86 V72 M52 86 V72 M64 86 V72 M76 86 V72 M88 86 V72 M38 72 H90', 2.2);
  if (lit) b += `<path d="M64 60 L0 26 L0 94 Z" fill="#fff2a8" opacity=".3"/><path d="M64 60 L128 26 L128 94 Z" fill="#fff2a8" opacity=".3"/><circle cx="64" cy="60" r="40" fill="#fff2a8" opacity=".3"/>`;
  b += cel(`<rect x="46" y="44" width="36" height="30" rx="3"/>`, lit ? '#fff4b8' : '#3a4670', lit ? '#f5c451' : '#26304e', { w: 2.8, dx: -6 }) + line('M58 44 V74 M70 44 V74', 2);
  if (lit) b += glint(`<circle cx="64" cy="58" r="8"/>`, '#ffffff', 0.95);
  b += cel(`<path d="M40 46 L64 16 L88 46 Z"/>`, '#d9483c', '#97392a', { w: 2.8 }) + flat(`<circle cx="64" cy="14" r="4"/>`, '#f5c451', 2);
  return { w: 128, h: 320, svg: svg(128, 320, b) };
}
defineProp('ch2lighthouse', () => lighthouse(false));
defineProp('ch2lighthouseLit', () => lighthouse(true));

/** The Counting House and the Customs House: 5×3 buildings in the 3/4 view of world.ts houses. */
function hall(kind: 'counting' | 'customs'): PropArt {
  const counting = kind === 'counting';
  const roof = counting ? ['#3fa39a', '#25706a', '#7fd0c4'] : ['#3a5fa8', '#24407a', '#7a9ae0'];
  const wall = counting ? ['#f1e2c2', '#cdb98e'] : ['#d6d0c4', '#a8a090'];
  let b = shadowBlob(160, 294, 152, 0.32);
  b += cel(`<rect x="22" y="172" width="276" height="120" rx="3"/>`, wall[0]!, wall[1]!, { dx: -16, dy: 0 });
  if (counting) b += cel(`<rect x="22" y="172" width="13" height="98"/>`, '#a8743f', '#73491f', { w: 2.4 }) + cel(`<rect x="285" y="172" width="13" height="98"/>`, '#a8743f', '#73491f', { w: 2.4 }) + line('M22 206 H298', 3.4, '#8a5a2e');
  else for (const x of [96, 202]) b += cel(`<rect x="${x}" y="176" width="22" height="112"/>`, '#ece6da', '#b8b0a0', { w: 2.4, dx: -5 });
  b += cel(`<rect x="16" y="268" width="288" height="26" rx="3"/>`, '#bdb5a5', '#878070', { dx: 0, dy: -7 });
  for (const x of counting ? [52, 222] : [40, 236]) {
    b += cel(`<rect x="${x}" y="218" width="46" height="40" rx="4"/>`, '#ffd77a', '#e8a94a', { w: 3, dx: -8, dy: -6 }) + line(`M${x + 23} 218 V258 M${x} 238 H${x + 46}`, 2.6, '#5a4a3a');
    b += glint(`<path d="M${x + 5} 222 h10 l-8 10 Z"/>`, '#fff6dd');
  }
  b += cel(`<path d="M136 294 V238 Q160 212 184 238 V294 Z"/>`, counting ? '#2f6f6a' : '#2a3f6e', counting ? '#1f4a46' : '#1a2848', { w: 3 }) + flat(`<circle cx="174" cy="268" r="3.4"/>`, '#f5c451', 1.6);
  b += cel(`<rect x="126" y="290" width="68" height="9" rx="2"/>`, '#d6cdbb', '#9c9384', { w: 2.4, dy: -3, dx: 0 });
  // roof
  b += cel(`<path d="M2 178 L318 178 L318 193 L2 193 Z"/>`, roof[1]!, '#14203a', { dy: -5, dx: 0 });
  b += cel(`<path d="M2 180 L30 46 L290 46 L318 180 Z"/>`, roof[0]!, roof[1]!, { dx: 0, dy: -28, w: 3.5 });
  for (let y = 68; y < 178; y += 22) { const inset = ((180 - y) * 28) / 134; b += line(`M${(6 + inset).toFixed(1)} ${y} H${(314 - inset).toFixed(1)}`, 2, '#00000030'); }
  b += cel(`<path d="M30 46 L54 26 L266 26 L290 46 Z"/>`, roof[2]!, roof[0]!, { dx: 0, dy: 8, w: 3 }) + line('M30 46 H290', 4.4);
  // sign board and emblem
  b += cel(`<rect x="88" y="96" width="144" height="40" rx="5"/>`, '#3a2a1e', '#22180e', { w: 3 });
  b += `<text x="160" y="123" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${counting ? 17 : 21}" fill="#f5c451" letter-spacing="1.5">${counting ? 'COUNTING HOUSE' : 'CUSTOMS'}</text>`;
  if (counting) b += cel(`<ellipse cx="160" cy="206" rx="20" ry="12"/>`, '#f5c451', '#b8862a', { w: 2.6 }) + `<text x="160" y="212" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="14" fill="#5a3a10">1,000</text>`;
  else b += cel(`<circle cx="160" cy="206" r="17"/>`, '#d8343c', '#8a1a24', { w: 2.8 }) + `<g stroke="#ffd7a0" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M160 196 V216 M152 200 H168 M151 210 Q160 220 169 210"/></g>`;
  return { w: 320, h: 300, svg: svg(320, 300, b) };
}
defineProp('ch2counting', () => hall('counting'));
defineProp('ch2customs', () => hall('customs'));

defineProp('ch2crane', () => {
  let b = shadowBlob(84, 250, 44, 0.32);
  b += cel(`<rect x="44" y="214" width="80" height="34" rx="3"/>`, '#8f8a7c', '#5f5a4e', { dx: -6 });
  b += cel(`<path d="M58 216 L80 54 H96 L114 216 Z"/>`, '#b07a44', '#7a4f26', { dx: -6, dy: 0 });
  b += line('M66 190 L104 150 M104 190 L68 150 M72 130 L100 96 M100 130 L74 96', 3, '#6a4220');
  b += cel(`<path d="M86 48 L6 30 L6 42 L86 62 Z"/>`, '#c48a52', '#94602f', { w: 2.8 });
  b += line('M12 40 V128', 2.4, '#3a2a1a') + line('M12 128 q-6 8 0 14 q6 4 6 -4', 3, '#4a4a5e');
  b += `<g transform="translate(-14 116) scale(.82)">${crate(0)}</g>` + flat(`<circle cx="88" cy="56" r="8"/>`, '#6f7d8c', 2.4);
  return { w: 128, h: 256, svg: svg(128, 256, b) };
});

defineProp('ch2ship', () => {
  let b = `<ellipse cx="192" cy="282" rx="190" ry="14" fill="#bfe6ff" opacity=".4"/>`;
  for (const x of [150, 262]) b += cel(`<rect x="${x}" y="18" width="10" height="190" rx="3"/>`, '#a8743f', '#73491f', { w: 2.6, dx: -3 });
  for (const [x, y, w] of [[118, 60, 74], [228, 50, 78], [124, 120, 62], [232, 112, 70]] as const) b += cel(`<rect x="${x}" y="${y}" width="${w}" height="14" rx="7"/>`, '#f4ead2', '#cdbf9c', { w: 2.4 });
  b += cel(`<path d="M267 18 L300 26 L267 34 Z"/>`, '#2fa0a0', '#1f7070', { w: 2.2 });
  b += cel(`<path d="M8 186 L4 160 H66 V186 Z"/>`, '#8a5a2e', '#5a3818', { w: 2.6 });
  b += cel(`<rect x="14" y="140" width="46" height="24" rx="3"/>`, '#e9d8b0', '#c4ae80', { w: 2.4 }) + flat(`<rect x="22" y="146" width="10" height="10" rx="2"/>`, '#ffd77a', 1.8) + flat(`<rect x="40" y="146" width="10" height="10" rx="2"/>`, '#ffd77a', 1.8);
  b += cel(`<path d="M4 186 L28 270 Q40 282 76 282 H318 Q350 280 362 262 L382 176 Z"/>`, '#8a5530', '#5a341a', { dx: -10, dy: -6, w: 3.4 });
  b += fill(`<path d="M10 204 L376 198 L372 214 L14 220 Z"/>`, '#f5c451') + line('M10 204 L376 198 M14 220 L372 214', 2.2);
  for (const x of [80, 130, 180, 230, 280]) b += flat(`<circle cx="${x}" cy="238" r="7"/>`, '#2a3f6e', 2.4) + glint(`<circle cx="${x - 2}" cy="236" r="2"/>`, '#bfe6ff');
  b += line('M4 186 H382', 3.4) + line('M10 180 H380', 2.4, '#5a341a');
  for (let x = 20; x < 380; x += 24) b += line(`M${x} 186 V178`, 2, '#5a341a');
  b += `<text x="316" y="258" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="13" fill="#f5c451">GILDED GULL</text>`;
  return { w: 384, h: 288, svg: svg(384, 288, b) };
});

defineProp('ch2oldboat', () => P(128, 80, `<ellipse cx="64" cy="70" rx="62" ry="9" fill="#bfe6ff" opacity=".45"/>` +
  cel(`<path d="M4 36 Q10 70 40 72 H94 Q120 68 124 36 Z"/>`, '#7a9a86', '#4f6a5a', { dx: -6, dy: -4 }) + fill(`<path d="M12 37 Q20 52 42 54 H92 Q110 52 116 37 Z"/>`, '#a8907a') +
  line('M4 36 H124', 3) + line('M28 48 l6 8 M80 44 l-4 10', 2, '#3a4a40') +
  `<text x="66" y="68" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="15" fill="#f4f0e8" stroke="${INK}" stroke-width=".6">LXXIV</text>`));

defineProp('ch2holdlamp', () => P(64, 128, shadowBlob(32, 124, 12, 0.3) + `<ellipse cx="32" cy="56" rx="28" ry="26" fill="#ffd77a" opacity=".25"/>` +
  cel(`<rect x="28" y="24" width="8" height="100" rx="2"/>`, '#7a5230', '#4a301a', { w: 2.4 }) + line('M32 28 H48 V40', 2.6) +
  cel(`<path d="M40 40 H56 L54 64 H42 Z"/>`, '#ffe08a', '#f0b040', { w: 2.4 }) + cel(`<path d="M38 40 L48 32 L58 40 Z"/>`, '#4a4a5e', '#2a2a3a', { w: 2 })));
defineProp('ch2leak', () => P(64, 80, `<path d="M20 4 L30 22 L24 30 L36 44 L30 56" stroke="${INK}" stroke-width="4" fill="none"/>` +
  fill(`<path d="M30 30 Q46 40 50 70 Q40 74 34 70 Q38 52 28 36 Z"/>`, '#8cc8f4', 0.85) + [[44, 74], [36, 76], [52, 72]].map(([x, y]) => flat(`<circle cx="${x}" cy="${y}" r="3"/>`, '#bfe6ff', 1.2)).join('')));
defineProp('ch2breach', () => P(192, 128, cel(`<path d="M18 120 L30 60 L54 70 L66 24 L94 46 L118 14 L134 52 L162 40 L174 96 L186 120 Z"/>`, '#123a66', '#0a2240', { w: 3.4, dx: 0, dy: 6 }) +
  `<path d="M40 100 q14 -8 28 0 M100 90 q14 -8 28 0 M70 60 q10 -6 20 0" stroke="#5aa0e0" stroke-width="3" fill="none" stroke-linecap="round"/>` +
  [[30, 60, 14, 52], [66, 24, 82, 40], [118, 14, 130, 34], [162, 40, 150, 58]].map(([x1, y1, x2, y2]) => line(`M${x1} ${y1} L${x2} ${y2}`, 5, '#8a5e3e')).join('')));
function lumenStand(full: boolean): PropArt {
  return P(64, 112, shadowBlob(32, 108, 24, 0.35) + (full ? `<ellipse cx="32" cy="44" rx="30" ry="40" fill="#8fe0ff" opacity=".25"/>` : '') +
    cel(`<path d="M10 108 L14 84 H50 L54 108 Z"/>`, '#b9b1a1', '#857d6d') + cel(`<rect x="6" y="76" width="52" height="12" rx="3"/>`, '#d8cfbd', '#a79e8c', { w: 2.6 }) +
    (full ? cel(`<path d="M32 10 L48 42 L42 76 H22 L16 42 Z"/>`, '#7fd6ff', '#2f8fc8', { dx: -6, dy: -2 }) + glint(`<path d="M30 18 L22 42 L28 42 Z"/>`, '#effbff') : ''));
}
defineProp('ch2lumenstand', () => lumenStand(true));
defineProp('ch2lumenempty', () => lumenStand(false));

/* ---------------- people ---------------- */
Object.assign(LOOKS, {
  ch2harbor: {
    skin: ['#c88a5e', '#9a6240'], hair: ['#2a1f2a', '#150f15'], top: ['#2f4f8a', '#1f3462'], bottom: ['#2a2f4a', '#1a1e30'], boot: ['#3a2a1a', '#22180e'],
    eye: '#3a2a1a', hairStyle: 'bun', outfit: 'coat', belt: ['#f5c451', '#b8862a'], hat: { style: 'cap', colors: ['#2f4f8a', '#1f3462'], trim: '#f5c451' },
  },
  ch2keeper: {
    skin: ['#f0c39a', '#c9906a'], hair: ['#f1eee6', '#bdb6a8'], top: ['#f2c14e', '#c08a1e'], bottom: ['#3a4a5a', '#24303c'], boot: ['#2a2a2a', '#151515'],
    eye: '#3a2a50', hairStyle: 'elder', beard: true, outfit: 'coat', held: { style: 'lantern', colors: ['#5a5a6a', '#3a3a4a'], gem: '#ffd77a' },
  },
  ch2carp: {
    skin: ['#e2a87e', '#b8805a'], hair: ['#b8562a', '#7f3a1a'], top: ['#4f7a9a', '#35566e'], bottom: ['#6a5a3a', '#4a3e28'], boot: ['#5a3a2a', '#3a2418'],
    eye: '#2a3a2a', hairStyle: 'short', outfit: 'tunic', apron: true, hat: { style: 'bandana', colors: ['#d94a4a', '#922a35'] },
  },
  ch2clerk: {
    skin: ['#f3d0b0', '#cf9f7e'], hair: ['#e8c05a', '#b08a2a'], top: ['#6a8a4a', '#4a6a32'], bottom: ['#4a4a6a', '#30304a'], boot: ['#3a2a1a', '#22180e'],
    eye: '#3a5a8a', hairStyle: 'short', outfit: 'vest', held: { style: 'book', colors: ['#8a3a3a', '#5a2020'] },
  },
  ch2nettie: {
    skin: ['#8a5a3a', '#643e26'], hair: ['#3a2418', '#22140c'], top: ['#2fa0a0', '#1f7070'], bottom: ['#2fa0a0', '#1f7070'], boot: ['#5a3a2a', '#3a2418'],
    eye: '#2a1a10', hairStyle: 'curly', outfit: 'dress', apron: true, held: { style: 'net', colors: ['#a8743f', '#73491f'] },
  },
});

/* ---------------- foes ---------------- */
type Hue = { m: string; d: string };
const legs = (pts: string, color: string, w = 3.4): string => line(pts, w + 2.4) + line(pts, w, color);

function crabSvg(scale = 1, angry = false): string {
  const H: Hue = { m: '#ef6a45', d: '#b3402a' };
  return svg(64 * scale, 72 * scale, [
    shadowBlob(32, 66, 24, 0.3),
    legs('M16 50 L6 56 L4 64 M18 56 L10 62 L10 68 M48 50 L58 56 L60 64 M46 56 L54 62 L54 68', H.d, 2.6),
    legs('M20 42 L12 36 M44 42 L52 36', H.d, 3),
    cel(`<path d="M2 30 Q2 18 12 18 Q20 20 18 30 L12 26 Z"/>`, H.m, H.d, { w: 2.4 }), cel(`<path d="M62 30 Q62 18 52 18 Q44 20 46 30 L52 26 Z"/>`, H.m, H.d, { w: 2.4 }),
    cel(`<ellipse cx="32" cy="48" rx="21" ry="14"/>`, H.m, H.d, { dx: -6, dy: -3 }),
    line('M23 44 V52 M27 44 V52 M31 44 V52 M35 44 V52 M21 52 L39 43', 1.8, '#8a2a1a'),
    line('M26 36 V27 M38 36 V27', 2.4),
    flat(`<circle cx="26" cy="25" r="5"/>`, '#ffffff', 2), flat(`<circle cx="38" cy="25" r="5"/>`, '#ffffff', 2),
    `<circle cx="27" cy="26" r="2.4" fill="${INK}"/><circle cx="39" cy="26" r="2.4" fill="${INK}"/>`,
    angry ? line('M21 19 L29 22 M43 19 L35 22', 2) : '',
    line(angry ? 'M28 56 Q32 53 36 56' : 'M28 55 Q32 58 36 55', 2),
    glint(`<path d="M18 42 Q22 38 28 37 Q22 41 20 45 Z"/>`, '#ffb89a', 0.9),
  ].join(''), '0 0 64 72');
}
function wispSvg(scale = 1, veiled = false, angry = false): string {
  const H = veiled ? { m: '#b3a6d8', d: '#6e5fa0' } : { m: '#eef4fb', d: '#a9bcd4' };
  return svg(64 * scale, 72 * scale, [
    shadowBlob(32, 68, 14, 0.22),
    fill(`<circle cx="10" cy="30" r="7"/>`, '#ffffff', 0.35), fill(`<circle cx="56" cy="22" r="6"/>`, '#ffffff', 0.35),
    cel(`<path d="M14 38 Q10 16 32 12 Q54 16 50 38 Q54 50 46 56 Q42 64 36 58 Q32 66 26 58 Q20 64 16 54 Q10 48 14 38 Z"/>`, H.m, H.d, { dx: -6, dy: -3 }),
    fill(`<ellipse cx="32" cy="42" rx="9" ry="7"/>`, '#ffe9a8', veiled ? 0.25 : 0.6),
    veiled ? cel(`<path d="M12 30 Q32 38 52 30 L52 40 Q32 48 12 40 Z"/>`, '#f4ead2', '#cdbf9c', { w: 2 }) + line('M18 36 h6 M27 38 h8 M38 37 h7', 1.6, '#6a5a3a') : '',
    flat(`<ellipse cx="25" cy="${veiled ? 26 : 30}" rx="3.6" ry="5"/>`, INK, 0), flat(`<ellipse cx="39" cy="${veiled ? 26 : 30}" rx="3.6" ry="5"/>`, INK, 0),
    glint(`<circle cx="24" cy="${veiled ? 24 : 28}" r="1.4"/>`), glint(`<circle cx="38" cy="${veiled ? 24 : 28}" r="1.4"/>`),
    angry ? line(`M20 ${veiled ? 19 : 23} L28 ${veiled ? 22 : 26} M44 ${veiled ? 19 : 23} L36 ${veiled ? 22 : 26}`, 2) : '',
    veiled ? '' : line('M28 39 Q32 42 36 39', 1.8),
    glint(`<path d="M20 20 Q26 15 32 15 Q25 18 22 24 Z"/>`, '#ffffff', 0.9),
  ].join(''), '0 0 64 72');
}
function bruteSvg(scale = 1): string {
  const H = { m: '#5f8a7a', d: '#3a5f52' };
  const barn = (x: number, y: number, r: number): string => cel(`<path d="M${x - r} ${y} L${x - r * 0.5} ${y - r * 1.3} H${x + r * 0.5} L${x + r} ${y} Z"/>`, '#efe6d0', '#bdb094', { w: 1.6, dx: -2, dy: 0 }) + fill(`<ellipse cx="${x}" cy="${y - r * 1.3}" rx="${r * 0.45}" ry="${r * 0.2}"/>`, '#4a4a5a');
  return svg(64 * scale, 72 * scale, [
    shadowBlob(32, 68, 28, 0.35),
    legs('M14 58 L8 68 M24 62 L22 70 M40 62 L42 70 M50 58 L56 68', H.d, 4),
    cel(`<path d="M2 40 Q0 26 10 24 Q18 26 16 38 L10 34 Z"/>`, '#7aa090', H.d, { w: 2.4 }), cel(`<path d="M62 40 Q64 26 54 24 Q46 26 48 38 L54 34 Z"/>`, '#7aa090', H.d, { w: 2.4 }),
    cel(`<path d="M8 60 Q4 24 32 16 Q60 24 56 60 Q32 66 8 60 Z"/>`, H.m, H.d, { dx: -8, dy: -4 }),
    line('M14 40 Q32 32 50 40 M10 52 Q32 46 54 52', 2.2, '#2e4a40'),
    barn(20, 30, 4), barn(32, 24, 5), barn(44, 30, 4), barn(26, 44, 3.4), barn(40, 44, 3.4),
    flat(`<ellipse cx="24" cy="56" rx="3.6" ry="3"/>`, '#ffd35a', 2), flat(`<ellipse cx="40" cy="56" rx="3.6" ry="3"/>`, '#ffd35a', 2),
    line('M18 50 L28 53 M46 50 L36 53', 2.2),
  ].join(''), '0 0 64 72');
}
function ratSvg(scale = 1): string {
  const H = { m: '#a29cb2', d: '#6e6884' };
  return svg(64 * scale, 72 * scale, [
    shadowBlob(32, 66, 22, 0.3),
    line('M50 58 Q64 56 60 42 Q58 34 62 30', 3.6, INK), line('M50 58 Q64 56 60 42 Q58 34 62 30', 2, '#f0a0b0'),
    cel(`<ellipse cx="34" cy="50" rx="18" ry="14"/>`, H.m, H.d, { dx: -6, dy: -3 }),
    cel(`<circle cx="14" cy="24" r="7"/>`, H.m, H.d, { w: 2.2 }), fill(`<circle cx="14" cy="24" r="3.6"/>`, '#f0a0b0'),
    cel(`<circle cx="34" cy="20" r="7"/>`, H.m, H.d, { w: 2.2 }), fill(`<circle cx="34" cy="20" r="3.6"/>`, '#f0a0b0'),
    cel(`<path d="M10 36 Q12 22 26 24 Q36 28 34 40 Q28 48 14 46 L4 40 Z"/>`, H.m, H.d, { dx: -4, dy: -2 }),
    cel(`<path d="M12 26 Q22 18 34 28 L30 31 Q22 24 14 30 Z"/>`, '#d94a4a', '#922a35', { w: 2 }),
    flat(`<circle cx="4" cy="40" r="2.6"/>`, '#f0a0b0', 1.4), flat(`<ellipse cx="19" cy="36" rx="2.6" ry="3.4"/>`, INK, 0), glint(`<circle cx="18.4" cy="35" r="1"/>`),
    line('M6 44 L-2 46 M6 42 L-2 40', 1.2),
    cel(`<path d="M36 52 L40 66 H54 L58 52 Z"/>`, '#8a96aa', '#5a6478', { w: 2 }), line('M36 52 Q47 44 58 52', 2),
    fill(`<ellipse cx="47" cy="54" rx="9" ry="2.4"/>`, '#5aa0e0'),
  ].join(''), '-4 0 68 72');
}
function krakenSvg(scale = 1): string {
  const H = { m: '#8a5ad8', d: '#5a2f9a' };
  const tent = (d: string): string => line(d, 15, INK) + line(d, 10, H.m) + line(d, 3.5, '#b48cf0');
  return svg(128 * scale, 144 * scale, [
    shadowBlob(64, 138, 50, 0.4),
    tent('M40 88 Q20 104 10 126 Q6 136 16 136'), tent('M88 88 Q108 104 118 126 Q122 136 112 136'),
    tent('M50 92 Q40 116 34 138'), tent('M78 92 Q88 116 94 138'), tent('M30 80 Q8 74 6 52 Q6 40 16 42'), tent('M98 80 Q122 70 118 46'),
    cel(`<path d="M64 6 Q102 8 106 50 Q108 78 88 92 H40 Q20 78 22 50 Q26 8 64 6 Z"/>`, H.m, H.d, { dx: -10, dy: -5, w: 3.4 }),
    fill(`<path d="M30 24 Q40 14 54 12 Q42 20 36 32 Z"/>`, '#c8a8ff', 0.9),
    ...[[38, 60], [64, 70], [90, 60]].map(([x, y]) => fill(`<circle cx="${x}" cy="${y}" r="3"/>`, '#c8a8ff', 0.9)),
    flat(`<ellipse cx="48" cy="48" rx="11" ry="12"/>`, '#ffffff', 2.6), flat(`<ellipse cx="80" cy="48" rx="11" ry="12"/>`, '#ffffff', 2.6),
    `<circle cx="50" cy="50" r="6" fill="#f5c451"/><circle cx="78" cy="50" r="6" fill="#f5c451"/><circle cx="50" cy="50" r="3" fill="${INK}"/><circle cx="78" cy="50" r="3" fill="${INK}"/>`,
    line('M36 34 L56 40 M92 34 L72 40', 3.4), line('M54 76 Q64 70 74 76', 2.8),
    cel(`<path d="M104 30 L126 22 L128 46 L106 52 Z"/>`, '#f4ead2', '#cdbf9c', { w: 2.2 }), line('M108 34 l14 -5 M109 40 l14 -5 M110 46 l12 -4', 1.6, '#6a5a3a'),
    line('M4 50 L22 26', 2.6), fill(`<path d="M22 26 L30 14 L26 30 Z"/>`, '#ffffff'),
  ].join(''), '0 0 128 144');
}
function sealerSvg(): string {
  const brass = ['#d8a64a', '#9a6e24'] as const;
  return svg(288, 312, [
    shadowBlob(120, 252, 80),
    cel(`<rect x="80" y="200" width="30" height="52" rx="6"/>`, '#8a6a3a', '#5a4422'), cel(`<rect x="130" y="200" width="30" height="52" rx="6"/>`, '#8a6a3a', '#5a4422'),
    cel(`<path d="M56 100 Q120 82 184 100 L194 208 Q120 226 46 208 Z"/>`, brass[0], brass[1], { dx: -9, dy: -5 }),
    ...([[90, 140], [150, 140], [120, 180]] as const).map(([x, y]) => cel(`<circle cx="${x}" cy="${y}" r="13"/>`, '#c08a3a', '#8a5a1a', { w: 2.4 }) + line(`M${x - 8} ${y} H${x + 8} M${x} ${y - 8} V${y + 8}`, 2, '#5a3a10')),
    cel(`<path d="M30 110 Q14 150 26 186 L50 182 Q44 150 56 118 Z"/>`, brass[0], brass[1]),
    cel(`<path d="M186 118 Q214 140 210 168 L194 172 Q192 150 178 136 Z"/>`, brass[0], brass[1]),
    cel(`<rect x="186" y="164" width="40" height="30" rx="4"/>`, '#7a4a2a', '#4a2a14'), cel(`<rect x="180" y="192" width="52" height="16" rx="3"/>`, '#d8343c', '#8a1a24', { w: 2.4 }),
    cel(`<circle cx="120" cy="58" r="40"/>`, '#d8343c', '#8a1a24', { dx: -6, dy: -4, w: 3.4 }),
    `<path d="M88 50 Q84 30 96 26 M152 50 Q156 30 144 26 M98 92 Q90 84 92 76 M142 92 Q150 84 148 76" stroke="#8a1a24" stroke-width="4" fill="none"/>`,
    flat(`<ellipse cx="104" cy="54" rx="7" ry="8"/>`, '#ffd7a0', 2.4), flat(`<ellipse cx="136" cy="54" rx="7" ry="8"/>`, '#ffd7a0', 2.4),
    `<circle cx="105" cy="56" r="3.4" fill="${INK}"/><circle cx="137" cy="56" r="3.4" fill="${INK}"/>`,
    `<g stroke="#ffd7a0" stroke-width="3" fill="none" stroke-linecap="round"><path d="M120 66 V84 M111 72 H129 M108 80 Q120 92 132 80"/></g>`,
  ].join(''), '0 0 240 260');
}
const inkDrop = (): string => svg(32, 36, cel(`<path d="M16 3 Q28 20 26 26 Q24 34 16 34 Q8 34 6 26 Q4 20 16 3 Z"/>`, '#6a3ab0', '#3a1a70', { w: 2.2 }) + glint(`<circle cx="12" cy="24" r="2.4"/>`), '0 0 32 36');

defineSprite('ch2-crab', () => crabSvg(1), 64, 72); defineSprite('ch2-crabB', () => crabSvg(3.2, true), 205, 230);
defineSprite('ch2-wisp', () => wispSvg(1), 64, 72); defineSprite('ch2-wispB', () => wispSvg(3.2, false, true), 205, 230);
defineSprite('ch2-wispV', () => wispSvg(1, true), 64, 72); defineSprite('ch2-wispVB', () => wispSvg(3.2, true, true), 205, 230);
defineSprite('ch2-brute', () => bruteSvg(1.15), 74, 83); defineSprite('ch2-bruteB', () => bruteSvg(3.8), 243, 274);
defineSprite('ch2-rat', () => ratSvg(1), 64, 72); defineSprite('ch2-ratB', () => ratSvg(3.2), 205, 230);
defineSprite('ch2-kraken', () => krakenSvg(1.4), 179, 202); defineSprite('ch2-krakenB', () => krakenSvg(2.9), 371, 418);
defineSprite('ch2-sealerB', sealerSvg, 288, 312);
defineSprite('ch2-ink', inkDrop, 32, 36);

/* ---------------- battle backdrops (640×360 design units) ---------------- */
const BG = (body: string): string => svg(1280, 720, body, '0 0 640 360');
defineBackdrop('ch2wharf', () => BG(
  `<rect width="640" height="360" fill="#c4e4ef"/><rect width="640" height="70" fill="#e2f2f4"/>` +
  `<rect y="140" width="640" height="76" fill="#4f93cf"/><path d="M0 140 H640" stroke="${INK}" stroke-width="2" opacity=".4"/>` +
  `<g stroke="#bfe6ff" stroke-width="3" fill="none" stroke-linecap="round">${[[40, 160], [150, 178], [270, 156], [400, 172], [520, 160], [590, 190], [90, 200], [330, 196]].map(([x, y]) => `<path d="M${x} ${y} q10 -6 20 0"/>`).join('')}</g>` +
  cel(`<path d="M520 140 L526 70 H546 L552 140 Z"/>`, '#f4f0e8', '#c8c0b0', { dx: -5, w: 2.4 }) + fill(`<path d="M524 100 H548 L550 114 H522 Z"/>`, '#d9483c') + cel(`<path d="M522 70 L536 54 L550 70 Z"/>`, '#d9483c', '#97392a', { w: 2.4 }) +
  cel(`<path d="M490 140 Q500 124 536 124 Q570 124 580 140 Z"/>`, '#8a8698', '#5a5668', { w: 2.4 }) +
  `<path d="M70 132 L84 104 L84 132 Z M80 132 Q100 136 120 132 Z" fill="#5a6a8a" opacity=".6"/>` +
  `<ellipse cx="160" cy="120" rx="200" ry="16" fill="#ffffff" opacity=".5"/><ellipse cx="480" cy="190" rx="220" ry="14" fill="#ffffff" opacity=".35"/>` +
  `<rect y="214" width="640" height="146" fill="#c48d57"/>` +
  [238, 262, 290, 322].map((y, i) => `<path d="M0 ${y} H640" stroke="#6e4622" stroke-width="${2 + i}"/>`).join('') +
  `<g stroke="#6e4622" stroke-width="3">${[[90, 214, 238], [300, 214, 238], [500, 214, 238], [40, 238, 262], [250, 238, 262], [430, 238, 262], [600, 238, 262], [150, 262, 290], [380, 262, 290], [560, 262, 290], [80, 290, 322], [300, 290, 322], [480, 290, 322]].map(([x, a, b]) => `<path d="M${x} ${a} V${b}"/>`).join('')}</g>` +
  `<path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
  cel(`<rect x="10" y="150" width="16" height="74" rx="3"/>`, '#a8743f', '#73491f') + cel(`<rect x="614" y="150" width="16" height="74" rx="3"/>`, '#a8743f', '#73491f') +
  line('M18 160 Q160 182 320 170 Q480 182 622 160', 3.4, '#c9a46a') + `<ellipse cx="320" cy="300" rx="290" ry="34" fill="#07061a" opacity=".12"/>`));
defineBackdrop('ch2hold', () => BG(
  `<rect width="640" height="360" fill="#3a2416"/>` +
  Array.from({ length: 22 }, (_, i) => `<path d="M${i * 30 + 6} 0 V214" stroke="#2a1a0e" stroke-width="3"/>`).join('') +
  [80, 240, 400, 560].map(x => cel(`<path d="M${x - 14} 214 Q${x - 22} 100 ${x} 0 H${x + 20} Q${x + 2} 100 ${x + 14} 214 Z"/>`, '#5e3d27', '#3a2416', { w: 2.4, dx: -4 })).join('') +
  [160, 480].map(x => `<path d="M${x} 0 V40" stroke="${INK}" stroke-width="2.4"/><path d="M${x} 60 L${x - 110} 214 H${x + 110} Z" fill="#ffd77a" opacity=".12"/>` + cel(`<path d="M${x - 12} 40 H${x + 12} L${x + 10} 66 H${x - 10} Z"/>`, '#ffe08a', '#f0b040', { w: 2.4 })).join('') +
  `<rect y="214" width="640" height="146" fill="#8c5f38"/>` + [236, 262, 294, 332].map(y => `<path d="M0 ${y} H640" stroke="#4a2e18" stroke-width="3"/>`).join('') +
  `<path d="M0 214 H640" stroke="${INK}" stroke-width="3"/><ellipse cx="420" cy="300" rx="120" ry="18" fill="#3d7fb8" opacity=".6"/>` +
  cel(`<path d="M18 214 Q12 180 22 150 H70 Q80 180 74 214 Z"/>`, '#a06a38', '#6a4220') + cel(`<rect x="560" y="160" width="70" height="56" rx="3"/>`, '#b07a44', '#7a4f26')));
defineBackdrop('ch2customs', () => BG(
  `<rect width="640" height="360" fill="#ead9b6"/><rect y="140" width="640" height="74" fill="#a8743f"/><path d="M0 140 H640" stroke="#73491f" stroke-width="4"/>` +
  [40, 200, 360, 520].map(x => `<rect x="${x}" y="150" width="80" height="54" rx="3" fill="#b98552" stroke="#73491f" stroke-width="2.4"/>`).join('') +
  ([[90, 30], [470, 30]] as const).map(([x, y]) => `<rect x="${x}" y="${y}" width="80" height="90" rx="4" fill="#bfe3f0" stroke="${INK}" stroke-width="3"/><path d="M${x + 40} ${y} V${y + 90} M${x} ${y + 45} H${x + 80}" stroke="${INK}" stroke-width="2.4"/><path d="M${x} ${y + 90} L${x - 40} 214 H${x + 60} L${x + 80} ${y + 90} Z" fill="#fff6d8" opacity=".25"/>`).join('') +
  cel(`<circle cx="320" cy="78" r="46"/>`, '#d8343c', '#8a1a24', { w: 3.4, dx: -6, dy: -4 }) + `<g stroke="#ffd7a0" stroke-width="5" fill="none" stroke-linecap="round"><path d="M320 52 V100 M302 62 H338 M298 86 Q320 110 342 86"/></g>` +
  `<rect y="214" width="640" height="146" fill="#cfc6b4"/>` + Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, c) => (r + c) % 2 ? `<rect x="${c * 64 - (r % 2) * 32}" y="${214 + r * 25}" width="64" height="25" fill="#b9b0a0"/>` : '').join('')).join('') +
  `<path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` + cel(`<rect x="20" y="170" width="110" height="60" rx="3"/>`, '#8a5a2e', '#5a3818') + cel(`<rect x="510" y="170" width="110" height="60" rx="3"/>`, '#8a5a2e', '#5a3818')));
