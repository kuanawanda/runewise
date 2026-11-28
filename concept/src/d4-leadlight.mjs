// 04 Leadlight: the realm as stained glass. Lead came is the ink outline; every shape is a pane of
// glass lit from behind. When the Lumen is cracked the glass goes grey; solving riddles relights it.
import { hero, echo, hollis, shardling, gloomshard, circ, ell, mirror, OUTFITS, rng, bbox } from './rig.mjs';
import { symbol, use, placeHero, text, scatter, fractionCells, star, blob, bumpy, f1, facetLines, HERO_VB } from './kit.mjs';

const ID = 'd4';
const LEAD = '#1a1424';
let n = 0; const uid = () => `${ID}g${++n}`;

const PAL = {
  skin: '#f4c890', skinDark: '#dca070', hair: '#f06a2a', hairDark: '#b8401c', hairLine: LEAD,
  tunic: '#1fb0a0', tunicDark: '#127a72', tunicAlt: '#6ab83a', trim: '#ffc83a', trimAlt: '#e0b060',
  pants: '#3c4cc0', pantsDark: '#2a3490', boot: '#a0582a', bootDark: '#703818', bootLight: '#c07a3a',
  cape: '#e0303c', capeLight: '#ff5a4a', belt: '#7a3a1a', metal: '#ffd04a', metalDark: '#5a5a7a',
  leather: '#c07a30', leatherLight: '#e09a4a', crystal: '#7ff4ff', eye: LEAD, iris: '#3ad8d0', shine: '#ffffff', blush: '#ff8a7a',
  ink: LEAD, fold: LEAD,
  robe: '#4a3ad0', robeTrim: '#ffc83a', sash: '#e0303c', hat: '#2c2a9a', hatDark: '#1e1c70', hatBand: '#ffc83a', bookCover: '#b0203a', page: '#fff4d0', pageInk: LEAD, glow: '#fff0a0',
  hood: '#4aa83a', hoodDark: '#2a7a2a', wood: '#a8682a', band: '#5a3010', stone: '#a0a0b8',
  vest: '#8a4a1a', knit: '#e0303c', knitCuff: '#fff0d8', scarf: '#ffb82a', scarfStripe: '#e0303c',
  owl: '#d89a4a', owlDark: '#9a6028', owlBelly: '#fbe2aa', owlMark: LEAD, owlFace: '#fff2d0', owlEye: '#ffd03a', beak: '#ff8a2a', quill: '#ffffff',
  robeH: '#7a3ac0', robeHTrim: '#ffc83a', rope: '#e0b860', skinH: '#f4c890', skinHDark: '#dca070', beard: '#f2f0ff', beardLine: LEAD,
  crystalDark: '#1a9aa8', crystalLight: '#d8ffff', facetLine: LEAD,
  gloom: '#3a2060', boss: '#8a3ae0', bossDark: '#4a1a90', bossLight: '#c890ff', bossEye: '#ffd03a', crackLight: '#ffd03a',
};

