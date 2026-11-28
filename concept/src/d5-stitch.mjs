// 05 Hearthstitch: a felt-and-thread world. Characters are plush felt pieces held together with
// visible running stitches and folk embroidery; the ground is a patchwork quilt; a cracked Lumen is
// a tear in the cloth, and solving riddles darns it closed.
import { hero, echo, wren, shardling, gloomshard, circ, ell, mirror, OUTFITS, rng } from './rig.mjs';
import { symbol, use, placeHero, text, scatter, fractionCells, star, blob, bumpy, f1, HERO_VB } from './kit.mjs';

const ID = 'd5';
let n = 0; const uid = () => `${ID}s${++n}`;

const PAL = {
  skin: '#f2c8a2', skinDark: '#dcaa84', hair: '#e06a3a', hairDark: '#b04a28', hairLine: '#8a3a1e',
  tunic: '#2a9a8a', tunicDark: '#1e7268', tunicAlt: '#7aa040', trim: '#f0b840', trimAlt: '#d8b070',
  pants: '#3a4a8a', pantsDark: '#2c3a6e', boot: '#8a5a3a', bootDark: '#6a4028', bootLight: '#a8744a',
  cape: '#c8423e', capeLight: '#e0604a', belt: '#6a4028', metal: '#f0c040', metalDark: '#5a5068',
  leather: '#b07a44', leatherLight: '#cc9a62', crystal: '#8ae8e0', eye: '#2a1e2e', iris: '#2a9a8a', shine: '#ffffff', blush: '#f49088',
  ink: '#3a2430', fold: '#00000030',
  robe: '#5a4aa0', robeTrim: '#f0b840', sash: '#c8423e', hat: '#383a80', hatDark: '#2a2c66', hatBand: '#f0b840', bookCover: '#a83040', page: '#fbf0d8', pageInk: '#8a7a6a', glow: '#ffe28a',
  hood: '#5a9a44', hoodDark: '#3e7430', wood: '#a06a3a', band: '#5a3a22', stone: '#a8a0a0',
  vest: '#7a4a2e', knit: '#c8423e', knitCuff: '#f6ecd8', scarf: '#f0b840', scarfStripe: '#c8423e',
  owl: '#c49058', owlDark: '#8e6038', owlBelly: '#f4e2c0', owlMark: '#8e6038', owlFace: '#fbf0dc', owlEye: '#f0b840', beak: '#e88a3a', quill: '#fff8ec',
  hairWren: '#4a2e22', hairWrenDark: '#32201a', pantsWren: '#4a3a5a', bootWren: '#5a3a2a', dress: '#d86a7e', apron: '#fbf0d8', apronDark: '#ead8b8', flour: '#ffffff',
  skinWren: '#a86e4a', skinWrenDark: '#8a5638', trayWood: '#a06a3a', bread: '#d8904a', mouth: '#7a2a35', freckle: '#6a3a22', kerchief: '#2a9a8a',
  crystalDark: '#3a9a94', crystalLight: '#d4fbf4', facetLine: '#ffffff',
  gloom: '#3a2a50', boss: '#6a4a9a', bossDark: '#463070', bossLight: '#9a80c8', bossEye: '#f0c040', crackLight: '#f0c040',
};
const PATTERN = { tunic: 'flowers', cape: 'chevron', robe: 'stars', apron: 'cross', dress: 'flowers', cloak: 'leaves', robeH: 'stars', hood: 'leaves', scarf: 'stripes', knit: 'knit' };

const lum = hex => { const a = parseInt(hex.slice(1), 16); return (0.3 * ((a >> 16) & 255) + 0.59 * ((a >> 8) & 255) + 0.11 * (a & 255)) / 255; };
const thread = hex => (lum(hex) < 0.55 ? '#fff1d8' : '#5a3a2e');

function felt(d, col, o = {}) {
  const pat = o.pattern ? `<path d="${d}" fill="url(#${ID}-p-${o.pattern})" opacity=".9"/>` : '';
  return `<g filter="url(#${ID}-${o.f || 'felt'})"><path d="${d}" fill="${col}" stroke="${col}" stroke-width="${o.grow ?? 7}" stroke-linejoin="round"/>${pat}<path d="${d}" fill="url(#${ID}-shade)" stroke="url(#${ID}-shade)" stroke-width="${o.grow ?? 7}"/></g>` +
    (o.stitch === false ? '' : `<path d="${d}" fill="none" stroke="${thread(col)}" stroke-width="${o.sw || 1.9}" stroke-dasharray="${o.dash || '5 4'}" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`);
}

