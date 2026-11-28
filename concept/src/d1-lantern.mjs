// 01 Lantern Theater: cut-paper puppets with brass split-pin joints, standing in a stacked-paper
// diorama lit from behind like a paper lantern.
import { hero, echo, wren, shardling, gloomshard, circ, ell, mirror, OUTFITS, rng } from './rig.mjs';
import { symbol, use, placeHero, text, crescent, scatter, fractionCells, star, blob, bumpy, f1, HERO_VB } from './kit.mjs';

const ID = 'd1';
let n = 0; const uid = () => `${ID}c${++n}`;

const PAL = {
  skin: '#f1c9a0', skinDark: '#d9a47e', hair: '#e0683a', hairDark: '#a8442a', hairLine: '#7a2e1c',
  tunic: '#2f8f86', tunicDark: '#21665f', tunicAlt: '#5f8f3a', trim: '#f2b03c', trimAlt: '#d6b06a',
  pants: '#3b4279', pantsDark: '#2b3060', boot: '#8a5a34', bootDark: '#64401f', bootLight: '#a87446',
  cape: '#c8453a', capeLight: '#e2664c', belt: '#6e4424', metal: '#e9b949', metalDark: '#4a4258',
  leather: '#a8743f', leatherLight: '#c99a5a', crystal: '#9ff0e2', eye: '#231a3a', iris: '#2f8f86', shine: '#fffaf0', blush: '#f08c7a',
  ink: '#231a3a', fold: '#00000038',
  robe: '#4a4a9a', robeTrim: '#f2b03c', sash: '#c8453a', hat: '#34386e', hatDark: '#262a56', hatBand: '#f2b03c', bookCover: '#8e2f3a', page: '#fbf1da', pageInk: '#9a8a72', glow: '#ffd57a',
  hood: '#4f8a46', hoodDark: '#33602f', wood: '#9a6a3c', band: '#5a3418', stone: '#b8b0a0',
  vest: '#7a4a2a', knit: '#c8453a', knitCuff: '#f3e6cc', scarf: '#f2b03c', scarfStripe: '#c8453a',
  owl: '#c99a62', owlDark: '#8e6236', owlBelly: '#f3e2bf', owlMark: '#8e6236', owlFace: '#f8ebcf', owlEye: '#f2b03c', beak: '#e98a3a', quill: '#fffaf0',
  hairWren: '#5a3420', hairWrenDark: '#3c2214', pantsWren: '#4a3a5a', bootWren: '#5a3a2a', dress: '#d9707f', apron: '#fbf1da', apronDark: '#e6d6b8', flour: '#ffffff',
  skinWren: '#b97a52', skinWrenDark: '#9a5f3c', trayWood: '#a8743f', bread: '#d9944a', mouth: '#7a2a35', freckle: '#7a4a2a', kerchief: '#2f8f86',
  crystalDark: '#3a9e98', crystalLight: '#d4fff6', facetLine: '#1f6e7266',
  gloom: '#2a1f3f', boss: '#6a3f9a', bossDark: '#3e2366', bossLight: '#a77ad6', bossEye: '#ffcf5a', crackLight: '#ffcf5a',
};

