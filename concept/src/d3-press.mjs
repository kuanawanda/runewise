// 03 Overprint: a three-ink risograph look. Fluorescent pink, blue and yellow overlap to make every
// other color; shading is halftone, the plates sit slightly off register, and the ink has grain.
//
// Rendering model: a "print" is a paper-colored silhouette plus three plates (one per ink), each
// composited with multiply. Inside a plate every shape first knocks out to white, then lays its
// ink as a solid or a halftone screen, so occlusion works exactly like separated artwork.
import { hero, echo, wren, shardling, gloomshard, circ, ell, mirror, OUTFITS, rng } from './rig.mjs';
import { symbol, use, placeHero, text, scatter, fractionCells, star, blob, bumpy, f1, HERO_VB } from './kit.mjs';

const ID = 'd3';
const INKS = { P: '#ff4fa7', B: '#2d6fd6', Y: '#ffd400' };
const ANG = { P: 15, B: 45, Y: 75 };
const OFF = { P: [1.6, -1.1], B: [-1.3, 1.4], Y: [0, 0] };
const PAPER = '#f7f2e6';
let n = 0; const uid = () => `${ID}k${++n}`;

const M = {
  skin: { P: 0.22, Y: 0.32 }, skinDark: { P: 0.35, Y: 0.4 }, hair: { P: 0.8, Y: 1 }, hairDark: { P: 1, Y: 1 }, hairLine: { P: 1, B: 0.6 },
  tunic: { B: 0.75, Y: 0.6 }, tunicDark: { B: 1, Y: 0.7 }, tunicAlt: { B: 0.4, Y: 0.9 }, trim: { Y: 1, P: 0.15 }, trimAlt: { Y: 0.7, P: 0.3 },
  pants: { B: 1, P: 0.5 }, pantsDark: { B: 1, P: 0.8 }, boot: { B: 0.85, P: 0.5 }, bootDark: { B: 1, P: 0.8 }, bootLight: { B: 0.65, P: 0.35 },
  cape: { P: 1, Y: 0.5 }, capeLight: { P: 0.8, Y: 0.6 }, belt: { B: 0.9, P: 0.6 }, metal: { Y: 1, P: 0.2 }, metalDark: { B: 0.9, P: 0.6 },
  leather: { P: 0.45, Y: 0.9 }, leatherLight: { P: 0.3, Y: 0.75 }, crystal: { B: 0.7, Y: 0.25 }, eye: { B: 1, P: 1 }, iris: { B: 0.8, Y: 0.4 },
  shine: {}, blush: { P: 0.5 }, ink: { B: 1, P: 0.85 }, fold: { B: 0.7 },
  robe: { B: 1, P: 0.35 }, robeTrim: { Y: 1, P: 0.15 }, sash: { P: 1, Y: 0.5 }, hat: { B: 1, P: 0.6 }, hatDark: { B: 1, P: 0.9 }, hatBand: { Y: 1 },
  bookCover: { P: 1, B: 0.5, Y: 0.3 }, page: { Y: 0.1 }, pageInk: { B: 0.6 }, glow: { Y: 0.8 },
  hood: { B: 0.55, Y: 1 }, hoodDark: { B: 0.9, Y: 1 }, wood: { P: 0.35, Y: 0.8 }, band: { B: 1, P: 0.7 }, stone: { B: 0.35, P: 0.15 },
  vest: { B: 0.85, P: 0.45 }, knit: { P: 1, Y: 0.5 }, knitCuff: { Y: 0.12 }, scarf: { Y: 1, P: 0.3 }, scarfStripe: { P: 1, Y: 0.6 },
  owl: { P: 0.35, Y: 0.85 }, owlDark: { P: 0.6, Y: 1 }, owlBelly: { Y: 0.3 }, owlMark: { B: 0.9, P: 0.5 }, owlFace: { Y: 0.12 },
  owlEye: { Y: 1, P: 0.3 }, beak: { Y: 1, P: 0.6 }, quill: {},
  hairWren: { B: 0.9, P: 0.7 }, hairWrenDark: { B: 1, P: 0.9 }, pantsWren: { B: 0.8, P: 0.3 }, bootWren: { B: 0.9, P: 0.7 },
  dress: { P: 0.7, Y: 0.2 }, apron: { Y: 0.05 }, apronDark: { Y: 0.25 }, flour: {}, skinWren: { P: 0.5, Y: 0.65 }, skinWrenDark: { P: 0.65, Y: 0.75 },
  trayWood: { P: 0.3, Y: 0.8 }, bread: { P: 0.45, Y: 1 }, mouth: { P: 1, B: 0.6 }, freckle: { P: 0.8, B: 0.5 }, kerchief: { B: 0.8, Y: 0.3 },
  crystalDark: { B: 1, Y: 0.45 }, crystalLight: { B: 0.25, Y: 0.1 }, facetLine: { B: 0.8 },
  gloom: { B: 1, P: 0.9, Y: 0.3 }, boss: { B: 0.8, P: 0.9 }, bossDark: { B: 1, P: 1 }, bossLight: { B: 0.45, P: 0.55 }, bossEye: { Y: 1 }, crackLight: { Y: 1 },
  halo: { Y: 0.3 },
};