function paint(parts) {
  let s = '';
  for (const p of parts) {
    if (p.line) {
      // lines become backstitch in dark thread
      const col = p.m === 'ink' ? '#3a2430' : p.m === 'facetLine' ? '#ffffffaa' : p.m === 'crackLight' ? '#f0c040' : '#3a243088';
      s += `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${f1(p.w * 1.1)}" stroke-dasharray="${p.tag === 'face' ? '6 2.5' : '7 4'}" stroke-linecap="round" stroke-linejoin="round"/>`;
      continue;
    }
    if (p.tag === 'halo') { s += `<path d="${p.d}" fill="url(#${ID}-halo)"/>`; continue; }
    if (p.tag === 'specs') { s += `<path d="${p.d}" fill="none" stroke="#5a5068" stroke-width="2.4"/>`; continue; }
    const col = PAL[p.m] || '#f0f';
    if (p.tag === 'face') {
      if (p.m === 'eye') { s += `<path d="${p.d}" fill="${col}"/><path d="${p.d}" fill="url(#${ID}-p-satin)" opacity=".5"/>`; continue; }
      if (p.m === 'iris') { s += `<path d="${p.d}" fill="${col}"/><path d="${p.d}" fill="url(#${ID}-p-satin)" opacity=".45"/>`; continue; }
      if (p.m === 'shine') { s += `<path d="${p.d}" fill="#fffaf0"/>`; continue; }
      if (p.m === 'blush') { s += felt(p.d, col, { grow: 2, stitch: false, f: 'feltS' }); continue; }
      s += `<path d="${p.d}" fill="${col}"/>`;
      continue;
    }
    if (p.tag === 'glow') { s += `<path d="${p.d}" fill="#fff6c0" filter="url(#${ID}-glowf)"/>`; continue; }
    const small = ['shine', 'flour', 'freckle'].includes(p.m) || /^glaze|^btn|pebble|hatStar/.test(p.id);
    const key = p.id === 'cloak' ? 'cloak' : p.m;
    s += felt(p.d, col, { pattern: small ? null : PATTERN[key], grow: small ? 2 : 7, stitch: !small && p.m !== 'shine' });
  }
  return s;
}

const plush = body => `<g transform="translate(120 342) scale(1.06 .95) translate(-120 -342)">${body}</g>`;
const contact = `<ellipse cx="120" cy="344" rx="66" ry="10" fill="#3a2430" opacity=".25" filter="url(#${ID}-softS)"/>`;

function figureSymbols() {
  let s = '';
  for (const v of ['front', 'q', 'back']) s += symbol(`${ID}-hero-${v}`, HERO_VB, contact + plush(paint(hero(v))));
  for (const o of OUTFITS) s += symbol(`${ID}-hero-${o.key}`, HERO_VB, contact + plush(paint(hero('front', o.key))));
  s += symbol(`${ID}-echo`, '-40 0 280 200', `<ellipse cx="100" cy="190" rx="46" ry="7" fill="#3a2430" opacity=".25" filter="url(#${ID}-softS)"/>` + paint(echo('perch')));
  s += symbol(`${ID}-echo-fly`, '-40 0 280 200', paint(echo('fly')));
  s += symbol(`${ID}-wren`, HERO_VB, contact + plush(paint(wren())));
  s += symbol(`${ID}-shard`, '0 0 200 200', `<ellipse cx="100" cy="190" rx="42" ry="7" fill="#3a2430" opacity=".25" filter="url(#${ID}-softS)"/>` + paint(shardling()));
  s += symbol(`${ID}-boss`, '0 0 360 360', paint(gloomshard()));
  return s;
}

/* ---------------- fabric patterns ---------------- */

const fabrics = new Map();
function fabric(kind, base, accent) {
  const key = `${kind}|${base}|${accent}`;
  if (!fabrics.has(key)) fabrics.set(key, { id: `${ID}-f${fabrics.size}`, kind, base, accent });
  return `url(#${fabrics.get(key).id})`;
}
function fabricDefs() {
  let s = '';
  for (const { id, kind, base, accent } of fabrics.values()) {
    if (kind === 'gingham') s += `<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${base}"/><rect width="10" height="20" fill="${accent}" opacity=".35"/><rect width="20" height="10" fill="${accent}" opacity=".35"/></pattern>`;
    else if (kind === 'dots') s += `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${base}"/><circle cx="4.5" cy="4.5" r="2.4" fill="${accent}"/><circle cx="13.5" cy="13.5" r="2.4" fill="${accent}"/></pattern>`;
    else if (kind === 'floral') s += `<pattern id="${id}" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="${base}"/>${[[9, 9], [26, 25]].map(([x, y]) => [0, 72, 144, 216, 288].map(a => `<circle cx="${f1(x + 3.2 * Math.cos(a * Math.PI / 180))}" cy="${f1(y + 3.2 * Math.sin(a * Math.PI / 180))}" r="2.2" fill="${accent}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.6" fill="#f0c040"/>`).join('')}<path d="M 22 8 q 3 -3 6 0 M 6 26 q 3 -3 6 0" stroke="#4a7a3a" stroke-width="1.4" fill="none"/></pattern>`;
    else if (kind === 'cord') s += `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${base}"/><rect width="3" height="8" fill="${accent}" opacity=".35"/></pattern>`;
    else if (kind === 'herring') s += `<pattern id="${id}" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="${base}"/><path d="M 0 12 L 8 0 M 8 0 L 16 12" stroke="${accent}" stroke-width="2.2" opacity=".5"/></pattern>`;
    else s += `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${base}"/></pattern>`;
  }
  return s;
}