function mix(hex, to, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function grey(hex, t) {
  const a = parseInt(hex.slice(1), 16); const r = (a >> 16) & 255, g = (a >> 8) & 255, b = a & 255;
  const l = Math.round(0.3 * r + 0.55 * g + 0.15 * b * 0.9);
  const gl = '#' + [l, l, Math.min(255, l + 8)].map(v => Math.round(v * 0.62).toString(16).padStart(2, '0')).join('');
  return mix(hex, gl, t);
}

/** Glass gradients are generated per color and collected into defs. */
const grads = new Map();
function glass(hex) {
  if (!grads.has(hex)) grads.set(hex, `${ID}-gl${grads.size}`);
  return `url(#${grads.get(hex)})`;
}
function gradDefs() {
  let s = '';
  for (const [hex, id] of grads) s += `<radialGradient id="${id}" cx=".34" cy=".28" r=".9"><stop offset="0" stop-color="${mix(hex, '#ffffff', 0.55)}"/><stop offset=".45" stop-color="${hex}"/><stop offset="1" stop-color="${mix(hex, '#000000', 0.3)}"/></radialGradient>`;
  return s;
}

const BIG = new Set(['cape', 'tunic', 'robe', 'cloak', 'dress', 'apron', 'body', 'main', 'left', 'right', 'robePanel', 'beard', 'hatBrim', 'hood']);

function paint(parts, o = {}) {
  let panes = '', leads = '';
  for (const p of parts) {
    if (p.line) {
      if (p.m === 'crackLight') { leads += `<path d="${p.d}" fill="none" stroke="#ffe27a" stroke-width="${p.w * 1.3}" stroke-linecap="round" filter="url(#${ID}-bloomS)"/>`; continue; }
      leads += `<path d="${p.d}" fill="none" stroke="${LEAD}" stroke-width="${f1(p.w * 1.35)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      continue;
    }
    if (p.tag === 'halo') { panes += `<path d="${p.d}" fill="url(#${ID}-halo)"/>`; continue; }
    if (p.tag === 'specs') { leads += `<path d="${p.d}" fill="none" stroke="${LEAD}" stroke-width="2.6"/>`; continue; }
    const col = PAL[p.m] || '#f0f';
    if (p.tag === 'face') {
      if (p.m === 'shine') { leads += `<path d="${p.d}" fill="#ffffff"/>`; continue; }
      if (p.m === 'eye') { leads += `<path d="${p.d}" fill="${LEAD}"/>`; continue; }
      if (p.m === 'blush') { panes += `<path d="${p.d}" fill="${col}" opacity=".55"/>`; continue; }
      leads += `<path d="${p.d}" fill="${glass(col)}"/>`;
      continue;
    }
    // the pane, then its lead came; big panes get extra came lines like real glazing
    let pane = `<path d="${p.d}" fill="${glass(col)}"/>`;
    if (BIG.has(p.id) || p.tag === 'cape' || p.tag === 'cloth' || (p.tag === 'hair' && p.id !== 'cowlick')) {
      const c = uid();
      pane += `<clipPath id="${c}"><path d="${p.d}"/></clipPath><path d="${facetLines(p.d, p.id.length * 7 + (o.seed || 1), p.tag === 'cape' ? 3 : 2)}" stroke="${LEAD}" stroke-width="3.2" fill="none" clip-path="url(#${c})"/>`;
    }
    panes += pane;
    panes += `<path d="${p.d}" fill="none" stroke="${LEAD}" stroke-width="${p.tag === 'face' ? 2 : 4.4}" stroke-linejoin="round"/>`;
    panes += `<path d="${p.d}" fill="none" stroke="#5c4c70" stroke-width="1" stroke-linejoin="round" opacity=".7"/>`;
  }
  const body = panes + leads;
  return `<g opacity=".55" filter="url(#${ID}-bloom)">${panes}</g><g filter="url(#${ID}-glass)">${body}</g>`;
}

function figureSymbols() {
  let s = '';
  const contact = `<ellipse cx="120" cy="342" rx="60" ry="8" fill="#000" opacity=".35"/>`;
  for (const v of ['front', 'q', 'back']) s += symbol(`${ID}-hero-${v}`, HERO_VB, contact + paint(hero(v)));
  for (const o of OUTFITS) s += symbol(`${ID}-hero-${o.key}`, HERO_VB, contact + paint(hero('front', o.key), { seed: 3 }));
  s += symbol(`${ID}-echo`, '-40 0 280 200', paint(echo('perch')));
  s += symbol(`${ID}-echo-fly`, '-40 0 280 200', paint(echo('fly')));
  s += symbol(`${ID}-hollis`, HERO_VB, contact + paint(hollis()));
  s += symbol(`${ID}-shard`, '0 0 200 200', `<ellipse cx="100" cy="190" rx="40" ry="6" fill="#000" opacity=".35"/>` + paint(shardling()));
  s += symbol(`${ID}-boss`, '0 0 360 360', paint(gloomshard(), { seed: 5 }));
  return s;
}

function defs(syms) {
  return `
  <filter id="${ID}-glass" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".012 .09" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".4 0 0 0 .78  .4 0 0 0 .78  .4 0 0 0 .78  0 0 0 0 1" result="streak"/>
    <feBlend in="SourceGraphic" in2="streak" mode="multiply" result="m0"/>
    <feComposite in="m0" in2="SourceGraphic" operator="in" result="m"/>
    <feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="1" seed="9" result="seed"/>
    <feColorMatrix in="seed" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4 0 0 0 -2.8" result="bub"/>
    <feComposite in="bub" in2="SourceGraphic" operator="in" result="bub2"/>
    <feMerge><feMergeNode in="m"/><feMergeNode in="bub2"/></feMerge>
  </filter>
  <filter id="${ID}-bloom" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="${ID}-bloomS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="${ID}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="${ID}-dim" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".08"/><feComponentTransfer><feFuncR type="linear" slope=".62"/><feFuncG type="linear" slope=".62"/><feFuncB type="linear" slope=".7"/></feComponentTransfer></filter>
  <radialGradient id="${ID}-halo"><stop offset="0" stop-color="#fff6c0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd860" stop-opacity=".45"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
  <radialGradient id="${ID}-haloAqua"><stop offset="0" stop-color="#e8ffff" stop-opacity=".95"/><stop offset=".35" stop-color="#7ff4ff" stop-opacity=".45"/><stop offset="1" stop-color="#3ab0d0" stop-opacity="0"/></radialGradient>
  <radialGradient id="${ID}-wall" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#2a2140"/><stop offset="1" stop-color="#0f0b18"/></radialGradient>
  <linearGradient id="${ID}-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c0" stop-opacity=".0"/><stop offset=".3" stop-color="#fff2c0" stop-opacity=".22"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></linearGradient>
  <linearGradient id="${ID}-uiGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5ad8"/><stop offset="1" stop-color="#1a2470"/></linearGradient>
  <linearGradient id="${ID}-stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4258"/><stop offset=".5" stop-color="#6a6078"/><stop offset="1" stop-color="#3a3448"/></linearGradient>
  ${syms}
  ${gradDefs()}`;
}

/* ---------------- window furniture ---------------- */

function quarry(x, y, w, h, tint, seed) {
  // pale diamond-quarry glazing behind a figure
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${glass(tint)}"/>`;
  const step = 34; let d = '';
  for (let k = -h; k < w + h; k += step) d += `M ${x + k} ${y} L ${x + k + h} ${y + h} M ${x + k} ${y + h} L ${x + k + h} ${y} `;
  s += `<path d="${d}" stroke="${LEAD}" stroke-width="2.4" opacity=".75"/>`;
  return s;
}
const arch = (x, y, w, h) => `M ${x} ${y + h} L ${x} ${y + w * 0.55} Q ${x} ${y} ${x + w / 2} ${y} Q ${x + w} ${y} ${x + w} ${y + w * 0.55} L ${x + w} ${y + h} Z`;
function lancet(x, y, w, h, tint, seed) {
  const c = uid(); const d = arch(x, y, w, h);
  let s = `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})" filter="url(#${ID}-glass)">${quarry(x, y, w, h, tint, seed)}</g>`;
  s += `<path d="${d}" fill="none" stroke="url(#${ID}-stone)" stroke-width="16"/><path d="${d}" fill="none" stroke="${LEAD}" stroke-width="4"/>`;
  return s;
}
function roundel(cx, cy, r, tint, seed) {
  const c = uid(); let rays = '';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rays += `M ${cx} ${cy} L ${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)} `; }
  let s = `<clipPath id="${c}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#${c})" filter="url(#${ID}-glass)"><rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="${glass(tint)}"/><path d="${rays}" stroke="${LEAD}" stroke-width="2.4" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="none" stroke="${LEAD}" stroke-width="2.4" opacity=".8"/></g>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#${ID}-stone)" stroke-width="14"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${LEAD}" stroke-width="4"/>`;
  return s;
}
function banner(x, y, w, label) {
  const d = `M ${x - w / 2} ${y} L ${x + w / 2} ${y} L ${x + w / 2 + 12} ${y + 14} L ${x + w / 2} ${y + 28} L ${x - w / 2} ${y + 28} L ${x - w / 2 - 12} ${y + 14} Z`;
  return `<path d="${d}" fill="${glass('#ffc83a')}" filter="url(#${ID}-glass)"/><path d="${d}" fill="none" stroke="${LEAD}" stroke-width="3.4"/>` +
    text(x, y + 20, label, { font: 'Marcellus SC', size: 16, fill: LEAD, anchor: 'middle', ls: 1 });
}
const wall = (W, H) => `<rect width="${W}" height="${H}" fill="url(#${ID}-wall)"/>`;
function rays(x, y, W, H, k = 5) {
  let s = '';
  for (let i = 0; i < k; i++) { const dx = (i - (k - 1) / 2) * 90; s += `<path d="M ${x + dx - 30} ${y} L ${x + dx + 30} ${y} L ${x + dx * 2.2 + 160} ${H} L ${x + dx * 2.2 - 40} ${H} Z" fill="url(#${ID}-ray)"/>`; }
  return `<g style="mix-blend-mode:screen">${s}</g>`;
}

/* ---------------- sheet ---------------- */

function sheet() {
  const W = 1400, H = 660;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Leadlight hero turnaround and gear variants">` + wall(W, H);
  s += rays(380, 40, W, H, 4);
  [['front', 'Front', 160], ['q', 'Three-quarter', 380], ['back', 'Back', 600]].forEach(([v, lab, x], i) => {
    s += lancet(x - 100, 46, 200, 520, ['#8ab0d8', '#a0c0e0', '#8ab0d8'][i], i + 1);
    s += `<ellipse cx="${x}" cy="320" rx="120" ry="200" fill="#fff4c0" opacity=".2" filter="url(#${ID}-soft)"/>`;
    s += placeHero(`${ID}-hero-${v}`, x, 548, 420);
    s += banner(x, 590, lab.length > 6 ? 150 : 90, lab);
  });
  s += text(1060, 64, 'GEAR SETS', { font: 'Marcellus SC', size: 20, fill: '#ffd86a', anchor: 'middle', ls: 4 });
  OUTFITS.forEach((o, i) => {
    const x = 870 + i * 190, y = 300;
    s += roundel(x, y, 92, ['#c0a0e0', '#a8d8a0', '#f0c890'][i], i + 5);
    s += placeHero(`${ID}-hero-${o.key}`, x, y + 160, 300);
    s += banner(x, 500, 140, o.name.split(' ')[1]);
    const it = o.slots.split(' · ').map(t => t.split(': ')[1]);
    s += text(x, 552, it.slice(0, 2).join(' · '), { font: 'Nunito', size: 12.5, fill: '#e8dcf8', anchor: 'middle', weight: 700 });
    s += text(x, 570, it[2], { font: 'Nunito', size: 12.5, fill: '#e8dcf8', anchor: 'middle', weight: 700 });
  });
  s += text(1060, 626, 'Lead came = the ink line. Each gear piece is its own pane, so swaps never break the glazing.', { font: 'Nunito', size: 13, fill: '#b8acd0', anchor: 'middle', weight: 600 });
  return s + '</svg>';
}

/* ---------------- cast ---------------- */

function cast() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Echo the owl and Elder Hollis">` + wall(W, H);
  s += roundel(190, 250, 150, '#3a4aa0', 2);
  for (const [x, y, r] of [[120, 160, 7], [260, 150, 5], [290, 230, 6], [100, 300, 5], [250, 340, 4]]) s += `<path d="${star(x, y, r * 1.6, r * 0.6)}" fill="#fff4b0" filter="url(#${ID}-bloomS)"/>`;
  s += use(`${ID}-echo`, 60, 170, 260, 186);
  s += use(`${ID}-echo-fly`, 140, 90, 140, 100);
  s += banner(190, 430, 90, 'Echo');
  s += lancet(420, 40, 220, 420, '#c8a0d0', 4);
  s += `<ellipse cx="530" cy="250" rx="120" ry="180" fill="#fff4c0" opacity=".2" filter="url(#${ID}-soft)"/>`;
  s += placeHero(`${ID}-hollis`, 530, 448, 380);
  s += banner(530, 470, 140, 'Elder Hollis');
  return s + '</svg>';
}

/* ---------------- foes ---------------- */

function foes() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Shardling, lit and dimmed, and the Gloomshard">` + wall(W, H);
  s += roundel(180, 270, 140, '#2a6a80', 3);
  s += `<circle cx="180" cy="290" r="110" fill="url(#${ID}-haloAqua)" opacity=".5"/>`;
  s += use(`${ID}-shard`, 90, 190, 180, 180);
  // health bar as four small panes in a lead frame
  const cells = fractionCells(90, 104, 150, 22, 3, 4, 0);
  for (const c of cells) {
    const d = `M ${f1(c.x)} ${c.y} L ${f1(c.x + c.w)} ${c.y} L ${f1(c.x + c.w)} ${c.y + c.h} L ${f1(c.x)} ${c.y + c.h} Z`;
    s += `<path d="${d}" fill="${c.on ? glass('#7ff4ff') : glass('#3a3448')}"/><path d="${d}" fill="none" stroke="${LEAD}" stroke-width="4"/>`;
  }
  s += text(254, 122, '¾', { font: 'Marcellus SC', size: 26, fill: '#bff8ff' });
  s += banner(180, 430, 120, 'Shardling');
  s += text(180, 482, 'health = lit panes: 3 of 4', { font: 'Nunito', size: 12.5, fill: '#e8dcf8', anchor: 'middle', weight: 700 });
  s += `<ellipse cx="510" cy="260" rx="160" ry="200" fill="#a050ff" opacity=".22" filter="url(#${ID}-soft)"/>`;
  s += use(`${ID}-boss`, 350, 90, 320, 320);
  s += banner(510, 430, 130, 'Gloomshard');
  s += text(510, 482, 'boss sketch · dark glass, gold light leaking from cracks', { font: 'Nunito', size: 12.5, fill: '#e8dcf8', anchor: 'middle', weight: 700 });
  return s + '</svg>';
}

