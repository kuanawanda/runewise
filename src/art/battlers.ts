/** Battle-size art: the hero, Echo, the Shrine Warden and battle backdrops (640×360 design units). */
import { cel, fill, flat, glint, INK, line, shadowBlob, svg } from './cel';
import type { Appearance } from '../hero/appearance';

/** The hero in battle stance, facing right, dressed as their appearance says. Box 200×260, feet at y≈248. */
export function heroBattle(a?: Appearance | [string, string]): string {
  const app: Appearance | undefined = Array.isArray(a) ? undefined : a;
  const capeC: [string, string] | null = Array.isArray(a) ? a : app ? app.cape?.colors ?? null : ['#d94a4a', '#922a35'];
  const skin = app?.base.skin ?? ['#f8cfa6', '#d99a78'], hair = app?.base.hair ?? ['#e8643c', '#a93d25'], eye = app?.base.eye ?? '#36b7a8';
  const body = app?.body, style = body?.style ?? 'tunic';
  const tunic = body?.colors ?? ['#2fa595', '#1b6b63'];
  const pants = body?.bottom ?? ['#3a3f7a', '#232552'], boot = ['#7a4a2a', '#4a2a18'], gold = ['#f5c451', '#b8862a'];
  const long = style === 'robe' || style === 'dress';
  let g = shadowBlob(102, 248, 58);
  if (capeC) g += cel(`<path d="M76 122 Q38 168 40 236 Q70 244 98 228 Q90 176 104 126 Z"/>`, capeC[0], capeC[1], { dx: 6, dy: -3 });
  g += cel(`<rect x="80" y="196" width="19" height="42" rx="8"/>`, pants[0]!, pants[1]!) + cel(`<rect x="103" y="196" width="19" height="42" rx="8"/>`, pants[0]!, pants[1]!);
  g += cel(`<path d="M74 230 H101 V244 Q101 249 96 249 H72 Q68 249 68 244 Q68 236 74 230 Z"/>`, boot[0]!, boot[1]!) + cel(`<path d="M102 230 H128 Q134 236 134 244 Q134 249 129 249 H106 Q102 249 102 244 Z"/>`, boot[0]!, boot[1]!);
  g += cel(`<path d="M60 136 Q54 160 60 182 L74 180 Q70 160 76 140 Z"/>`, tunic[0]!, tunic[1]!) + cel(`<circle cx="66" cy="186" r="8"/>`, skin[0]!, skin[1]!);
  g += cel(long ? `<path d="M72 128 Q101 116 130 128 L146 234 Q101 246 56 234 Z"/>` : `<path d="M72 128 Q101 116 130 128 L138 204 Q101 216 64 204 Z"/>`, tunic[0]!, tunic[1]!, { dx: -8 });
  if (style === 'tunic') g += `<path d="M101 128 L101 204" stroke="#16514b" stroke-width="2.5"/>`;
  if (style === 'vest') g += cel(`<path d="M74 132 L94 128 L96 206 Q80 206 66 202 Z"/>`, tunic[1]!, tunic[1]!, { w: 2.4 }) + cel(`<path d="M128 132 L108 128 L106 206 Q122 206 136 202 Z"/>`, tunic[1]!, tunic[1]!, { w: 2.4 });
  if (style === 'coat') g += line('M101 128 V210 M88 128 L101 150 L114 128', 3, body?.trim ?? '#f1e2c0');
  if (body?.pattern === 'stars') for (const [x, y] of [[84, 152], [118, 160], [96, 184], [124, 206], [80, 214], [106, 226]] as const) if (long || y < 200) g += `<path d="M${x} ${y - 6} L${x + 2} ${y - 2} L${x + 6} ${y} L${x + 2} ${y + 2} L${x} ${y + 6} L${x - 2} ${y + 2} L${x - 6} ${y} L${x - 2} ${y - 2} Z" fill="${body.trim ?? '#f5c451'}"/>`;
  if (long && body?.trim) g += line('M58 232 Q101 244 144 232', 4, body.trim);
  if (!long) g += cel(`<rect x="66" y="180" width="70" height="11" rx="4"/>`, gold[0]!, gold[1]!, { dy: -2 }) + flat(`<rect x="94" y="178" width="14" height="15" rx="3"/>`, '#fff1c4', 2);
  if (capeC) g += cel(`<path d="M80 122 Q101 134 124 122 L124 136 Q101 148 80 136 Z"/>`, capeC[0], capeC[1]);
  g += battleHeld(app?.hand, skin);
  g += cel(`<path d="M122 134 Q144 140 150 160 L138 168 Q132 154 118 150 Z"/>`, tunic[0]!, tunic[1]!) + cel(`<circle cx="146" cy="160" r="9"/>`, skin[0]!, skin[1]!);
  g += cel(`<path d="M146 66 Q150 92 140 112 Q124 130 100 128 Q72 126 62 104 Q54 84 60 66 Z"/>`, skin[0]!, skin[1]!, { dx: -7, dy: -3 });
  g += battleHair(app?.base.hairStyle ?? 'spiky', hair);
  g += flat(`<ellipse cx="104" cy="96" rx="7" ry="10"/>`, '#2a1f45', 0) + flat(`<ellipse cx="130" cy="96" rx="6.5" ry="10"/>`, '#2a1f45', 0);
  g += `<ellipse cx="105" cy="99" rx="4.5" ry="6" fill="${eye}"/><ellipse cx="131" cy="99" rx="4.2" ry="6" fill="${eye}"/>`;
  g += glint(`<circle cx="102" cy="92" r="2.6"/>`) + glint(`<circle cx="128" cy="92" r="2.4"/>`);
  g += line('M96 82 Q104 78 112 82', 3) + line('M124 82 Q131 78 137 82', 3) + line('M116 114 Q120 117 125 114', 2.5);
  g += `<ellipse cx="96" cy="110" rx="6" ry="3" fill="#ff8f8f" opacity=".45"/><ellipse cx="138" cy="110" rx="4" ry="2.5" fill="#ff8f8f" opacity=".45"/>`;
  g += battleHat(app?.head);
  for (const m of [app?.head?.svg, app?.body.svg, app?.cape?.svg, app?.hand?.svg]) if (m?.battle) g += m.battle;
  return `<g>${g}</g>`;
}

