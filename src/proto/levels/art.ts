/**
 * Cel-shaded 2D art in SVG: flat base color, one hard-edged shadow tone, a thick
 * ink outline and small hard highlights. Light comes from the upper left.
 * These are style sketches for the prototype, drawn in code; final art would be
 * drawn by an artist to the same rules (see docs/style.md).
 */
export const INK = '#1b1530';
let uid = 0;

const withAttr = (shape: string, a: string): string => shape.replace(/\s*\/>\s*$/, ` ${a}/>`);

/**
 * One cel-shaded part. `shape` is a single SVG element (path, ellipse, rect...)
 * written without fill or stroke. The shadow is the part of the shape that the
 * light-side copy (shifted by dx, dy) doesn't cover: a crisp crescent on the far side.
 */
export function cel(shape: string, base: string, shade: string, o: { dx?: number; dy?: number; w?: number; line?: boolean } = {}): string {
  const id = `cel${++uid}`;
  const dx = o.dx ?? -5, dy = o.dy ?? -4, w = o.w ?? 3;
  return `<g><clipPath id="${id}">${shape}</clipPath>` +
    withAttr(shape, `fill="${shade}"`) +
    `<g clip-path="url(#${id})"><g transform="translate(${dx} ${dy})">${withAttr(shape, `fill="${base}"`)}</g></g>` +
    (o.line === false ? '' : withAttr(shape, `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`)) +
    `</g>`;
}

/** Flat shape with outline, no shadow (small details). */
export const flat = (shape: string, fill: string, w = 2.5): string =>
  withAttr(shape, `fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`);
/** Hard highlight, no outline. */
export const glint = (shape: string, fill = '#ffffff', op = 0.9): string => withAttr(shape, `fill="${fill}" opacity="${op}"`);
const shadowBlob = (cx: number, cy: number, rx: number): string => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.22}" fill="#07061a" opacity=".45"/>`;

/* ---------------- characters ---------------- */