function defs() {
  return `
  <filter id="${ID}-felt" x="-15%" y="-15%" width="135%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="5" result="fib"/>
    <feDisplacementMap in="SourceGraphic" in2="fib" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="fuzz"/>
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="8" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".28 0 0 0 .78  .28 0 0 0 .78  .28 0 0 0 .78  0 0 0 0 1" result="g"/>
    <feBlend in="fuzz" in2="g" mode="multiply" result="t0"/>
    <feComposite in="t0" in2="fuzz" operator="in" result="t"/>
    <feDropShadow in="t" dx="1.6" dy="3" stdDeviation="2.4" flood-color="#3a2430" flood-opacity=".35"/>
  </filter>
  <filter id="${ID}-feltS" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="5" result="fib"/>
    <feDisplacementMap in="SourceGraphic" in2="fib" scale="2" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="${ID}-cloth" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".3 0 0 0 .76  .3 0 0 0 .76  .3 0 0 0 .76  0 0 0 0 1" result="g"/>
    <feBlend in="SourceGraphic" in2="g" mode="multiply" result="m"/>
    <feComposite in="m" in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="${ID}-glowf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="${ID}-softS" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="${ID}-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
  <radialGradient id="${ID}-shade" cx=".3" cy=".25" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1420" stop-opacity=".3"/></radialGradient>
  <radialGradient id="${ID}-halo"><stop offset="0" stop-color="#fff2b8" stop-opacity=".9"/><stop offset=".5" stop-color="#ffd060" stop-opacity=".3"/><stop offset="1" stop-color="#ffb040" stop-opacity="0"/></radialGradient>
  <radialGradient id="${ID}-haloAqua"><stop offset="0" stop-color="#e6fffb" stop-opacity=".9"/><stop offset=".45" stop-color="#8ae8e0" stop-opacity=".35"/><stop offset="1" stop-color="#8ae8e0" stop-opacity="0"/></radialGradient>
  <pattern id="${ID}-p-flowers" width="30" height="30" patternUnits="userSpaceOnUse">${[[8, 8, '#f6e2a0'], [23, 22, '#fff1d8']].map(([x, y, c]) => [0, 72, 144, 216, 288].map(a => `<circle cx="${f1(x + 3 * Math.cos(a * Math.PI / 180))}" cy="${f1(y + 3 * Math.sin(a * Math.PI / 180))}" r="1.6" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.3" fill="#e05a4a"/>`).join('')}</pattern>
  <pattern id="${ID}-p-chevron" width="18" height="12" patternUnits="userSpaceOnUse"><path d="M 0 9 L 4.5 4 L 9 9 L 13.5 4 L 18 9" fill="none" stroke="#f6d27a" stroke-width="1.6" stroke-dasharray="3 2"/></pattern>
  <pattern id="${ID}-p-stars" width="28" height="28" patternUnits="userSpaceOnUse"><path d="${star(8, 8, 3.6, 1.5)}" fill="#f6d27a"/><path d="${star(22, 21, 2.6, 1.1)}" fill="#fff1d8"/></pattern>
  <pattern id="${ID}-p-cross" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M 4 4 L 10 10 M 10 4 L 4 10" stroke="#d86a7e" stroke-width="1.6" opacity=".6"/></pattern>
  <pattern id="${ID}-p-leaves" width="24" height="20" patternUnits="userSpaceOnUse"><path d="M 4 14 Q 8 6 14 6 Q 10 14 4 14 Z" fill="#8ac060" opacity=".7"/><path d="M 16 18 Q 18 12 22 11" stroke="#2e5a24" stroke-width="1.2" fill="none" stroke-dasharray="2 1.5"/></pattern>
  <pattern id="${ID}-p-stripes" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="12" height="4" fill="#fff1d8" opacity=".6"/></pattern>
  <pattern id="${ID}-p-knit" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M 0 0 L 4 6 L 8 0" fill="none" stroke="#00000030" stroke-width="1.4"/></pattern>
  <pattern id="${ID}-p-satin" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="3" height="1" fill="#ffffff" opacity=".35"/></pattern>
  ${figureSymbols()}`;
}

/* ---------------- boards ---------------- */

function linen(W, H, col = '#efe2c8') {
  return `<rect width="${W}" height="${H}" fill="${col}" filter="url(#${ID}-cloth)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#${ID}-weave)" opacity=".5"/>` +
    `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="18" fill="none" stroke="#b8865a" stroke-width="2.4" stroke-dasharray="8 6"/>`;
}
function hoop(cx, cy, r, inner) {
  // an embroidery hoop: wooden rings with a little brass screw on top
  const c = uid();
  return `<clipPath id="${c}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#${c})"><rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="${inner}" filter="url(#${ID}-cloth)"/></g>` +
    `<circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="none" stroke="#c89060" stroke-width="12"/><circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="none" stroke="#8a5a34" stroke-width="1.5" stroke-dasharray="1 0"/><circle cx="${cx}" cy="${cy}" r="${r + 1}" fill="none" stroke="#a8703f" stroke-width="2"/>` +
    `<rect x="${cx - 10}" y="${cy - r - 22}" width="20" height="14" rx="3" fill="#d8b050" stroke="#8a6a20" stroke-width="1.5"/>`;
}
function tagLabel(x, y, s, w = 130, col = '#c8423e') {
  return felt(`M ${x - w / 2} ${y} L ${x + w / 2} ${y} L ${x + w / 2} ${y + 30} L ${x - w / 2} ${y + 30} Z`, col, { grow: 4 }) +
    text(x, y + 22, s, { font: 'Grandstander', size: 17, fill: '#fff6e6', anchor: 'middle', weight: 700 });
}

function sheet() {
  const W = 1400, H = 660;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hearthstitch hero turnaround and gear variants">` + linen(W, H);
  s += text(54, 70, 'The Apprentice, in felt', { font: 'Grandstander', size: 34, fill: '#5a3a2e', weight: 800 });
  s += text(56, 96, 'every piece is cut felt held on with running stitch · patterns are embroidered on', { font: 'Baloo 2', size: 15, fill: '#7a5a46', weight: 600 });
  // a stitched baseline like a sampler
  s += `<path d="M 50 568 L 740 568" stroke="#b8865a" stroke-width="2.4" stroke-dasharray="10 6"/>`;
  [['front', 'Front', 160], ['q', 'Three-quarter', 390], ['back', 'Back', 620]].forEach(([v, lab, x]) => {
    s += placeHero(`${ID}-hero-${v}`, x, 566, 420);
    s += tagLabel(x, 588, lab, lab.length > 6 ? 150 : 96);
  });
  s += text(1072, 70, 'Gear swaps', { font: 'Grandstander', size: 28, fill: '#5a3a2e', anchor: 'middle', weight: 800 });
  OUTFITS.forEach((o, i) => {
    const x = 880 + i * 192, y = 290;
    s += hoop(x, y, 86, ['#d8c8e8', '#d0e2c0', '#f2dcc0'][i]);
    s += placeHero(`${ID}-hero-${o.key}`, x, y + 170, 300);
    s += tagLabel(x, 488, o.name.split(' ')[1], 140, ['#5a4aa0', '#5a9a44', '#c8423e'][i]);
    const it = o.slots.split(' · ').map(t => t.split(': ')[1]);
    s += text(x, 542, it.slice(0, 2).join(' · '), { font: 'Baloo 2', size: 13.5, fill: '#5a3a2e', anchor: 'middle', weight: 600 });
    s += text(x, 560, it[2], { font: 'Baloo 2', size: 13.5, fill: '#5a3a2e', anchor: 'middle', weight: 600 });
  });
  s += text(1072, 612, 'Gear = sewn-on pieces. A new hat is one felt shape plus its stitches.', { font: 'Baloo 2', size: 14, fill: '#7a5a46', anchor: 'middle', weight: 600 });
  return s + '</svg>';
}