/* ---------------- scene: Glimmerdeep, half relit ---------------- */

let sceneCache = '';
const SCX = 760, SCY = 470, LIT_R = 470;

function litMix(hex, x, y) {
  const d = Math.hypot((x - SCX) / 1.25, y - SCY);
  const t = Math.max(0, Math.min(1, (d - LIT_R * 0.72) / (LIT_R * 0.36)));
  return t >= 1 ? grey(hex, 0.92) : t <= 0 ? hex : grey(hex, t * 0.92);
}

function mosaic(x0, y0, x1, y1, sx, sy, palette, seed, jit = 0.35) {
  const r = rng(seed); const cols = Math.ceil((x1 - x0) / sx) + 1, rows = Math.ceil((y1 - y0) / sy) + 1;
  const P = [];
  for (let j = 0; j <= rows; j++) { P.push([]); for (let i = 0; i <= cols; i++) P[j].push([x0 + i * sx + (i && i < cols ? (r() - 0.5) * sx * jit * 2 : 0), y0 + j * sy + (j && j < rows ? (r() - 0.5) * sy * jit * 2 : 0)]); }
  let s = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i];
    const cx = (a[0] + c[0]) / 2, cy = (a[1] + c[1]) / 2;
    const base = palette[Math.floor(r() * palette.length)];
    const col = litMix(base, cx, cy);
    const path = `M ${f1(a[0])} ${f1(a[1])} L ${f1(b[0])} ${f1(b[1])} L ${f1(c[0])} ${f1(c[1])} L ${f1(d[0])} ${f1(d[1])} Z`;
    s += `<path d="${path}" fill="${glass(col)}" stroke="${LEAD}" stroke-width="3.2" stroke-linejoin="round"/>`;
  }
  return s;
}

