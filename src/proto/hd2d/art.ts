/**
 * Rasterizes the game's existing SVG art into canvases and turns them into
 * three.js textures: walker frames, ground tiles (as one padded atlas), tree
 * billboards. Also paints the few small textures the 3D view needs that the 2D
 * game doesn't have (cliff sides, soft shadows, glow, grass tufts).
 */
import * as THREE from 'three';
import { INK, cel, line } from '../../art/cel';
import { LOOKS, owlWalkerSvg, walkerSvg, type Facing, type Frame } from '../../art/walkers';
import { GROUND_KEYS, groundSvg, propArt, type GroundKey, type PropKind } from '../../art/world';

/** Pixels per tile in the rasterized textures (2× the game's 64, so they stay crisp in perspective). */
export const TEX = 128;
const GUT = 8;
const CELL = TEX + GUT * 2;

/** The 2D art bakes a flat shadow ellipse under everything (fill #07061a). In 3D the sun draws real shadows, so strip it. */
export const noBlob = (s: string): string => s.replace(/<ellipse[^>]*fill="#07061a"[^>]*\/>/g, '');

/** Bumps the root width/height so the browser rasterizes the vector at k× (the viewBox is unchanged). */
function upscale(s: string, k: number): { svg: string; w: number; h: number } {
  const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s);
  if (!m) throw new Error('svg without size');
  const w = Math.round(Number(m[1]) * k), h = Math.round(Number(m[2]) * k);
  return { svg: s.replace(m[0], `width="${w}" height="${h}"`), w, h };
}

function rasterize(svgText: string, w: number, h: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(img, 0, 0, w, h);
      resolve(c);
    };
    img.onerror = () => reject(new Error('could not draw art'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  });
}

const raster2x = (s: string, k = 2): Promise<HTMLCanvasElement> => { const u = upscale(s, k); return rasterize(u.svg, u.w, u.h); };

function mirror(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const x = c.getContext('2d')!;
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  return c;
}

let aniso = 8;
export const setAniso = (n: number): void => { aniso = n; };