function cast() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Echo the owl and Wren the baker">` + linen(W, H, '#f0e6d0');
  s += hoop(200, 270, 160, '#d8e4ec');
  s += use(`${ID}-echo`, 70, 180, 260, 186);
  s += use(`${ID}-echo-fly`, 140, 100, 150, 107);
  s += tagLabel(200, 456, 'Echo', 90, '#8e6038');
  s += placeHero(`${ID}-wren`, 530, 440, 380);
  s += tagLabel(530, 456, 'Wren the baker', 160, '#d86a7e');
  return s + '</svg>';
}

function foes() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Shardling and Gloomshard">` + linen(W, H, '#d8cce0');
  s += hoop(180, 280, 130, '#3a3a5a');
  s += `<circle cx="180" cy="290" r="100" fill="url(#${ID}-haloAqua)" opacity=".5"/>`;
  s += use(`${ID}-shard`, 90, 200, 180, 180);
  // health bar: four buttons sewn onto a ribbon, three still bright
  s += felt('M 70 96 L 290 96 L 290 132 L 70 132 Z', '#5a4a6a', { grow: 4 });
  fractionCells(82, 102, 170, 24, 3, 4, 8).forEach(c => {
    const cx = c.x + c.w / 2, cy = c.y + 12;
    s += `<circle cx="${f1(cx)}" cy="${cy}" r="12" fill="${c.on ? '#8ae8e0' : '#4a3e58'}" stroke="${c.on ? '#3a9a94' : '#3a3048'}" stroke-width="2"/>` +
      `<circle cx="${f1(cx - 4)}" cy="${cy - 4}" r="2" fill="#2a2030"/><circle cx="${f1(cx + 4)}" cy="${cy - 4}" r="2" fill="#2a2030"/><circle cx="${f1(cx - 4)}" cy="${cy + 4}" r="2" fill="#2a2030"/><circle cx="${f1(cx + 4)}" cy="${cy + 4}" r="2" fill="#2a2030"/>` +
      (c.on ? `<path d="M ${f1(cx - 4)} ${cy - 4} L ${f1(cx + 4)} ${cy + 4} M ${f1(cx + 4)} ${cy - 4} L ${f1(cx - 4)} ${cy + 4}" stroke="#fff1d8" stroke-width="1.6"/>` : '');
  });
  s += text(300, 124, '¾', { font: 'Grandstander', size: 28, fill: '#3a2430', weight: 800 });
  s += tagLabel(180, 448, 'Shardling', 130, '#3a9a94');
  s += text(180, 502, 'health = buttons still sewn on: 3 of 4', { font: 'Baloo 2', size: 13.5, fill: '#3a2430', anchor: 'middle', weight: 700 });
  s += `<ellipse cx="510" cy="270" rx="160" ry="190" fill="#6a4a9a" opacity=".22" filter="url(#${ID}-soft)"/>`;
  s += use(`${ID}-boss`, 350, 96, 320, 320);
  s += tagLabel(510, 448, 'Gloomshard', 140, '#463070');
  s += text(510, 502, 'boss sketch · gold thread shows where it’s fraying', { font: 'Baloo 2', size: 13.5, fill: '#3a2430', anchor: 'middle', weight: 700 });
  return s + '</svg>';
}