function crystalCluster(x, y, k, hue, seed) {
  const r = rng(seed); let s = '';
  const n2 = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n2; i++) {
    const ang = (i - (n2 - 1) / 2) * 0.32 + (r() - 0.5) * 0.15; const L = (70 + r() * 70) * k; const w = (16 + r() * 8) * k;
    const bx = x + (i - (n2 - 1) / 2) * w * 1.1, by = y;
    const tx = bx + Math.sin(ang) * L, ty = by - Math.cos(ang) * L;
    const px = Math.cos(ang) * w, py = Math.sin(ang) * w;
    const d = `M ${f1(bx - px)} ${f1(by - py)} L ${f1(tx - px * 0.8)} ${f1(ty - py * 0.8 + 6 * k)} L ${f1(tx)} ${f1(ty)} L ${f1(tx + px * 0.8)} ${f1(ty + py * 0.8 + 6 * k)} L ${f1(bx + px)} ${f1(by + py)} Z`;
    const mid = `M ${f1(bx)} ${f1(by)} L ${f1(tx)} ${f1(ty)}`;
    const col = litMix(hue, bx, by);
    const lit = col === hue || litMix(hue, bx, by) !== grey(hue, 0.92);
    s += `<path d="${d}" fill="${glass(col)}" stroke="${LEAD}" stroke-width="3.6" stroke-linejoin="round"/>`;
    s += `<path d="${mid}" stroke="${LEAD}" stroke-width="2.2"/>`;
    if (lit) s += `<path d="M ${f1(bx - px * 0.5)} ${f1(by - py * 0.5 - 6)} L ${f1(tx - px * 0.3)} ${f1(ty - py * 0.3 + 10)}" stroke="#ffffff" stroke-width="2" opacity=".55" stroke-linecap="round"/>`;
  }
  return s;
}