const lvl = d => Math.max(0, Math.min(10, Math.round(d * 10)));
function fillFor(ink, d) {
  const L = lvl(d);
  if (L <= 0) return null;
  if (L >= 9) return INKS[ink];
  return `url(#${ID}-${ink}${L})`;
}

/** A separated print: shapes go onto all three plates in order. */
class Print {
  constructor() { this.items = []; }
  shape(d, inks, o = {}) { this.items.push({ d, inks, ...o }); return this; }
  line(d, inks, w = 2.5, o = {}) { this.items.push({ d, inks, line: w, ...o }); return this; }
  raw(ink, svg) { this.items.push({ raw: svg, ink }); return this; }
  render(o = {}) {
    let s = '';
    if (o.silhouette !== false) s += `<g fill="${PAPER}" stroke="${PAPER}" stroke-width="2">${this.items.filter(i => !i.line && !i.raw && !i.noSil).map(i => `<path d="${i.d}"/>`).join('')}</g>`;
    for (const ink of ['Y', 'P', 'B']) {
      let g = '';
      for (const it of this.items) {
        if (it.raw) { if (it.ink === ink) g += it.raw; continue; }
        const dens = it.inks[ink] || 0;
        if (it.line) { if (dens > 0) g += `<path d="${it.d}" fill="none" stroke="${fillFor(ink, Math.max(dens, 0.9))}" stroke-width="${it.line}" stroke-linecap="round" stroke-linejoin="round"/>`; continue; }
        if (!it.noKnock) g += `<path d="${it.d}" fill="#fff"${it.gap === false ? '' : ` stroke="#fff" stroke-width="${it.gapW || 2.2}" stroke-linejoin="round"`}/>`;
        const f = fillFor(ink, dens);
        if (f) g += `<path d="${it.d}" fill="${f}"/>`;
        if (it.shade) {
          const shadeInk = it.inks.B >= 0.7 ? 'P' : 'B';
          if (shadeInk === ink) {
            const m = uid(); const [dx, dy] = it.shadeOff || [-7, -6];
            g += `<mask id="${m}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="2400" height="1800"><path d="${it.d}" fill="#fff"/><path d="${it.d}" fill="#000" transform="translate(${dx} ${dy})"/></mask>`;
            g += `<g mask="url(#${m})"><path d="${it.d}" fill="#fff"/><path d="${it.d}" fill="${fillFor(ink, Math.min(1, dens + 0.35))}"/></g>`;
          }
        }
      }
      const [dx, dy] = (o.offsets || OFF)[ink];
      s += `<g style="mix-blend-mode:multiply" filter="url(#${ID}-grain)"><g transform="translate(${dx} ${dy})">${g}</g></g>`;
    }
    return `<g style="isolation:isolate">${s}</g>`;
  }
}

function printParts(parts, pr = new Print()) {
  for (const p of parts) {
    const inks = M[p.m] || { P: 1 };
    if (p.line) { pr.line(p.d, p.m === 'ink' ? { B: 1, P: 0.85 } : inks, p.w * 1.05); continue; }
    if (p.tag === 'halo') { pr.shape(p.d, { Y: 0.3 }, { gap: false, noSil: true }); continue; }
    if (p.tag === 'specs') { pr.line(p.d, { B: 1, P: 0.6 }, 2.2); continue; }
    if (p.tag === 'face') { pr.shape(p.d, inks, { gap: false }); continue; }
    pr.shape(p.d, inks, { shade: !['shine', 'flour', 'quill'].includes(p.m) && p.tag !== 'glow' });
  }
  return pr;
}

