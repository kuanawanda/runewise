// 02 Marginalia: the realm lives in the margins of an apprentice's field journal. Loose sepia ink,
// transparent watercolor washes with pooled edges, pencil construction lines and handwritten notes.
import { hero, echo, hollis, shardling, gloomshard, circ, ell, OUTFITS, rng } from './rig.mjs';
import { symbol, use, placeHero, text, scatter, fractionCells, star, blob, bumpy, f1, HERO_VB } from './kit.mjs';

const ID = 'd2';
let n = 0; const uid = () => `${ID}m${++n}`;
const INK = '#3a2a3c';
const SHADE = '#6c5a9c';
const HAND = 'Caveat';

const PAL = {
  skin: '#f4d2b0', skinDark: '#e2b08e', hair: '#d0663c', hairDark: '#a8482c', hairLine: '#8a3a22',
  tunic: '#3aa39a', tunicDark: '#2c7f78', tunicAlt: '#7aa04a', trim: '#e6b04a', trimAlt: '#c9a86a',
  pants: '#45609a', pantsDark: '#344a7a', boot: '#9a6a46', bootDark: '#7a5034', bootLight: '#b88a5e',
  cape: '#c94a4e', capeLight: '#df6a5e', belt: '#7a4e2e', metal: '#e6b04a', metalDark: '#5a5068',
  leather: '#b07c4a', leatherLight: '#cfa070', crystal: '#7fd8cf', eye: INK, iris: '#2f8f8a', shine: '#fffdf4', blush: '#ef8f86',
  ink: INK, fold: '#3a2a3c66',
  robe: '#5662a8', robeTrim: '#e6b04a', sash: '#c94a4e', hat: '#3e4a8a', hatDark: '#2e386e', hatBand: '#e6b04a', bookCover: '#9a3a44', page: '#fdf7e6', pageInk: '#9a8a76', glow: '#ffe08a',
  hood: '#6a9a4a', hoodDark: '#4a7234', wood: '#a0703e', band: '#5a3a22', stone: '#a8a29a',
  vest: '#8a5a36', knit: '#c94a4e', knitCuff: '#f2ead8', scarf: '#e6b04a', scarfStripe: '#c94a4e',
  owl: '#c8a06c', owlDark: '#94704a', owlBelly: '#f2e2c2', owlMark: '#94704a', owlFace: '#faf0d8', owlEye: '#ecb64a', beak: '#e8964a', quill: '#fffdf4',
  robeH: '#6a52a0', robeHTrim: '#e6b04a', rope: '#d2b47a', skinH: '#f2cca6', skinHDark: '#dca884', beard: '#f6f2ea', beardLine: '#b8b0a4',
  crystalDark: '#3a9a94', crystalLight: '#d4fbf4', facetLine: '#3a2a3c88',
  gloom: '#3c2c56', boss: '#6e4aa0', bossDark: '#46307a', bossLight: '#a888d8', bossEye: '#f2c24a', crackLight: '#f2c24a',
};

const SKIP_OUTLINE = new Set(['hiL', 'hiR', 'hiL2', 'hiR2', 'blushL', 'blushR', 'glaze1', 'glaze2', 'glaze3', 'flour1', 'flour2', 'freck']);

function wash(d, color, o = {}) {
  let s = `<path d="${d}" fill="${color}" opacity="${o.op || 0.92}" filter="url(#${ID}-wash)"/>`;
  if (o.glaze !== false) {
    const m = uid();
    s += `<mask id="${m}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1600" height="1000"><path d="${d}" fill="#fff"/><path d="${d}" fill="#000" transform="translate(-8 -6)"/></mask>`;
    s += `<path d="${d}" fill="${SHADE}" opacity=".34" mask="url(#${m})"/>`;
  }
  return s;
}
const outline = (d, w = 2) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="70 3 26 2" transform="translate(-1.2 -0.8)" filter="url(#${ID}-wobble)"/>`;

function paint(parts) {
  let s = '';
  for (const p of parts) {
    if (p.line) {
      const col = p.m === 'ink' ? INK : p.m === 'fold' || p.m === 'hairLine' || p.m === 'beardLine' || p.m === 'facetLine' ? '#3a2a3c88' : PAL[p.m] || INK;
      s += `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${f1(p.w * 0.85)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${ID}-wobble)"/>`;
      continue;
    }
    if (p.tag === 'halo') { s += `<path d="${p.d}" fill="#ffe7a0" opacity=".5" filter="url(#${ID}-bloom)"/>`; continue; }
    if (p.tag === 'glow') { s += `<path d="${p.d}" fill="#fff2b8" filter="url(#${ID}-wash)"/>` + outline(p.d, 1.6); continue; }
    if (p.tag === 'specs') { s += `<path d="${p.d}" fill="none" stroke="${INK}" stroke-width="1.8" filter="url(#${ID}-wobble)"/>`; continue; }
    if (p.tag === 'face') {
      if (p.m === 'blush') { s += `<path d="${p.d}" fill="${PAL.blush}" opacity=".55" filter="url(#${ID}-bloom)"/>`; continue; }
      if (p.m === 'shine') { s += `<path d="${p.d}" fill="#fffdf4"/>`; continue; }
      if (p.m === 'eye') { s += `<path d="${p.d}" fill="${INK}" opacity=".92"/>`; continue; }
      if (p.m === 'iris') { s += `<path d="${p.d}" fill="${PAL.iris}" opacity=".9"/>`; continue; }
      s += `<path d="${p.d}" fill="${PAL[p.m] || INK}" opacity=".9"/>`;
      continue;
    }
    const col = PAL[p.m] || '#f0f';
    s += wash(p.d, col, { glaze: p.m !== 'shine' && p.m !== 'flour' });
    if (!SKIP_OUTLINE.has(p.id) && p.m !== 'shine') s += outline(p.d, p.tag === 'head' || p.tag === 'cape' || p.tag === 'cloth' ? 2.3 : 1.8);
  }
  return s;
}