function battleHair(style: string, hair: readonly string[]): string {
  const h0 = hair[0]!, h1 = hair[1]!;
  if (style === 'long') return cel(`<path d="M52 150 Q40 90 58 46 Q80 22 106 26 Q140 24 150 52 Q160 80 150 100 Q140 80 126 74 L120 86 L110 70 L100 86 L94 70 Q74 78 70 112 Q66 140 74 158 Q60 160 52 150 Z"/>`, h0, h1, { dx: -6, dy: -5 });
  if (style === 'curly') return cel(`<path d="M50 96 Q38 80 50 64 Q46 40 70 34 Q80 18 100 24 Q118 14 134 28 Q156 32 154 58 Q164 74 152 96 Q146 80 134 74 Q128 84 118 74 Q110 84 102 74 Q92 84 86 74 Q70 80 64 104 Q52 104 50 96 Z"/>`, h0, h1, { dx: -6, dy: -5 });
  if (style === 'bun' || style === 'pigtails' || style === 'short')
    return (style === 'bun' ? cel(`<circle cx="76" cy="30" r="18"/>`, h0, h1, { w: 3 }) : style === 'pigtails' ? cel(`<ellipse cx="56" cy="112" rx="14" ry="22"/>`, h0, h1, { w: 3 }) : '') +
      cel(`<path d="M56 98 Q46 56 74 38 Q100 26 128 36 Q154 48 150 92 Q144 78 130 72 Q112 66 96 72 Q84 76 76 84 Q66 92 64 104 Z"/>`, h0, h1, { dx: -6, dy: -5 });
  return cel(`<path d="M56 98 Q44 62 64 38 L60 18 L82 30 L90 8 L106 26 L126 10 L128 34 L150 28 L144 50 Q158 70 150 100 Q144 80 132 70 L128 86 L118 68 L106 86 L100 66 L86 84 L84 68 Q70 76 64 104 Z"/>`, h0, h1, { dx: -6, dy: -5 }) +
    glint(`<path d="M76 40 Q90 30 104 32 Q92 36 82 46 Z"/>`, '#ffb08a', 0.95);
}