/* ---------------- scene: Emberfall lane in patchwork ---------------- */

function patchwork(x0, y0, x1, y1, size, pick, seed) {
  const r = rng(seed); let s = '', seams = '';
  for (let y = y0; y < y1; y += size * 0.62) for (let x = x0; x < x1; x += size) {
    const cx = x + size / 2, cy = y + size * 0.31;
    const f = pick(cx, cy, r);
    const d = `M ${x} ${f1(y)} L ${x + size} ${f1(y)} L ${x + size} ${f1(y + size * 0.62)} L ${x} ${f1(y + size * 0.62)} Z`;
    s += `<path d="${d}" fill="${f}"/>`;
    seams += `M ${x + 5} ${f1(y + 5)} L ${x + size - 5} ${f1(y + 5)} L ${x + size - 5} ${f1(y + size * 0.62 - 5)} L ${x + 5} ${f1(y + size * 0.62 - 5)} Z `;
  }
  return `<g filter="url(#${ID}-cloth)">${s}</g><path d="${seams}" fill="none" stroke="#fff1d8" stroke-width="1.8" stroke-dasharray="5 4" opacity=".8"/>`;
}

function feltHouse(x, y, w, h, wall, roof, o = {}) {
  let s = felt(`M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`, wall, { pattern: null });
  for (const wx of o.windows || []) {
    s += felt(`M ${x + wx} ${y + 34} L ${x + wx + 40} ${y + 34} L ${x + wx + 40} ${y + 74} L ${x + wx} ${y + 74} Z`, '#ffd878', { grow: 4 });
    s += `<path d="M ${x + wx + 20} ${y + 34} L ${x + wx + 20} ${y + 74} M ${x + wx} ${y + 54} L ${x + wx + 40} ${y + 54}" stroke="#7a4a2e" stroke-width="3" stroke-dasharray="4 2"/>`;
    s += `<circle cx="${x + wx + 20}" cy="${y + 54}" r="40" fill="url(#${ID}-halo)" opacity=".5"/>`;
  }
  if (o.door !== undefined) {
    const X = x + o.door;
    s += felt(`M ${X} ${y + h} L ${X} ${y + h - 50} Q ${X + 22} ${y + h - 74} ${X + 44} ${y + h - 50} L ${X + 44} ${y + h} Z`, '#7a4a2e', { grow: 4 });
    s += `<circle cx="${X + 34}" cy="${y + h - 24}" r="4.5" fill="#f0c040" stroke="#8a6a20" stroke-width="1.2"/><path d="M ${X + 32} ${y + h - 26} L ${X + 36} ${y + h - 22} M ${X + 36} ${y + h - 26} L ${X + 32} ${y + h - 22}" stroke="#8a6a20" stroke-width="1"/>`;
  }
  const rh = o.roofH || 70;
  const rd = `M ${x - 16} ${y + 8} L ${x + 16} ${y - rh} L ${x + w - 16} ${y - rh} L ${x + w + 16} ${y + 8} Z`;
  s += felt(rd, roof, { pattern: null });
  // scalloped felt shingles, each row stitched on
  for (let r2 = 0; r2 < 3; r2++) {
    const yy = y - rh + 26 + r2 * 26; const t = (yy - (y - rh)) / (rh + 8);
    const xl = x + 16 - 32 * t, xr = x + w - 16 + 32 * t; const k = Math.max(4, Math.round((xr - xl) / 26));
    let d = `M ${f1(xl)} ${f1(yy - 12)} L ${f1(xr)} ${f1(yy - 12)} L ${f1(xr)} ${f1(yy)} `;
    for (let i = k; i > 0; i--) { const a = xl + ((xr - xl) * i) / k, b = xl + ((xr - xl) * (i - 1)) / k; d += `Q ${f1((a + b) / 2)} ${f1(yy + 12)} ${f1(b)} ${f1(yy)} `; }
    s += felt(d + 'Z', r2 % 2 ? roof : mixc(roof, '#000000', 0.12), { grow: 3, dash: '4 3' });
  }
  if (o.extra) s += o.extra;
  return s;
}
function mixc(hex, to, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  return '#' + [16, 8, 0].map(sh => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t).toString(16).padStart(2, '0')).join('');
}
function pomTree(x, y, r, seed, col) {
  let s = `<ellipse cx="${x + 6}" cy="${y + 6}" rx="${r * 0.8}" ry="${r * 0.24}" fill="#3a2430" opacity=".22" filter="url(#${ID}-softS)"/>`;
  s += felt(`M ${x - 7} ${y + 4} L ${x - 5} ${y - r * 0.6} L ${x + 5} ${y - r * 0.6} L ${x + 7} ${y + 4} Z`, '#8a5a3a', { grow: 3 });
  s += felt(blob(x, y - r * 0.95, r, r * 0.86, seed, 10, 0.1), col, { pattern: 'leaves' });
  const rr = rng(seed);
  for (let i = 0; i < 4; i++) s += `<circle cx="${f1(x - r * 0.5 + rr() * r)}" cy="${f1(y - r * 1.4 + rr() * r * 0.9)}" r="5" fill="#e0503e" stroke="#9a2a2a" stroke-width="1.2"/>`;
  return s;
}