const puddle = `<path d="${blob(120, 344, 70, 9, 4, 9, 0.2)}" fill="${SHADE}" opacity=".22" filter="url(#${ID}-wash)"/>`;

function figureSymbols() {
  let s = '';
  for (const v of ['front', 'q', 'back']) s += symbol(`${ID}-hero-${v}`, HERO_VB, puddle + paint(hero(v)));
  for (const o of OUTFITS) s += symbol(`${ID}-hero-${o.key}`, HERO_VB, puddle + paint(hero('front', o.key)));
  s += symbol(`${ID}-echo`, '-40 0 280 200', `<path d="${blob(100, 192, 50, 7, 2)}" fill="${SHADE}" opacity=".2" filter="url(#${ID}-wash)"/>` + paint(echo('perch')));
  s += symbol(`${ID}-echo-fly`, '-40 0 280 200', paint(echo('fly')));
  s += symbol(`${ID}-hollis`, HERO_VB, puddle + paint(hollis()));
  s += symbol(`${ID}-shard`, '0 0 200 200', `<path d="${blob(100, 192, 46, 7, 3)}" fill="${SHADE}" opacity=".25" filter="url(#${ID}-wash)"/>` + paint(shardling()));
  // the boss stays a sketch: loose pencil under a heavy wash
  const boss = gloomshard();
  let b = '';
  for (const p of boss) {
    if (p.line) { b += `<path d="${p.d}" fill="none" stroke="${p.m === 'crackLight' ? '#e8a838' : INK}" stroke-width="${p.w}" stroke-linecap="round" filter="url(#${ID}-wobble)"/>`; continue; }
    if (p.tag === 'face') { b += `<path d="${p.d}" fill="#f2c24a"/>`; continue; }
    b += `<path d="${p.d}" fill="${PAL[p.m]}" opacity="${p.m === 'gloom' ? 0.75 : 0.8}" filter="url(#${ID}-wash)"/>`;
    b += `<path d="${p.d}" fill="none" stroke="#5a5060" stroke-width="1.1" opacity=".7" transform="translate(4 -3)" filter="url(#${ID}-wobble)"/>`;
    b += outline(p.d, 2.2);
  }
  s += symbol(`${ID}-boss`, '0 0 360 360', b);
  return s;
}

function defs() {
  n = 0;
  return `
  <filter id="${ID}-wash" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".032" numOctaves="3" seed="7" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="8" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feMorphology in="d" operator="erode" radius="2" result="er"/>
    <feComposite in="d" in2="er" operator="out" result="edge"/>
    <feBlend in="edge" in2="d" mode="multiply" result="dark"/>
    <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="3" result="gr"/>
    <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="12" result="bl"/>
    <feColorMatrix in="gr" type="matrix" values=".16 0 0 0 .86  .16 0 0 0 .86  .16 0 0 0 .86  0 0 0 0 1" result="grain"/>
    <feColorMatrix in="bl" type="matrix" values=".3 0 0 0 .8  .3 0 0 0 .8  .3 0 0 0 .8  0 0 0 0 1" result="bloom"/>
    <feBlend in="dark" in2="grain" mode="multiply" result="g1"/>
    <feBlend in="g1" in2="bloom" mode="multiply" result="g2"/>
    <feComposite in="g2" in2="dark" operator="in"/>
  </filter>
  <filter id="${ID}-wobble" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="5" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="${ID}-bloom" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="${ID}-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="${ID}-paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="8" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .32  .7 0 0 0 -.42" result="speck"/>
    <feTurbulence type="fractalNoise" baseFrequency=".008" numOctaves="2" seed="4" result="m"/>
    <feColorMatrix in="m" type="matrix" values="0 0 0 0 .7  0 0 0 0 .55  0 0 0 0 .35  .45 0 0 0 -.26" result="mottle"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="mottle"/><feMergeNode in="speck"/></feMerge>
  </filter>
  <filter id="${ID}-vigf" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="21" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="90" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="4"/>
  </filter>
  <pattern id="${ID}-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.1" fill="#9ab0c8" opacity=".55"/></pattern>
  <pattern id="${ID}-rules" width="10" height="30" patternUnits="userSpaceOnUse"><path d="M0 29.5 H10" stroke="#9ab4cf" stroke-width="1" opacity=".45"/></pattern>
  <pattern id="${ID}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0 V6" stroke="${INK}" stroke-width="1.1" opacity=".55"/></pattern>
  <mask id="${ID}-vig" maskUnits="userSpaceOnUse" x="0" y="0" width="1400" height="800"><g filter="url(#${ID}-vigf)"><path d="${blob(700, 400, 600, 330, 14, 14, 0.08)}" fill="#fff"/></g></mask>
  ${figureSymbols()}`;
}

/* ---------------- page furniture ---------------- */