/** The hero: a young rune-mage, 2.5 heads tall, facing right. Box ~200×260, feet at y≈248. */
export function hero(): string {
  const skin = ['#f8cfa6', '#d99a78'], hair = ['#e8643c', '#a93d25'], tunic = ['#2fa595', '#1b6b63'], cape = ['#d94a4a', '#922a35'];
  const pants = ['#3a3f7a', '#232552'], boot = ['#7a4a2a', '#4a2a18'], gold = ['#f5c451', '#b8862a'], wood = ['#9a6a3c', '#62401f'];
  return `<g>` +
    shadowBlob(102, 248, 58) +
    cel(`<path d="M76 122 Q38 168 40 236 Q70 244 98 228 Q90 176 104 126 Z"/>`, cape[0]!, cape[1]!, { dx: 6, dy: -3 }) +
    cel(`<rect x="80" y="196" width="19" height="42" rx="8"/>`, pants[0]!, pants[1]!) +
    cel(`<rect x="103" y="196" width="19" height="42" rx="8"/>`, pants[0]!, pants[1]!) +
    cel(`<path d="M74 230 H101 V244 Q101 249 96 249 H72 Q68 249 68 244 Q68 236 74 230 Z"/>`, boot[0]!, boot[1]!) +
    cel(`<path d="M102 230 H128 Q134 236 134 244 Q134 249 129 249 H106 Q102 249 102 244 Z"/>`, boot[0]!, boot[1]!) +
    cel(`<path d="M60 136 Q54 160 60 182 L74 180 Q70 160 76 140 Z"/>`, tunic[0]!, tunic[1]!) +
    cel(`<circle cx="66" cy="186" r="8"/>`, skin[0]!, skin[1]!) +
    cel(`<path d="M72 128 Q101 116 130 128 L138 204 Q101 216 64 204 Z"/>`, tunic[0]!, tunic[1]!, { dx: -8 }) +
    `<path d="M101 128 L101 204" stroke="#16514b" stroke-width="2.5"/>` +
    cel(`<rect x="66" y="180" width="70" height="11" rx="4"/>`, gold[0]!, gold[1]!, { dy: -2 }) +
    flat(`<rect x="94" y="178" width="14" height="15" rx="3"/>`, '#fff1c4', 2) +
    cel(`<path d="M80 122 Q101 134 124 122 L124 136 Q101 148 80 136 Z"/>`, cape[0]!, cape[1]!) +
    // staff
    cel(`<path d="M150 80 L158 82 L142 246 L134 245 Z"/>`, wood[0]!, wood[1]!, { dx: -2, dy: 0 }) +
    cel(`<path d="M154 46 L168 70 L154 94 L140 70 Z"/>`, '#7ff0e6', '#2a9d9a', { dx: -4, dy: -3 }) +
    glint(`<path d="M148 66 L154 54 L156 60 Z"/>`) +
    `<circle cx="154" cy="70" r="22" fill="#7ff0e6" opacity=".18"/>` +
    // front arm holding staff
    cel(`<path d="M122 134 Q144 140 150 160 L138 168 Q132 154 118 150 Z"/>`, tunic[0]!, tunic[1]!) +
    cel(`<circle cx="146" cy="160" r="9"/>`, skin[0]!, skin[1]!) +
    // head
    cel(`<path d="M146 66 Q150 92 140 112 Q124 130 100 128 Q72 126 62 104 Q54 84 60 66 Z"/>`, skin[0]!, skin[1]!, { dx: -7, dy: -3 }) +
    // hair: back mass + bangs
    cel(`<path d="M56 98 Q44 62 64 38 L60 18 L82 30 L90 8 L106 26 L126 10 L128 34 L150 28 L144 50 Q158 70 150 100 Q144 80 132 70 L128 86 L118 68 L106 86 L100 66 L86 84 L84 68 Q70 76 64 104 Z"/>`, hair[0]!, hair[1]!, { dx: -6, dy: -5 }) +
    glint(`<path d="M76 40 Q90 30 104 32 Q92 36 82 46 Z"/>`, '#ffb08a', 0.95) +
    // eyes (looking right)
    flat(`<ellipse cx="104" cy="96" rx="7" ry="10"/>`, '#2a1f45', 0) +
    flat(`<ellipse cx="130" cy="96" rx="6.5" ry="10"/>`, '#2a1f45', 0) +
    `<ellipse cx="105" cy="99" rx="4.5" ry="6" fill="#36b7a8"/><ellipse cx="131" cy="99" rx="4.2" ry="6" fill="#36b7a8"/>` +
    glint(`<circle cx="102" cy="92" r="2.6"/>`) + glint(`<circle cx="128" cy="92" r="2.4"/>`) +
    `<path d="M96 82 Q104 78 112 82" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M124 82 Q131 78 137 82" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M116 114 Q120 117 125 114" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="96" cy="110" rx="6" ry="3" fill="#ff8f8f" opacity=".45"/><ellipse cx="138" cy="110" rx="4" ry="2.5" fill="#ff8f8f" opacity=".45"/>` +
    `</g>`;
}

/** Echo, the owl companion. Box ~80×80. */
export function owl(): string {
  const f = ['#c99a62', '#8e6236'];
  return `<g>` +
    cel(`<path d="M10 30 L16 6 L28 22 L52 22 L64 6 L70 30 Q76 60 54 74 Q40 80 26 74 Q4 60 10 30 Z"/>`, f[0]!, f[1]!, { dx: -4, dy: -3 }) +
    cel(`<ellipse cx="40" cy="56" rx="17" ry="15"/>`, '#f1dcb4', '#cfb184', { w: 0, line: false }) +
    `<path d="M32 52 l4 4 l4 -4 M40 60 l4 4 l4 -4 M30 62 l4 4 l4 -4" stroke="#b08a5a" stroke-width="2" fill="none"/>` +
    flat(`<circle cx="28" cy="36" r="11"/>`, '#fff6dd', 2.5) + flat(`<circle cx="52" cy="36" r="11"/>`, '#fff6dd', 2.5) +
    `<circle cx="29" cy="37" r="6" fill="#f5c451"/><circle cx="53" cy="37" r="6" fill="#f5c451"/>` +
    `<circle cx="29.5" cy="37.5" r="3.6" fill="${INK}"/><circle cx="53.5" cy="37.5" r="3.6" fill="${INK}"/>` +
    glint(`<circle cx="27" cy="34" r="1.8"/>`) + glint(`<circle cx="51" cy="34" r="1.8"/>`) +
    flat(`<path d="M36 44 L44 44 L40 52 Z"/>`, '#f29a3c', 2) +
    `</g>`;
}