function scene() {
  const W = 1400, H = 800;
  fabrics.clear();
  const grass = ['#8ab860', '#7aaa52', '#9cc46a', '#6e9e4a'], accents = ['#c8e08a', '#5a8a3a', '#f6efd8', '#e8c870'];
  const pathCol = ['#e2c08a', '#d8b47a', '#ecd0a0'];
  let body = '';
  // sky band and quilted hills behind the village
  body += `<rect width="${W}" height="${H}" fill="#bcdcec" filter="url(#${ID}-cloth)"/>`;
  body += felt(bumpy(-40, 760, 230, 120, 4, 3), '#9cc46a', { pattern: null, dash: '6 5' }) + felt(bumpy(600, 1460, 230, 130, 4, 9), '#7aaa52', { pattern: null, dash: '6 5' });
  body += felt(blob(240, 70, 90, 30, 3), '#fbf4e6', { grow: 4 }) + felt(blob(1040, 90, 110, 34, 5), '#fbf4e6', { grow: 4 }) + felt(circ(1260, 70, 40), '#f6d060', { grow: 4 });
  // the quilt ground: grass patches, a sandy lane of patches, the square
  const pick = (cx, cy, r) => {
    const onLane = Math.abs(cy - (470 + (cx - 700) * 0.0)) < 70 || (Math.hypot((cx - 1060) / 1.6, cy - 520) < 120);
    if (onLane) return fabric(['gingham', 'cord', 'herring'][Math.floor(r() * 3)], pathCol[Math.floor(r() * 3)], '#b8865a');
    const u = r(); const kind = u < 0.42 ? 'plain' : u < 0.62 ? 'cord' : u < 0.76 ? 'gingham' : u < 0.9 ? 'floral' : 'dots';
    const base = grass[Math.floor(r() * 4)];
    return fabric(kind, base, kind === 'floral' ? '#f6efd8' : mixc(base, '#2e5a24', 0.35));
  };
  body += patchwork(0, 220, W, H + 60, 110, pick, 7);
  // a felt stream with running-stitch ripples
  const stream = 'M 0 640 C 160 610 260 680 400 660 C 520 642 560 700 640 800 L 520 800 C 470 730 420 710 360 716 C 240 726 140 680 0 700 Z';
  body += felt(stream, '#5aa0d0', { pattern: null, dash: '6 4' });
  body += `<path d="M 40 660 C 100 650 160 664 220 676 M 260 690 C 320 694 360 684 420 690 M 470 720 C 500 740 520 760 540 790" fill="none" stroke="#e8f6ff" stroke-width="2.4" stroke-dasharray="7 5" stroke-linecap="round"/>`;
  // houses: Wren's bakery, a cottage, the elder's house
  body += feltHouse(60, 250, 230, 130, '#f2e0c0', '#c8423e', { windows: [26, 160], door: 94, roofH: 64 });
  body += feltHouse(340, 230, 260, 140, '#f6e6c8', '#e08a3a', { windows: [30, 190], door: 110, roofH: 66,
    extra: felt(ell(470, 214, 34, 18), '#f0b840', { grow: 4 }) + felt(ell(470, 214, 16, 8), '#c86a2e', { grow: 3, stitch: false }) + text(470, 190, 'BAKERY', { font: 'Grandstander', size: 15, fill: '#7a3a22', anchor: 'middle', weight: 800 }) });
  body += feltHouse(1150, 240, 220, 130, '#efdcbc', '#5a4aa0', { windows: [24, 152], door: 88, roofH: 62 });
  for (const [x, y, r, sd, c] of [[316, 400, 46, 3, '#5a9a44'], [640, 380, 42, 5, '#6aaa4a'], [1120, 400, 44, 7, '#4e8e3e'], [80, 520, 50, 9, '#5a9a44'], [1320, 560, 54, 11, '#6aaa4a']]) body += pomTree(x, y, r, sd, c);
  // yarn bunting across the lane
  body += `<path d="M 290 236 Q 470 300 640 250" fill="none" stroke="#7a4a2e" stroke-width="2"/>`;
  for (let i = 1; i < 10; i++) { const t = i / 10; const x = (1 - t) * (1 - t) * 290 + 2 * (1 - t) * t * 470 + t * t * 640; const y = (1 - t) * (1 - t) * 236 + 2 * (1 - t) * t * 300 + t * t * 250; body += felt(`M ${f1(x - 11)} ${f1(y)} L ${f1(x + 11)} ${f1(y)} L ${f1(x)} ${f1(y + 22)} Z`, ['#c8423e', '#f0b840', '#2a9a8a', '#5a4aa0'][i % 4], { grow: 2, dash: '3 2' }); }
  // the square: a round rug, the pedestal, and the Lumen torn and half darned
  const CX = 1060, CY = 540;
  body += felt(ell(CX, CY + 20, 190, 72), '#c8423e', { pattern: null, dash: '7 5' }) + felt(ell(CX, CY + 20, 160, 58), '#f0b840', { pattern: null, dash: '5 4' }) + felt(ell(CX, CY + 20, 130, 46), '#2a9a8a', { pattern: 'flowers', dash: '5 4' });
  body += `<circle cx="${CX}" cy="${CY - 120}" r="150" fill="url(#${ID}-haloAqua)" opacity=".75"/>`;
  body += felt(`M ${CX - 70} ${CY} L ${CX + 70} ${CY} L ${CX + 56} ${CY - 50} L ${CX - 56} ${CY - 50} Z`, '#a8a0a8', { pattern: null }) + felt(ell(CX, CY - 52, 66, 16), '#c8c0c8', { grow: 4 });
  const crys = `M ${CX} ${CY - 250} L ${CX + 48} ${CY - 160} L ${CX + 34} ${CY - 62} L ${CX - 34} ${CY - 62} L ${CX - 48} ${CY - 160} Z`;
  body += felt(crys, '#8ae8e0', { pattern: null });
  body += `<path d="${crys}" fill="url(#${ID}-p-satin)" opacity=".8"/>`;
  // the tear: a dark gap, half of it already darned shut with cross stitches
  body += `<path d="M ${CX - 6} ${CY - 236} L ${CX + 8} ${CY - 196} L ${CX - 10} ${CY - 156} L ${CX + 10} ${CY - 116} L ${CX - 2} ${CY - 70}" fill="none" stroke="#2a2030" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  let darn = '';
  for (let i = 0; i < 7; i++) { const yy = CY - 228 + i * 12; darn += `M ${CX - 12} ${yy} L ${CX + 14} ${yy + 8} M ${CX + 14} ${yy} L ${CX - 12} ${yy + 8} `; }
  body += `<path d="${darn}" stroke="#f0c040" stroke-width="2.4" stroke-linecap="round"/>`;
  body += `<path d="M ${CX + 30} ${CY - 120} C ${CX + 80} ${CY - 140} ${CX + 110} ${CY - 90} ${CX + 140} ${CY - 110}" fill="none" stroke="#f0c040" stroke-width="2" stroke-dasharray="1 0"/>`;
  body += `<g transform="rotate(-30 ${CX + 146} ${CY - 112})"><path d="M ${CX + 128} ${CY - 112} L ${CX + 168} ${CY - 112}" stroke="#c8c8d8" stroke-width="3" stroke-linecap="round"/><ellipse cx="${CX + 164}" cy="${CY - 112}" rx="3" ry="1.3" fill="#fff"/></g>`;
  // characters at game scale
  body += placeHero(`${ID}-wren`, 470, 386, 100);
  body += placeHero(`${ID}-hero-q`, 900, 560, 118);
  body += use(`${ID}-echo-fly`, 930, 410, 88, 63);
  body += use(`${ID}-shard`, 1230, 520, 74, 74);
  // dialog: a stitched felt banner
  body += felt('M 390 680 L 1010 680 L 1010 778 L 390 778 Z', '#fbf0d8', { pattern: null, dash: '6 4' });
  body += felt('M 406 664 L 506 664 L 506 692 L 406 692 Z', '#8e6038', { grow: 4 });
  body += text(456, 684, 'Echo', { font: 'Grandstander', size: 17, fill: '#fff6e6', anchor: 'middle', weight: 800 });
  body += text(414, 718, 'The Lumen tore into 4 equal strips and 2 are mended.', { font: 'Baloo 2', size: 19, fill: '#3a2430', weight: 700 });
  body += text(414, 748, 'Is it half mended, or more than half?', { font: 'Baloo 2', size: 19, fill: '#3a2430', weight: 700 });
  const pre = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Emberfall lane as a felt and patchwork quilt">`;
  return { svg: pre + body + '</svg>', fabricDefs: fabricDefs() };
}