function page(W, H, o = {}) {
  let s = `<rect width="${W}" height="${H}" fill="#f7f0e0" filter="url(#${ID}-paper)"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${ID}-${o.rules ? 'rules' : 'dots'})"/>`;
  if (o.margin !== false) s += `<path d="M 64 0 V ${H}" stroke="#e08a8a" stroke-width="1.4" opacity=".6"/>`;
  // spiral binding holes along the left edge
  for (let y = 26; y < H; y += 34) s += `<circle cx="22" cy="${y}" r="6" fill="#d9ccb2"/><circle cx="22" cy="${y}" r="6" fill="none" stroke="#b8a888" stroke-width="1"/>`;
  return s;
}
const tape = (x, y, w, rot) => `<rect x="${x}" y="${y}" width="${w}" height="26" fill="#efe2b0" opacity=".72" transform="rotate(${rot} ${x + w / 2} ${y + 13})"/>`;
const note = (x, y, s, o = {}) => text(x, y, s, { font: HAND, size: o.size || 22, fill: o.fill || INK, anchor: o.anchor, rot: o.rot, weight: o.weight || 500 });
function arrow(d, o = {}) {
  const pts = d.match(/-?\d+(\.\d+)?/g).map(Number); const n2 = pts.length;
  const x1 = pts[n2 - 2], y1 = pts[n2 - 1], x0 = pts[n2 - 4], y0 = pts[n2 - 3];
  const a = Math.atan2(y1 - y0, x1 - x0); const h = 9;
  const hx1 = x1 - h * Math.cos(a - 0.45), hy1 = y1 - h * Math.sin(a - 0.45), hx2 = x1 - h * Math.cos(a + 0.45), hy2 = y1 - h * Math.sin(a + 0.45);
  return `<path d="${d} M ${f1(hx1)} ${f1(hy1)} L ${x1} ${y1} L ${f1(hx2)} ${f1(hy2)}" fill="none" stroke="${o.color || INK}" stroke-width="${o.w || 1.6}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${ID}-wobble)"/>`;
}
const pencil = (d, w = 1) => `<path d="${d}" fill="none" stroke="#8a8494" stroke-width="${w}" opacity=".55" stroke-linecap="round"/>`;

/* ---------------- sheet ---------------- */

function sheet() {
  const W = 1400, H = 650;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Marginalia hero turnaround and gear variants">`;
  s += page(W, H);
  s += note(96, 52, 'The Apprentice — turnaround', { size: 34, weight: 700 });
  s += note(98, 80, 'ink first, then two washes + one violet shadow glaze. Leave paper white for highlights!', { size: 19, fill: '#6a5a6a' });
  // pencil construction: proportion guides across the turnaround
  const fy = 590, hh = 430; const top = fy - hh * (355 / 362);
  const sc = hh / 362; const Y = y => top + (y + 14) * sc;
  for (const [y, label] of [[36, 'top'], [127, 'eyes'], [172, 'chin'], [236, 'belt'], [341, 'feet']]) {
    s += pencil(`M 84 ${f1(Y(y))} L 760 ${f1(Y(y))}`, 0.9);
    s += note(86, Y(y) - 4, label, { size: 15, fill: '#8a8494' });
  }
  s += note(752, Y(127) + 6, '2½ heads', { size: 18, fill: '#8a8494' });
  [['front', 'front', 230], ['q', '¾', 450], ['back', 'back', 660]].forEach(([v, label, x]) => {
    s += pencil(`M ${x} ${f1(Y(20))} L ${x} ${f1(Y(345))}`, 0.8);
    s += `<ellipse cx="${x}" cy="${f1(Y(110))}" rx="${f1(64 * sc)}" ry="${f1(66 * sc)}" fill="none" stroke="#8a8494" stroke-width=".9" opacity=".45"/>`;
    s += placeHero(`${ID}-hero-${v}`, x, fy, hh);
    s += note(x, fy + 36, label, { size: 24, anchor: 'middle', weight: 700 });
  });
  s += arrow('M 296 156 C 280 166 270 180 264 198', {}) + note(300, 154, 'ember cowlick — keep it in every view', { size: 18 });
  s += arrow('M 112 520 C 140 512 160 496 172 482', {}) + note(68, 538, 'strap crosses', { size: 16 }) + note(68, 556, 'L → R', { size: 16 });
  // gear swaps column: a taped-in index card
  s += tape(880, 104, 90, -4) + tape(1250, 102, 90, 5);
  s += `<path d="M 836 118 L 1372 112 L 1376 624 L 840 630 Z" fill="#fffdf6" opacity=".9"/>`;
  s += `<path d="M 836 118 L 1372 112 L 1376 624 L 840 630 Z" fill="url(#${ID}-rules)" opacity=".8"/>`;
  s += note(860, 154, 'Gear swaps — one item per slot', { size: 26, weight: 700 });
  OUTFITS.forEach((o, i) => {
    const x = 924 + i * 168;
    s += placeHero(`${ID}-hero-${o.key}`, x, 540, 320);
    s += note(x, 572, o.name, { size: 19, anchor: 'middle', weight: 700 });
    const it = o.slots.split(' · ').map(t => t.split(': ')[1]);
    s += note(x, 594, it.slice(0, 2).join(', '), { size: 15, anchor: 'middle', fill: '#6a5a6a' });
    s += note(x, 612, it[2], { size: 15, anchor: 'middle', fill: '#6a5a6a' });
  });
  s += arrow('M 900 206 C 880 214 872 236 880 262', {}) + note(904, 204, 'hat brim widens the silhouette', { size: 17 });
  return s + '</svg>';
}

