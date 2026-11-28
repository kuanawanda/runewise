/**
 * How the hero looks: a base look (skin, hair, eyes) chosen when the hero is
 * made, plus whatever they wear. Wearables are gear with a `look`: a hat, an
 * outfit, a cape or something held in the hand. Looks are data, so a mod pack
 * (JSON) can add new clothing and items without code; see docs/mods.md.
 */
export type HairStyle = 'spiky' | 'short' | 'bun' | 'pigtails' | 'curly' | 'long';
export const HAIR_STYLES: HairStyle[] = ['spiky', 'short', 'curly', 'long', 'bun', 'pigtails'];

export type Pair = [string, string];
export interface BaseLook { skin: Pair; hair: Pair; eye: string; hairStyle: HairStyle }

export const SKIN_TONES: Pair[] = [['#fbe0c4', '#dcae8a'], ['#f8cfa6', '#d99a78'], ['#e9b48c', '#c08562'], ['#c98d62', '#a06a44'], ['#a8704a', '#7f5034'], ['#7a4e34', '#573422']];
export const HAIR_COLORS: Pair[] = [['#e8643c', '#a93d25'], ['#f2c45a', '#c08f2a'], ['#7a4a2a', '#4f2e18'], ['#2a2238', '#151020'], ['#d9d4cc', '#a8a196'], ['#5aa0e8', '#2f6aa8'], ['#e87aa8', '#b04a78'], ['#7ed37a', '#3f9a48']];
export const EYE_COLORS = ['#36b7a8', '#5a3418', '#3a6ad0', '#2a1f45', '#7a5ad0', '#3f9a48'];

export const DEFAULT_LOOK: BaseLook = { skin: SKIN_TONES[1]!, hair: HAIR_COLORS[0]!, eye: EYE_COLORS[0]!, hairStyle: 'spiky' };

export type HatStyle = 'wizard' | 'cap' | 'hood' | 'crown' | 'flowers' | 'bandana' | 'beret';
export type OutfitStyle = 'tunic' | 'robe' | 'coat' | 'dress' | 'vest';
export type HeldStyle = 'staff' | 'wand' | 'sword' | 'slingshot' | 'lantern' | 'book' | 'net' | 'shield';
export const HAT_STYLES: HatStyle[] = ['wizard', 'cap', 'hood', 'crown', 'flowers', 'bandana', 'beret'];
export const OUTFIT_STYLES: OutfitStyle[] = ['tunic', 'robe', 'coat', 'dress', 'vest'];
export const HELD_STYLES: HeldStyle[] = ['staff', 'wand', 'sword', 'slingshot', 'lantern', 'book', 'net', 'shield'];

/**
 * What a wearable looks like. Built-in styles are drawn by the game in any
 * colors. A mod may instead give its own SVG for each view: `svg.down|up|right`
 * in the 64×96 walker box, and `svg.battle` in the 200×260 battle box. Mod SVG
 * is sanitized (shapes only).
 */
export type WearLook =
  | { slot: 'head'; style: HatStyle; colors: Pair; trim?: string; svg?: ModSvg }
  | { slot: 'body'; style: OutfitStyle; colors: Pair; bottom?: Pair; trim?: string; pattern?: 'stars' | 'stripes' | 'dots'; svg?: ModSvg }
  | { slot: 'cape'; colors: Pair; svg?: ModSvg }
  | { slot: 'hand'; style: HeldStyle; colors: Pair; gem?: string; svg?: ModSvg };
export interface ModSvg { down?: string; up?: string; right?: string; battle?: string }

/** Everything the renderer needs to draw the hero. */
export interface Appearance {
  base: BaseLook;
  head?: Extract<WearLook, { slot: 'head' }>;
  body: Extract<WearLook, { slot: 'body' }>;
  cape?: Extract<WearLook, { slot: 'cape' }>;
  hand?: Extract<WearLook, { slot: 'hand' }>;
}

/** A stable short key for an appearance, used to name its textures. */
export function lookKey(a: Appearance): string {
  const s = JSON.stringify(a);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

/* ---------- mod SVG safety ---------- */
const ALLOWED_TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line']);
const ALLOWED_ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'points', 'x1', 'y1', 'x2', 'y2', 'fill', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity', 'transform', 'fill-rule']);
/**
 * Keeps only plain shapes from mod SVG: no scripts, links, images, styles or
 * event handlers. Returns null (and a reason) if anything else is present.
 */
export function sanitizeModSvg(src: string): { svg: string } | { error: string } {
  if (src.length > 20000) return { error: 'SVG is too long (20,000 characters max)' };
  const tags = [...src.matchAll(/<\/?\s*([a-zA-Z][\w:-]*)([^>]*)>/g)];
  const stripped = src.replace(/<\/?\s*[a-zA-Z][\w:-]*[^>]*>/g, '').trim();
  if (stripped) return { error: 'only SVG shape elements are allowed (no text)' };
  for (const [, tag, attrs] of tags) {
    if (!ALLOWED_TAGS.has(tag!.toLowerCase())) return { error: `<${tag}> isn't allowed (use g, path, circle, ellipse, rect, polygon, polyline, line)` };
    for (const [, name, val] of attrs!.matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g)) {
      if (!ALLOWED_ATTRS.has(name!.toLowerCase())) return { error: `attribute "${name}" isn't allowed` };
      if (/url\s*\(|javascript:|&#/i.test(val!)) return { error: `attribute "${name}" has a value that isn't allowed` };
    }
    const leftover = attrs!.replace(/([a-zA-Z_:][\w:.-]*)\s*=\s*"[^"]*"/g, '').replace(/[\s/]/g, '');
    if (leftover) return { error: `couldn't read the attributes of <${tag}>` };
  }
  return { svg: src };
}