const contactPr = () => new Print().shape(ell(120, 342, 66, 9), { B: 0.4 }, { gap: false, noSil: true });

function figureSymbols() {
  let s = '';
  for (const v of ['front', 'q', 'back']) s += symbol(`${ID}-hero-${v}`, HERO_VB, printParts(hero(v), contactPr()).render());
  for (const o of OUTFITS) s += symbol(`${ID}-hero-${o.key}`, HERO_VB, printParts(hero('front', o.key), contactPr()).render());
  s += symbol(`${ID}-echo`, '-40 0 280 200', printParts(echo('perch'), new Print().shape(ell(100, 190, 46, 7), { B: 0.4 }, { gap: false, noSil: true })).render());
  s += symbol(`${ID}-echo-fly`, '-40 0 280 200', printParts(echo('fly')).render());
  s += symbol(`${ID}-wren`, HERO_VB, printParts(wren(), contactPr()).render());
  s += symbol(`${ID}-shard`, '0 0 200 200', printParts(shardling(), new Print().shape(ell(100, 190, 42, 7), { B: 0.4 }, { gap: false, noSil: true })).render());
  s += symbol(`${ID}-boss`, '0 0 360 360', printParts(gloomshard()).render());
  return s;
}

function defs() {
  n = 0;
  let pats = '';
  for (const ink of ['P', 'B', 'Y']) for (let L = 1; L <= 8; L++) {
    const c = 5, r = Math.min(c * 0.6, c * Math.sqrt(L / 10 / Math.PI));
    pats += `<pattern id="${ID}-${ink}${L}" width="${c}" height="${c}" patternUnits="userSpaceOnUse" patternTransform="rotate(${ANG[ink]})"><circle cx="${c / 2}" cy="${c / 2}" r="${f1(r)}" fill="${INKS[ink]}"/>${L >= 7 ? [[0, 0], [c, 0], [0, c], [c, c]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${f1(r * 0.42)}" fill="${INKS[ink]}"/>`).join('') : ''}</pattern>`;
  }
  return `${pats}
  <filter id="${ID}-grain" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="6" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -1.55" result="a"/>
    <feComposite in="SourceGraphic" in2="a" operator="in"/>
  </filter>
  <filter id="${ID}-paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  .5 0 0 0 -.2" result="s"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge>
  </filter>
  ${figureSymbols()}`;
}

/* ---------------- helpers for poster layouts ---------------- */

const paper = (W, H) => `<rect width="${W}" height="${H}" fill="${PAPER}" filter="url(#${ID}-paper)"/>`;
/** Stepped halftone band: densities fade from `d0` to `d1` across `steps` rows. */
function band(pr, x, y, w, h, ink, d0, d1, steps = 6, vertical = true) {
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1); const d = d0 + (d1 - d0) * t;
    if (vertical) pr.shape(`M ${x} ${f1(y + (h * i) / steps)} L ${x + w} ${f1(y + (h * i) / steps)} L ${x + w} ${f1(y + (h * (i + 1)) / steps + 0.5)} L ${x} ${f1(y + (h * (i + 1)) / steps + 0.5)} Z`, { [ink]: d }, { gap: false });
  }
}
const label = (x, y, s, o = {}) => text(x, y, s, { font: 'Bowlby One', size: o.size || 20, fill: o.fill || INKS.B, anchor: o.anchor || 'middle', ls: o.ls ?? 1, ...o });
const small = (x, y, s, o = {}) => text(x, y, s, { font: 'Lexend', size: o.size || 12.5, fill: o.fill || '#2a2a4a', anchor: o.anchor || 'middle', weight: o.weight || 500, ...o });
function misText(x, y, s, size, o = {}) {
  // a headline printed in two inks, slightly off register
  return text(x + 2.5, y + 2, s, { font: 'Bowlby One', size, fill: INKS.P, anchor: o.anchor, ls: o.ls, style: 'mix-blend-mode:multiply' }) +
    text(x, y, s, { font: 'Bowlby One', size, fill: INKS.B, anchor: o.anchor, ls: o.ls, style: 'mix-blend-mode:multiply' });
}

/* ---------------- sheet ---------------- */

function sheet() {
  const W = 1400, H = 650;
  const bg = new Print();
  bg.shape(`M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} Z`, {}, { gap: false });
  bg.shape(circ(390, 330, 250), { Y: 0.9 }, { gap: false });
  bg.shape(circ(610, 210, 130), { P: 0.75 }, { gap: false, noKnock: true });
  band(bg, 0, 556, 760, 94, 'B', 0.35, 0.95, 4);
  bg.shape(`M 790 70 L 1380 70 L 1380 610 L 790 610 Z`, { P: 0.12, Y: 0.15 }, { gap: false });
  bg.shape(`M 790 70 L 1380 70 L 1380 112 L 790 112 Z`, { B: 1, P: 0.4 }, { gap: false });
  for (let i = 0; i < 3; i++) bg.shape(circ(910 + i * 190, 470, 90), { Y: 0.5 }, { gap: false });
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Overprint hero turnaround and gear variants">`;
  s += paper(W, H) + bg.render({ silhouette: false });
  s += misText(40, 60, 'THE APPRENTICE', 40, { ls: 2 });
  s += small(44, 84, 'three inks · no outlines · shade = a second screen', { anchor: 'start', size: 13 });
  const fy = 580, hh = 420;
  [['front', 'FRONT', 170], ['q', '¾', 390], ['back', 'BACK', 610]].forEach(([v, lab, x]) => {
    s += placeHero(`${ID}-hero-${v}`, x, fy, hh);
    s += label(x, 626, lab, { size: 18, fill: PAPER });
  });
  s += label(1085, 99, 'GEAR SWAPS', { size: 20, fill: '#fff', ls: 3 });
  OUTFITS.forEach((o, i) => {
    const x = 900 + i * 190;
    s += placeHero(`${ID}-hero-${o.key}`, x, 540, 340);
    s += label(x, 568, o.name.split(' ')[1].toUpperCase(), { size: 15 });
    const it = o.slots.split(' · ').map(t => t.split(': ')[1]);
    s += small(x, 588, it.slice(0, 2).join(' + '), { size: 11.5 }) + small(x, 603, '+ ' + it[2], { size: 11.5 });
  });
  return s + '</svg>';
}