/* ---------------- cast ---------------- */

function cast() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Echo the owl and Elder Hollis">`;
  s += page(W, H, { rules: true });
  s += note(92, 50, 'Echo', { size: 34, weight: 700 }) + note(170, 50, '(owl, companion, knows things)', { size: 19, fill: '#6a5a6a' });
  s += use(`${ID}-echo`, 70, 150, 300, 214);
  s += use(`${ID}-echo-fly`, 210, 54, 170, 121);
  s += arrow('M 128 400 C 150 410 170 400 178 380', {}) + note(70, 420, 'quill tucked in — the', { size: 18 }) + note(70, 440, 'scholar’s feather', { size: 18 });
  s += arrow('M 316 400 C 300 404 286 396 280 380', {}) + note(266, 420, 'heart-shaped', { size: 18 }) + note(266, 440, 'face disc', { size: 18 });
  s += placeHero(`${ID}-hollis`, 548, 470, 400);
  s += note(470, 60, 'Elder Hollis', { size: 30, weight: 700 });
  s += arrow('M 650 150 C 640 170 630 180 608 186', {}) + note(612, 140, 'specs!', { size: 19 });
  s += note(472, 86, 'staff gem: an unbroken Lumen', { size: 17, fill: '#6a5a6a' });
  return s + '</svg>';
}

/* ---------------- foes ---------------- */

function foes() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Shardling and Gloomshard">`;
  s += page(W, H, { margin: false });
  s += note(70, 52, 'Shardling', { size: 32, weight: 700 });
  s += use(`${ID}-shard`, 60, 190, 220, 220);
  // hand-drawn fraction health bar
  const cells = fractionCells(76, 120, 170, 24, 3, 4, 0);
  s += `<path d="M 74 118 L 248 120 L 247 146 L 75 145 Z" fill="none" stroke="${INK}" stroke-width="2" filter="url(#${ID}-wobble)"/>`;
  for (const c of cells) {
    if (c.on) s += `<path d="M ${f1(c.x + 2)} ${c.y + 2} L ${f1(c.x + c.w - 2)} ${c.y + 2} L ${f1(c.x + c.w - 2)} ${c.y + c.h - 1} L ${f1(c.x + 2)} ${c.y + c.h - 1} Z" fill="#59c4b8" opacity=".85" filter="url(#${ID}-wash)"/>`;
    else s += `<rect x="${f1(c.x + 2)}" y="${c.y + 2}" width="${f1(c.w - 4)}" height="${c.h - 3}" fill="url(#${ID}-hatch)" opacity=".5"/>`;
    s += `<path d="M ${f1(c.x)} ${c.y - 2} L ${f1(c.x)} ${c.y + c.h + 2}" stroke="${INK}" stroke-width="1.6" filter="url(#${ID}-wobble)"/>`;
  }
  s += note(262, 142, '¾', { size: 38, weight: 700 });
  s += note(76, 106, 'health bar = the fraction left', { size: 17, fill: '#6a5a6a' });
  s += note(84, 450, 'one hit = one piece. denominators change', { size: 17 }) + note(84, 470, 'by foe: halves, thirds, quarters, eighths', { size: 17 });
  s += note(400, 52, 'Gloomshard (sketch)', { size: 30, weight: 700 });
  s += use(`${ID}-boss`, 360, 90, 320, 320);
  s += arrow('M 420 440 C 440 430 452 420 456 402', {}) + note(380, 462, 'the cracks glow gold —', { size: 17 }) + note(380, 482, 'strike there', { size: 17 });
  return s + '</svg>';
}

/* ---------------- scene: Whisperwood rune gate ---------------- */