export default {
  id: ID, num: 5, name: 'Hearthstitch', short: 'felt, thread and patchwork quilt',
  pitch: 'A handmade felt world sewn onto a patchwork quilt. Running stitches hold every piece together, and a cracked Lumen is a tear that riddles darn shut.',
  fonts: { title: 'Grandstander', body: 'Baloo 2', titleCss: 'font-weight:800' }, fontsCss: ['Grandstander:wght@700;800', 'Baloo 2:wght@500;600;700'],
  boardCss: "--board:#e9dcc2;--board-ink:#4a2e26;--board-accent:#c8423e;--board-card:#f4ead6;--board-line:rgba(90,58,46,.16);--board-title-font:'Grandstander',sans-serif",
  palette: [['#efe2c8', 'Linen'], ['#c8423e', 'Hearth red'], ['#2a9a8a', 'Teal felt'], ['#f0b840', 'Mustard'], ['#7aaa52', 'Meadow'], ['#5a4aa0', 'Plum'], ['#8ae8e0', 'Lumen satin'], ['#fff1d8', 'Cream thread']],
  type: { title: 'The Lumen Crystal has cracked!', body: 'Baloo 2 is round and friendly but still clear. <span class="num">0123456789 ¾ ⅓ ⅝</span>' },
  typeInk: '#4a2e26',
  ground: '#7aaa52',
  notes: {
    idea: 'Characters are plush felt pieces held on with running stitches and folk embroidery. The ground is a patchwork quilt whose seams follow the tile grid, and a cracked Lumen is a tear that riddles darn shut.',
    kids: 'It is the coziest, most toy-like option, and mending is a gentle metaphor for learning from mistakes. Quilt patterns also give natural spots for counting, symmetry and fraction puzzles.',
    cost: '<b>High.</b> Felt fuzz, stitches and patterns must look handmade at every size, and stitch dashes shimmer when sprites scale; expect cut-out rigs for about 12 characters plus a library of 20 to 30 fabric tiles. A pre-rendered 3D pipeline would get the plush look more cheaply, but that is a different engine plan, and older kids may find the style too young.',
  },
  compare: {
    read: [3, 'Big plush shapes read well; stitches and patterns turn to noise below 48 px and need a simpler sprite pass.'],
    distinct: [4, 'Felt and yarn games exist, but the quilt-grid world and mending-as-healing are fresh.'],
    cost: [2, 'Texture-heavy at every size; stitch lines need care to avoid shimmer.'],
    fit: [2, 'Shapes carry over, but outlines become stitches and flat shading becomes soft fabric.'],
  },
  render: () => {
    n = 0;
    const sc = scene();
    return { defs: defs() + sc.fabricDefs + `<pattern id="${ID}-weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 H4 M2 0 V4" stroke="#00000010" stroke-width="1"/></pattern>`, sheet: sheet(), cast: cast(), foes: foes(), scene: sc.svg,
      castCaption: 'Echo the owl, perched and in flight, in an embroidery hoop, and Wren the baker.',
      sceneCaption: 'Emberfall’s lane as a quilt: patchwork ground tiles, felt houses with button doorknobs, Wren at her bakery, and the Lumen torn and half darned in gold thread. Hero, Echo and a Shardling at game scale.' };
  },
};