/* ---------------- cast ---------------- */

function cast() {
  const W = 700, H = 520;
  const bg = new Print();
  bg.shape(`M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} Z`, {}, { gap: false });
  bg.shape(circ(200, 290, 170), { B: 0.25 }, { gap: false });
  bg.shape(`M 380 40 L 680 40 L 680 480 L 380 480 Z`, { P: 0.25 }, { gap: false });
  for (let i = 0; i < 6; i++) bg.shape(`M 380 ${70 + i * 70} L 680 ${70 + i * 70} L 680 ${82 + i * 70} L 380 ${82 + i * 70} Z`, { Y: 0.6 }, { gap: false });
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Echo the owl and Wren the baker">` + paper(W, H) + bg.render({ silhouette: false });
  s += use(`${ID}-echo`, 40, 170, 320, 229);
  s += use(`${ID}-echo-fly`, 150, 40, 200, 143);
  s += misText(40, 60, 'ECHO', 38, { ls: 2 });
  s += small(200, 470, 'owl companion · perched + flight', {});
  s += placeHero(`${ID}-wren`, 530, 440, 360);
  s += misText(530, 476, 'WREN', 30, { anchor: 'middle', ls: 2 });
  s += small(530, 500, 'the baker', {});
  return s + '</svg>';
}

/* ---------------- foes ---------------- */