function tree(x, y, r, seed, tone = 0) {
  const g = [['#5f9a52', '#3e7a48', '#86b860'], ['#4f8a5a', '#2f6a50', '#7aac6a'], ['#6aa24a', '#4a8240', '#9ac46a']][tone];
  let s = `<path d="${blob(x + r * 0.25, y + 4, r * 0.7, r * 0.2, seed)}" fill="#2f5a4a" opacity=".2" filter="url(#${ID}-wash)"/>`;
  s += `<path d="M ${x - 9} ${y + 6} C ${x - 6} ${y - r * 0.3} ${x - 7} ${y - r * 0.6} ${x - 4} ${y - r * 0.8} L ${x + 6} ${y - r * 0.8} C ${x + 6} ${y - r * 0.5} ${x + 8} ${y - r * 0.3} ${x + 12} ${y + 6} Z" fill="#8a6446" filter="url(#${ID}-wash)"/>`;
  s += outline(`M ${x - 9} ${y + 6} C ${x - 6} ${y - r * 0.3} ${x - 7} ${y - r * 0.6} ${x - 4} ${y - r * 0.8} M ${x + 6} ${y - r * 0.8} C ${x + 6} ${y - r * 0.5} ${x + 8} ${y - r * 0.3} ${x + 12} ${y + 6}`, 1.8);
  s += `<path d="${blob(x, y - r * 1.05, r, r * 0.82, seed, 10, 0.16)}" fill="${g[0]}" opacity=".9" filter="url(#${ID}-wash)"/>`;
  s += `<path d="${blob(x + r * 0.25, y - r * 0.9, r * 0.7, r * 0.55, seed + 3, 9, 0.2)}" fill="${g[1]}" opacity=".55" filter="url(#${ID}-wash)"/>`;
  s += `<path d="${blob(x - r * 0.3, y - r * 1.3, r * 0.45, r * 0.32, seed + 5, 8, 0.2)}" fill="${g[2]}" opacity=".7" filter="url(#${ID}-wash)"/>`;
  // leaf dabs: small strokes of three greens around the canopy edge, sunlit at the upper left
  const rd = rng(seed * 7 + 1); let dabs = '';
  for (let i = 0; i < 18; i++) {
    const a = rd() * Math.PI * 2; const rr = r * (0.75 + rd() * 0.3);
    const dx = x + Math.cos(a) * rr, dy = y - r * 1.05 + Math.sin(a) * rr * 0.8;
    const lit = Math.cos(a) < 0.1 && Math.sin(a) < 0.2;
    dabs += `<ellipse cx="${f1(dx)}" cy="${f1(dy)}" rx="${f1(r * 0.13)}" ry="${f1(r * 0.08)}" transform="rotate(${f1(a * 57)} ${f1(dx)} ${f1(dy)})" fill="${lit ? '#c8e07a' : rd() < 0.5 ? g[1] : g[0]}" opacity=".8"/>`;
  }
  s += `<g filter="url(#${ID}-wash)">${dabs}</g>`;
  s += `<path d="${blob(x + r * 0.35, y - r * 0.62, r * 0.55, r * 0.22, seed + 9, 8, 0.2)}" fill="#2f5a4a" opacity=".35" filter="url(#${ID}-wash)"/>`;
  // loose scalloped ink around part of the canopy
  const r2 = rng(seed); let d = ''; const cx = x, cy = y - r * 1.05;
  for (let a = 2.6; a < 6.6; a += 0.42) {
    const rr = r * (0.95 + r2() * 0.1), rr2 = r * 0.82 * (0.95 + r2() * 0.1);
    const p0 = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr2], p1 = [cx + Math.cos(a + 0.42) * rr, cy + Math.sin(a + 0.42) * rr2];
    const m = [cx + Math.cos(a + 0.21) * rr * 1.12, cy + Math.sin(a + 0.21) * rr2 * 1.12];
    d += `M ${f1(p0[0])} ${f1(p0[1])} Q ${f1(m[0])} ${f1(m[1])} ${f1(p1[0])} ${f1(p1[1])} `;
  }
  s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" filter="url(#${ID}-wobble)" opacity=".85"/>`;
  return s;
}

function mushroom(x, y, k, glow) {
  let s = glow ? `<circle cx="${x}" cy="${y - 10 * k}" r="${22 * k}" fill="#bff4ee" opacity=".6" filter="url(#${ID}-bloom)"/>` : '';
  s += `<path d="M ${x - 3 * k} ${y} L ${x - 2 * k} ${y - 9 * k} L ${x + 2 * k} ${y - 9 * k} L ${x + 3 * k} ${y} Z" fill="#f2ead8" filter="url(#${ID}-wash)"/>`;
  s += `<path d="M ${x - 12 * k} ${y - 8 * k} Q ${x} ${y - 26 * k} ${x + 12 * k} ${y - 8 * k} Z" fill="${glow ? '#7fd8cf' : '#d86a5a'}" filter="url(#${ID}-wash)"/>`;
  s += outline(`M ${x - 12 * k} ${y - 8 * k} Q ${x} ${y - 26 * k} ${x + 12 * k} ${y - 8 * k} Z M ${x - 3 * k} ${y} L ${x - 2 * k} ${y - 8 * k} M ${x + 3 * k} ${y} L ${x + 2 * k} ${y - 8 * k}`, 1.3);
  s += `<circle cx="${x - 4 * k}" cy="${y - 14 * k}" r="${1.8 * k}" fill="#fffdf4"/>`;
  return s;
}