function mix(hex, to, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

/** One paper piece: a lit top-left rim, grain and a cast shadow onto the layer below. */
function piece(d, color, o = {}) {
  const rim = mix(color, '#fff4dc', 0.38);
  const id = uid();
  return `<g filter="url(#${ID}-${o.lift || 'lift'})">${crescent(id, d, color, rim, 2.4, 2.4)}</g>`;
}

function paint(parts) {
  let s = '';
  for (const p of parts) {
    if (p.line) {
      const col = p.m === 'ink' ? PAL.ink : PAL[p.m] || PAL.fold;
      s += `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${f1(p.w * 1.15)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      continue;
    }
    if (p.tag === 'halo') { s += `<path d="${p.d}" fill="url(#${ID}-halo)"/>`; continue; }
    if (p.tag === 'glow') { s += `<path d="${p.d}" fill="url(#${ID}-vellum)" filter="url(#${ID}-glowf)"/>`; continue; }
    if (p.tag === 'specs') { s += `<path d="${p.d}" fill="none" stroke="${PAL.metalDark}" stroke-width="2.2"/>`; continue; }
    if (p.tag === 'face') {
      if (p.m === 'iris') continue; // paper eyes are a single dark cut
      s += `<path d="${p.d}" fill="${PAL[p.m] || '#f0f'}"${p.m === 'blush' ? ' opacity=".7"' : ''}/>`;
      continue;
    }
    s += piece(p.d, PAL[p.m] || '#f0f', { lift: p.tag === 'cape' ? 'liftBig' : 'lift' });
  }
  return s;
}

const pin = (x, y, r = 4.2) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${ID}-brass)" stroke="#5a3a12" stroke-width="1"/><path d="M ${f1(x - r * 0.55)} ${f1(y + r * 0.2)} L ${f1(x + r * 0.55)} ${f1(y - r * 0.2)}" stroke="#5a3a12" stroke-width="1.1"/></g>`;
const PINS = {
  front: [[86, 196], [154, 196], [104, 262], [136, 262]],
  q: [[146, 196], [138, 262]],
  back: [[86, 196], [154, 196]],
  scholar: [[88, 198], [152, 198]], ranger: [[64, 238], [173, 244]], lamplighter: [[86, 196], [154, 196], [104, 262], [136, 262]],
};
const contact = `<ellipse cx="120" cy="342" rx="62" ry="9" fill="#1a1030" opacity=".28"/>`;

function figureSymbols() {
  let s = '';
  s += symbol(`${ID}-hero-front`, HERO_VB, contact + paint(hero('front')) + PINS.front.map(p => pin(...p)).join(''));
  s += symbol(`${ID}-hero-q`, HERO_VB, contact + paint(hero('q')) + PINS.q.map(p => pin(...p)).join(''));
  s += symbol(`${ID}-hero-back`, HERO_VB, contact + paint(hero('back')) + PINS.back.map(p => pin(...p)).join(''));
  for (const o of OUTFITS) s += symbol(`${ID}-hero-${o.key}`, HERO_VB, contact + paint(hero('front', o.key)) + PINS[o.key].map(p => pin(...p)).join(''));
  s += symbol(`${ID}-echo`, '-40 0 280 200', `<ellipse cx="100" cy="190" rx="44" ry="6" fill="#1a1030" opacity=".25"/>` + paint(echo('perch')) + pin(48, 108, 3.6) + pin(152, 108, 3.6));
  s += symbol(`${ID}-echo-fly`, '-40 0 280 200', paint(echo('fly')) + pin(44, 100, 3.6) + pin(156, 100, 3.6));
  s += symbol(`${ID}-wren`, HERO_VB, contact + paint(wren()) + pin(84, 200) + pin(156, 200) + pin(78, 228) + pin(162, 228));
  s += symbol(`${ID}-shard`, '0 0 200 200', `<ellipse cx="100" cy="190" rx="40" ry="6" fill="#1a1030" opacity=".3"/>` + paint(shardling()) + pin(52, 112, 3.4) + pin(148, 116, 3.4));
  s += symbol(`${ID}-boss`, '0 0 360 360', paint(gloomshard()));
  return s;
}

function defs() {
  n = 0;
  return `
  <filter id="${ID}-lift" x="-20%" y="-20%" width="150%" height="150%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".3 0 0 0 .74  .3 0 0 0 .74  .3 0 0 0 .74  0 0 0 0 1" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="SourceGraphic" in2="gi" mode="multiply" result="paper"/>
    <feComposite in="paper" in2="SourceGraphic" operator="in" result="p2"/>
    <feDropShadow in="p2" dx="2.2" dy="3" stdDeviation="1.6" flood-color="#1a1030" flood-opacity=".42"/>
  </filter>
  <filter id="${ID}-liftBig" x="-20%" y="-20%" width="150%" height="150%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="9" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".3 0 0 0 .74  .3 0 0 0 .74  .3 0 0 0 .74  0 0 0 0 1" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="SourceGraphic" in2="gi" mode="multiply" result="paper"/>
    <feComposite in="paper" in2="SourceGraphic" operator="in" result="p2"/>
    <feDropShadow in="p2" dx="4" dy="6" stdDeviation="3.5" flood-color="#1a1030" flood-opacity=".45"/>
  </filter>
  <filter id="${ID}-layer" x="-10%" y="-10%" width="125%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values=".34 0 0 0 .72  .34 0 0 0 .72  .34 0 0 0 .72  0 0 0 0 1" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="SourceGraphic" in2="gi" mode="multiply" result="paper"/>
    <feDropShadow in="paper" dx="3" dy="5" stdDeviation="4" flood-color="#120a24" flood-opacity=".5"/>
  </filter>
  <filter id="${ID}-layerFar" x="-10%" y="-10%" width="125%" height="130%" color-interpolation-filters="sRGB">
    <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#120a24" flood-opacity=".35"/>
  </filter>
  <filter id="${ID}-glowf" x="-60%" y="-60%" width="220%" height="220%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="${ID}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="${ID}-bokeh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
  <radialGradient id="${ID}-halo"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".85"/><stop offset=".45" stop-color="#ffc864" stop-opacity=".35"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  <radialGradient id="${ID}-haloAqua"><stop offset="0" stop-color="#e6fffb" stop-opacity=".9"/><stop offset=".4" stop-color="#8fe3d6" stop-opacity=".35"/><stop offset="1" stop-color="#8fe3d6" stop-opacity="0"/></radialGradient>
  <radialGradient id="${ID}-vellum" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffbe8"/><stop offset=".55" stop-color="#ffd57a"/><stop offset="1" stop-color="#f0a040"/></radialGradient>
  <radialGradient id="${ID}-brass" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#d8a43a"/><stop offset="1" stop-color="#8a5a18"/></radialGradient>
  <radialGradient id="${ID}-screen" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#ffe9b8"/><stop offset=".5" stop-color="#f6c47a"/><stop offset="1" stop-color="#c9773e"/></radialGradient>
  <radialGradient id="${ID}-screenDim" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#5d4a7a"/><stop offset=".6" stop-color="#3a2c55"/><stop offset="1" stop-color="#1f1733"/></radialGradient>
  <linearGradient id="${ID}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2147"/><stop offset=".55" stop-color="#3b3a72"/><stop offset="1" stop-color="#b8607a"/></linearGradient>
  <radialGradient id="${ID}-vig" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0b0618" stop-opacity=".55"/></radialGradient>
  <linearGradient id="${ID}-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#bff7ee" stop-opacity=".55"/><stop offset="1" stop-color="#bff7ee" stop-opacity="0"/></linearGradient>
  <pattern id="${ID}-weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 H6 M3 0 V6" stroke="#00000014" stroke-width="1"/></pattern>
  ${figureSymbols()}`;
}

/* ---------------- sheet ---------------- */

function stageBackdrop(w, h, dim = false) {
  // a backlit paper screen inside a cut-paper proscenium with a scalloped valance
  let s = `<rect width="${w}" height="${h}" fill="url(#${ID}-${dim ? 'screenDim' : 'screen'})"/>`;
  s += `<rect width="${w}" height="${h}" fill="url(#${ID}-weave)"/>`;
  // faint shadow-play silhouettes on the screen (far layer)
  const col = dim ? '#2a2044' : '#e3a866';
  s += `<g opacity=".55" filter="url(#${ID}-bokeh)">` +
    `<path d="${bumpy(-20, w * 0.35, h - 60, 120, 4, 2)}" fill="${col}"/>` +
    `<path d="${bumpy(w * 0.6, w + 20, h - 50, 150, 5, 7)}" fill="${col}"/></g>`;
  // floor strip
  s += `<g filter="url(#${ID}-layer)"><path d="M 0 ${h - 64} C ${w * 0.3} ${h - 74} ${w * 0.7} ${h - 74} ${w} ${h - 64} L ${w} ${h} L 0 ${h} Z" fill="${dim ? '#2b2140' : '#7a4a2c'}"/></g>`;
  s += `<path d="M 0 ${h - 52} C ${w * 0.3} ${h - 62} ${w * 0.7} ${h - 62} ${w} ${h - 52}" fill="none" stroke="${dim ? '#4a3a66' : '#a0683c'}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  // valance
  let v = `M 0 0 L ${w} 0 L ${w} 26 `;
  const k = Math.round(w / 70);
  for (let i = k; i > 0; i--) { const x0 = (i * w) / k, x1 = ((i - 1) * w) / k; v += `Q ${f1((x0 + x1) / 2)} 62 ${f1(x1)} 26 `; }
  s += `<g filter="url(#${ID}-layer)"><path d="${v} Z" fill="${dim ? '#4a1f3a' : '#9e3530'}"/>` +
    `<path d="M 0 0 L ${w} 0 L ${w} 16 L 0 16 Z" fill="${dim ? '#2e1428' : '#6e2226'}"/></g>`;
  for (let i = 0; i < k; i++) s += `<circle cx="${f1(((i + 0.5) * w) / k)}" cy="44" r="4" fill="url(#${ID}-brass)"/>`;
  // side pillars
  s += `<g filter="url(#${ID}-layer)"><path d="M 0 0 L 22 0 C 26 ${h * 0.4} 18 ${h * 0.7} 24 ${h} L 0 ${h} Z" fill="${dim ? '#2e1428' : '#6e2226'}"/>` +
    `<path d="M ${w} 0 L ${w - 22} 0 C ${w - 26} ${h * 0.4} ${w - 18} ${h * 0.7} ${w - 24} ${h} L ${w} ${h} Z" fill="${dim ? '#2e1428' : '#6e2226'}"/></g>`;
  return s;
}

function tag(x, y, label, sub, o = {}) {
  const w = o.w || 150;
  let s = `<g filter="url(#${ID}-lift)"><path d="M ${x - w / 2} ${y} L ${x + w / 2 - 10} ${y} L ${x + w / 2} ${y + 13} L ${x + w / 2 - 10} ${y + 26} L ${x - w / 2} ${y + 26} Z" fill="#fbf1da"/></g>`;
  s += `<circle cx="${x + w / 2 - 12}" cy="${y + 13}" r="3" fill="#7a4a2c"/>`;
  s += text(x - w / 2 + 10, y + 18, label, { font: 'Young Serif', size: 15, fill: '#3a2238' });
  if (sub) s += text(x, y + 44, sub, { font: 'Figtree', size: 11.5, fill: o.subFill || '#4a2a1c', anchor: 'middle', weight: 600 });
  return s;
}

function sheet() {
  const W = 1400, H = 650;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lantern Theater hero turnaround and gear variants">`;
  s += stageBackdrop(W, H);
  // big backlight behind the turnaround
  s += `<ellipse cx="380" cy="330" rx="360" ry="240" fill="#fff6d8" opacity=".45" filter="url(#${ID}-soft)"/>`;
  const hh = 410, fy = 572;
  [['front', 'Front', 160], ['q', 'Three-quarter', 380], ['back', 'Back', 600]].forEach(([v, label, x]) => {
    s += placeHero(`${ID}-hero-${v}`, x, fy, hh);
    s += tag(x, 92, label, '', { w: label.length > 6 ? 150 : 100 });
  });
  // cut-paper divider
  s += `<g filter="url(#${ID}-layer)"><path d="M 742 70 L 752 70 L 748 590 L 738 590 Z" fill="#7a4a2c"/></g>`;
  OUTFITS.forEach((o, i) => {
    const x = 858 + i * 198;
    s += placeHero(`${ID}-hero-${o.key}`, x, fy, 330);
    s += tag(x, 124, o.name.split(' ')[1], '', { w: 136 });
    o.slots.split(' · ').forEach((t, j) => { s += text(x, 598 + j * 14, t, { font: 'Figtree', size: 11, fill: '#fbe8c8', anchor: 'middle', weight: 600 }); });
  });
  s += text(1050, 100, 'GEAR SETS', { font: 'Figtree', size: 12, fill: '#6e2226', anchor: 'middle', weight: 800, ls: 3 });
  s += text(380, 70, 'TURNAROUND', { font: 'Figtree', size: 12, fill: '#6e2226', anchor: 'middle', weight: 800, ls: 3 });
  // callouts
  s += `<g font-family="Figtree" font-size="12" fill="#4a2a1c" font-weight="600">` +
    `<path d="M 96 360 L 60 340" stroke="#4a2a1c" stroke-width="1.2" fill="none"/><text x="34" y="334">brass pin joints</text>` +
    `<path d="M 500 152 L 548 196" stroke="#4a2a1c" stroke-width="1.2" fill="none"/><text x="420" y="146">every piece casts a shadow</text></g>`;
  return s + '</svg>';
}

/* ---------------- cast ---------------- */

function cast() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Echo the owl and Wren the baker">`;
  s += stageBackdrop(W, H);
  s += `<ellipse cx="200" cy="300" rx="190" ry="150" fill="#fff6d8" opacity=".4" filter="url(#${ID}-soft)"/>`;
  s += use(`${ID}-echo`, 70, 236, 260, 186);
  s += use(`${ID}-echo-fly`, 130, 70, 200, 143);
  s += tag(110, 250, 'Echo', '', { w: 92 });
  s += text(200, 474, 'perched · in flight (wings are two pinned pieces)', { font: 'Figtree', size: 11.5, fill: '#fbe8c8', anchor: 'middle', weight: 600 });
  s += placeHero(`${ID}-wren`, 520, 456, 380);
  s += tag(520, 64, 'Wren the baker', '', { w: 150 });
  s += text(520, 486, 'apron and tray are separate cut pieces', { font: 'Figtree', size: 11.5, fill: '#fbe8c8', anchor: 'middle', weight: 600 });
  return s + '</svg>';
}

/* ---------------- foes ---------------- */

function fractionBar(x, y, w, num, den, label) {
  const cells = fractionCells(x, y, w, 18, num, den, 5);
  let s = `<g filter="url(#${ID}-lift)"><rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="34" rx="6" fill="#3a2238"/></g>`;
  for (const c of cells) s += c.on ? `<g filter="url(#${ID}-lift)">${crescent(uid(), `M ${f1(c.x)} ${c.y} L ${f1(c.x + c.w)} ${c.y} L ${f1(c.x + c.w)} ${c.y + c.h} L ${f1(c.x)} ${c.y + c.h} Z`, '#9ff0e2', '#e6fffb', 2, 2)}</g>` : `<rect x="${f1(c.x)}" y="${c.y}" width="${f1(c.w)}" height="${c.h}" fill="none" stroke="#9ff0e2" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  s += text(x + w + 18, y + 16, label, { font: 'Young Serif', size: 22, fill: '#fbe8c8' });
  return s;
}

function foes() {
  const W = 700, H = 520;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Shardling and Gloomshard">`;
  s += stageBackdrop(W, H, true);
  s += `<ellipse cx="170" cy="300" rx="120" ry="120" fill="url(#${ID}-haloAqua)" opacity=".7"/>`;
  s += use(`${ID}-shard`, 70, 196, 200, 200);
  s += fractionBar(70, 140, 150, 3, 4, '¾');
  s += tag(170, 74, 'Shardling', '', { w: 120 });
  s += text(170, 474, 'health = pieces left: 3 of 4', { font: 'Figtree', size: 11.5, fill: '#e3d4f5', anchor: 'middle', weight: 600 });
  s += `<ellipse cx="490" cy="270" rx="170" ry="190" fill="#ffcf5a" opacity=".12" filter="url(#${ID}-soft)"/>`;
  s += use(`${ID}-boss`, 330, 96, 320, 320);
  s += tag(490, 64, 'Gloomshard', '', { w: 130 });
  s += text(490, 474, 'boss sketch: lit from inside through the cracks', { font: 'Figtree', size: 11.5, fill: '#e3d4f5', anchor: 'middle', weight: 600 });
  return s + '</svg>';
}

/* ---------------- scene: Emberfall square at dusk ---------------- */

function house(x, y, w, h, o) {
  const roofH = o.roofH || 70;
  let s = `<g filter="url(#${ID}-layer)">`;
  // wall
  s += crescent(uid(), `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`, o.wall, mix(o.wall, '#fff4dc', 0.3), 2.5, 2.5);
  s += `</g>`;
  // timber
  s += `<g filter="url(#${ID}-lift)"><path d="M ${x} ${y + 30} L ${x + w} ${y + 30} L ${x + w} ${y + 38} L ${x} ${y + 38} Z M ${x} ${y} L ${x + 9} ${y} L ${x + 9} ${y + h} L ${x} ${y + h} Z M ${x + w - 9} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x + w - 9} ${y + h} Z" fill="#6e4424"/></g>`;
  // windows: cut holes with lantern light behind
  for (const wx of o.windows) {
    const X = x + wx, Y = y + 52;
    s += `<circle cx="${X + 18}" cy="${Y + 18}" r="46" fill="url(#${ID}-halo)" opacity=".75"/>`;
    s += `<path d="M ${X} ${Y + 8} Q ${X + 18} ${Y - 10} ${X + 36} ${Y + 8} L ${X + 36} ${Y + 40} L ${X} ${Y + 40} Z" fill="url(#${ID}-vellum)" filter="url(#${ID}-glowf)"/>`;
    s += `<path d="M ${X + 18} ${Y} L ${X + 18} ${Y + 40} M ${X} ${Y + 22} L ${X + 36} ${Y + 22}" stroke="#4a2a1c" stroke-width="3.5"/>`;
    s += `<g filter="url(#${ID}-lift)"><path d="M ${X - 5} ${Y + 40} L ${X + 41} ${Y + 40} L ${X + 41} ${Y + 47} L ${X - 5} ${Y + 47} Z" fill="#8a5a34"/></g>`;
  }
  // door
  if (o.door !== undefined) {
    const X = x + o.door;
    s += `<g filter="url(#${ID}-lift)"><path d="M ${X} ${y + h} L ${X} ${y + h - 46} Q ${X + 20} ${y + h - 70} ${X + 40} ${y + h - 46} L ${X + 40} ${y + h} Z" fill="#5a3420"/></g>`;
    s += `<circle cx="${X + 32}" cy="${y + h - 22}" r="2.6" fill="url(#${ID}-brass)"/>`;
  }
  // roof: front slope seen from above, ridge strip, eave lip
  const rd = `M ${x - 14} ${y + 8} L ${x + 18} ${y - roofH} L ${x + w - 18} ${y - roofH} L ${x + w + 14} ${y + 8} Z`;
  s += `<g filter="url(#${ID}-layer)">${crescent(uid(), rd, o.roof, mix(o.roof, '#fff0d0', 0.35), 3, 3)}</g>`;
  // scalloped shingle rows: stacked paper strips
  for (let r = 0; r < 3; r++) {
    const yy = y - roofH + 22 + r * 24; const t = (yy - (y - roofH)) / (roofH + 8);
    const xl = x + 18 - 32 * t, xr = x + w - 18 + 32 * t; const k = Math.max(4, Math.round((xr - xl) / 22));
    let d = `M ${f1(xl)} ${f1(yy - 10)} L ${f1(xr)} ${f1(yy - 10)} L ${f1(xr)} ${f1(yy)} `;
    for (let i = k; i > 0; i--) { const a = xl + ((xr - xl) * i) / k, b = xl + ((xr - xl) * (i - 1)) / k; d += `Q ${f1((a + b) / 2)} ${f1(yy + 9)} ${f1(b)} ${f1(yy)} `; }
    s += `<g filter="url(#${ID}-lift)"><path d="${d} Z" fill="${mix(o.roof, '#000000', 0.12 + r * 0.04)}"/></g>`;
  }
  s += `<g filter="url(#${ID}-lift)"><path d="M ${x + 14} ${y - roofH - 6} L ${x + w - 14} ${y - roofH - 6} L ${x + w - 18} ${y - roofH + 4} L ${x + 18} ${y - roofH + 4} Z" fill="${mix(o.roof, '#000000', 0.3)}"/></g>`;
  if (o.chimney) {
    const cx = x + o.chimney;
    s += `<g filter="url(#${ID}-layer)"><path d="M ${cx} ${y - roofH - 30} L ${cx + 26} ${y - roofH - 30} L ${cx + 26} ${y - roofH + 20} L ${cx} ${y - roofH + 20} Z" fill="#8f7f72"/><path d="M ${cx - 4} ${y - roofH - 38} L ${cx + 30} ${y - roofH - 38} L ${cx + 30} ${y - roofH - 28} L ${cx - 4} ${y - roofH - 28} Z" fill="#6e6058"/></g>`;
    s += `<g opacity=".55" filter="url(#${ID}-bokeh)"><path d="${blob(cx + 16, y - roofH - 60, 16, 12, 5)}" fill="#c9b8d8"/><path d="${blob(cx + 30, y - roofH - 90, 22, 15, 8)}" fill="#c9b8d8"/></g>`;
  }
  if (o.sign) s += o.sign;
  return s;
}

function lanternString(x0, y0, x1, y1, sag, k, seed) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
  let s = `<path d="M ${x0} ${y0} Q ${mx} ${my + sag} ${x1} ${y1}" fill="none" stroke="#2a1a2a" stroke-width="1.6"/>`;
  const r = rng(seed);
  for (let i = 1; i < k; i++) {
    const t = i / k; const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1; const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (my + sag) + t * t * y1;
    const col = r() < 0.5 ? '#e2664c' : '#f2b03c'; const big = 8 + r() * 4;
    s += `<circle cx="${f1(x)}" cy="${f1(y + big + 4)}" r="${f1(big * 3)}" fill="url(#${ID}-halo)" opacity=".7"/>`;
    s += `<path d="M ${f1(x)} ${f1(y)} L ${f1(x)} ${f1(y + 4)}" stroke="#2a1a2a" stroke-width="1.4"/>`;
    s += `<g filter="url(#${ID}-lift)"><path d="${ell(x, y + big + 4, big * 0.8, big)}" fill="${col}"/></g>`;
    s += `<path d="M ${f1(x)} ${f1(y + 4)} C ${f1(x - big * 0.9)} ${f1(y + big)} ${f1(x - big * 0.9)} ${f1(y + big + 8)} ${f1(x)} ${f1(y + big * 2 + 4)} M ${f1(x)} ${f1(y + 4)} C ${f1(x + big * 0.9)} ${f1(y + big)} ${f1(x + big * 0.9)} ${f1(y + big + 8)} ${f1(x)} ${f1(y + big * 2 + 4)}" fill="none" stroke="#7a2e1c" stroke-width="1" opacity=".6"/>`;
    s += `<ellipse cx="${f1(x - big * 0.25)}" cy="${f1(y + big)}" rx="${f1(big * 0.3)}" ry="${f1(big * 0.45)}" fill="#fff4c8" opacity=".75"/>`;
  }
  return s;
}

function paperTree(x, y, r, seed, col = ['#2f6e58', '#3f8a68', '#5aa67a']) {
  let s = `<ellipse cx="${x + 8}" cy="${y + 8}" rx="${r * 0.9}" ry="${r * 0.28}" fill="#120a24" opacity=".35"/>`;
  s += `<g filter="url(#${ID}-lift)"><path d="M ${x - 7} ${y + 6} L ${x - 5} ${y - r * 0.6} L ${x + 5} ${y - r * 0.6} L ${x + 7} ${y + 6} Z" fill="#6e4424"/></g>`;
  col.forEach((c, i) => {
    const rr = r * (1 - i * 0.22);
    s += `<g filter="url(#${ID}-layer)"><path d="${blob(x - i * 4, y - r * 0.9 - i * r * 0.18, rr, rr * 0.82, seed + i, 11, 0.12)}" fill="${c}"/></g>`;
  });
  return s;
}

function cobbles(cx, cy) {
  let s = ''; const r = rng(11);
  for (let ring = 0; ring < 14; ring++) {
    const R = 70 + ring * 34; const k = Math.round(R / 9);
    for (let i = 0; i < k; i++) {
      const a0 = (i / k) * Math.PI * 2 + ring * 0.21, a1 = ((i + 0.82) / k) * Math.PI * 2 + ring * 0.21;
      const r0 = R, r1 = R + 26; const sq = 0.42;
      const P = (rr, a) => `${f1(cx + Math.cos(a) * rr)} ${f1(cy + Math.sin(a) * rr * sq)}`;
      const shade = ['#d9c8a8', '#cdb994', '#e4d4b6', '#c4ae8a'][Math.floor(r() * 4)];
      s += `<path d="M ${P(r0, a0)} L ${P(r0, a1)} L ${P(r1, a1)} L ${P(r1, a0)} Z" fill="${shade}"/>`;
    }
  }
  return s;
}

function scene() {
  const W = 1400, H = 780; const CX = 690, CY = 500;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Emberfall square at dusk with the cracked Lumen Crystal">`;
  s += `<rect width="${W}" height="${H}" fill="url(#${ID}-sky)"/>`;
  // stars: punched holes in the sky paper
  for (const [x, y, k] of scatter(21, 70, 0, 0, W, 210)) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.8 + k * 1.8)}" fill="#ffe9b8" opacity="${f1(0.5 + k * 0.5)}"/>`;
  s += `<g filter="url(#${ID}-glowf)"><path d="M 1180 58 A 34 34 0 1 0 1214 116 A 28 28 0 1 1 1180 58 Z" fill="#fff1c8"/></g>`;
  // far layers: hills and the Shattered Spire
  s += `<g filter="url(#${ID}-layerFar)"><path d="${bumpy(-40, 760, 250, 110, 4, 3)}" fill="#4b3f7a"/><path d="${bumpy(560, 1460, 250, 120, 5, 9)}" fill="#55468a"/></g>`;
  s += `<g filter="url(#${ID}-layerFar)"><path d="M 1056 236 L 1068 70 L 1084 40 L 1090 92 L 1100 60 L 1112 236 Z" fill="#3a2f66"/><path d="M 1084 40 L 1076 86 L 1092 104 Z" fill="#8fe3d6" opacity=".7"/></g>`;
  s += `<g filter="url(#${ID}-layerFar)"><path d="${bumpy(-40, 1460, 290, 70, 9, 4)}" fill="#2f2a5a"/></g>`;
  // plaza ground
  s += `<path d="M 0 270 L ${W} 270 L ${W} ${H} L 0 ${H} Z" fill="#a8906e"/>`;
  s += `<g>${cobbles(CX, CY)}</g>`;
  s += `<rect y="270" width="${W}" height="${H - 270}" fill="url(#${ID}-weave)" opacity=".8"/>`;
  // back row of houses
  s += house(40, 196, 250, 168, { wall: '#e9d2a6', roof: '#9e3530', windows: [36, 176], door: 104, chimney: 180, roofH: 66 });
  s += house(340, 168, 230, 160, { wall: '#efdcb4', roof: '#4a5a9a', windows: [28, 160], door: 96, roofH: 60 });
  s += house(840, 172, 250, 170, { wall: '#ead5aa', roof: '#c8642e', windows: [30, 184], door: 106, chimney: 40, roofH: 64,
    sign: `<g filter="url(#${ID}-lift)"><path d="M 958 186 L 970 186 L 970 196 L 958 196 Z" fill="#4a2a1c"/><path d="${ell(964, 214, 30, 16)}" fill="#f2b03c"/><path d="${ell(964, 214, 14, 7)}" fill="#c8642e"/></g>` });
  s += house(1130, 214, 240, 158, { wall: '#e4cba0', roof: '#5b3f8a', windows: [32, 172], door: 100, roofH: 62 });
  // trees between houses
  s += paperTree(312, 360, 52, 31) + paperTree(612, 330, 46, 41, ['#2a5e58', '#367a6a', '#4f9a80']) + paperTree(800, 346, 40, 51) + paperTree(1112, 382, 44, 61);
  // well and notice board
  s += `<g filter="url(#${ID}-layer)"><path d="M 210 470 Q 250 450 290 470 L 290 506 Q 250 526 210 506 Z" fill="#9a8a7a"/><path d="${ell(250, 470, 40, 13)}" fill="#2a2a4a"/></g>`;
  s += `<path d="M 222 468 Q 236 462 250 466" stroke="#8fb8e8" stroke-width="2" fill="none" opacity=".7"/>`;
  s += `<g filter="url(#${ID}-lift)"><path d="M 214 470 L 220 410 L 226 410 L 222 470 Z M 286 470 L 280 410 L 274 410 L 278 470 Z" fill="#6e4424"/><path d="M 206 414 L 250 392 L 294 414 L 288 420 L 250 402 L 212 420 Z" fill="#9e3530"/></g>`;
  s += `<g filter="url(#${ID}-layer)"><path d="M 1160 430 L 1166 500 L 1172 500 L 1170 430 Z M 1244 430 L 1240 500 L 1246 500 L 1252 430 Z" fill="#6e4424"/><path d="M 1146 400 L 1266 400 L 1262 456 L 1150 456 Z" fill="#a8743f"/></g>`;
  for (const [x, y, c] of [[1160, 408, '#fbf1da'], [1196, 404, '#f3e6cc'], [1228, 410, '#fbf1da']]) s += `<g filter="url(#${ID}-lift)"><path d="M ${x} ${y} L ${x + 26} ${y} L ${x + 26} ${y + 34} L ${x} ${y + 34} Z" fill="${c}"/></g><circle cx="${x + 13}" cy="${y + 4}" r="2.5" fill="#c8453a"/>`;
  // light beams from the crystal (translucent vellum rays)
  s += `<g style="mix-blend-mode:screen" opacity=".9">`;
  for (const [a, w] of [[-62, 16], [-38, 10], [-12, 18], [14, 12], [40, 16], [64, 9]]) {
    const t = (a * Math.PI) / 180; const L = 340;
    const x2 = CX + Math.sin(t) * L, y2 = CY - 110 - Math.cos(t) * L;
    const px = Math.cos(t) * w, py = Math.sin(t) * w;
    s += `<path d="M ${CX} ${CY - 110} L ${f1(x2 - px)} ${f1(y2 - py)} L ${f1(x2 + px)} ${f1(y2 + py)} Z" fill="url(#${ID}-beam)"/>`;
  }
  s += `</g>`;
  s += `<ellipse cx="${CX}" cy="${CY - 90}" rx="190" ry="150" fill="url(#${ID}-haloAqua)" opacity=".75"/>`;
  // pedestal: three stacked paper tiers in 3/4
  for (const [ry, w, h, c] of [[0, 150, 26, '#8f7f72'], [-24, 116, 24, '#a89888'], [-46, 84, 22, '#bcae9e']]) {
    const y = CY + ry;
    s += `<g filter="url(#${ID}-layer)"><path d="M ${CX - w} ${y} L ${CX + w} ${y} L ${CX + w} ${y + h} Q ${CX} ${y + h + w * 0.18} ${CX - w} ${y + h} Z" fill="${mix(c, '#000', 0.15)}"/><path d="${ell(CX, y, w, w * 0.3)}" fill="${c}"/></g>`;
  }
  // the cracked Lumen Crystal: a vellum shard with cut cracks and a dark missing wedge
  const crystal = `M ${CX} ${CY - 236} L ${CX + 46} ${CY - 150} L ${CX + 34} ${CY - 50} L ${CX - 34} ${CY - 50} L ${CX - 46} ${CY - 150} Z`;
  s += `<g filter="url(#${ID}-glowf)"><path d="${crystal}" fill="#bff7ee"/></g>`;
  s += `<path d="M ${CX} ${CY - 236} L ${CX - 46} ${CY - 150} L ${CX - 6} ${CY - 140} Z" fill="#ffffff" opacity=".8"/>`;
  s += `<path d="M ${CX} ${CY - 236} L ${CX + 46} ${CY - 150} L ${CX + 4} ${CY - 136} Z" fill="#8fe3d6"/>`;
  s += `<path d="M ${CX + 46} ${CY - 150} L ${CX + 34} ${CY - 50} L ${CX + 6} ${CY - 98} Z" fill="#3a2f66" opacity=".85"/>`;
  s += `<path d="M ${CX - 8} ${CY - 214} L ${CX + 6} ${CY - 176} L ${CX - 10} ${CY - 140} L ${CX + 8} ${CY - 100} L ${CX - 4} ${CY - 60} M ${CX + 6} ${CY - 176} L ${CX + 30} ${CY - 160} M ${CX - 10} ${CY - 140} L ${CX - 34} ${CY - 120}" stroke="#2a1f45" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  // fallen shard pieces on the pedestal top
  s += `<g filter="url(#${ID}-lift)"><path d="M ${CX + 56} ${CY - 54} L ${CX + 72} ${CY - 66} L ${CX + 80} ${CY - 50} Z" fill="#8fe3d6"/><path d="M ${CX - 70} ${CY - 50} L ${CX - 58} ${CY - 62} L ${CX - 50} ${CY - 48} Z" fill="#8fe3d6"/></g>`;
  // lantern strings across the square
  s += lanternString(60, 150, 640, 138, 40, 9, 3) + lanternString(760, 140, 1360, 170, 44, 9, 7);
  // characters at game scale
  s += placeHero(`${ID}-wren`, 958, 350, 104);
  s += placeHero(`${ID}-hero-q`, 560, 610, 118);
  s += use(`${ID}-echo-fly`, 590, 470, 92, 66);
  s += use(`${ID}-shard`, 850, 520, 76, 76);
  s += `<g transform="translate(852 506)"><rect x="-2" y="-2" width="74" height="13" rx="3" fill="#3a2238"/>${fractionCells(2, 1, 66, 7, 3, 4, 3).map(c => `<rect x="${f1(c.x)}" y="${c.y}" width="${f1(c.w)}" height="${c.h}" fill="${c.on ? '#9ff0e2' : '#5a4a6a'}"/>`).join('')}</g>`;
  // foreground: blurred near layers frame the stage
  s += `<g filter="url(#${ID}-bokeh)" opacity=".95"><path d="${bumpy(-60, 300, H + 30, 120, 4, 13)}" fill="#1c1430"/><path d="${bumpy(1120, 1470, H + 30, 140, 4, 17)}" fill="#1c1430"/>`;
  s += `</g>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${ID}-vig)"/>`;
  // dialog box: a paper card pinned to the stage
  s += `<g filter="url(#${ID}-layer)"><path d="M 380 650 L 1020 650 L 1026 756 L 374 756 Z" fill="#fbf1da"/></g>`;
  s += `<g filter="url(#${ID}-lift)"><path d="M 392 634 L 500 634 L 506 662 L 386 662 Z" fill="#9e3530"/></g>`;
  s += pin(384, 656, 5) + pin(1016, 656, 5);
  s += text(446, 654, 'Echo', { font: 'Young Serif', size: 18, fill: '#fbf1da', anchor: 'middle' });
  s += text(406, 694, 'The Lumen broke into 4 equal shards. We found 1.', { font: 'Figtree', size: 19, fill: '#3a2238', weight: 600 });
  s += text(406, 726, 'What fraction of the crystal is still missing?', { font: 'Figtree', size: 19, fill: '#3a2238', weight: 600 });
  s += text(1004, 742, '▸', { font: 'Figtree', size: 18, fill: '#9e3530', anchor: 'end' });
  return s + '</svg>';
}

