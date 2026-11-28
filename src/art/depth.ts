/**
 * 3/4-view depth pieces. The world is drawn from above and in front, so where
 * the ground steps down toward the viewer you see the front face of the higher
 * ground: a grass lip over a path, an earth bank down to water, the rock face
 * of a cave wall. These strips are drawn across the top of the lower tile.
 * Heights per ground type live in content/terrain.ts; one step is STEP pixels.
 */
import { INK, svg } from './cel';

export const STEP = 8;

export type FaceKind = 'earth' | 'rock' | 'stone' | 'stairs' | (string & {});
export const faceKey = (kind: FaceKind, h: number, water: boolean): string => `face-${kind}-${h}${water ? 'w' : ''}`;

/** Every face the maps can need: [kind, height in px, over water]. Chapters may push more. */
export const FACES: [FaceKind, number, boolean][] = [
  ['earth', 8, false], ['earth', 24, false], ['earth', 32, false], ['earth', 24, true], ['earth', 32, true], ['rock', 48, false],
  ['stone', 16, false], ['stairs', 24, false], ['stone', 24, false],
];

/** Faces added by chapters (a pier's pilings over water, a ship's hull...): the SVG body for a 64×h strip. */
const EXTRA_FACES: Record<string, (h: number, water: boolean) => string> = {};
/** Adds a face kind for terrain's `face`, drawn at each [height, over water] size listed. Call at module load. */
export function defineFace(kind: string, draw: (h: number, water: boolean) => string, sizes: [number, boolean][]): void {
  EXTRA_FACES[kind] = draw;
  for (const [h, w] of sizes) if (!FACES.some(([k, hh, ww]) => k === kind && hh === h && ww === w)) FACES.push([kind, h, w]);
}

function rng(seed: number): () => number { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }

export function faceSvg(kind: FaceKind, h: number, water: boolean): string {
  if (EXTRA_FACES[kind]) return svg(64, h, EXTRA_FACES[kind]!(h, water));
  const r = rng(h * 31 + (water ? 7 : 0) + (kind === 'rock' ? 101 : 0));
  let b = '';
  if (kind === 'earth') {
    const lip = h <= 8 ? 3 : 5;
    b += `<rect width="64" height="${h}" fill="#b07a44"/>`;
    if (h > 8) {
      b += `<rect y="${(h * 0.58).toFixed(1)}" width="64" height="${(h * 0.42).toFixed(1)}" fill="#8f5f30"/>`;
      for (let i = 0; i < 5; i++) b += `<ellipse cx="${(r() * 60 + 2).toFixed(1)}" cy="${(lip + 3 + r() * (h - lip - 6)).toFixed(1)}" rx="${(1.6 + r() * 2).toFixed(1)}" ry="1.4" fill="${i % 2 ? '#c99a5a' : '#73491f'}"/>`;
    }
    let wave = `M0 0 H64 V${lip}`;
    for (let x = 64; x > 0; x -= 8) wave += ` Q${x - 4} ${lip + 3} ${x - 8} ${lip}`;
    b += `<path d="${wave} Z" fill="#5fae4f"/>`;
    let edge = `M0 ${lip}`;
    for (let x = 0; x < 64; x += 8) edge += ` Q${x + 4} ${lip + 3} ${x + 8} ${lip}`;
    b += `<path d="${edge}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".55"/>`;
    if (water) b += `<rect y="${h - 5}" width="64" height="5" fill="#2a6fb5"/><path d="M2 ${h - 2} q6 -3 12 0 M22 ${h - 2} q6 -3 12 0 M42 ${h - 2} q6 -3 12 0" stroke="#bfe6ff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    else b += `<path d="M0 ${h - 1} H64" stroke="${INK}" stroke-width="2" opacity=".7"/>`;
  } else if (kind === 'stone' || kind === 'stairs') {
    // a raised stone platform's edge: dressed blocks, or steps where a path comes up to it
    b += `<rect width="64" height="${h}" fill="#bdb3a0"/>`;
    if (kind === 'stone') {
      b += `<path d="M0 ${h / 2} H64" stroke="#8f8676" stroke-width="2"/>`;
      for (let x = 8; x < 64; x += 24) b += `<path d="M${x} 0 V${h / 2} M${x + 12} ${h / 2} V${h}" stroke="#8f8676" stroke-width="2"/>`;
      b += `<path d="M0 1.5 H64" stroke="#efe8da" stroke-width="3"/>`;
    } else {
      const n = 3, sh = h / n;
      for (let i = 0; i < n; i++) b += `<rect y="${(i * sh).toFixed(1)}" width="64" height="${(sh * 0.45).toFixed(1)}" fill="#e2d9c6"/><path d="M0 ${((i + 1) * sh - 0.5).toFixed(1)} H64" stroke="#8f8676" stroke-width="2"/>`;
    }
    b += `<path d="M0 ${h - 1} H64" stroke="${INK}" stroke-width="2" opacity=".7"/>`;
  } else {
    b += `<rect width="64" height="${h}" fill="#3b3259"/>`;
    // rock slabs: lighter tops, ink cracks
    let x = 0;
    while (x < 64) {
      const w = 14 + r() * 16, top = 3 + r() * 6;
      b += `<path d="M${x.toFixed(1)} ${top.toFixed(1)} L${(x + w * 0.5).toFixed(1)} ${(top - 2).toFixed(1)} L${(x + w).toFixed(1)} ${(top + 1).toFixed(1)} L${(x + w).toFixed(1)} ${h} L${x.toFixed(1)} ${h} Z" fill="${r() > 0.5 ? '#463c6a' : '#41375f'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
      b += `<path d="M${(x + 2).toFixed(1)} ${(top + 1).toFixed(1)} L${(x + w * 0.5).toFixed(1)} ${(top - 1).toFixed(1)}" stroke="#6a5d94" stroke-width="2" stroke-linecap="round"/>`;
      x += w;
    }
    b += `<rect y="${h - 7}" width="64" height="7" fill="#1c172e" opacity=".55"/>`;
    b += `<path d="M0 1 H64" stroke="#6a5d94" stroke-width="2"/><path d="M0 ${h - 1} H64" stroke="${INK}" stroke-width="2.4"/>`;
  }
  return svg(64, h, b);
}