function fern(x, y, k, seed) {
  const r = rng(seed); let d = '';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.45 + (r() - 0.5) * 0.2; const L = (26 + r() * 10) * k;
    d += `M ${x} ${y} Q ${f1(x + Math.cos(a) * L * 0.5 - 4)} ${f1(y + Math.sin(a) * L * 0.6)} ${f1(x + Math.cos(a) * L)} ${f1(y + Math.sin(a) * L)} `;
  }
  return `<path d="${d}" fill="none" stroke="#5a8a42" stroke-width="${f1(5 * k)}" stroke-linecap="round" opacity=".75" filter="url(#${ID}-wash)"/>` +
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".7" filter="url(#${ID}-wobble)"/>`;
}

function runeGate(cx, by) {
  let s = '';
  // barrier: a shimmering wash between the posts
  s += `<path d="M ${cx - 70} ${by} L ${cx - 70} ${by - 170} Q ${cx} ${by - 200} ${cx + 70} ${by - 170} L ${cx + 70} ${by} Z" fill="#9ad8e8" opacity=".45" filter="url(#${ID}-wash)"/>`;
  s += `<path d="M ${cx - 70} ${by} L ${cx - 70} ${by - 170} Q ${cx} ${by - 200} ${cx + 70} ${by - 170} L ${cx + 70} ${by} Z" fill="#c9b8f0" opacity=".35" filter="url(#${ID}-bloom)"/>`;
  for (const [x, y] of [[-30, -120], [10, -150], [34, -96], [-14, -70], [24, -40]]) s += `<path d="${star(cx + x, by + y, 6, 2.2, 4)}" fill="#fffdf4" opacity=".85"/>`;
  // posts and lintel
  const post = (x) => `M ${x - 26} ${by + 6} L ${x - 22} ${by - 190} L ${x + 22} ${by - 190} L ${x + 26} ${by + 6} Z`;
  for (const x of [cx - 92, cx + 92]) {
    s += `<path d="${post(x)}" fill="#a49cae" filter="url(#${ID}-wash)"/>`;
    s += `<path d="M ${x + 6} ${by + 6} L ${x + 8} ${by - 190} L ${x + 22} ${by - 190} L ${x + 26} ${by + 6} Z" fill="${SHADE}" opacity=".35"/>`;
    s += outline(post(x), 2.2);
    s += `<path d="M ${x - 20} ${by - 120} Q ${x - 4} ${by - 112} ${x + 18} ${by - 126} M ${x - 18} ${by - 60} Q ${x} ${by - 52} ${x + 20} ${by - 64}" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".55" filter="url(#${ID}-wobble)"/>`;
    // moss and ivy
    s += `<path d="${blob(x - 6, by - 186, 30, 10, x)}" fill="#6a9a4a" opacity=".8" filter="url(#${ID}-wash)"/>`;
  }
  const lintel = `M ${cx - 132} ${by - 182} L ${cx - 124} ${by - 222} L ${cx + 124} ${by - 222} L ${cx + 132} ${by - 182} Z`;
  s += `<path d="${lintel}" fill="#b4acbe" filter="url(#${ID}-wash)"/>` + outline(lintel, 2.4);
  s += `<path d="M ${cx - 124} ${by - 222} L ${cx - 118} ${by - 236} L ${cx + 118} ${by - 236} L ${cx + 124} ${by - 222} Z" fill="#cfc8d6" filter="url(#${ID}-wash)"/>` + outline(`M ${cx - 124} ${by - 222} L ${cx - 118} ${by - 236} L ${cx + 118} ${by - 236} L ${cx + 124} ${by - 222}`, 2);
  // four runes, three lit
  [-81, -27, 27, 81].forEach((dx, i) => {
    const x = cx + dx, y = by - 202; const lit = i < 3;
    if (lit) s += `<circle cx="${x}" cy="${y}" r="20" fill="#ffe08a" opacity=".7" filter="url(#${ID}-bloom)"/>`;
    const glyph = [`M ${x - 7} ${y - 9} L ${x} ${y + 9} L ${x + 7} ${y - 9}`, `M ${x} ${y - 10} L ${x} ${y + 10} M ${x - 8} ${y - 2} L ${x + 8} ${y - 2}`, `M ${x - 8} ${y + 8} L ${x} ${y - 9} L ${x + 8} ${y + 8} M ${x - 4} ${y + 1} L ${x + 4} ${y + 1}`, `M ${x - 8} ${y - 8} L ${x + 8} ${y + 8} M ${x + 8} ${y - 8} L ${x - 8} ${y + 8}`][i];
    s += `<path d="${glyph}" fill="none" stroke="${lit ? '#c07a18' : '#7a7284'}" stroke-width="3" stroke-linecap="round" filter="url(#${ID}-wobble)"/>`;
  });
  return s;
}

function scene() {
  const W = 1400, H = 800;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Whisperwood rune gate painted in a journal">`;
  s += page(W, H, { margin: false });
  let p = '';
  // ground washes
  p += `<rect x="0" y="0" width="${W}" height="${H}" fill="#cfe0a8" opacity=".85"/>`;
  p += `<path d="${blob(420, 640, 420, 170, 3, 12, 0.12)}" fill="#a8c878" opacity=".6" filter="url(#${ID}-wash)"/>`;
  p += `<path d="${blob(1080, 260, 380, 160, 9, 12, 0.12)}" fill="#8fb870" opacity=".55" filter="url(#${ID}-wash)"/>`;
  p += `<path d="M 0 0 L ${W} 0 L ${W} 150 C 1100 200 900 120 700 150 C 500 180 300 110 0 170 Z" fill="#4f7a5a" opacity=".55" filter="url(#${ID}-wash)"/>`;
  // sun dapples and grass ticks
  let dap = '';
  for (const [x, y, k] of scatter(41, 14, 80, 230, 1240, 520)) dap += `<path d="${blob(x, y, 40 + k * 60, 16 + k * 22, Math.floor(k * 77))}" fill="#f4e89a" opacity=".55"/>`;
  p += `<g filter="url(#${ID}-wash)">${dap}</g>`;
  let ticks = '';
  for (const [x, y, k] of scatter(43, 140, 40, 220, 1320, 560)) ticks += `M ${f1(x)} ${f1(y)} l ${f1(-2 - k * 2)} ${f1(-6 - k * 4)} M ${f1(x + 3)} ${f1(y)} l ${f1(1 + k)} ${f1(-7 - k * 4)} `;
  p += `<path d="${ticks}" fill="none" stroke="#4a7a3a" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
  for (const [x, y, k] of scatter(47, 40, 60, 260, 1300, 520)) p += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2 + k * 1.6)}" fill="${['#f4a0b0', '#fff6e0', '#f2c64a', '#b8a8e8'][Math.floor(k * 4)]}" opacity=".9"/>`;
  // stream with a little footbridge
  const stream = 'M 1400 470 C 1250 440 1180 520 1060 560 C 960 594 900 680 860 800 L 980 800 C 1010 700 1060 640 1140 610 C 1240 572 1300 520 1400 530 Z';
  p += `<path d="${stream}" fill="#7ab4d8" opacity=".85" filter="url(#${ID}-wash)"/>`;
  p += `<path d="M 1300 500 C 1260 500 1230 520 1200 540 M 1080 600 C 1050 616 1020 640 1000 670 M 960 720 C 950 740 944 760 940 780" fill="none" stroke="#fffdf4" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
  p += outline('M 1400 470 C 1250 440 1180 520 1060 560 C 960 594 900 680 860 800 M 980 800 C 1010 700 1060 640 1140 610 C 1240 572 1300 520 1400 530', 1.8);
  // path to the gate
  const pth = 'M 470 800 C 500 700 560 640 620 600 C 660 572 670 540 680 500 L 760 500 C 760 540 770 580 800 610 C 850 660 900 720 920 800 Z';
  p += `<path d="${pth}" fill="#e6c894" opacity=".9" filter="url(#${ID}-wash)"/>`;
  p += `<path d="M 610 640 C 650 610 680 580 690 540" fill="none" stroke="#c8a06a" stroke-width="10" opacity=".4" filter="url(#${ID}-wash)"/>`;
  p += outline('M 470 800 C 500 700 560 640 620 600 C 660 572 670 540 680 500 M 760 500 C 760 540 770 580 800 610 C 850 660 900 720 920 800', 1.8);
  for (const [x, y, k] of scatter(5, 16, 560, 520, 300, 270)) p += `<path d="${blob(x, y, 7 + k * 6, 4 + k * 3, Math.floor(k * 99))}" fill="#b89a74" opacity=".55" filter="url(#${ID}-wash)"/>`;
  // bridge across the stream
  p += `<path d="M 1024 610 L 1144 556 L 1164 590 L 1046 646 Z" fill="#b8865a" filter="url(#${ID}-wash)"/>` + outline('M 1024 610 L 1144 556 L 1164 590 L 1046 646 Z M 1050 600 L 1070 636 M 1078 588 L 1098 624 M 1106 576 L 1126 612', 1.6);
  // back trees (upper band)
  for (const [x, y, r, sd, t] of [[90, 210, 90, 2, 1], [260, 160, 80, 5, 0], [430, 200, 70, 8, 1], [960, 170, 78, 11, 0], [1130, 200, 92, 14, 1], [1310, 170, 84, 17, 2]]) p += tree(x, y, r, sd, t);
  for (const [x, y, r, sd, t] of [[180, 120, 70, 33, 2], [360, 110, 64, 35, 1], [560, 120, 72, 37, 0], [820, 100, 70, 39, 2], [1040, 110, 66, 41, 1], [1230, 110, 70, 43, 0]]) p += tree(x, y, r, sd, t);
  // bushes hugging the gate
  for (const [x, y, w, sd, c] of [[560, 500, 70, 51, '#5f9a52'], [880, 506, 76, 53, '#4f8a5a'], [250, 560, 80, 55, '#6aa24a'], [1110, 520, 60, 57, '#5f9a52']]) {
    p += `<path d="${bumpy(x - w, x + w, y, w * 0.8, 4, sd)}" fill="${c}" opacity=".9" filter="url(#${ID}-wash)"/>`;
    p += `<path d="${bumpy(x - w * 0.6, x + w * 0.4, y - w * 0.15, w * 0.45, 3, sd + 1)}" fill="#a8cc70" opacity=".55" filter="url(#${ID}-wash)"/>`;
    p += outline(bumpy(x - w, x + w, y, w * 0.8, 4, sd).replace(/ L [^Z]*Z$/, ''), 1.5);
  }
  // mossy boulders
  for (const [x, y, k, sd] of [[640, 540, 1, 61], [800, 548, 0.8, 63], [1000, 470, 1.2, 65]]) {
    p += `<path d="${blob(x, y, 26 * k, 16 * k, sd, 8, 0.15)}" fill="#a8a2b0" filter="url(#${ID}-wash)"/>` + `<path d="${blob(x - 6 * k, y - 10 * k, 18 * k, 7 * k, sd + 1, 7, 0.2)}" fill="#7aa24a" opacity=".85" filter="url(#${ID}-wash)"/>` + outline(blob(x, y, 26 * k, 16 * k, sd, 8, 0.15), 1.5);
  }
  p += runeGate(720, 500);
  // mid trees flanking the gate
  for (const [x, y, r, sd, t] of [[470, 430, 92, 21, 0], [985, 440, 96, 24, 2], [150, 470, 100, 27, 1], [1260, 400, 70, 30, 0]]) p += tree(x, y, r, sd, t);
  // mushrooms (glowcaps vs sneezecaps) and ferns
  for (const [x, y, k, g] of [[560, 560, 1.1, 1], [588, 572, 0.8, 1], [610, 556, 0.7, 0], [850, 560, 1, 0], [876, 572, 0.75, 1], [330, 640, 1.2, 1], [1180, 680, 1, 0], [1204, 690, 0.8, 1]]) p += mushroom(x, y, k, g);
  for (const [x, y, k, sd] of [[420, 560, 1.2, 3], [900, 590, 1.3, 7], [240, 620, 1.1, 9], [1290, 640, 1.4, 13], [80, 700, 1.2, 15], [700, 720, 0.9, 17]]) p += fern(x, y, k, sd);
  // fireflies
  for (const [x, y] of scatter(31, 18, 300, 220, 820, 360)) p += `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#fff2a8" opacity=".55" filter="url(#${ID}-bloom)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="#fffdf4"/>`;
  // characters at game scale
  p += placeHero(`${ID}-hero-back`, 700, 640, 112);
  p += use(`${ID}-echo-fly`, 748, 548, 70, 50);
  p += use(`${ID}-shard`, 340, 520, 70, 70);
  s += `<g mask="url(#${ID}-vig)">${p}</g>`;
  // journal notes around the painting
  s += note(70, 60, 'Whisperwood — the rune gate', { size: 36, weight: 700 });
  s += note(72, 92, 'painted from the path, looking north', { size: 20, fill: '#6a5a6a' });
  s += arrow('M 990 120 C 950 140 900 230 860 270', {}) + note(1000, 112, 'opens when ¾ of the runes are lit', { size: 22 }) + note(1000, 138, '(3 of 4 so far — one more riddle)', { size: 19, fill: '#6a5a6a' });
  s += arrow('M 200 760 C 260 740 290 690 310 650', {}) + note(60, 776, 'glowcap or sneezecap? → Insight check', { size: 20 });
  s += arrow('M 1220 770 C 1180 760 1130 720 1110 640', {}) + note(1140, 790, 'old bridge (Artifice)', { size: 20 });
  s += note(250, 470, 'Shardling!', { size: 19, rot: -8 });
  // compass rose
  s += `<g transform="translate(1310 92)" filter="url(#${ID}-wobble)"><circle r="30" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M 0 -40 L 6 0 L 0 40 L -6 0 Z" fill="${INK}" opacity=".8"/><path d="M -40 0 L 0 -5 L 40 0 L 0 5 Z" fill="none" stroke="${INK}" stroke-width="1.2"/></g>`;
  s += note(1310, 46, 'N', { size: 20, anchor: 'middle', weight: 700 });
  s += tape(40, 150, 80, -32) + tape(1290, 690, 90, 28);
  return s + '</svg>';
}

