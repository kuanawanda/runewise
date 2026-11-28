/**
 * Cel-shading helpers for SVG art: flat base color, one hard-edged shadow tone,
 * thick ink outline, small hard highlights. Light comes from the upper left.
 * Rules are written up in docs/style.md.
 */
export const INK = '#1b1530';
let uid = 0;

const withAttr = (shape: string, a: string): string => shape.replace(/\s*\/>\s*$/, ` ${a}/>`);

/**
 * One cel-shaded part. `shape` is a single SVG element (path, ellipse, rect...)
 * written without fill or stroke. The shadow is the part of the shape that a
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

/** Outline-free fill. */
export const fill = (shape: string, color: string, op = 1): string => withAttr(shape, `fill="${color}"${op < 1 ? ` opacity="${op}"` : ''}`);

/** Ink stroke only. */
export const line = (d: string, w = 2.5, color = INK): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const shadowBlob = (cx: number, cy: number, rx: number, op = 0.35): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.24}" fill="#07061a" opacity="${op}"/>`;

/** Wraps parts in a standalone SVG document. */
export const svg = (w: number, h: number, body: string, vb = `0 0 ${w} ${h}`): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;