/** The Mimic: a spellbook with jaws, facing left. Box ~240×240, base at y≈232. */
export function mimic(): string {
  return `<g>` +
    shadowBlob(120, 232, 84) +
    // back cover / lower jaw
    cel(`<path d="M30 150 L200 128 L214 206 L44 230 Z"/>`, '#7444b0', '#46256f', { dx: -6, dy: -6 }) +
    cel(`<path d="M44 150 L196 132 L204 194 L52 214 Z"/>`, '#f5ead2', '#cdb88e', { dx: -4, dy: -4 }) +
    `<path d="M58 168 L188 152 M60 182 L190 166 M62 196 L192 180" stroke="#b9a37a" stroke-width="2"/>` +
    // mouth interior
    cel(`<path d="M40 146 Q112 116 198 126 Q168 104 118 98 Q66 100 40 146 Z"/>`, '#5b1736', '#3a0c22', { line: true }) +
    // lower teeth
    flat(`<path d="M52 146 l10 -14 l8 12 l10 -15 l8 13 l10 -15 l8 13 l10 -15 l8 13 l10 -14 l8 12 l10 -13 l8 12 l12 -10 Z"/>`, '#fffaf0', 2) +
    // tongue = ribbon bookmark
    cel(`<path d="M108 132 Q96 170 112 206 L124 196 L134 210 Q124 170 126 130 Z"/>`, '#e24a4a', '#9e2632') +
    // upper jaw (front cover open, tilted up)
    cel(`<path d="M24 138 Q40 70 118 52 Q176 44 218 70 L206 122 Q164 96 114 98 Q62 104 40 150 Z"/>`, '#8a52cf', '#4f2a85', { dx: -7, dy: -6 }) +
    flat(`<path d="M48 132 l8 12 l8 -10 l9 13 l9 -12 l9 13 l9 -12 l9 12 l9 -11 l9 11 l9 -10 l9 10 l10 -9 l9 8 l10 -6 Q150 100 114 100 Q70 104 48 132 Z"/>`, '#fffaf0', 2) +
    // gold corner guards and rune
    cel(`<path d="M196 62 L222 70 L210 96 Z"/>`, '#f5c451', '#b8862a', { dx: -2, dy: -2 }) +
    cel(`<path d="M30 124 L22 146 L46 150 Z"/>`, '#f5c451', '#b8862a', { dx: -2, dy: -2 }) +
    `<path d="M150 70 l10 -8 l10 8 l-10 8 Z M160 62 v16" stroke="#f5c451" stroke-width="3" fill="none" stroke-linejoin="round"/>` +
    // eye on the cover
    flat(`<ellipse cx="98" cy="72" rx="20" ry="13"/>`, '#fff6dd', 3) +
    `<ellipse cx="92" cy="73" rx="7" ry="10" fill="#ff5f8f"/><ellipse cx="92" cy="73" rx="2.5" ry="9" fill="${INK}"/>` +
    glint(`<circle cx="88" cy="68" r="2.4"/>`) +
    `<path d="M76 58 Q98 48 120 60" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    // floating letters
    `<g font-family="Georgia, serif" font-weight="700" fill="#ffd1e0" opacity=".85"><text x="12" y="60" font-size="18">a</text><text x="214" y="40" font-size="14">Q</text><text x="226" y="120" font-size="16">r</text></g>` +
    `</g>`;
}

/** The Brass Golem with a balance on its chest. Box ~240×250, feet at y≈244. */
export function golem(): string {
  const brass = ['#d9a23f', '#94621f'], iron = ['#5a5570', '#35314a'];
  return `<g>` +
    shadowBlob(122, 244, 92) +
    cel(`<rect x="70" y="196" width="36" height="48" rx="6"/>`, iron[0]!, iron[1]!) +
    cel(`<rect x="136" y="196" width="36" height="48" rx="6"/>`, iron[0]!, iron[1]!) +
    cel(`<path d="M30 104 Q18 150 26 196 L58 196 Q56 150 62 112 Z"/>`, brass[0]!, brass[1]!) +
    cel(`<path d="M212 104 Q224 150 216 196 L184 196 Q186 150 180 112 Z"/>`, brass[0]!, brass[1]!) +
    cel(`<rect x="18" y="190" width="46" height="32" rx="10"/>`, iron[0]!, iron[1]!) +
    cel(`<rect x="178" y="190" width="46" height="32" rx="10"/>`, iron[0]!, iron[1]!) +
    cel(`<path d="M52 92 Q121 70 190 92 L200 196 Q121 214 42 196 Z"/>`, brass[0]!, brass[1]!, { dx: -9, dy: -5 }) +
    // chest dial with balance
    cel(`<circle cx="121" cy="146" r="34"/>`, '#2b2550', '#191536', { dx: -4, dy: -4 }) +
    `<g stroke="#79e4ff" stroke-width="3" fill="none" stroke-linecap="round"><path d="M121 124 V166 M100 134 H142 M100 134 L92 150 H108 Z M142 134 L134 150 H150 Z M110 168 H132"/></g>` +
    `<circle cx="121" cy="146" r="40" fill="none" stroke="#79e4ff" stroke-width="1.5" opacity=".35"/>` +
    // rivets
    [60, 84, 158, 182].map(x => flat(`<circle cx="${x}" cy="${x < 100 ? 100 : 100}" r="4"/>`, '#ffe3a0', 1.5)).join('') +
    // head
    cel(`<path d="M86 92 Q84 40 121 34 Q158 40 156 92 Z"/>`, brass[0]!, brass[1]!, { dx: -6, dy: -4 }) +
    cel(`<rect x="94" y="60" width="54" height="14" rx="7"/>`, '#1b1640', '#100c28', { line: true }) +
    `<rect x="100" y="64" width="16" height="6" rx="3" fill="#79e4ff"/><rect x="126" y="64" width="16" height="6" rx="3" fill="#79e4ff"/>` +
    `<rect x="94" y="60" width="54" height="14" rx="7" fill="#79e4ff" opacity=".18"/>` +
    flat(`<path d="M121 34 V18"/>`, 'none', 3) + flat(`<circle cx="121" cy="14" r="6"/>`, '#ff8a5a', 2.5) +
    glint(`<path d="M66 100 Q84 86 104 84 Q86 92 74 104 Z"/>`, '#ffe7b0', 0.9) +
    `</g>`;
}

/** The Time Wraith: hooded, with a cracked hourglass. Box ~240×250. */
export function wraith(): string {
  return `<g>` +
    shadowBlob(124, 244, 70) +
    cel(`<path d="M70 70 Q120 20 170 70 Q200 130 196 200 Q186 226 172 214 Q162 236 146 220 Q134 244 120 222 Q104 240 94 218 Q78 232 70 210 Q50 220 52 196 Q44 130 70 70 Z"/>`, '#3d3178', '#231a4c', { dx: -9, dy: -6 }) +
    cel(`<path d="M86 84 Q120 50 154 84 Q160 120 150 138 Q120 152 90 138 Q80 118 86 84 Z"/>`, '#120d26', '#0a0718', { line: true }) +
    `<ellipse cx="108" cy="108" rx="7" ry="5" fill="#ffd35a"/><ellipse cx="134" cy="108" rx="7" ry="5" fill="#ffd35a"/>` +
    `<ellipse cx="108" cy="108" rx="13" ry="10" fill="#ffd35a" opacity=".18"/><ellipse cx="134" cy="108" rx="13" ry="10" fill="#ffd35a" opacity=".18"/>` +
    // sleeve + hourglass
    cel(`<path d="M150 140 Q186 150 196 176 L176 186 Q166 168 146 162 Z"/>`, '#3d3178', '#231a4c') +
    cel(`<rect x="176" y="150" width="40" height="8" rx="3"/>`, '#c9a46a', '#8a6a3a') +
    cel(`<rect x="176" y="214" width="40" height="8" rx="3"/>`, '#c9a46a', '#8a6a3a') +
    cel(`<path d="M182 158 L210 158 Q210 178 198 186 Q210 194 210 214 L182 214 Q182 194 194 186 Q182 178 182 158 Z"/>`, '#c8f3ff', '#86bfd8', { dx: -3, dy: -2 }) +
    `<path d="M186 206 L206 206 L206 214 L186 214 Z M192 176 L200 176 L196 184 Z" fill="#f5c451"/>` +
    `<path d="M200 162 L194 172 L201 178" stroke="${INK}" stroke-width="2" fill="none"/>` +
    // wisps
    `<g fill="none" stroke="#a99cff" stroke-width="2.5" stroke-linecap="round" opacity=".6"><path d="M40 120 q-14 -10 -4 -24"/><path d="M206 90 q16 -6 10 -22"/><path d="M30 180 q-12 4 -16 -8"/></g>` +
    `</g>`;
}

/* ---------------- backgrounds (640×260) ---------------- */

export function bgArchive(): string {
  const spines = (x0: number, y: number, h: number, seed: number): string => {
    const cols = ['#a94b5a', '#4b6aa9', '#c99a3c', '#5a9a6a', '#7a5ab8', '#b86a3c'];
    let s = '', x = x0, k = seed;
    while (x < x0 + 120) {
      const w = 8 + ((k * 37) % 9), hh = h - ((k * 13) % 12);
      s += `<rect x="${x}" y="${y + h - hh}" width="${w}" height="${hh}" fill="${cols[k % cols.length]}" stroke="${INK}" stroke-width="1.5"/>`;
      s += `<rect x="${x + w - 3}" y="${y + h - hh}" width="3" height="${hh}" fill="#0004"/>`;
      x += w; k++;
    }
    return s;
  };
  let shelves = '';
  for (const x of [20, 500]) for (const [i, y] of [24, 82, 140].entries()) shelves += spines(x, y, 50, x + i * 5) + `<rect x="${x - 6}" y="${y + 50}" width="132" height="8" fill="#6a4a3a" stroke="${INK}" stroke-width="2"/>`;
  return `<rect width="640" height="260" fill="#2b2556"/>` +
    `<rect x="0" y="0" width="160" height="210" fill="#3a2d4a"/><rect x="480" y="0" width="160" height="210" fill="#3a2d4a"/>` + shelves +
    `<path d="M250 210 V80 Q320 10 390 80 V210 Z" fill="#1a2a5a" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M260 210 V84 Q320 22 380 84 V210 Z" fill="#24407a"/>` +
    `<circle cx="350" cy="78" r="18" fill="#fff1c4"/><circle cx="356" cy="74" r="16" fill="#24407a"/>` +
    `<path d="M320 18 V210 M260 120 H380" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M260 210 L200 260 H460 L380 210 Z" fill="#fff1c4" opacity=".09"/>` +
    `<rect x="0" y="206" width="640" height="54" fill="#3d3266"/><rect x="0" y="206" width="640" height="6" fill="#2a2148"/>` +
    `<path d="M0 232 H640" stroke="#2f2656" stroke-width="2"/>` +
    `<g fill="#fff1c4" opacity=".5"><circle cx="210" cy="60" r="1.5"/><circle cx="430" cy="40" r="1.5"/><circle cx="300" cy="150" r="1.2"/></g>`;
}

