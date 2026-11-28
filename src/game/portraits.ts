/** Access to the rasterized art outside Phaser (dialog portraits, Echo's hint icon). */
import type { Art } from './textures';
import { hero } from './state';
import { heroPortraitKey } from './heroArt';

let art: Art | null = null;
export const setArt = (a: Art): void => { art = a; };
export const getArt = (): Art => { if (!art) throw new Error('art not built yet'); return art; };
export const owlCanvas = (): HTMLCanvasElement | undefined => art?.canvases['owl-0'];
export const capeOf = (): string => (hero().gear.cape ?? 'cape-ember').replace('cape-', '');

/** Portraits keyed by speaker id; the hero's follows their cape color. */
export function portraitsFor(): Record<string, HTMLCanvasElement> {
  if (!art) return {};
  return { ...art.portraits, hero: art.portraits[heroPortraitKey()] ?? art.portraits[`hero:${capeOf()}`]! };
}