function battleHat(h: Appearance['head']): string {
  if (!h) return '';
  const [c0, c1] = h.colors;
  switch (h.style) {
    case 'wizard': return cel(`<ellipse cx="104" cy="44" rx="58" ry="13"/>`, c0, c1, { dy: -4 }) + cel(`<path d="M70 42 Q80 10 100 -12 Q118 -28 142 -30 Q124 -12 124 10 Q126 28 138 42 Z"/>`, c0, c1) +
      (h.trim ? `<path d="M72 36 Q104 28 136 36 L138 42 Q104 34 70 42 Z" fill="${h.trim}"/>` + glint(`<path d="M110 4 l3 7 l7 2 l-7 2 l-3 7 l-3 -7 l-7 -2 l7 -2 Z"/>`, h.trim, 1) : '');
    case 'cap': return cel(`<path d="M60 60 Q60 22 104 20 Q148 22 150 60 Z"/>`, c0, c1) + cel(`<path d="M130 54 Q168 50 180 62 L140 66 Z"/>`, c1, c1, { w: 2.6 }) + flat(`<circle cx="104" cy="20" r="6"/>`, c1, 2);
    case 'hood': return cel(`<path d="M48 120 Q36 30 104 22 Q160 24 158 76 Q144 54 120 52 Q86 52 72 80 Q64 104 70 130 Q58 130 48 120 Z"/>`, c0, c1, { dx: -6, dy: -4 });
    case 'crown': return cel(`<path d="M70 48 L70 22 L86 36 L98 12 L110 34 L124 12 L134 36 L148 22 L148 48 Z"/>`, c0, c1, { dy: -3 }) + flat(`<circle cx="110" cy="40" r="5"/>`, h.trim ?? '#7ff0e6', 2);
    case 'flowers': { let s = ''; for (const [x, y, i] of [[64, 52, 0], [78, 34, 1], [96, 26, 0], [116, 26, 1], [134, 34, 0], [148, 50, 1]] as const) s += flat(`<circle cx="${x}" cy="${y}" r="8"/>`, i ? c1 : c0, 2) + `<circle cx="${x}" cy="${y}" r="3" fill="#f5c451"/>`; return s; }
    case 'bandana': return cel(`<path d="M58 64 Q104 40 150 64 L150 76 Q104 54 58 76 Z"/>`, c0, c1) + cel(`<path d="M60 70 L36 94 L56 88 Z"/>`, c0, c1);
    case 'beret': return cel(`<ellipse cx="108" cy="34" rx="50" ry="18" transform="rotate(8 108 34)"/>`, c0, c1) + flat(`<circle cx="110" cy="16" r="5"/>`, c1, 2);
  }
  return '';
}