function foes() {
  const W = 700, H = 520;
  const bg = new Print();
  bg.shape(`M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} Z`, { B: 0.85, P: 0.55 }, { gap: false });
  band(bg, 0, 360, W, 160, 'P', 0.2, 0.7, 5);
  bg.shape(circ(170, 290, 120), { Y: 0.35, B: 0 }, { gap: false });
  // starburst behind the boss
  let sb = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, a2 = a + 0.12; sb += `M 490 250 L ${f1(490 + Math.cos(a) * 330)} ${f1(250 + Math.sin(a) * 330)} L ${f1(490 + Math.cos(a2) * 330)} ${f1(250 + Math.sin(a2) * 330)} Z `; }
  bg.shape(sb, { P: 0.35 }, { gap: false });
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Shardling and Gloomshard">` + paper(W, H) + bg.render({ silhouette: false });
  s += use(`${ID}-shard`, 70, 200, 200, 200);
  // health bar: four blocks, three inked
  const hb = new Print();
  hb.shape('M 66 130 L 276 130 L 276 166 L 66 166 Z', { B: 1, P: 1 }, { gap: false });
  for (const c of fractionCells(74, 138, 160, 20, 3, 4, 5)) hb.shape(`M ${f1(c.x)} ${c.y} L ${f1(c.x + c.w)} ${c.y} L ${f1(c.x + c.w)} ${c.y + c.h} L ${f1(c.x)} ${c.y + c.h} Z`, c.on ? { Y: 1, B: 0.3 } : { B: 0.3 }, { gap: false });
  s += hb.render();
  s += label(256, 162, '¾', { size: 24, fill: '#fff' });
  s += text(170, 104, 'SHARDLING', { font: 'Bowlby One', size: 26, fill: '#fff', anchor: 'middle', ls: 2 });
  s += small(170, 470, 'health bar = pieces left (3 of 4)', { fill: '#1e2a5a', weight: 700 });
  s += use(`${ID}-boss`, 330, 96, 320, 320);
  s += text(495, 60, 'GLOOMSHARD', { font: 'Bowlby One', size: 26, fill: '#fff', anchor: 'middle', ls: 2 });
  s += small(495, 470, 'boss sketch · cracks print in yellow only', { fill: '#1e2a5a', weight: 700 });
  return s + '</svg>';
}

/* ---------------- scene: Brightwater Docks ---------------- */