export default {
  id: ID, num: 2, name: 'Marginalia', short: 'ink and watercolor field journal',
  pitch: 'The realm lives in the margins of an apprentice’s field journal: loose sepia ink, transparent washes, pencil guides and handwritten notes that become the UI.',
  fonts: { title: 'Fraunces', body: 'Atkinson Hyperlegible', titleCss: 'font-weight:600;font-variation-settings:"SOFT" 100,"WONK" 1' }, fontsCss: ['Fraunces:opsz,wght,SOFT,WONK@9..144,600,100,1', 'Atkinson Hyperlegible:wght@400;700', 'Caveat:wght@500;700'],
  boardCss: "--board:#efe6d2;--board-ink:#3a2a3c;--board-accent:#b5483a;--board-card:#f8f2e4;--board-line:rgba(58,42,60,.14);--board-title-font:'Fraunces',serif",
  palette: [['#f7f0e0', 'Journal paper'], ['#3a2a3c', 'Sepia-violet ink'], ['#3aa39a', 'Lumen turquoise'], ['#c94a4e', 'Madder red'], ['#e6b04a', 'Yellow ochre'], ['#6a9a4a', 'Sap green'], ['#45609a', 'Prussian blue'], ['#6c5a9c', 'Shadow glaze']],
  type: { title: 'The Lumen Crystal has cracked', body: '<span style="font-family:Caveat;font-size:21px">“three of four runes lit!”</span><br>Body text in Atkinson Hyperlegible. <span class="num">0123456789 ¾ ⅓ ⅝</span>' },
  typeInk: '#3a2a3c',
  ground: '#93ad6e',
  notes: {
    idea: 'The game is the apprentice’s own field journal: loose sepia ink, transparent washes under one shared violet shadow glaze, and handwritten margin notes that double as the quest log and hints.',
    kids: 'It frames learning as noticing and writing things down, so the bestiary and quest log become a record of what the child has learned, and the softness is calm for young players without talking down to older ones.',
    cost: '<b>Medium to high.</b> Painted frames resist modular gear (each outfit piece needs matching washes), so plan on about 12 characters × 30 painted frames plus painted, not tiled, backgrounds. Paper and wobble can be a shader, but thin ink lines need a separate simplified pass for 48 px sprites.',
  },
  compare: {
    read: [2, 'Soft edges and thin ink blur together at 48 px; it needs a cleaner sprite pass.'],
    distinct: [4, 'Storybook watercolor is familiar; the journal-margin UI and handwritten notes are what make it its own.'],
    cost: [2, 'Painted frames and painted backgrounds; modular gear is awkward.'],
    fit: [3, 'Same ink-line idea and proportions, but the flat shading and crisp lines of the current code art don’t carry over.'],
  },
  render: () => ({ defs: defs(), sheet: sheet(), cast: cast(), foes: foes(), scene: scene(), castCaption: 'Echo the owl, perched and in flight, and Elder Hollis.', sceneCaption: 'Whisperwood’s rune gate, three of four runes lit. The painting fades into the journal page; notes in the margins double as quest hints. Hero (seen from behind), Echo and a Shardling at game scale.' }),
};