function battleHeld(h: Appearance['hand'] | undefined, skin: readonly string[]): string {
  const style = h?.style ?? 'staff', [c0, c1] = h?.colors ?? ['#9a6a3c', '#62401f'], gem = h?.gem ?? '#7ff0e6';
  void skin;
  switch (style) {
    case 'staff': return cel(`<path d="M150 80 L158 82 L142 246 L134 245 Z"/>`, c0, c1, { dx: -2, dy: 0 }) + cel(`<path d="M154 46 L168 70 L154 94 L140 70 Z"/>`, gem, '#2a9d9a', { dx: -4, dy: -3 }) +
      glint(`<path d="M148 66 L154 54 L156 60 Z"/>`) + `<circle cx="154" cy="70" r="22" fill="${gem}" opacity=".18"/>`;
    case 'wand': return cel(`<path d="M144 164 L166 96 L171 98 L150 166 Z"/>`, c0, c1, { dx: -2, dy: 0 }) + flat(`<path d="M170 72 l6 12 l13 2 l-10 9 l3 13 l-12 -7 l-12 7 l3 -13 l-10 -9 l13 -2 Z"/>`, gem, 2.4) + `<circle cx="170" cy="92" r="20" fill="${gem}" opacity=".2"/>`;
    case 'sword': return cel(`<path d="M146 150 L176 56 L184 50 L184 62 L154 154 Z"/>`, c0, c1, { dx: -3, dy: 0 }) + cel(`<path d="M132 146 L168 158 L166 166 L130 154 Z"/>`, '#8a5a2e', '#5a3818', { w: 2.4 });
    case 'slingshot': return cel(`<path d="M144 172 L148 132 L134 104 L142 100 L152 122 L166 104 L172 110 L156 134 L152 174 Z"/>`, c0, c1, { w: 2.6 }) + line('M138 104 Q152 124 168 108', 2.4, '#e8e4ff');
    case 'lantern': return line('M146 166 V180', 2.6) + cel(`<rect x="132" y="180" width="28" height="30" rx="6"/>`, gem, '#e8a94a', { w: 2.6 }) + flat(`<rect x="130" y="176" width="32" height="7" rx="2"/>`, c0, 2.2) + `<circle cx="146" cy="196" r="30" fill="${gem}" opacity=".22"/>`;
    case 'book': return cel(`<rect x="129" y="141" width="37" height="46" rx="4"/>`, c0, c1, { w: 2.6 }) + line('M135 146 V182', 2.4, '#fff6dd') + (h?.gem ? `<rect x="139" y="147" width="21" height="32" rx="2" fill="none" stroke="${gem}" stroke-width="2"/><path d="m150 151 3 8 6 4-6 4-3 8-3-8-6-4 6-4Z" fill="${gem}"/><circle cx="150" cy="163" r="23" fill="${gem}" opacity=".12"/>` : '');
    case 'net': return cel(`<path d="M146 166 L160 70 L165 71 L151 167 Z"/>`, c0, c1, { w: 2.4 }) + `<ellipse cx="162" cy="58" rx="22" ry="18" fill="#ffffff22" stroke="${INK}" stroke-width="2.6"/>`;
    case 'shield': return cel(`<path d="M126 132 H168 V160 Q168 186 147 196 Q126 186 126 160 Z"/>`, c0, c1, { w: 3 }) + flat(`<circle cx="147" cy="160" r="7"/>`, gem, 2);
  }
  return '';
}

/** Echo, the owl companion. Box 80×80. */
export function owlBattle(): string {
  const f = ['#c99a62', '#8e6236'];
  return `<g>` +
    cel(`<path d="M10 30 L16 6 L28 22 L52 22 L64 6 L70 30 Q76 60 54 74 Q40 80 26 74 Q4 60 10 30 Z"/>`, f[0]!, f[1]!, { dx: -4, dy: -3 }) +
    cel(`<ellipse cx="40" cy="56" rx="17" ry="15"/>`, '#f1dcb4', '#cfb184', { line: false }) +
    `<path d="M32 52 l4 4 l4 -4 M40 60 l4 4 l4 -4 M30 62 l4 4 l4 -4" stroke="#b08a5a" stroke-width="2" fill="none"/>` +
    flat(`<circle cx="28" cy="36" r="11"/>`, '#fff6dd', 2.5) + flat(`<circle cx="52" cy="36" r="11"/>`, '#fff6dd', 2.5) +
    `<circle cx="29" cy="37" r="6" fill="#f5c451"/><circle cx="53" cy="37" r="6" fill="#f5c451"/>` +
    `<circle cx="29.5" cy="37.5" r="3.6" fill="${INK}"/><circle cx="53.5" cy="37.5" r="3.6" fill="${INK}"/>` +
    glint(`<circle cx="27" cy="34" r="1.8"/>`) + glint(`<circle cx="51" cy="34" r="1.8"/>`) +
    flat(`<path d="M36 44 L44 44 L40 52 Z"/>`, '#f29a3c', 2) +
    `</g>`;
}