export function bgWorkshop(): string {
  let blocks = '';
  for (let y = 0; y < 210; y += 30) for (let x = (y / 30) % 2 ? -30 : 0; x < 640; x += 60)
    blocks += `<rect x="${x + 1}" y="${y + 1}" width="58" height="28" rx="3" fill="#3e3550"/><rect x="${x + 1}" y="${y + 24}" width="58" height="5" fill="#2e2740"/>`;
  const flask = (x: number, y: number, c: string): string =>
    `<path d="M${x} ${y} h10 v10 q14 8 10 24 h-30 q-4 -16 10 -24 Z" fill="${c}" stroke="${INK}" stroke-width="2"/><rect x="${x - 1}" y="${y - 4}" width="12" height="5" fill="#a98c6a" stroke="${INK}" stroke-width="1.5"/>`;
  return `<rect width="640" height="260" fill="#2a2338"/>` + blocks +
    `<rect x="20" y="70" width="150" height="8" fill="#6a4a3a" stroke="${INK}" stroke-width="2"/>` + flask(40, 36, '#79e4ff') + flask(80, 36, '#ff8fb1') + flask(124, 36, '#96e7a0') +
    `<rect x="470" y="96" width="150" height="8" fill="#6a4a3a" stroke="${INK}" stroke-width="2"/>` + flask(490, 62, '#f5c451') + flask(540, 62, '#a99cff') +
    `<path d="M270 210 V150 Q320 120 370 150 V210 Z" fill="#1a1428" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M285 210 V158 Q320 136 355 158 V210 Z" fill="#ff8a3c"/><path d="M300 210 Q320 160 340 210 Z" fill="#ffd35a"/>` +
    `<path d="M220 210 L270 150 H370 L420 210 Z" fill="#ff8a3c" opacity=".08"/>` +
    `<rect x="0" y="206" width="640" height="54" fill="#5a3e2e"/>` +
    [0, 80, 160, 240, 320, 400, 480, 560].map(x => `<path d="M${x} 206 V260" stroke="#4a3224" stroke-width="2"/>`).join('') +
    `<rect x="0" y="206" width="640" height="6" fill="#3f2a1f"/>`;
}