function sceneBody() {
  const W = 1400, H = 800;
  let s = '';
  // back wall: big irregular panes of violet stone glass
  s += `<g filter="url(#${ID}-glass)">${mosaic(-20, -20, W + 20, 290, 120, 80, ['#3a2a6a', '#4a3080', '#2e2860', '#55348a', '#3a3a7a'], 7, 0.4)}</g>`;
  // wall base / ledge
  s += `<path d="M 0 270 C 200 300 420 250 700 286 C 980 320 1200 260 1400 290 L 1400 330 L 0 330 Z" fill="${glass(litMix('#5a4a8a', 700, 300))}" stroke="${LEAD}" stroke-width="4"/>`;
  // floor mosaic, lit around the shrine and grey beyond
  s += `<g filter="url(#${ID}-glass)">${mosaic(-20, 300, W + 20, H + 20, 74, 46, ['#4a6ab0', '#3a8a9a', '#5a4aa0', '#3a5a9a', '#4a7ab8', '#6a5ab0'], 3, 0.38)}</g>`;
  // crystal clusters on wall and floor
  for (const [x, y, k, hue, sd] of [[120, 290, 1.1, '#3af0e0', 1], [330, 280, 0.8, '#d050ff', 2], [560, 270, 0.9, '#3af0e0', 3], [980, 280, 1, '#ff60c0', 4], [1180, 290, 1.2, '#3af0e0', 5], [1330, 280, 0.8, '#d050ff', 6], [90, 640, 1, '#d050ff', 7], [1290, 690, 1.1, '#3af0e0', 8], [460, 720, 0.7, '#3af0e0', 9], [1080, 560, 0.8, '#ff60c0', 10]]) s += `<g filter="url(#${ID}-glass)">${crystalCluster(x, y, k, hue, sd)}</g>`;
  return s;
}