function scene() {
  const W = 1400, H = 800;
  const bg = new Print();
  bg.shape(`M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} Z`, {}, { gap: false });
  // sky: yellow screen fading up, sun, pink clouds
  band(bg, 0, 0, W, 200, 'Y', 0.15, 0.55, 5);
  bg.shape(circ(1080, 92, 64), { Y: 1, P: 0.35 }, { gap: false });
  for (let i = 0; i < 5; i++) bg.shape(`M ${1080 - 64} ${60 + i * 16} L ${1080 + 64} ${60 + i * 16} L ${1080 + 64} ${64 + i * 16} L ${1080 - 64} ${64 + i * 16} Z`, { P: 0.6 }, { gap: false });
  bg.shape(bumpy(120, 420, 120, 50, 4, 3), { P: 0.45 }, { gap: false }).shape(bumpy(560, 840, 90, 40, 3, 5), { P: 0.35 }, { gap: false });
  // far headland
  bg.shape(bumpy(-40, 600, 220, 70, 4, 7) , { B: 0.45, Y: 0.4 }, { gap: false });
  // the sea
  bg.shape(`M 0 200 L ${W} 200 L ${W} ${H} L 0 ${H} Z`, { B: 0.75 }, { gap: false });
  band(bg, 0, 200, W, 600, 'B', 0.5, 0.95, 6);
  for (const [x, y, k] of scatter(9, 46, 0, 220, W, 560)) bg.shape(`M ${f1(x)} ${f1(y)} Q ${f1(x + 12 + k * 10)} ${f1(y - 7)} ${f1(x + 24 + k * 20)} ${f1(y)} Q ${f1(x + 12 + k * 10)} ${f1(y - 3)} ${f1(x)} ${f1(y)} Z`, {}, { gap: false });
  // lighthouse on rocks (upper right) with the cracked Lumen lamp
  bg.shape(bumpy(1080, 1400, 330, 110, 4, 11), { B: 0.9, P: 0.55 }, { shade: true });
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28; bg.shape(`M 1240 128 L ${f1(1240 + Math.cos(a - 0.05) * 260)} ${f1(128 + Math.sin(a - 0.05) * 260)} L ${f1(1240 + Math.cos(a + 0.05) * 260)} ${f1(128 + Math.sin(a + 0.05) * 260)} Z`, { Y: 0.5 }, { gap: false }); }
  bg.shape('M 1212 300 L 1222 150 L 1258 150 L 1268 300 Z', {}, { shade: true });
  for (let i = 0; i < 3; i++) bg.shape(`M ${1214 + i * 1.5} ${270 - i * 44} L ${1266 - i * 1.5} ${270 - i * 44} L ${1264 - i * 1.5} ${248 - i * 44} L ${1216 + i * 1.5} ${248 - i * 44} Z`, { P: 1, Y: 0.4 }, { gap: false });
  bg.shape('M 1214 152 L 1266 152 L 1266 140 L 1214 140 Z', { B: 1, P: 0.6 }, {});
  bg.shape('M 1222 140 L 1258 140 L 1256 104 L 1224 104 Z', { Y: 0.9, B: 0.15 }, {});
  bg.shape('M 1240 108 L 1250 122 L 1240 136 L 1230 122 Z', { B: 0.5, Y: 0.2 }, {});
  bg.line('M 1236 112 L 1244 122 L 1236 132', { B: 1, P: 1 }, 2);
  bg.shape('M 1216 104 L 1240 78 L 1264 104 Z', { B: 1, P: 0.6 }, {});
  // warehouses along the quay (left)
  const shed = (x, y, w, h, roof) => {
    bg.shape(`M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`, { Y: 0.2, P: 0.1 }, { shade: true, shadeOff: [-12, 0] });
    for (let i = 0; i < Math.floor(w / 48); i++) bg.shape(`M ${x + 18 + i * 48} ${y + 30} L ${x + 44 + i * 48} ${y + 30} L ${x + 44 + i * 48} ${y + 58} L ${x + 18 + i * 48} ${y + 58} Z`, { B: 0.9, P: 0.3 }, {});
    bg.shape(`M ${x + w / 2 - 24} ${y + h} L ${x + w / 2 - 24} ${y + h - 52} L ${x + w / 2 + 24} ${y + h - 52} L ${x + w / 2 + 24} ${y + h} Z`, { P: 0.6, Y: 0.6, B: 0.5 }, {});
    bg.shape(`M ${x - 12} ${y + 6} L ${x + 14} ${y - 64} L ${x + w - 14} ${y - 64} L ${x + w + 12} ${y + 6} Z`, roof, { shade: true, shadeOff: [0, -14] });
    for (let i = 1; i < 4; i++) bg.line(`M ${x - 12 + i * 6.5} ${y + 6 - i * 17.5} L ${x + w + 12 - i * 6.5} ${y + 6 - i * 17.5}`, { B: 0.8 }, 2);
  };
  bg.shape('M 0 300 L 560 300 L 520 800 L 0 800 Z', { P: 0.25, Y: 0.6 }, {});
  for (let y = 322; y < 800; y += 26) bg.line(`M 0 ${y} L ${f1(560 - (y - 300) * 0.08)} ${y}`, { P: 0.7, Y: 0.6 }, 1.8);
  bg.shape('M 548 300 L 560 300 L 520 800 L 508 800 Z', { B: 0.9, P: 0.5 }, { gap: false });
  shed(30, 170, 220, 130, { P: 1, Y: 0.5 });
  shed(290, 190, 200, 120, { B: 0.8, Y: 0.2 });
  // pier out into the water, planks seen from above
  const pier = 'M 470 520 L 1120 470 L 1130 560 L 480 620 Z';
  for (const x of [560, 680, 800, 920, 1040, 1110]) bg.shape(`M ${x} ${f1(620 - (x - 480) * 0.09)} L ${x + 12} ${f1(620 - (x - 480) * 0.09)} L ${x + 12} ${f1(660 - (x - 480) * 0.09)} L ${x} ${f1(660 - (x - 480) * 0.09)} Z`, { B: 1, P: 0.6 }, {});
  bg.shape(pier, { P: 0.3, Y: 0.85 }, { shade: true, shadeOff: [0, -10] });
  for (let i = 1; i < 24; i++) { const t = i / 24; bg.line(`M ${f1(470 + 650 * t)} ${f1(520 - 50 * t)} L ${f1(480 + 650 * t)} ${f1(620 - 60 * t)}`, { P: 0.8, Y: 0.7 }, 1.6); }
  // moored boats
  const boat = (x, y, k, sail) => {
    bg.shape(`M ${x - 70 * k} ${y} L ${x + 70 * k} ${y} L ${x + 50 * k} ${y + 34 * k} L ${x - 50 * k} ${y + 34 * k} Z`, { P: 1, Y: 0.2 }, { shade: true });
    bg.shape(`M ${x - 56 * k} ${y + 4 * k} L ${x + 56 * k} ${y + 4 * k} L ${x + 44 * k} ${y + 22 * k} L ${x - 44 * k} ${y + 22 * k} Z`, { P: 0.3, Y: 0.8 }, {});
    if (sail) {
      bg.shape(`M ${x - 2 * k} ${y} L ${x + 2 * k} ${y} L ${x + 2 * k} ${y - 150 * k} L ${x - 2 * k} ${y - 150 * k} Z`, { B: 1, P: 0.6 }, {});
      bg.shape(`M ${x + 6 * k} ${y - 144 * k} Q ${x + 80 * k} ${y - 80 * k} ${x + 70 * k} ${y - 14 * k} L ${x + 6 * k} ${y - 14 * k} Z`, { Y: 0.15 }, { shade: true });
      bg.shape(`M ${x - 6 * k} ${y - 120 * k} L ${x - 6 * k} ${y - 20 * k} L ${x - 60 * k} ${y - 20 * k} Z`, { P: 0.7, Y: 0.9 }, {});
    }
  };
  boat(1200, 640, 0.95, true); boat(1290, 400, 0.6, true); boat(860, 420, 0.55, false);
  // crates and barrels on the quay
  const crate = (x, y, s2) => { bg.shape(`M ${x} ${y} L ${x + s2} ${y} L ${x + s2} ${y + s2} L ${x} ${y + s2} Z`, { P: 0.45, Y: 0.95 }, { shade: true }); bg.line(`M ${x + 3} ${y + 3} L ${x + s2 - 3} ${y + s2 - 3} M ${x + s2 - 3} ${y + 3} L ${x + 3} ${y + s2 - 3}`, { B: 0.9, P: 0.5 }, 2.2); bg.shape(`M ${x} ${y} L ${x + s2} ${y} L ${x + s2 - 6} ${y - 10} L ${x + 6} ${y - 10} Z`, { P: 0.2, Y: 0.6 }, {}); };
  crate(90, 380, 46); crate(140, 392, 40); crate(110, 344, 38);
  const barrel = (x, y) => { bg.shape(ell(x, y, 20, 26), { P: 0.55, Y: 0.85 }, { shade: true }); bg.shape(ell(x, y - 22, 18, 7), { P: 0.3, Y: 0.7 }, {}); bg.line(`M ${x - 20} ${y - 6} Q ${x} ${y} ${x + 20} ${y - 6} M ${x - 20} ${y + 10} Q ${x} ${y + 16} ${x + 20} ${y + 10}`, { B: 1 }, 2); };
  barrel(420, 400); barrel(456, 412); barrel(380, 560);
  // fish stall with an awning: today's catch sold in eighths
  bg.shape('M 200 470 L 330 470 L 330 520 L 200 520 Z', { B: 0.85, P: 0.4 }, { shade: true });
  for (let i = 0; i < 8; i++) bg.shape(`M ${196 + i * 17.5} 440 L ${213.5 + i * 17.5} 440 L ${213.5 + i * 17.5} 462 Q ${205 + i * 17.5} 470 ${196 + i * 17.5} 462 Z`, i % 2 ? { Y: 0.1 } : { P: 1, Y: 0.3 }, {});
  for (let i = 0; i < 5; i++) bg.shape(ell(222 + i * 22, 486, 9, 5), { B: 0.6, Y: 0.15 }, {});
  // bunting across the quay
  bg.line('M 0 330 Q 280 380 560 320', { B: 1, P: 0.7 }, 1.8);
  for (let i = 1; i < 14; i++) { const t = i / 14; const x = 560 * t, y = (1 - t) * (1 - t) * 330 + 2 * (1 - t) * t * 380 + t * t * 320; bg.shape(`M ${f1(x - 10)} ${f1(y - 2)} L ${f1(x + 10)} ${f1(y - 1)} L ${f1(x)} ${f1(y + 20)} Z`, [{ P: 1 }, { Y: 1 }, { B: 0.9 }][i % 3], {}); }
  // gulls
  for (const [x, y] of [[640, 70], [700, 110], [880, 60], [940, 130], [520, 150]]) bg.line(`M ${x - 12} ${y} Q ${x - 6} ${y - 8} ${x} ${y} Q ${x + 6} ${y - 8} ${x + 12} ${y}`, { B: 1, P: 0.6 }, 2.4);
  // ripples around piles and boats
  for (const [x, y, w] of [[760, 726, 90], [560, 664, 30], [800, 650, 30], [1040, 640, 30], [1220, 446, 60]]) bg.shape(`M ${x - w} ${y} Q ${x} ${y + 10} ${x + w} ${y} Q ${x} ${y + 4} ${x - w} ${y} Z`, {}, { gap: false });

  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Brightwater Docks printed in three inks">` + paper(W, H) + bg.render({ silhouette: false });
  s += placeHero(`${ID}-hero-front`, 640, 572, 112);
  s += use(`${ID}-echo-fly`, 670, 420, 84, 60);
  s += use(`${ID}-shard`, 900, 470, 70, 70);
  s += placeHero(`${ID}-wren`, 262, 470, 96);
  // sign and dialog in the print style
  const ui = new Print();
  ui.shape('M 40 30 L 400 30 L 400 92 L 40 92 Z', { B: 1, P: 0.4 }, {});
  ui.shape('M 360 690 L 1050 690 L 1050 780 L 360 780 Z', { Y: 0.2 }, {});
  ui.shape('M 360 690 L 1050 690 L 1050 698 L 360 698 Z', { P: 1 }, {});
  ui.shape('M 370 668 L 480 668 L 480 698 L 370 698 Z', { P: 1, Y: 0.4 }, {});
  s += ui.render();
  s += text(220, 74, 'BRIGHTWATER', { font: 'Bowlby One', size: 34, fill: PAPER, anchor: 'middle', ls: 3 });
  s += text(425, 690, 'ECHO', { font: 'Bowlby One', size: 18, fill: PAPER, anchor: 'middle', ls: 2 });
  s += small(384, 728, 'The lighthouse Lumen is cracked! The fish seller cut', { anchor: 'start', size: 19, weight: 500, fill: '#1e2a5a' });
  s += small(384, 756, 'her catch into eighths. How many eighths make a half?', { anchor: 'start', size: 19, weight: 500, fill: '#1e2a5a' });
  return s + '</svg>';
}