export function bgDesert(): string {
  return `<rect width="640" height="260" fill="#f7a35c"/>` +
    `<rect width="640" height="60" fill="#e86a5a"/><rect y="60" width="640" height="40" fill="#f28a58"/>` +
    `<circle cx="470" cy="110" r="34" fill="#ffe2a0"/>` +
    `<path d="M0 150 Q160 120 320 146 Q480 170 640 138 V260 H0 Z" fill="#e7a35c"/>` +
    // pyramid: lit face + shadow face, cel style
    `<path d="M150 150 L230 60 L310 150 Z" fill="#f2c27a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M230 60 L310 150 L262 150 Z" fill="#c2834a"/>` +
    `<path d="M150 150 L230 60 L310 150 Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M300 158 L350 104 L400 158 Z" fill="#f2c27a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M350 104 L400 158 L372 158 Z" fill="#c2834a"/>` +
    `<path d="M0 196 Q140 176 300 192 Q470 210 640 188 V218 Q470 236 300 220 Q140 206 0 226 Z" fill="#3aa0c8" stroke="${INK}" stroke-width="2.5"/>` +
    `<path d="M40 204 h40 M220 200 h50 M420 212 h40" stroke="#bfefff" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M0 226 Q140 206 300 220 Q470 236 640 218 V260 H0 Z" fill="#6aa84a"/>` +
    `<path d="M0 240 Q300 226 640 244 V260 H0 Z" fill="#4f8a3a"/>` +
    // palm
    `<path d="M560 236 Q566 200 556 170" stroke="${INK}" stroke-width="7" fill="none"/><path d="M560 236 Q566 200 556 170" stroke="#8a5a3a" stroke-width="4" fill="none"/>` +
    `<path d="M556 170 q-30 -6 -44 12 q24 -4 44 -12 q-10 -26 -36 -26 q20 10 36 26 q20 -24 44 -14 q-26 0 -44 14 q30 0 40 22 q-18 -16 -40 -22 Z" fill="#3f8a3a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    // broken column foreground left
    `<rect x="24" y="150" width="34" height="90" fill="#e9d6b0" stroke="${INK}" stroke-width="3"/><rect x="46" y="150" width="12" height="90" fill="#c2a878"/>` +
    `<path d="M20 150 H62 L58 140 L44 146 L30 138 L20 144 Z" fill="#e9d6b0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
}

/** A full battle scene: background, hero + Echo on the left, foe on the right. */
export function scene(bg: string, foe: string, foeScale = 1): string {
  return `<svg class="scene" viewBox="0 0 640 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Battle scene">` +
    `<defs><filter id="none"/></defs>${bg}` +
    // Animated groups sit inside positioned groups: a CSS animation replaces an SVG transform attribute.
    `<g transform="translate(70 22) scale(.92)"><g id="heroG">${hero()}</g></g>` +
    `<g transform="translate(30 30) scale(.8)"><g class="bob">${owl()}</g></g>` +
    `<g transform="translate(${400 + (1 - foeScale) * 120} ${14 + (1 - foeScale) * 240}) scale(${foeScale})"><g id="foeG">${foe}</g></g>` +
    `<g id="fx"></g></svg>`;
}

export function owlIcon(): string {
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${owl()}</svg>`;
}