function scene() {
  const W = 1400, H = 800;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Glimmerdeep cave, half relit">`;
  s += `<rect width="${W}" height="${H}" fill="#0f0b18"/>`;
  s += sceneCache;
  // light pool from the shrine
  s += `<ellipse cx="${SCX}" cy="${SCY}" rx="${LIT_R * 1.1}" ry="${LIT_R * 0.7}" fill="url(#${ID}-haloAqua)" opacity=".35" style="mix-blend-mode:screen"/>`;
  // shrine: stepped glass plinth and the Lumen in four panes, three relit
  for (const [dy, w, h, c] of [[0, 120, 30, '#6a6aa0'], [-28, 92, 28, '#8a8ac0'], [-54, 66, 24, '#a8a8d8']]) {
    const y = SCY + dy;
    s += `<g filter="url(#${ID}-glass)"><path d="M ${SCX - w} ${y} L ${SCX + w} ${y} L ${SCX + w} ${y + h} Q ${SCX} ${y + h + w * 0.2} ${SCX - w} ${y + h} Z" fill="${glass(mix(c, '#000', 0.2))}" stroke="${LEAD}" stroke-width="4"/>` +
      `<path d="${ell(SCX, y, w, w * 0.28)}" fill="${glass(c)}" stroke="${LEAD}" stroke-width="4"/></g>`;
  }
  const top = SCY - 270, base = SCY - 60, cx = SCX;
  const L = [cx, top], R1 = [cx + 52, top + 90], R2 = [cx + 40, base], L2 = [cx - 40, base], L1 = [cx - 52, top + 90], C = [cx, top + 120];
  const tri = (a, b, c) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} L ${c[0]} ${c[1]} Z`;
  const panes = [[tri(L, L1, C), '#d8ffff', true], [tri(L, R1, C), '#7ff4ff', true], [`M ${L1[0]} ${L1[1]} L ${C[0]} ${C[1]} L ${cx} ${base} L ${L2[0]} ${L2[1]} Z`, '#3ad8e8', true], [`M ${R1[0]} ${R1[1]} L ${C[0]} ${C[1]} L ${cx} ${base} L ${R2[0]} ${R2[1]} Z`, '#3a3448', false]];
  s += `<circle cx="${cx}" cy="${top + 110}" r="170" fill="url(#${ID}-haloAqua)" opacity=".9"/>`;
  // god rays
  s += `<g style="mix-blend-mode:screen" opacity=".8">`;
  for (const a of [-70, -45, -20, 20, 45, 70]) { const t = (a * Math.PI) / 180; const x2 = cx + Math.sin(t) * 420, y2 = top + 110 - Math.cos(t) * 420; s += `<path d="M ${cx} ${top + 110} L ${f1(x2 - Math.cos(t) * 26)} ${f1(y2 - Math.sin(t) * 26)} L ${f1(x2 + Math.cos(t) * 26)} ${f1(y2 + Math.sin(t) * 26)} Z" fill="#bff8ff" opacity=".16"/>`; }
  s += `</g><g filter="url(#${ID}-glass)">`;
  for (const [d, c] of panes) s += `<path d="${d}" fill="${glass(c)}" stroke="${LEAD}" stroke-width="5" stroke-linejoin="round"/>`;
  s += `</g><path d="M ${cx - 20} ${top + 40} L ${cx - 30} ${top + 96}" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>`;
  // characters: lit near the shrine, a dimmed Shardling out in the grey
  s += placeHero(`${ID}-hero-q`, 600, 600, 120);
  s += use(`${ID}-echo-fly`, 640, 460, 84, 60);
  s += use(`${ID}-shard`, 930, 530, 78, 78);
  s += `<g filter="url(#${ID}-dim)">${use(`${ID}-shard`, 1220, 430, 70, 70)}${use(`${ID}-shard`, 150, 470, 66, 66)}</g>`;
  // labels for the mechanic
  s += `<g font-family="Marcellus SC" font-size="18" fill="#d8d0e8" letter-spacing="2"><text x="1250" y="372" text-anchor="middle">still dim</text><text x="160" y="420" text-anchor="middle">still dim</text></g>`;
  // UI: the classic blue window, glazed
  const ui = 'M 380 674 L 1060 674 L 1060 778 L 380 778 Z';
  s += `<g filter="url(#${ID}-glass)"><path d="${ui}" fill="url(#${ID}-uiGlass)"/></g><path d="${ui}" fill="none" stroke="${LEAD}" stroke-width="6"/><path d="M 386 680 L 1054 680 L 1054 772 L 386 772 Z" fill="none" stroke="#ffd86a" stroke-width="2"/>`;
  s += `<path d="M 392 660 L 492 660 L 500 688 L 384 688 Z" fill="${glass('#ffc83a')}" stroke="${LEAD}" stroke-width="3.4"/>`;
  s += text(442, 680, 'Echo', { font: 'Marcellus SC', size: 18, fill: LEAD, anchor: 'middle' });
  s += text(404, 716, 'Three of the four panes are lit again. Light one more', { font: 'Nunito', size: 19, fill: '#f2eeff', weight: 700 });
  s += text(404, 746, 'and the whole cave remembers its colors.', { font: 'Nunito', size: 19, fill: '#f2eeff', weight: 700 });
  return s + '</svg>';
}

export default {
  id: ID, num: 4, name: 'Leadlight', short: 'stained glass, relit by learning',
  pitch: 'The realm is stained glass lit from behind. Lead came is the ink line, every shape is a glowing pane, and where the Lumen has failed the glass is grey until you relight it.',
  fonts: { title: 'Marcellus SC', body: 'Nunito', titleCss: 'letter-spacing:.03em' }, fontsCss: ['Marcellus SC'],
  boardCss: "--board:#15101f;--board-ink:#efe8fb;--board-accent:#ffc83a;--board-card:#1e1830;--board-line:rgba(220,200,255,.14);--board-title-font:'Marcellus SC',serif;--board-title-track:.03em",
  palette: [['#1a1424', 'Lead came'], ['#1fb0a0', 'Lumen teal'], ['#e0303c', 'Ruby'], ['#ffc83a', 'Amber'], ['#3c4cc0', 'Cobalt'], ['#8a3ae0', 'Amethyst'], ['#7ff4ff', 'Lumen light'], ['#5c5868', 'Unlit glass']],
  type: { title: 'The Lumen Crystal has Cracked', body: 'Nunito keeps the body text and digits from the current UI. <span class="num">0123456789 ¾ ⅓ ⅝</span>' },
  ground: '#3a5a9a',
  notes: {
    idea: 'Every shape is a pane of glass held in lead and lit from behind by the Lumen. Where a crystal has cracked the glass is grey, and solving riddles relights it, so progress spreads visibly across the map.',
    kids: 'It makes the story’s central promise visible on every screen (grey means “not yet”, color means “you did this”), and fractions are built in: a window is a whole made of panes, and a health bar is a row of lit panes.',
    cost: '<b>Low to medium.</b> It is the current pipeline plus a gradient per fill and a came line or two on big shapes: about 12 characters × 4 directions × 6 to 8 frames, foes as hue swaps, and backgrounds from reusable glass tiles. The dim-to-lit effect is one desaturate shader, not a second set of art; the real risk is sameness, so each region needs its own glass palette.',
  },
  compare: {
    read: [5, 'Thick dark came around bright panes is the most legible option at 48 px, even more than the current outlines.'],
    distinct: [4, 'Stained glass has been done in games, but rarely as the whole world, and never wired to a relight mechanic like this.'],
    cost: [4, 'Same flat shapes plus gradients; the dim and lit states come from one shader.'],
    fit: [5, 'The ink outline becomes the lead came. Existing code art, rules and UI windows mostly carry over.'],
  },
  render: () => {
    n = 0; grads.clear();
    const syms = figureSymbols(); sceneCache = sceneBody();
    const out = { sheet: sheet(), cast: cast(), foes: foes(), scene: scene() };
    return { ...out, defs: defs(syms), castCaption: 'Echo the owl, perched and in flight, in a star roundel, and Elder Hollis in a lancet window.', sceneCaption: 'Glimmerdeep cave, half relit: three of the Lumen’s four panes glow again and color is spreading out from the shrine, while the far tiles and the Shardlings out there are still grey. Hero, Echo and Shardlings at game scale; the dialog is the classic blue menu window, glazed.' };
  },
};
