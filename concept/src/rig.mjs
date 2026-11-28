// Shared character geometry for the concept sheets. Every style renders the same cast from these
// parts, so the directions compare like for like. Paths use absolute M/L/C/Q/Z only, which keeps
// mirroring and bounding boxes trivial.
//
// A part is { id, d, m, line?, w?, tag? }: `m` is a material key that each style maps to its own
// colors and treatment; `line` parts are strokes (faces, folds); `tag` lets a style special-case a part.

export const circ = (cx, cy, r) => ell(cx, cy, r, r);
export function ell(cx, cy, rx, ry) {
  const k = 0.5523;
  const f = n => +n.toFixed(2);
  return `M ${f(cx - rx)} ${f(cy)} C ${f(cx - rx)} ${f(cy - ry * k)} ${f(cx - rx * k)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)} ` +
    `C ${f(cx + rx * k)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ry * k)} ${f(cx + rx)} ${f(cy)} ` +
    `C ${f(cx + rx)} ${f(cy + ry * k)} ${f(cx + rx * k)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)} ` +
    `C ${f(cx - rx * k)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ry * k)} ${f(cx - rx)} ${f(cy)} Z`;
}
/** Mirrors an absolute path around x = cx. */
export function mirror(d, cx = 120) {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, n => (i++ % 2 === 0 ? +(2 * cx - +n).toFixed(2) : n));
}
/** Moves an absolute path. */
export function shift(d, dx, dy) {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, n => +(+n + (i++ % 2 === 0 ? dx : dy)).toFixed(2));
}
/** Scales an absolute path about (ox, oy). */
export function scalePath(d, s, ox = 0, oy = 0, sy = s) {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, n => (i++ % 2 === 0 ? +(ox + (+n - ox) * s).toFixed(2) : +(oy + (+n - oy) * sy).toFixed(2)));
}
export function bbox(d) {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
/** Tiny deterministic RNG so textures and scatter are stable between builds. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

const P = (id, d, m, o = {}) => ({ id, d, m, ...o });
const L = (id, d, w = 2.4, o = {}) => ({ id, d, m: 'ink', line: true, w, ...o });

/* ------------------------------------------------------------------ hero */

const F = {
  cape: 'M 90 184 C 70 204 56 252 52 306 C 84 318 156 318 188 306 C 184 252 170 204 150 184 Z',
  leg: 'M 97 268 C 96 286 95 300 95 316 L 115 316 C 115 300 116 286 117 268 Z',
  boot: 'M 92 306 C 100 303 110 303 117 306 L 118 332 C 118 338 112 341 104 341 L 90 341 C 83 341 81 335 85 330 C 88 326 91 320 92 306 Z',
  cuff: 'M 90 305 C 100 300 110 300 119 305 L 119 314 C 110 310 100 310 90 314 Z',
  tunic: 'M 92 182 C 106 177 134 177 148 182 C 160 188 164 202 164 216 L 170 266 C 152 278 88 278 70 266 L 76 216 C 76 202 80 188 92 182 Z',
  hem: 'M 70 266 C 88 278 152 278 170 266 L 171 275 C 152 287 88 287 69 275 Z',
  belt: 'M 74 226 C 96 234 144 234 166 226 L 167 238 C 144 246 96 246 73 238 Z',
  buckle: 'M 113 231 L 127 231 L 127 245 L 113 245 Z',
  strap: 'M 144 183 L 152 190 L 92 252 L 84 246 Z',
  satchel: 'M 64 238 C 64 233 68 231 72 231 L 96 231 C 100 231 102 233 102 238 L 102 264 C 102 268 100 270 96 270 L 70 270 C 66 270 64 268 64 264 Z',
  flap: 'M 63 237 C 63 232 67 230 72 230 L 96 230 C 101 230 103 232 103 237 L 103 249 C 92 256 74 256 63 249 Z',
  sleeve: 'M 88 186 C 74 192 64 212 61 236 C 66 240 72 241 77 240 C 79 222 84 208 94 198 Z',
  neck: 'M 112 164 L 128 164 L 129 184 L 111 184 Z',
  mantle: 'M 86 181 C 100 194 140 194 154 181 C 161 186 164 196 160 203 C 142 213 98 213 80 203 C 76 196 79 186 86 181 Z',
  clasp: 'M 120 192 L 127 201 L 120 211 L 113 201 Z',
  head: 'M 62 112 C 62 66 90 48 120 48 C 150 48 178 66 178 112 C 178 148 154 170 120 172 C 86 170 62 148 62 112 Z',
  ear: 'M 66 110 C 56 104 51 117 55 127 C 58 133 63 134 67 130 Z',
  hairBack: 'M 56 128 C 46 72 78 36 120 36 C 162 36 194 72 184 128 C 180 140 174 146 168 148 L 72 148 C 66 146 60 140 56 128 Z',
  hairFront: 'M 58 118 C 52 72 80 40 120 40 C 128 40 136 36 142 26 C 149 36 149 44 146 48 C 172 58 186 84 182 118 C 176 106 172 98 166 92 C 164 100 158 106 150 108 C 152 98 150 90 144 84 C 138 98 126 104 112 104 C 116 96 116 88 112 82 C 102 96 90 104 76 106 C 80 98 78 92 76 88 C 66 96 60 106 58 118 Z',
  cowlick: 'M 126 46 C 128 30 140 14 158 8 C 151 20 152 33 146 48 Z',
};

const Q = {
  cape: 'M 94 184 C 72 206 56 256 46 308 C 80 320 124 320 150 310 C 152 262 150 212 148 186 Z',
  legFar: 'M 100 268 C 100 286 99 300 99 314 L 117 314 C 117 300 118 286 118 268 Z',
  legNear: 'M 124 268 C 125 286 127 300 128 316 L 148 316 C 147 300 146 286 145 268 Z',
  bootFar: 'M 96 304 C 104 301 112 301 119 304 L 120 322 C 126 322 134 326 135 332 C 136 337 131 339 124 339 L 98 339 C 93 339 92 334 94 330 C 96 324 96 316 96 304 Z',
  bootNear: 'M 125 306 C 133 303 142 303 150 306 L 151 324 C 158 324 167 328 168 335 C 169 340 164 342 156 342 L 128 342 C 122 342 121 337 123 332 C 125 326 125 318 125 306 Z',
  cuffFar: 'M 94 303 C 104 299 113 299 121 303 L 121 311 C 113 308 104 308 94 311 Z',
  cuffNear: 'M 123 305 C 133 300 143 300 152 305 L 152 314 C 143 310 133 310 123 314 Z',
  tunic: 'M 96 182 C 110 177 136 177 148 182 C 159 189 162 204 162 218 L 166 266 C 148 278 98 280 76 268 L 82 218 C 82 204 86 189 96 182 Z',
  hem: 'M 76 268 C 98 280 148 278 166 266 L 167 275 C 148 287 98 289 75 277 Z',
  belt: 'M 80 228 C 100 236 142 236 162 228 L 163 240 C 142 248 100 248 79 240 Z',
  buckle: 'M 129 231 L 143 231 L 143 245 L 129 245 Z',
  strap: 'M 144 183 L 151 191 L 99 252 L 92 246 Z',
  satchel: 'M 70 238 C 70 233 74 231 78 231 L 100 231 C 104 231 106 233 106 238 L 106 264 C 106 268 104 270 100 270 L 76 270 C 72 270 70 268 70 264 Z',
  flap: 'M 69 237 C 69 232 73 230 78 230 L 100 230 C 105 230 107 232 107 237 L 107 249 C 96 256 80 256 69 249 Z',
  sleeveFar: 'M 94 190 C 82 200 77 218 76 238 C 80 241 85 241 89 240 C 90 222 94 210 100 200 Z',
  sleeveNear: 'M 142 186 C 156 194 164 214 164 238 C 159 242 153 242 148 240 C 148 222 144 208 136 198 Z',
  neck: 'M 116 164 L 132 164 L 133 184 L 115 184 Z',
  mantle: 'M 90 181 C 104 194 140 194 152 182 C 158 188 161 197 157 204 C 140 213 102 213 84 204 C 80 197 83 187 90 181 Z',
  clasp: 'M 130 193 L 137 202 L 130 212 L 123 202 Z',
  head: 'M 66 114 C 64 66 94 48 126 48 C 158 48 182 68 182 106 C 186 112 189 120 186 128 C 182 152 160 170 128 172 C 96 172 68 152 66 114 Z',
  ear: 'M 74 111 C 64 105 59 118 63 128 C 66 134 71 134 75 130 Z',
  hairBack: 'M 58 132 C 46 74 80 36 124 36 C 160 36 186 64 186 104 L 82 156 C 70 152 62 144 58 132 Z',
  hairFront: 'M 62 122 C 54 74 84 40 126 40 C 134 40 142 36 148 26 C 155 36 155 44 152 48 C 176 58 190 82 186 112 C 181 102 177 96 172 92 C 170 99 164 104 158 106 C 160 97 158 90 152 84 C 146 97 136 103 124 104 C 127 96 127 89 123 83 C 114 96 104 102 92 104 C 94 112 90 120 84 124 C 80 136 74 142 66 144 C 64 138 62 130 62 122 Z',
  cowlick: 'M 132 46 C 134 30 146 14 164 8 C 157 20 158 33 152 48 Z',
};

const B = {
  cape: 'M 86 180 C 104 174 136 174 154 180 C 172 212 186 262 190 306 C 152 320 88 320 50 306 C 54 262 68 212 86 180 Z',
  mantle: 'M 84 180 C 100 172 140 172 156 180 C 163 188 165 198 160 206 C 142 216 98 216 80 206 C 75 198 77 188 84 180 Z',
  boot: 'M 92 306 C 100 303 110 303 117 306 L 118 334 C 118 339 112 341 104 341 L 94 341 C 88 341 86 337 88 332 C 90 326 92 320 92 306 Z',
  head: 'M 58 118 C 54 70 84 40 120 40 C 128 40 136 36 142 26 C 149 36 149 44 146 48 C 170 58 186 82 182 118 C 182 140 172 156 160 164 L 156 176 L 146 166 L 136 178 L 126 168 L 116 180 L 106 168 L 96 176 L 90 164 C 70 156 58 140 58 118 Z',
  ear: 'M 62 111 C 52 107 50 120 54 128 C 57 133 62 132 64 128 Z',
  cowlick: mirror(F.cowlick),
};

function face(view) {
  if (view === 'front') return [
    P('eyeL', ell(98, 127, 11.5, 15.5), 'eye', { tag: 'face' }), P('eyeR', ell(142, 127, 11.5, 15.5), 'eye', { tag: 'face' }),
    P('irisL', ell(99.5, 131, 7.5, 10), 'iris', { tag: 'face' }), P('irisR', ell(143.5, 131, 7.5, 10), 'iris', { tag: 'face' }),
    P('hiL', circ(94.5, 121, 4), 'shine', { tag: 'face' }), P('hiR', circ(138.5, 121, 4), 'shine', { tag: 'face' }),
    P('hiL2', circ(102, 136, 1.8), 'shine', { tag: 'face' }), P('hiR2', circ(146, 136, 1.8), 'shine', { tag: 'face' }),
    P('blushL', ell(83, 148, 8, 4.5), 'blush', { tag: 'face' }), P('blushR', ell(157, 148, 8, 4.5), 'blush', { tag: 'face' }),
    L('browL', 'M 87 109 C 93 106 100 106 107 108', 2.6, { tag: 'face' }), L('browR', 'M 133 108 C 140 106 147 106 153 109', 2.6, { tag: 'face' }),
    L('nose', 'M 118 142 C 120 144 122 144 123 142', 2, { tag: 'face' }),
    L('mouth', 'M 111 152 C 116 158 124 158 129 152', 2.6, { tag: 'face' }),
  ];
  if (view === 'q') return [
    P('eyeL', ell(114, 128, 11, 15.5), 'eye', { tag: 'face' }), P('eyeR', ell(160, 127, 8, 14.5), 'eye', { tag: 'face' }),
    P('irisL', ell(117, 132, 7, 10), 'iris', { tag: 'face' }), P('irisR', ell(162, 131, 5, 9.5), 'iris', { tag: 'face' }),
    P('hiL', circ(111.5, 122, 3.8), 'shine', { tag: 'face' }), P('hiR', circ(157.5, 121, 3), 'shine', { tag: 'face' }),
    P('blushL', ell(100, 148, 7, 4), 'blush', { tag: 'face' }), P('blushR', ell(168, 147, 5, 3.6), 'blush', { tag: 'face' }),
    L('browL', 'M 103 110 C 109 107 116 107 123 109', 2.6, { tag: 'face' }), L('browR', 'M 152 108 C 157 106 162 106 167 108', 2.6, { tag: 'face' }),
    L('nose', 'M 177 140 C 179 142 181 142 182 140', 2, { tag: 'face' }),
    L('mouth', 'M 145 152 C 150 158 157 158 162 152', 2.6, { tag: 'face' }),
  ];
  return [];
}

/**
 * The hero in one view ('front' | 'q' | 'back') wearing one outfit
 * ('apprentice' | 'scholar' | 'ranger' | 'lamplighter'). Variants are drawn in the front view.
 */
export function hero(view = 'front', outfit = 'apprentice') {
  if (view === 'q') return [
    P('cape', Q.cape, 'cape', { tag: 'cape' }),
    P('legFar', Q.legFar, 'pantsDark'), P('bootFar', Q.bootFar, 'bootDark'), P('cuffFar', Q.cuffFar, 'bootDark'),
    P('sleeveFar', Q.sleeveFar, 'tunicDark'), P('handFar', circ(82, 246, 9), 'skinDark'),
    P('legNear', Q.legNear, 'pants'), P('bootNear', Q.bootNear, 'boot'), P('cuffNear', Q.cuffNear, 'bootLight'),
    P('tunic', Q.tunic, 'tunic', { tag: 'cloth' }), P('hem', Q.hem, 'trim'),
    P('belt', Q.belt, 'belt'), P('buckle', Q.buckle, 'metal'),
    P('strap', Q.strap, 'leather'), P('satchel', Q.satchel, 'leather'), P('flap', Q.flap, 'leatherLight'),
    P('sleeveNear', Q.sleeveNear, 'tunic'), P('handNear', circ(156, 248, 10), 'skin'),
    P('neck', Q.neck, 'skinDark'), P('mantle', Q.mantle, 'capeLight'), P('clasp', Q.clasp, 'crystal'),
    P('hairBack', Q.hairBack, 'hairDark'), P('ear', Q.ear, 'skin'), P('head', Q.head, 'skin', { tag: 'head' }),
    ...face('q'),
    P('hairFront', Q.hairFront, 'hair', { tag: 'hair' }), P('cowlick', Q.cowlick, 'hair', { tag: 'hair' }),
  ];
  if (view === 'back') return [
    P('legL', F.leg, 'pants'), P('legR', mirror(F.leg), 'pants'),
    P('bootL', B.boot, 'boot'), P('bootR', mirror(B.boot), 'boot'), P('cuffL', F.cuff, 'bootLight'), P('cuffR', mirror(F.cuff), 'bootLight'),
    P('sleeveL', F.sleeve, 'tunic'), P('sleeveR', mirror(F.sleeve), 'tunic'),
    P('handL', circ(67, 248, 10), 'skin'), P('handR', circ(173, 248, 10), 'skin'),
    P('cape', B.cape, 'cape', { tag: 'cape' }),
    L('fold1', 'M 104 206 C 98 244 90 280 84 312', 2, { m: 'fold' }), L('fold2', 'M 136 206 C 142 244 150 280 156 312', 2, { m: 'fold' }), L('fold3', 'M 120 214 L 120 316', 2, { m: 'fold' }),
    P('neck', F.neck, 'skinDark'), P('mantle', B.mantle, 'capeLight'),
    P('earL', B.ear, 'skin'), P('earR', mirror(B.ear), 'skin'),
    P('head', B.head, 'hair', { tag: 'hair' }), P('cowlick', B.cowlick, 'hair', { tag: 'hair' }),
    L('whorl1', 'M 120 66 C 108 78 106 96 114 110', 2, { m: 'hairLine' }), L('whorl2', 'M 120 66 C 134 74 142 92 136 108', 2, { m: 'hairLine' }),
  ];

  // front view, then outfit swaps
  let parts = [
    P('cape', F.cape, 'cape', { tag: 'cape' }),
    P('legL', F.leg, 'pants'), P('legR', mirror(F.leg), 'pants'),
    P('bootL', F.boot, 'boot'), P('bootR', mirror(F.boot), 'boot'), P('cuffL', F.cuff, 'bootLight'), P('cuffR', mirror(F.cuff), 'bootLight'),
    P('tunic', F.tunic, 'tunic', { tag: 'cloth' }), P('hem', F.hem, 'trim'),
    P('belt', F.belt, 'belt'), P('buckle', F.buckle, 'metal'),
    P('strap', F.strap, 'leather'), P('satchel', F.satchel, 'leather'), P('flap', F.flap, 'leatherLight'),
    P('sleeveL', F.sleeve, 'tunic'), P('sleeveR', mirror(F.sleeve), 'tunic'),
    P('handL', circ(67, 248, 10), 'skin'), P('handR', circ(173, 248, 10), 'skin'),
    P('neck', F.neck, 'skinDark'), P('mantle', F.mantle, 'capeLight'), P('clasp', F.clasp, 'crystal'),
    P('hairBack', F.hairBack, 'hairDark'), P('earL', F.ear, 'skin'), P('earR', mirror(F.ear), 'skin'), P('head', F.head, 'skin', { tag: 'head' }),
    ...face('front'),
    P('hairFront', F.hairFront, 'hair', { tag: 'hair' }), P('cowlick', F.cowlick, 'hair', { tag: 'hair' }),
  ];
  const drop = ids => { parts = parts.filter(p => !ids.includes(p.id)); };
  const before = (id, ...add) => { const i = parts.findIndex(p => p.id === id); parts.splice(i < 0 ? parts.length : i, 0, ...add); };
  const after = (id, ...add) => { const i = parts.findIndex(p => p.id === id); parts.splice(i < 0 ? parts.length : i + 1, 0, ...add); };

  if (outfit === 'scholar') {
    drop(['cape', 'legL', 'legR', 'cuffL', 'cuffR', 'tunic', 'hem', 'belt', 'buckle', 'strap', 'satchel', 'flap', 'sleeveL', 'sleeveR', 'handL', 'handR', 'mantle', 'cowlick', 'clasp']);
    before('neck',
      P('robe', 'M 90 180 C 104 176 136 176 150 180 C 162 188 166 204 166 218 L 184 324 C 152 338 88 338 56 324 L 74 218 C 74 204 78 188 90 180 Z', 'robe', { tag: 'cloth' }),
      P('robePanel', 'M 112 184 L 128 184 L 137 331 C 126 334 114 334 103 331 Z', 'robeTrim'),
      P('robeHem', 'M 56 324 C 88 338 152 338 184 324 L 186 332 C 152 346 88 346 54 332 Z', 'robeTrim'),
      P('sash', 'M 74 222 C 96 230 144 230 166 222 L 167 233 C 144 241 96 241 73 233 Z', 'sash'),
      P('tassel', 'M 82 234 L 90 236 L 92 262 L 80 262 Z', 'sash'),
      P('collar', 'M 96 180 C 104 194 136 194 144 180 L 138 178 C 132 188 108 188 102 178 Z', 'robeTrim'),
      P('sleeveL', 'M 88 186 C 70 196 58 222 50 254 C 60 261 74 263 85 258 C 84 236 88 214 96 200 Z', 'robe'),
      P('cuffInL', 'M 50 254 C 60 261 74 263 85 258 L 84 250 C 74 254 61 252 52 247 Z', 'robeTrim'),
      P('handL', circ(70, 264, 9), 'skin'),
      P('sleeveR', 'M 152 186 C 168 194 176 212 180 234 C 174 240 166 242 158 240 C 156 222 152 210 144 200 Z', 'robe'),
      P('bookBack', 'M 146 236 L 181 239 L 216 236 L 216 268 C 204 264 192 264 181 268 C 170 264 158 264 146 268 Z', 'bookCover'),
      P('pageL', 'M 149 233 C 159 228 171 228 181 234 L 181 264 C 171 258 159 258 149 263 Z', 'page'),
      P('pageR', 'M 181 234 C 191 228 203 228 213 233 L 213 263 C 203 258 191 258 181 264 Z', 'page'),
      L('lines1', 'M 154 240 L 175 241 M 154 247 L 175 248 M 154 254 L 170 254', 1.4, { m: 'pageInk' }),
      L('lines2', 'M 187 241 L 208 240 M 187 248 L 208 247 M 187 254 L 202 254', 1.4, { m: 'pageInk' }),
      P('handR', circ(181, 270, 9), 'skin'),
      P('runeGlow', 'M 181 214 L 186 222 L 181 230 L 176 222 Z', 'glow', { tag: 'glow' }),
    );
    after('hairFront',
      P('hatCone', 'M 78 74 C 88 52 100 26 118 10 C 128 2 144 -2 164 4 C 151 9 143 17 141 27 C 147 44 155 60 162 74 C 136 82 104 82 78 74 Z', 'hat'),
      P('hatBrim', 'M 34 80 C 34 66 76 58 120 58 C 164 58 206 66 206 80 C 206 92 164 98 120 98 C 76 98 34 92 34 80 Z', 'hat'),
      P('hatTop', 'M 46 76 C 56 66 90 62 120 62 C 150 62 184 66 194 76 C 170 72 150 70 120 70 C 90 70 70 72 46 76 Z', 'hatDark'),
      P('hatBand', 'M 80 66 C 104 74 136 74 160 66 L 162 75 C 136 83 104 83 78 75 Z', 'hatBand'),
      P('hatStar', 'M 120 62 L 123 68 L 130 69 L 125 73 L 126 80 L 120 77 L 114 80 L 115 73 L 110 69 L 117 68 Z', 'metal'),
    );
    parts = parts.map(p => (p.id === 'bootL' || p.id === 'bootR') ? { ...p, d: shift(p.d, 0, 2) } : p);
  }

  if (outfit === 'ranger') {
    drop(['cape', 'mantle', 'cowlick', 'clasp']);
    parts = parts.map(p => (['tunic', 'sleeveL', 'sleeveR'].includes(p.id) ? { ...p, m: 'tunicAlt' } : p.id === 'hem' ? { ...p, m: 'trimAlt' } : p));
    before('legL', P('hoodBack', 'M 52 134 C 42 76 78 30 120 28 C 162 30 198 76 188 134 C 188 164 162 184 120 186 C 78 184 52 164 52 134 Z', 'hood'));
    after('flap', P('pouch', 'M 136 236 C 136 232 158 232 158 236 L 160 254 C 160 262 134 262 134 254 Z', 'leatherLight'), L('pouchTie', 'M 138 240 C 146 244 150 244 156 240', 1.8));
    before('neck',
      P('cloak', 'M 84 176 C 100 168 140 168 156 176 C 172 196 182 222 186 246 L 172 258 L 160 250 L 146 262 L 132 252 L 120 264 L 108 252 L 94 262 L 80 250 L 68 258 L 54 246 C 58 222 68 196 84 176 Z', 'hood', { tag: 'cloth' }),
      L('leafVein', 'M 120 200 L 120 262 M 120 230 L 104 246 M 120 230 L 136 246 M 120 214 L 98 226 M 120 214 L 142 226', 1.6, { m: 'fold' }),
    );
    parts = parts.filter(p => p.id !== 'sleeveL' && p.id !== 'sleeveR' && p.id !== 'handL' && p.id !== 'handR');
    after('cloak',
      P('handL', circ(64, 252, 10), 'skin'),
      P('slingHandle', 'M 168 252 L 176 252 L 178 290 C 178 294 168 294 168 290 Z', 'wood'),
      P('prongL', 'M 170 254 C 160 242 156 228 160 214 L 167 216 C 165 228 168 240 175 249 Z', 'wood'),
      P('prongR', 'M 174 254 C 184 242 190 228 188 214 L 181 215 C 182 228 178 240 171 249 Z', 'wood'),
      L('band', 'M 163 216 C 168 232 180 232 185 216', 2.2, { m: 'band' }),
      P('pebble', circ(173, 230, 4.5), 'stone'),
      P('handR', circ(173, 258, 10), 'skin'),
    );
    after('hairFront',
      P('hood', 'M 52 134 C 42 76 78 30 120 28 C 162 30 198 76 188 134 C 184 154 174 170 158 180 C 152 172 166 152 170 126 C 172 92 150 64 120 64 C 90 64 68 92 70 126 C 74 152 88 172 82 180 C 66 170 56 154 52 134 Z', 'hood'),
      P('hoodTip', 'M 116 30 C 124 16 138 8 154 6 C 147 14 142 24 136 33 Z', 'hoodDark'),
      L('hoodSeam', 'M 120 30 C 112 40 108 52 110 64', 1.8, { m: 'fold' }),
    );
  }

  if (outfit === 'lamplighter') {
    drop(['cape', 'mantle', 'clasp', 'cowlick', 'strap', 'satchel', 'flap']);
    after('hem',
      P('vestL', 'M 92 184 C 100 181 108 183 113 190 L 116 262 C 100 268 84 266 72 262 L 78 214 C 78 200 84 188 92 184 Z', 'vest'),
      P('vestR', mirror('M 92 184 C 100 181 108 183 113 190 L 116 262 C 100 268 84 266 72 262 L 78 214 C 78 200 84 188 92 184 Z'), 'vest'),
      P('btn1', circ(110, 214, 3.2), 'metal'), P('btn2', circ(111, 236, 3.2), 'metal'),
    );
    parts = parts.filter(p => p.id !== 'handR');
    after('sleeveR',
      P('pole', 'M 172 94 L 179 94 L 184 338 L 177 338 Z', 'wood'),
      P('hook', 'M 172 98 C 171 82 184 72 198 76 C 208 80 211 92 206 102 L 200 100 C 202 94 200 86 195 84 C 186 82 179 88 179 98 Z', 'metalDark'),
      P('glowHalo', circ(203, 140, 44), 'halo', { tag: 'halo' }),
      L('chain', 'M 203 100 L 203 116', 2),
      P('lampTop', 'M 191 116 L 215 116 L 211 125 L 195 125 Z', 'metalDark'),
      P('lampGlass', 'M 193 125 L 213 125 L 215 153 L 191 153 Z', 'glow', { tag: 'glow' }),
      P('lampCore', 'M 203 128 L 208 139 L 203 150 L 198 139 Z', 'crystal'),
      L('lampBars', 'M 203 125 L 203 153', 1.6),
      P('lampBase', 'M 189 153 L 217 153 L 212 161 L 194 161 Z', 'metalDark'),
      P('handR', circ(178, 250, 10), 'skin'),
    );
    after('hairFront',
      P('capKnit', 'M 64 94 C 62 58 90 38 120 38 C 150 38 178 58 176 94 C 150 86 90 86 64 94 Z', 'knit'),
      L('knitRib', 'M 92 48 C 88 62 88 76 90 88 M 120 40 L 120 86 M 148 48 C 152 62 152 76 150 88', 1.8, { m: 'fold' }),
      P('capCuff', 'M 59 96 C 61 83 90 77 120 77 C 150 77 179 83 181 96 C 181 103 177 107 172 107 C 150 99 90 99 68 107 C 63 107 59 103 59 96 Z', 'knitCuff'),
      P('pompom', circ(120, 32, 14), 'knitCuff'),
    );
    before('hairBack',
      P('scarf', 'M 90 167 C 106 178 134 178 150 167 C 157 172 159 181 154 189 C 137 199 103 199 86 189 C 81 181 83 172 90 167 Z', 'scarf'),
      P('scarfTail', 'M 126 186 C 134 202 136 222 131 242 L 148 240 C 151 220 148 198 143 186 Z', 'scarf'),
      L('scarfStripe', 'M 133 206 L 147 204 M 133 222 L 149 220', 2.4, { m: 'scarfStripe' }),
    );
  }
  return parts;
}

/* ------------------------------------------------------------------ Echo */

export function echo(pose = 'perch') {
  const spread = pose === 'fly';
  const wingL = spread
    ? 'M 46 90 C 30 60 -2 44 -32 50 C -36 60 -32 68 -24 72 C -34 78 -34 90 -24 94 C -26 104 -18 112 -8 110 C -8 120 2 126 12 120 C 22 120 34 116 46 116 Z'
    : 'M 36 94 C 18 116 20 158 44 178 C 54 152 56 120 48 100 Z';
  return [
    P('wingL', wingL, 'owlDark', { tag: 'wing' }), P('wingR', mirror(wingL, 100), 'owlDark', { tag: 'wing' }),
    P('tuftL', 'M 52 62 L 42 20 L 78 46 Z', 'owlDark'), P('tuftR', mirror('M 52 62 L 42 20 L 78 46 Z', 100), 'owlDark'),
    P('body', 'M 100 30 C 140 30 168 60 170 104 C 172 150 140 184 100 184 C 60 184 28 150 30 104 C 32 60 60 30 100 30 Z', 'owl', { tag: 'body' }),
    P('belly', ell(100, 146, 40, 32), 'owlBelly'),
    L('chev', 'M 84 136 L 90 142 L 96 136 M 104 136 L 110 142 L 116 136 M 92 156 L 98 162 L 104 156 M 80 154 L 84 158 M 116 154 L 120 158', 2, { m: 'owlMark' }),
    P('disc', 'M 100 64 C 112 50 150 46 158 78 C 164 104 144 122 124 120 C 112 120 104 114 100 108 C 96 114 88 120 76 120 C 56 122 36 104 42 78 C 50 46 88 50 100 64 Z', 'owlFace'),
    P('eyeL', circ(77, 88, 20), 'owlEye', { tag: 'face' }), P('eyeR', circ(123, 88, 20), 'owlEye', { tag: 'face' }),
    P('pupL', circ(79, 90, 11), 'eye', { tag: 'face' }), P('pupR', circ(125, 90, 11), 'eye', { tag: 'face' }),
    P('hiL', circ(73, 83, 4.5), 'shine', { tag: 'face' }), P('hiR', circ(119, 83, 4.5), 'shine', { tag: 'face' }),
    P('beak', 'M 92 106 L 108 106 L 100 124 Z', 'beak'),
    P('footL', 'M 78 180 L 84 192 L 88 182 L 92 192 L 96 180 Z', 'beak'), P('footR', mirror('M 78 180 L 84 192 L 88 182 L 92 192 L 96 180 Z', 100), 'beak'),
    P('quill', 'M 150 58 C 166 40 184 30 196 28 C 190 40 176 54 158 66 Z', 'quill'),
    L('quillShaft', 'M 150 62 L 192 30', 1.6),
  ];
}

/* ------------------------------------------------------------------ Wren & Hollis */

export function wren() {
  const H = F.head;
  return [
    P('bun', circ(120, 34, 22), 'hairWren'),
    P('spoon', 'M 92 22 L 96 16 L 158 50 L 154 56 Z', 'wood'), P('spoonBowl', ell(88, 18, 9, 6), 'wood'),
    P('legs', 'M 96 316 L 144 316 L 144 334 L 96 334 Z', 'pantsWren'),
    P('shoeL', 'M 88 330 C 88 324 116 324 116 330 L 116 340 L 88 340 Z', 'bootWren'), P('shoeR', mirror('M 88 330 C 88 324 116 324 116 330 L 116 340 L 88 340 Z'), 'bootWren'),
    P('dress', 'M 90 180 C 104 176 136 176 150 180 C 162 188 166 204 166 218 L 180 320 C 150 334 90 334 60 320 L 74 218 C 74 204 78 188 90 180 Z', 'dress', { tag: 'cloth' }),
    P('apron', 'M 94 194 C 106 190 134 190 146 194 L 148 222 C 158 226 162 232 162 240 L 168 316 C 146 326 94 326 72 316 L 78 240 C 78 232 82 226 92 222 Z', 'apron'),
    P('pocket', 'M 102 270 L 138 270 L 136 292 C 126 296 114 296 104 292 Z', 'apronDark'),
    L('pocketSeam', 'M 120 270 L 120 294', 1.6),
    L('apronTies', 'M 94 194 L 100 180 M 146 194 L 140 180', 2.4),
    P('flour1', ell(140, 300, 7, 4), 'flour'), P('flour2', ell(150, 152, 6, 3.5), 'flour'),
    P('sleeveL', 'M 86 186 C 72 194 64 212 64 230 C 68 234 76 234 81 230 C 81 214 86 204 94 198 Z', 'dress'),
    P('sleeveR', mirror('M 86 186 C 72 194 64 212 64 230 C 68 234 76 234 81 230 C 81 214 86 204 94 198 Z'), 'dress'),
    P('armL', 'M 64 226 C 68 240 84 246 100 244 L 100 232 C 88 232 80 228 80 222 Z', 'skinWren'),
    P('armR', mirror('M 64 226 C 68 240 84 246 100 244 L 100 232 C 88 232 80 228 80 222 Z'), 'skinWren'),
    P('tray', 'M 58 228 C 70 222 170 222 182 228 L 176 240 C 160 244 80 244 64 240 Z', 'trayWood'),
    P('bun1', 'M 74 228 C 72 210 100 206 102 226 Z', 'bread'), P('bun2', 'M 104 226 C 102 202 136 202 136 224 Z', 'bread'), P('bun3', 'M 138 226 C 138 208 166 210 166 228 Z', 'bread'),
    P('glaze1', 'M 82 214 C 86 210 94 210 96 214 C 92 216 86 216 82 214 Z', 'shine'), P('glaze2', 'M 112 210 C 116 205 126 205 130 210 C 124 212 116 212 112 210 Z', 'shine'), P('glaze3', 'M 146 214 C 150 210 158 211 160 216 C 154 217 150 217 146 214 Z', 'shine'),
    P('handL', circ(66, 234, 9), 'skinWren'), P('handR', circ(174, 234, 9), 'skinWren'),
    P('neck', F.neck, 'skinWrenDark'),
    P('hairBack', 'M 58 130 C 50 76 80 42 120 42 C 160 42 190 76 182 130 L 170 140 L 70 140 Z', 'hairWrenDark'),
    P('earL', F.ear, 'skinWren'), P('earR', mirror(F.ear), 'skinWren'),
    P('head', H, 'skinWren', { tag: 'head' }),
    L('eyeL', 'M 88 128 C 93 120 103 120 108 128', 3.2, { tag: 'face' }), L('eyeR', 'M 132 128 C 137 120 147 120 152 128', 3.2, { tag: 'face' }),
    L('lash', 'M 86 124 L 82 120 M 154 124 L 158 120', 2, { tag: 'face' }),
    P('blushL', ell(84, 144, 9, 5), 'blush', { tag: 'face' }), P('blushR', ell(156, 144, 9, 5), 'blush', { tag: 'face' }),
    P('freck', 'M 78 138 C 78 137 80 137 80 138 C 80 139 78 139 78 138 Z M 86 140 C 86 139 88 139 88 140 C 88 141 86 141 86 140 Z M 152 140 C 152 139 154 139 154 140 C 154 141 152 141 152 140 Z M 160 138 C 160 137 162 137 162 138 C 162 139 160 139 160 138 Z', 'freckle', { tag: 'face' }),
    P('mouth', 'M 110 148 C 114 160 126 160 130 148 C 124 151 116 151 110 148 Z', 'mouth', { tag: 'face' }),
    P('hairFront', 'M 60 120 C 54 76 84 44 120 44 C 156 44 186 76 180 120 C 174 100 162 88 148 82 C 140 92 126 96 112 94 C 120 88 122 82 120 76 C 108 88 88 96 70 100 C 64 106 61 112 60 120 Z', 'hairWren', { tag: 'hair' }),
    P('kerchief', 'M 66 86 C 80 64 160 64 174 86 L 170 94 C 156 76 84 76 70 94 Z', 'kerchief'),
  ];
}

export function hollis() {
  return [
    P('staff', 'M 44 74 L 52 74 L 58 340 L 50 340 Z', 'wood'),
    P('staffKnot', 'M 38 76 C 32 60 42 46 48 42 C 56 46 66 60 58 76 Z', 'wood'),
    P('staffHalo', circ(48, 32, 30), 'halo', { tag: 'halo' }),
    P('staffGem', 'M 48 8 L 59 30 L 48 52 L 37 30 Z', 'crystal'),
    P('feet', 'M 94 332 C 94 326 120 326 120 332 L 120 340 L 92 340 Z M 124 332 C 124 326 150 326 150 332 L 152 340 L 124 340 Z', 'bootDark'),
    P('robe', 'M 92 168 C 106 162 138 162 152 168 C 168 178 172 196 172 214 L 190 332 C 154 344 90 344 54 332 L 72 214 C 72 196 76 178 92 168 Z', 'robeH', { tag: 'cloth' }),
    P('robeHem', 'M 54 332 C 90 344 154 344 190 332 L 191 339 C 154 351 90 351 53 339 Z', 'robeHTrim'),
    P('star1', 'M 150 270 L 153 277 L 160 278 L 155 283 L 156 290 L 150 286 L 144 290 L 145 283 L 140 278 L 147 277 Z', 'robeHTrim'),
    P('star2', 'M 92 296 L 94 301 L 99 301 L 95 305 L 96 310 L 92 307 L 88 310 L 89 305 L 85 301 L 90 301 Z', 'robeHTrim'),
    P('belt', 'M 74 222 C 100 232 144 232 170 222 L 171 232 C 144 242 100 242 73 232 Z', 'rope'),
    L('beltTail', 'M 140 236 C 142 252 140 266 144 280 M 148 234 C 152 250 152 262 156 274', 2.6, { m: 'rope' }),
    P('sleeveR', 'M 152 176 C 170 190 180 220 184 252 C 174 258 160 260 152 254 C 154 230 150 206 144 192 Z', 'robeH'),
    P('handR', circ(170, 258, 9), 'skinH'),
    P('sleeveL', 'M 92 176 C 74 188 62 216 56 246 C 64 254 78 256 88 250 C 88 228 92 206 100 192 Z', 'robeH'),
    P('handL', circ(56, 248, 10), 'skinH'),
    P('mantle', 'M 84 166 C 100 182 144 182 160 166 C 170 176 174 190 168 202 C 148 214 96 214 76 202 C 70 190 74 176 84 166 Z', 'robeHTrim'),
    P('head', 'M 76 108 C 76 70 98 54 122 54 C 146 54 168 70 168 108 C 168 138 148 156 122 158 C 96 156 76 138 76 108 Z', 'skinH', { tag: 'head' }),
    P('hairL', 'M 76 112 C 66 98 68 78 80 70 C 78 86 80 100 88 110 Z', 'beard'), P('hairR', 'M 168 112 C 178 98 176 78 164 70 C 166 86 164 100 156 110 Z', 'beard'),
    P('earL', 'M 80 108 C 72 102 68 114 72 122 C 75 127 79 127 82 124 Z', 'skinH'), P('earR', mirror('M 80 108 C 72 102 68 114 72 122 C 75 127 79 127 82 124 Z', 122), 'skinH'),
    P('beard', 'M 86 126 C 84 160 96 200 112 232 C 116 238 120 244 122 252 C 124 244 128 238 132 232 C 148 200 160 160 158 126 C 148 144 134 150 122 150 C 110 150 96 144 86 126 Z', 'beard'),
    L('beardLine', 'M 106 168 C 110 190 116 210 122 230 M 138 168 C 134 190 128 210 122 230', 1.6, { m: 'beardLine' }),
    P('eyeL', ell(104, 116, 4.6, 6), 'eye', { tag: 'face' }), P('eyeR', ell(140, 116, 4.6, 6), 'eye', { tag: 'face' }),
    P('hiL', circ(102.5, 113.5, 1.6), 'shine', { tag: 'face' }), P('hiR', circ(138.5, 113.5, 1.6), 'shine', { tag: 'face' }),
    P('browL', 'M 90 106 C 96 96 110 96 116 102 L 112 107 C 106 102 98 103 92 110 Z', 'beard'), P('browR', mirror('M 90 106 C 96 96 110 96 116 102 L 112 107 C 106 102 98 103 92 110 Z', 122), 'beard'),
    P('nose', 'M 116 120 C 110 130 116 138 123 137 C 130 137 133 128 127 120 Z', 'skinHDark'),
    P('stache', 'M 122 136 C 110 131 96 137 91 150 C 104 145 114 146 122 142 C 130 146 140 145 153 150 C 148 137 134 131 122 136 Z', 'beard'),
    P('blushL', ell(94, 132, 6, 3.4), 'blush', { tag: 'face' }), P('blushR', ell(150, 132, 6, 3.4), 'blush', { tag: 'face' }),
    P('spec', 'M 92 116 C 92 108 116 108 116 116 C 116 124 92 124 92 116 Z M 128 116 C 128 108 152 108 152 116 C 152 124 128 124 128 116 Z', 'specs', { tag: 'specs' }),
  ];
}

/* ------------------------------------------------------------------ foes */

export function shardling() {
  return [
    P('sideL', 'M 52 118 L 30 92 L 36 146 Z', 'crystalDark'), P('sideR', 'M 148 122 L 172 100 L 164 150 Z', 'crystalDark'),
    P('footL', 'M 78 168 L 88 188 L 68 188 Z', 'crystalDark'), P('footR', 'M 122 168 L 132 188 L 112 188 Z', 'crystalDark'),
    P('body', 'M 100 16 L 146 70 L 134 150 L 100 178 L 66 150 L 54 70 Z', 'crystal', { tag: 'body' }),
    P('facetL', 'M 100 16 L 54 70 L 100 92 Z', 'crystalLight', { tag: 'facet' }),
    P('facetR', 'M 100 92 L 146 70 L 134 150 Z', 'crystalDark', { tag: 'facet' }),
    L('edges', 'M 100 16 L 100 92 L 54 70 M 100 92 L 146 70 M 100 92 L 66 150 M 100 92 L 134 150 M 100 92 L 100 178', 1.6, { m: 'facetLine' }),
    P('eyeL', ell(84, 112, 7, 9.5), 'eye', { tag: 'face' }), P('eyeR', ell(116, 112, 7, 9.5), 'eye', { tag: 'face' }),
    P('hiL', circ(81.5, 108, 2.6), 'shine', { tag: 'face' }), P('hiR', circ(113.5, 108, 2.6), 'shine', { tag: 'face' }),
    L('browL', 'M 74 98 L 90 103', 2.6, { tag: 'face' }), L('browR', 'M 126 98 L 110 103', 2.6, { tag: 'face' }),
    L('mouth', 'M 92 132 C 96 128 104 128 108 132', 2.6, { tag: 'face' }),
    P('glint', 'M 92 30 L 72 66 L 84 64 Z', 'shine', { tag: 'glint' }),
  ];
}

export function gloomshard() {
  return [
    P('base', 'M 30 312 C 40 282 80 292 90 302 C 100 272 150 278 160 298 C 180 282 220 286 228 302 C 240 278 290 282 300 304 C 330 298 344 318 330 338 C 250 354 110 354 30 338 C 16 328 18 318 30 312 Z', 'gloom', { tag: 'gloom' }),
    P('farL', 'M 70 140 L 98 210 L 96 306 L 60 306 L 46 220 Z', 'bossDark'),
    P('farR', 'M 290 140 L 314 220 L 300 306 L 264 306 L 262 210 Z', 'bossDark'),
    P('left', 'M 120 66 L 152 150 L 150 296 L 108 306 L 84 200 Z', 'boss'),
    P('right', 'M 240 66 L 276 200 L 252 306 L 210 296 L 208 150 Z', 'boss'),
    P('main', 'M 180 12 L 224 110 L 216 252 L 180 324 L 144 252 L 136 110 Z', 'boss', { tag: 'body' }),
    P('mainFacet', 'M 180 12 L 136 110 L 180 128 Z', 'bossLight', { tag: 'facet' }),
    P('mainFacet2', 'M 180 128 L 224 110 L 216 252 Z', 'bossDark', { tag: 'facet' }),
    L('cracks', 'M 180 36 L 172 76 L 188 104 L 176 138 M 124 104 L 136 146 L 126 188 M 248 120 L 238 160 L 252 196', 2.6, { m: 'crackLight' }),
    P('eyeL', 'M 152 168 L 176 176 L 156 188 Z', 'bossEye', { tag: 'face' }),
    P('eyeR', 'M 208 168 L 184 176 L 204 188 Z', 'bossEye', { tag: 'face' }),
    L('mouth', 'M 158 218 L 166 208 L 174 220 L 180 208 L 186 220 L 194 208 L 202 218', 3, { tag: 'face' }),
    P('crown1', 'M 150 30 L 160 0 L 166 36 Z', 'bossLight'), P('crown2', 'M 210 30 L 200 0 L 194 36 Z', 'bossLight'),
  ];
}

/* ------------------------------------------------------------------ shared copy */

export const OUTFITS = [
  { key: 'scholar', name: 'Starwatch Scholar', slots: 'Hat: Starwatch · Body: Scholar robe · Hand: Tome of Thirds' },
  { key: 'ranger', name: 'Whisperwood Ranger', slots: 'Head: Acorn hood · Back: Leaf cloak · Hand: Slingshot' },
  { key: 'lamplighter', name: 'Festival Lamplighter', slots: 'Head: Knit cap · Neck: Scarf · Hand: Lantern staff' },
];