/** The Shrine Warden: a stone guardian with a rune mask. Box 240×260. */
export function wardenBattle(): string {
  const stone = ['#a3a0b8', '#6f6c88'], dark = ['#6f6c88', '#4a4762'];
  return `<g>` +
    shadowBlob(120, 252, 80) +
    cel(`<rect x="78" y="196" width="34" height="54" rx="6"/>`, dark[0]!, dark[1]!) + cel(`<rect x="128" y="196" width="34" height="54" rx="6"/>`, dark[0]!, dark[1]!) +
    cel(`<path d="M30 110 Q20 150 30 190 L56 188 Q52 150 60 116 Z"/>`, stone[0]!, stone[1]!) +
    cel(`<path d="M60 96 Q120 78 180 96 L192 204 Q120 222 48 204 Z"/>`, stone[0]!, stone[1]!, { dx: -9, dy: -5 }) +
    `<g stroke="#79e4ff" stroke-width="4" fill="none" stroke-linecap="round"><path d="M120 120 V176 M100 136 L120 152 L140 136 M104 184 H136"/></g>` +
    fill(`<path d="M64 100 Q84 88 104 92 Q92 102 70 112 Z"/>`, '#7fb85a', 0.9) + fill(`<path d="M150 92 Q170 94 178 104 Q162 104 152 100 Z"/>`, '#7fb85a', 0.9) +
    // staff + arm
    cel(`<path d="M200 40 L208 42 L196 250 L188 249 Z"/>`, '#7a6a5a', '#4f4234', { dx: -2, dy: 0 }) +
    cel(`<circle cx="204" cy="36" r="14"/>`, '#79e4ff', '#2f9fbf', { dx: -3, dy: -3 }) + `<circle cx="204" cy="36" r="24" fill="#79e4ff" opacity=".2"/>` +
    cel(`<path d="M176 116 Q198 130 200 156 L186 162 Q182 142 170 132 Z"/>`, stone[0]!, stone[1]!) +
    cel(`<circle cx="196" cy="160" r="12"/>`, dark[0]!, dark[1]!) +
    // head + rune mask
    cel(`<path d="M88 92 Q84 36 120 30 Q156 36 152 92 Z"/>`, stone[0]!, stone[1]!, { dx: -6, dy: -4 }) +
    cel(`<path d="M98 54 H142 L136 84 Q120 92 104 84 Z"/>`, '#e8e4ff', '#b9b4de', { w: 2.6 }) +
    `<path d="M106 64 L116 68 M134 64 L124 68" stroke="#2f9fbf" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M106 64 L116 68 M134 64 L124 68" stroke="#79e4ff" stroke-width="2" stroke-linecap="round"/>` +
    line('M112 78 H128', 2.4) +
    `</g>`;
}

/* ---------------- backdrops (640×360) ---------------- */
function treeLine(y: number, color: string, seed: number, r = 34): string {
  let s = '', x = -20, k = seed;
  while (x < 680) { k = (k * 9301 + 49297) % 233280; const rr = r * (0.7 + (k / 233280) * 0.6); s += `<circle cx="${x}" cy="${y}" r="${rr.toFixed(0)}" fill="${color}"/>`; x += rr * 1.1; }
  return s + `<rect x="0" y="${y}" width="640" height="${360 - y}" fill="${color}"/>`;
}

export function bgForest(): string {
  return `<rect width="640" height="360" fill="#a7dccd"/><rect width="640" height="70" fill="#c6ead0"/>` +
    `<circle cx="520" cy="70" r="30" fill="#fff6d8"/>` +
    treeLine(150, '#6aa58a', 3, 40) + treeLine(190, '#4f8a6a', 17, 36) +
    `<rect y="214" width="640" height="146" fill="#72c45e"/>` +
    `<path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="300" rx="300" ry="40" fill="#e3bd80"/><ellipse cx="320" cy="300" rx="300" ry="40" fill="none" stroke="#c99a5a" stroke-width="3"/>` +
    `<g stroke="#4f9a48" stroke-width="2.4" fill="none">${[[60, 240], [200, 250], [470, 236], [580, 260], [120, 340], [540, 340]].map(([x, y]) => `<path d="M${x! - 6} ${y! + 4} L${x! - 2} ${y! - 6} L${x} ${y! + 3} L${x! + 3} ${y! - 7} L${x! + 6} ${y! + 4}"/>`).join('')}</g>` +
    cel(`<circle cx="22" cy="330" r="40"/>`, '#4fae4f', '#2f7a3a') + cel(`<circle cx="620" cy="336" r="44"/>`, '#4fae4f', '#2f7a3a');
}