export default {
  id: ID, num: 1, name: 'Lantern Theater', short: 'cut-paper puppets, backlit diorama',
  pitch: 'The realm is a paper lantern. Characters are jointed cut-paper puppets on brass pins, and every place is a stacked-paper stage lit from behind.',
  fonts: { title: 'Young Serif', body: 'Figtree' }, fontsCss: ['Young Serif', 'Figtree:wght@400;600;800'],
  boardCss: "--board:#2a1d33;--board-ink:#fbeedd;--board-accent:#f2b03c;--board-card:#3a2944;--board-line:rgba(255,230,190,.14);--board-title-font:'Young Serif',serif",
  palette: [['#1c2147', 'Dusk indigo'], ['#2f8f86', 'Teal card'], ['#c8453a', 'Ember red'], ['#f2b03c', 'Lantern amber'], ['#9ff0e2', 'Lumen vellum'], ['#fbf1da', 'Cream stock'], ['#a8743f', 'Kraft'], ['#5b3f8a', 'Plum tissue']],
  type: { title: 'The Lumen Crystal has cracked', body: 'Echo hoots: “Three of the four shards are lit.” <span class="num">0123456789 ¾ ⅓ ⅝</span>' },
  ground: '#a8906e',
  notes: {
    idea: 'Characters are cut-paper puppets on brass split pins, and each place is a stage of three to five stacked paper layers lit from behind, so depth comes from the shadows the sheets cast on each other.',
    kids: 'Paper is something kids can make themselves (a printable Echo puppet is an easy classroom tie-in), and a solved riddle that relights a lantern or a window is a reward they can see.',
    cost: '<b>Low to medium.</b> Puppets are 10 to 14 pinned pieces, which is exactly a Spine cut-out rig: about 12 characters, roughly 6 keyed poses per walk, and gear as piece swaps (4 to 6 pieces per item). The recurring cost is a hand-placed light layer for every scene, and the look depends on getting it right.',
  },
  compare: {
    read: [4, 'Flat shapes and pin joints read well; the soft drop shadows blur a little below 48 px.'],
    distinct: [4, 'Paper-theater games exist, but the backlit-lantern twist and the visible pins give it its own identity.'],
    cost: [4, 'Cut-out rigs are the cheapest way to animate; per-scene light layers are the main recurring cost.'],
    fit: [3, 'Same flat-shape thinking and the same hero, but the ink outline gives way to shadows, so the rules change.'],
  },
  render: () => ({ defs: defs(), sheet: sheet(), cast: cast(), foes: foes(), scene: scene(), castCaption: 'Echo the owl, perched and in flight, and Wren the baker.', sceneCaption: 'Emberfall square at dusk: the cracked Lumen Crystal on its pedestal, lantern strings, Wren outside her bakery. Hero, Echo and a Shardling are at game scale, with a dialog card in the style.' }),
};
