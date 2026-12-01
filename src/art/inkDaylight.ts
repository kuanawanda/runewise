/** Opt-in review of the approved art direction. It does not alter saved heroes. */
import { inkNpcSize, INK_SOURCE_WIDTH, INK_SOURCE_HEIGHT } from './inkMotion';
export const INK_AVATARS = ['juniper', 'mika', 'sora', 'rowan'] as const;
export type InkAvatar = typeof INK_AVATARS[number];
export const INK_ROLES: Record<InkAvatar, string> = { juniper: 'Wayfinder', mika: 'Tinker', sora: 'Storykeeper', rowan: 'Trailguard' };
export function inkSelection(search: string): InkAvatar | null {
  const params = new URLSearchParams(search);
  if (params.get('art') !== 'ink-daylight') return null;
  const avatar = params.get('avatar');
  return INK_AVATARS.find(id => id === avatar) ?? 'juniper';
}

// Explicit inlining preserves the demo's self-contained HTML publishing contract.
const files = import.meta.glob<string>('../assets/ink-daylight/*.webp', { eager: true, query: '?inline', import: 'default' });
let loaded: Record<string, HTMLImageElement> | null = null;
let pending: Promise<void> | null = null;
export const activeInkAvatar = (): InkAvatar | null => loaded && typeof location !== 'undefined' ? inkSelection(location.search) : null;

export function inkAssetNeeded(path: string, selected: InkAvatar): boolean {
  const file = path.split('/').pop()!;
  const owner = INK_AVATARS.find(id => file.startsWith(id + '-'));
  return !owner || owner === selected;
}
export async function loadInkDaylight(search: string): Promise<void> {
  const selected = inkSelection(search);
  if (!selected || loaded) return;
  if (pending) return pending;
  pending = (async () => {
    const entries = await Promise.all(Object.entries(files).filter(([path]) => inkAssetNeeded(path, selected)).map(async ([path, src]) => {
      const image = new Image();
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Could not load Ink & Daylight asset: ' + path)); image.src = src; });
      return [path.split('/').pop()!.replace('.webp', ''), image] as const;
    }));
    loaded = Object.fromEntries(entries);
  })().catch(error => {
    // Never mix half a pack with dynamic hero art or prevent an existing save from opening.
    loaded = null;
    console.warn('Ink & Daylight preview unavailable; using the original artwork.', error);
  }).finally(() => { pending = null; });
  return pending;
}

export function inkCanvas(key: string, w?: number, h?: number, crop?: [number, number, number, number]): HTMLCanvasElement | null {
  const source = loaded?.[key];
  if (!source) return null;
  const c = document.createElement('canvas');
  c.width = w ?? source.naturalWidth; c.height = h ?? source.naturalHeight;
  const g = c.getContext('2d')!;
  if (crop) g.drawImage(source, ...crop, 0, 0, c.width, c.height);
  else g.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

/** Called before the tileset, shadows and dialogue portraits are assembled. */
export function applyInkWorld(canvases: Record<string, HTMLCanvasElement>): void {
  if (!activeInkAvatar()) return;
  for (const key of Object.keys(loaded!)) if (key.startsWith('ground-') || key.startsWith('prop-') || key.startsWith('bg-')) canvases[key] = inkCanvas(key)!;
  for (const who of ['hollis', 'wren', 'tamsin', 'fennick']) for (const [row, dir] of ['down', 'up', 'right'].entries()) {
    const size = inkNpcSize(who);
    const idle = inkCanvas(who + '-idle', size.width, size.height, [row * INK_SOURCE_WIDTH, 0, INK_SOURCE_WIDTH, INK_SOURCE_HEIGHT])!;
    for (const frame of [0, 1, 2]) canvases[`${who}-${dir}-${frame}`] = idle;
  }
  canvases['owl-0'] = inkCanvas('echo-0', 56, 56)!;
  canvases['owl-1'] = inkCanvas('echo-1', 56, 56)!;
  canvases.owlB = inkCanvas('echo-3', 104, 104)!;
}

export function applyInkPortraits(portraits: Record<string, HTMLCanvasElement>): void {
  if (!activeInkAvatar()) return;
  for (const who of ['hollis', 'wren', 'tamsin', 'fennick']) portraits[who] = inkCanvas(who + '-bust', 96, 96)!;
  portraits.echo = inkCanvas('echo-3', 96, 96)!;
}