export function texOf(c: HTMLCanvasElement, o: { repeat?: boolean; mips?: boolean } = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (o.mips === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

/** Screen-relative facing: the art has down, up, right; left is right mirrored. */
export type Face = 'down' | 'up' | 'right' | 'left';

export interface Art {
  /** `${look}-${face}-${frame}` → texture. Looks: hero, hollis, wren, tamsin, fennick. */
  walker: Map<string, THREE.Texture>;
  /** owl-0, owl-1, owl-0L, owl-1L */
  owl: Map<string, THREE.Texture>;
  atlas: THREE.Texture;
  /** atlas UV rect per ground key: [u0, v0(bottom), u1, v1(top)] */
  uv: Record<GroundKey, [number, number, number, number]>;
  water: [THREE.Texture, THREE.Texture];
  props: Map<PropKind, { tex: THREE.Texture; w: number; h: number; baseY: number }>;
  sideTurf: THREE.Texture;
  sideEarth: THREE.Texture;
  blob: THREE.Texture;
  glow: THREE.Texture;
  puff: THREE.Texture;
  beam: THREE.Texture;
  tuft: THREE.Texture;
  flower: THREE.Texture;
  sky: THREE.Texture;
}

/** How tall (world units) the cliff-side texture spans, top to bottom. */
export const SIDE_SPAN = 2.5;

export async function buildArt(): Promise<Art> {
  const walker = new Map<string, THREE.Texture>();
  const owl = new Map<string, THREE.Texture>();
  const jobs: Promise<void>[] = [];
  for (const look of ['hero', 'hollis', 'wren', 'tamsin', 'fennick']) {
    const L = LOOKS[look]!;
    for (const d of ['down', 'up', 'right'] as Facing[]) for (const f of [0, 1, 2] as Frame[]) {
      jobs.push(raster2x(noBlob(walkerSvg(L, d, f))).then(c => {
        walker.set(`${look}-${d}-${f}`, texOf(c));
        if (d === 'right') walker.set(`${look}-left-${f}`, texOf(mirror(c)));
      }));
    }
  }
  for (const f of [0, 1] as const) jobs.push(raster2x(owlWalkerSvg(f)).then(c => { owl.set(`owl-${f}`, texOf(c)); owl.set(`owl-${f}L`, texOf(mirror(c))); }));

  // ground atlas, each tile padded by a gutter of its own edge so mipmaps don't bleed
  const groundC = new Map<GroundKey, HTMLCanvasElement>();
  for (const k of GROUND_KEYS) jobs.push(raster2x(groundSvg(k)).then(c => { groundC.set(k, c); }));

  const props = new Map<PropKind, { tex: THREE.Texture; w: number; h: number; baseY: number }>();
  for (const k of ['tree', 'pine', 'bush'] as PropKind[]) {
    const p = propArt(k);
    // where the art's "feet" are, as a fraction of its height from the bottom
    const baseY = k === 'bush' ? 6 / 64 : 6 / 128;
    jobs.push(raster2x(noBlob(p.svg)).then(c => { props.set(k, { tex: texOf(c), w: p.w / 64, h: p.h / 64, baseY }); }));
  }
  const tuftSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="40" viewBox="0 0 64 40">` +
    cel(`<path d="M10 38 Q12 20 6 8 Q18 18 22 30 Q26 10 32 2 Q36 16 36 30 Q42 16 56 10 Q48 24 50 38 Z"/>`, '#93db74', '#5fae52', { w: 1.8, dx: -4, dy: -2 }) + `</svg>`;
  const flowerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">` +
    line('M24 46 Q22 36 24 26', 3, '#3f8240') + cel(`<path d="M24 30 Q14 32 10 26 Q18 22 24 30 Z"/>`, '#5bbd55', '#348a3c', { w: 1.6 }) +
    [0, 72, 144, 216, 288].map(a => `<circle cx="${(24 + 7 * Math.cos((a - 90) * Math.PI / 180)).toFixed(1)}" cy="${(16 + 7 * Math.sin((a - 90) * Math.PI / 180)).toFixed(1)}" r="5.4" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join('') +
    `<circle cx="24" cy="16" r="4" fill="#f5c451" stroke="${INK}" stroke-width="1.8"/></svg>`;
  let tuftC!: HTMLCanvasElement, flowerC!: HTMLCanvasElement;
  jobs.push(raster2x(tuftSvg).then(c => { tuftC = c; }), raster2x(flowerSvg).then(c => { flowerC = c; }));
  await Promise.all(jobs);

  const cols = 6, rows = Math.ceil(GROUND_KEYS.length / cols);
  const atlasC = document.createElement('canvas');
  atlasC.width = cols * CELL; atlasC.height = rows * CELL;
  const g = atlasC.getContext('2d')!;
  const uv = {} as Record<GroundKey, [number, number, number, number]>;
  GROUND_KEYS.forEach((k, i) => {
    const c = groundC.get(k)!;
    const x0 = (i % cols) * CELL, y0 = Math.floor(i / cols) * CELL;
    g.drawImage(c, x0, y0, CELL, CELL); // stretched copy fills the gutter with edge colors
    g.drawImage(c, x0 + GUT, y0 + GUT, TEX, TEX);
    const W = atlasC.width, H = atlasC.height;
    uv[k] = [(x0 + GUT) / W, 1 - (y0 + GUT + TEX) / H, (x0 + GUT + TEX) / W, 1 - (y0 + GUT) / H];
  });
  const atlas = texOf(atlasC);

  const tuftT = texOf(tuftC), flowerT = texOf(flowerC);
  return {
    walker, owl, atlas, uv, props,
    water: [texOf(groundC.get('water')!), texOf(groundC.get('water2')!)],
    sideTurf: texOf(sidePaint(true), { repeat: true }),
    sideEarth: texOf(sidePaint(false), { repeat: true }),
    blob: texOf(radial(64, [[0, 'rgba(7,6,26,0.55)'], [0.55, 'rgba(7,6,26,0.38)'], [1, 'rgba(7,6,26,0)']]), { mips: false }),
    glow: texOf(radial(128, [[0, 'rgba(239,255,252,1)'], [0.25, 'rgba(159,255,240,0.65)'], [0.6, 'rgba(121,228,255,0.18)'], [1, 'rgba(121,228,255,0)']]), { mips: false }),
    puff: texOf(radial(64, [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]), { mips: false }),
    beam: texOf(vertical(16, 128, [[0, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,0.2)'], [0.9, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0.1)']]), { mips: false }),
    tuft: tuftT, flower: flowerT,
    sky: texOf(vertical(4, 256, [[0, '#f7dcae'], [0.45, '#e9b7a6'], [0.8, '#8f7aa8'], [1, '#4a3f72']]), { mips: false }),
  };
}

/**
 * Cliff side: ink lip on top (the 2D shore line), a turf overhang, then layered
 * soil getting darker with depth. `turf` false = packed path/plaza earth.
 * The canvas spans SIDE_SPAN world units top to bottom.
 */
function sidePaint(turf: boolean): HTMLCanvasElement {
  const W = 64, H = 320, px = H / SIDE_SPAN; // px per world unit
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 0, H);
  if (turf) { gr.addColorStop(0, '#a8743f'); gr.addColorStop(0.35, '#8a5a32'); gr.addColorStop(1, '#4a2e1c'); }
  else { gr.addColorStop(0, '#c99a5a'); gr.addColorStop(0.3, '#a8743f'); gr.addColorStop(1, '#4a2e1c'); }
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  // strata
  let a = turf ? 7 : 19;
  const rnd = (): number => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  for (let y = px * 0.3; y < H; y += px * (0.22 + rnd() * 0.18)) {
    x.strokeStyle = 'rgba(40,22,12,0.35)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, y); for (let i = 0; i <= W; i += 16) x.lineTo(i, y + (rnd() - 0.5) * 4); x.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const sx = rnd() * W, sy = px * 0.2 + rnd() * (H - px * 0.2), r = 2 + rnd() * 4;
    x.fillStyle = rnd() < 0.5 ? 'rgba(201,154,90,0.8)' : 'rgba(163,160,176,0.8)';
    x.strokeStyle = INK; x.lineWidth = 1.2;
    x.beginPath(); x.ellipse(sx, sy, r * 1.3, r, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  const ink = Math.max(3, px * 0.035);
  if (turf) {
    // turf overhang with a wavy bottom edge, then ink lip
    const lip = px * 0.07;
    x.fillStyle = '#5aa64e';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0);
    for (let i = W; i >= 0; i -= 8) x.lineTo(i, lip + (i % 16 === 0 ? 4 : -1));
    x.closePath(); x.fill();
    x.strokeStyle = INK; x.lineWidth = 2;
    x.beginPath(); for (let i = 0; i <= W; i += 8) { const y = lip + (i % 16 === 0 ? 4 : -1); if (i === 0) x.moveTo(i, y); else x.lineTo(i, y); } x.stroke();
  }
  x.fillStyle = INK; x.fillRect(0, 0, W, ink);
  return c;
}

function radial(n: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d')!;
  const gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  x.fillStyle = gr; x.fillRect(0, 0, n, n);
  return c;
}

function vertical(w: number, h: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 0, h);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  return c;
}

/** Toon ramp: dark (facing away), mid, lit. Indexed by dot(N, L) * 0.5 + 0.5. */
export function toonRamp(): THREE.DataTexture {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const dot = ((i + 0.5) / n) * 2 - 1;
    const v = dot < 0.02 ? 0 : dot < 0.42 ? 0.5 : 1;
    d.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, n, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
