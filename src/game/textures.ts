/**
 * Turns the SVG art into canvases once at boot. Phaser then uses them as
 * textures; the dialog uses some as portraits. Swapping in real artwork later
 * means loading PNG atlases under the same keys instead.
 */
import { backdropKeys, battleBackdrop, heroBattleSvg, owlBattleSvg, wardenBattleSvg } from '../art/battlers';
import { SPRITES } from '../art/registry';
import { CAPES, LOOKS, gloomshardSvg, owlWalkerSvg, shardlingSvg, walkerSvg, type Facing, type Frame } from '../art/walkers';
import { GROUND_KEYS, PROP_KINDS, groundSvg, propArt, type GroundKey } from '../art/world';
import { INK } from '../art/cel';
import { FACES, faceKey, faceSvg } from '../art/depth';
import { loadInkDaylight, applyInkWorld, applyInkPortraits } from '../art/inkDaylight';

export const T = 64;

export function rasterize(svgText: string, w: number, h: number): Promise<HTMLCanvasElement> {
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

export interface Art {
  canvases: Record<string, HTMLCanvasElement>;
  tileset: HTMLCanvasElement;
  tileIndex: Record<GroundKey, number>;
  portraits: Record<string, HTMLCanvasElement>;
}

export const heroKey = (cape: string, dir: Facing, f: Frame): string => `hero:${cape}-${dir}-${f}`;
export const walkerKey = (who: string, dir: Facing, f: Frame): string => `${who}-${dir}-${f}`;

export async function buildArt(onProgress?: (done: number, total: number) => void): Promise<Art> {
  const jobs: [string, string, number, number][] = [];
  const dirs: Facing[] = ['down', 'up', 'right'];
  const frames: Frame[] = [0, 1, 2];
  for (const [who, look] of Object.entries(LOOKS)) {
    if (who === 'hero') {
      for (const [cape, cols] of Object.entries(CAPES)) for (const d of dirs) for (const f of frames) jobs.push([heroKey(cape, d, f), walkerSvg({ ...look, cape: cols }, d, f), 64, 96]);
    } else for (const d of dirs) for (const f of frames) jobs.push([walkerKey(who, d, f), walkerSvg(look, d, f), 64, 96]);
  }
  jobs.push(['owl-0', owlWalkerSvg(0), 48, 48], ['owl-1', owlWalkerSvg(1), 48, 48]);
  for (const hue of ['teal', 'veil', 'gold'] as const) {
    jobs.push([`shard-${hue}`, shardlingSvg(hue), 64, 72]);
    jobs.push([`shardB-${hue}`, shardlingSvg(hue, 3.2, true), 205, 230]);
  }
  jobs.push(['shardB-dull', shardlingSvg('dull', 3.2, true), 205, 230]);
  jobs.push(['mini-teal', shardlingSvg('teal'), 32, 36]);
  jobs.push(['boss', gloomshardSvg(), 128, 144], ['bossB', gloomshardSvg(2.3), 294, 331]);
  jobs.push(['wardenB', wardenBattleSvg(), 288, 312], ['owlB', owlBattleSvg(), 104, 104]);
  for (const [cape, cols] of Object.entries(CAPES)) jobs.push([`heroB:${cape}`, heroBattleSvg(cols), 260, 390]);
  for (const k of PROP_KINDS) { const p = propArt(k); jobs.push([`prop-${k}`, p.svg, p.w, p.h]); }
  for (const k of GROUND_KEYS) jobs.push([`ground-${k}`, groundSvg(k), T, T]);
  for (const [kind, h, water] of FACES) jobs.push([faceKey(kind, h, water), faceSvg(kind, h, water), T, h]);
  for (const k of backdropKeys()) jobs.push([`bg-${k}`, battleBackdrop(k), 1280, 720]);
  for (const [k, sp] of Object.entries(SPRITES)) jobs.push([k, sp.svg(), sp.w, sp.h]);
  jobs.push(['mark', `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40"><path d="M14 2 L26 14 L14 38 L2 14 Z" fill="#f5c451" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M14 8 V22 M14 27 V29" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/></svg>`, 28, 40]);

  const canvases: Record<string, HTMLCanvasElement> = {};
  let done = 0;
  await Promise.all(jobs.map(async ([key, s, w, h]) => {
    canvases[key] = await rasterize(s, w, h);
    onProgress?.(++done, jobs.length);
  }));

  await loadInkDaylight(typeof location === 'undefined' ? '' : location.search);
  applyInkWorld(canvases);

  // one tileset image for the ground layer
  const cols = 8, rows = Math.ceil(GROUND_KEYS.length / cols);
  const tileset = document.createElement('canvas');
  tileset.width = cols * T; tileset.height = rows * T;
  const g = tileset.getContext('2d')!;
  const tileIndex = {} as Record<GroundKey, number>;
  GROUND_KEYS.forEach((k, i) => { g.drawImage(canvases[`ground-${k}`]!, (i % cols) * T, Math.floor(i / cols) * T); tileIndex[k] = i; });

  // cast shadows for props (3/4 view: sun from the upper left, shadows fall down and to the right)
  for (const k of PROP_KINDS) if (!FLAT_PROPS.has(k)) canvases[`shadow-${k}`] = castShadow(canvases[`prop-${k}`]!);

  // cave darkness: a soft vignette, and a small dot for particles
  canvases.vignette = radial(1280, 720, 'rgba(8,6,22,0)', 'rgba(8,6,22,0.62)');
  canvases.dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.arc(6, 6, 5, 0, Math.PI * 2); x.fill(); return c; })();

  // dialog portraits: head and shoulders from the front-facing frames
  const portraits: Record<string, HTMLCanvasElement> = {};
  const bust = (src: HTMLCanvasElement): HTMLCanvasElement => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d')!;
    x.drawImage(src, 0, 0, 64, 64, 0, 4, 96, 96);
    return c;
  };
  for (const who of Object.keys(LOOKS)) if (who !== 'hero') portraits[who] = bust(canvases[walkerKey(who, 'down', 0)]!);
  for (const cape of Object.keys(CAPES)) portraits[`hero:${cape}`] = bust(canvases[heroKey(cape, 'down', 0)]!);
  portraits.echo = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d')!.drawImage(canvases['owl-0']!, 8, 8, 80, 80); return c; })();
  portraits.gloom = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d')!.drawImage(canvases.boss!, 0, 4, 96, 108); return c; })();
  portraits.warden = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d')!.drawImage(canvases.wardenB!, 70, 20, 150, 150, 0, 0, 96, 96); return c; })();
  applyInkPortraits(portraits);
  return { canvases, tileset, tileIndex, portraits };
}

/** Props that lie flat on the ground and cast no shadow. */
const FLAT_PROPS = new Set(['bridge', 'bridgeBroken', 'caveMouth']);
/** How far a shadow leans right and how long it falls, per pixel of height. */
export const SHADOW_SHEAR = 0.62, SHADOW_LENGTH = 0.3;

/**
 * A prop's silhouette sheared onto the ground: solid, so the world can draw all
 * shadows into one layer and fade that layer once (overlaps don't get darker).
 * Points at the prop's base stay put, so it's drawn at the prop's top-left.
 */
function castShadow(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = src.width, H = src.height;
  const c = document.createElement('canvas');
  c.width = Math.ceil(W + SHADOW_SHEAR * H) + 2; c.height = Math.ceil(H * (1 + SHADOW_LENGTH)) + 2;
  const g = c.getContext('2d')!;
  g.setTransform(1, 0, -SHADOW_SHEAR, -SHADOW_LENGTH, SHADOW_SHEAR * H, (1 + SHADOW_LENGTH) * H);
  g.filter = 'blur(1.2px)';
  g.drawImage(src, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = 'none';
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#1a1238';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function radial(w: number, h: number, inner: string, outer: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  const gr = x.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  return c;
}