export default {
  id: ID, num: 3, name: 'Overprint', short: 'three-ink risograph, halftones',
  pitch: 'Printed, not painted: three fluorescent inks overlap to make every color, shading is a halftone screen, and the plates sit a hair off register.',
  fonts: { title: 'Bowlby One', body: 'Lexend', titleCss: 'letter-spacing:.02em' }, fontsCss: ['Bowlby One', 'Lexend:wght@400;500;700'],
  boardCss: "--board:#f3ede0;--board-ink:#1e2a5a;--board-accent:#ff4fa7;--board-card:#fbf7ee;--board-line:rgba(30,42,90,.14);--board-title-font:'Bowlby One',sans-serif;--board-title-track:.02em",
  palette: [['#ff4fa7', 'Fluoro pink'], ['#2d6fd6', 'Riso blue'], ['#ffd400', 'Sunflower'], ['#f7f2e6', 'Newsprint'], ['#ff6a3c', 'P + Y'], ['#2f8a6a', 'B + Y'], ['#5a3f9a', 'P + B'], ['#3a2a3a', 'P + B + Y']],
  type: { title: 'THE LUMEN HAS CRACKED', body: 'Body set in Lexend, designed for reading fluency. <span class="num">0123456789 ¾ ⅓ ⅝</span>' },
  typeInk: '#1e2a5a',
  ground: '#3a5aa8',
  notes: {
    idea: 'Every color comes from three overlapping inks (fluorescent pink, blue and yellow). Shading is a coarser halftone screen, and the plates sit a pixel off register, so edges get colored halos instead of outlines.',
    kids: 'It is loud, bold and instantly readable, the three-ink rule is a built-in color-mixing lesson, and older kids read it as cool rather than childish.',
    cost: '<b>Low.</b> Artists draw flat separations and one shader adds the halftone, grain and misregistration, so about 12 characters × 4 directions × 6 frames go fast, and a new foe color is just a new ink mix. The risk is design, not labor: with only three inks every scene has to be planned for contrast, and fluorescent palettes can tire eyes over long sessions.',
  },
  compare: {
    read: [4, 'Flat shapes with strong value contrast hold up; halftone shading drops out cleanly below 48 px.'],
    distinct: [5, 'Very unusual for an RPG and impossible to mistake for anything else.'],
    cost: [5, 'Flat separations plus one shader; palette swaps cost nothing.'],
    fit: [2, 'Flat-color thinking carries over, but losing the ink outline and the full palette means redoing the art rules.'],
  },
  render: () => ({ defs: defs(), sheet: sheet(), cast: cast(), foes: foes(), scene: scene(), castCaption: 'Echo the owl, perched and in flight, and Wren the baker.', sceneCaption: 'Brightwater Docks: the lighthouse’s cracked Lumen, the pier, a fish stall selling eighths. Hero, Echo, Wren and a Shardling at game scale; the sign and dialog box are printed in the same three inks.' }),
};