export function bgShrine(): string {
  return `<rect width="640" height="360" fill="#c3b6e8"/><rect width="640" height="90" fill="#d8cff2"/>` +
    treeLine(170, '#7a8ab0', 9, 38) +
    `<rect y="200" width="640" height="160" fill="#d8cfbd"/>` +
    `<path d="M0 200 H640 M0 240 H640 M0 290 H640" stroke="#a79e8c" stroke-width="2.5"/>` +
    `<path d="M80 200 L40 360 M240 200 L220 360 M400 200 L420 360 M560 200 L600 360" stroke="#a79e8c" stroke-width="2.5"/>` +
    cel(`<path d="M290 200 L296 60 L320 34 L344 60 L350 200 Z"/>`, '#8f8ca8', '#5f5c78', { dx: -8 }) +
    `<g stroke="#79e4ff" stroke-width="4" fill="none" stroke-linecap="round"><path d="M320 80 V108 M306 94 H334 M310 130 L320 146 L330 130"/></g>` +
    `<ellipse cx="320" cy="120" rx="50" ry="90" fill="#79e4ff" opacity=".12"/>` +
    cel(`<rect x="30" y="80" width="40" height="140" rx="4"/>`, '#b9b1a1', '#857d6d') + cel(`<rect x="570" y="80" width="40" height="140" rx="4"/>`, '#b9b1a1', '#857d6d');
}

export function bgCave(): string {
  let crystals = '';
  for (const [x, y, h, c] of [[40, 240, 90, 0], [120, 214, 60, 1], [520, 230, 80, 0], [600, 210, 110, 1], [300, 196, 40, 1]] as const) {
    const col = c ? ['#b48cf0', '#6a3fb0'] : ['#57d9c9', '#2a8a8a'];
    crystals += cel(`<path d="M${x - 14} ${y} L${x - 6} ${y - h} L${x + 4} ${y - h - 10} L${x + 14} ${y} Z"/>`, col[0]!, col[1]!, { w: 2.6 }) + `<ellipse cx="${x}" cy="${y - h / 2}" rx="${h * 0.5}" ry="${h * 0.7}" fill="${col[0]}" opacity=".14"/>`;
  }
  return `<rect width="640" height="360" fill="#241d3a"/>` +
    `<path d="M0 0 H640 V60 Q560 110 470 70 Q380 120 300 80 Q200 120 120 70 Q60 100 0 70 Z" fill="#2f2750" stroke="${INK}" stroke-width="3"/>` +
    `<rect y="214" width="640" height="146" fill="#4a4068"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="300" rx="280" ry="38" fill="#5a4f7c"/>` + crystals;
}

export function bgVillage(): string {
  return `<rect width="640" height="360" fill="#ffd9a8"/><rect width="640" height="80" fill="#ffc7a0"/>` +
    treeLine(180, '#88b878', 5, 30) +
    `<rect y="214" width="640" height="146" fill="#d8cfbd"/><path d="M0 214 H640" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M0 260 H640 M0 310 H640" stroke="#a79e8c" stroke-width="2.5"/>`;
}

/** Battle backdrops added by chapters (1280×720 SVG documents). */
export const BACKDROPS: Record<string, () => string> = {};
export const defineBackdrop = (key: string, svgDoc: () => string): void => { BACKDROPS[key] = svgDoc; };
export const backdropKeys = (): string[] => ['forest', 'shrine', 'cave', 'village', ...Object.keys(BACKDROPS)];
export const battleBackdrop = (k: string): string => BACKDROPS[k] ? BACKDROPS[k]!() : builtinBackdrop(k as 'forest');
const builtinBackdrop = (k: 'forest' | 'shrine' | 'cave' | 'village'): string =>
  svg(1280, 720, k === 'forest' ? bgForest() : k === 'shrine' ? bgShrine() : k === 'cave' ? bgCave() : bgVillage(), '0 0 640 360');

export const heroBattleSvg = (a?: Appearance | [string, string]): string => svg(260, 390, heroBattle(a), '0 -40 200 300');
export const owlBattleSvg = (): string => svg(104, 104, owlBattle(), '0 0 80 80');
export const wardenBattleSvg = (): string => svg(288, 312, wardenBattle(), '0 0 240 260');
