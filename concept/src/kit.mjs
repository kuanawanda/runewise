// Small helpers shared by the direction modules.
import { bbox, rng } from './rig.mjs';

export const f1 = n => +(+n).toFixed(1);
/** Wraps a symbol so a figure can be reused in the sheet, the sprite test and the scene. */
export const symbol = (id, vb, body) => `<symbol id="${id}" viewBox="${vb}" overflow="visible">${body}</symbol>`;
export const use = (id, x, y, w, h, extra = '') => `<use href="#${id}" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" ${extra}/>`;
export const HERO_VB = '-10 -14 260 362';
export const HERO_AR = 260 / 362;
/** Places a hero-frame symbol so its feet sit at (cx, footY) with the given height. */
export function placeHero(id, cx, footY, h, extra = '') {
  const w = h * HERO_AR;
  // the frame's feet (y = 341) sit 355/362 of the way down
  const y = footY - h * (355 / 362);
  return use(id, cx - w / 2, y, w, h, extra);
}
export const text = (x, y, s, o = {}) =>
  `<text x="${f1(x)}" y="${f1(y)}" font-family="${o.font || 'DM Sans'}" font-size="${o.size || 14}" fill="${o.fill || '#222'}"` +
  `${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}` +
  `${o.style ? ` style="${o.style}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}${o.rot ? ` transform="rotate(${o.rot} ${f1(x)} ${f1(y)})"` : ''}>${s}</text>`;
export const path = (d, a = '') => `<path d="${d}" ${a}/>`;

/** Crisp crescent shadow: the part of a shape a shifted copy doesn't cover (the cel trick). */
export function crescent(id, d, base, shade, dx = -6, dy = -5, extra = '') {
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}" ${extra}/>` +
    `<g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${dx} ${dy})"/></g>`;
}

/** n points scattered in a rectangle, deterministic. */
export function scatter(seed, n, x0, y0, w, h) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) out.push([x0 + r() * w, y0 + r() * h, r()]);
  return out;
}

/** A few straight lines across a part's bounding box (for glass panes, paper scoring...). */
export function facetLines(d, seed, n = 2) {
  const b = bbox(d); const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const vert = b.h > b.w ? r() < 0.75 : r() < 0.35;
    if (vert) {
      const x = b.x0 + b.w * (0.3 + r() * 0.4);
      s += `M ${f1(x + (r() - 0.5) * b.w * 0.5)} ${f1(b.y0 - 2)} L ${f1(x + (r() - 0.5) * b.w * 0.5)} ${f1(b.y1 + 2)} `;
    } else {
      const y = b.y0 + b.h * (0.3 + r() * 0.4);
      s += `M ${f1(b.x0 - 2)} ${f1(y + (r() - 0.5) * b.h * 0.4)} L ${f1(b.x1 + 2)} ${f1(y + (r() - 0.5) * b.h * 0.4)} `;
    }
  }
  return s.trim();
}

/** A health bar split into `den` equal pieces with `num` filled: the fraction is the health. */
export function fractionCells(x, y, w, h, num, den, gap = 4) {
  const cw = (w - gap * (den - 1)) / den; const cells = [];
  for (let i = 0; i < den; i++) cells.push({ x: x + i * (cw + gap), y, w: cw, h, on: i < num });
  return cells;
}

export const star = (cx, cy, r, ri = r * 0.45, n = 5, rot = -90) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180; const rr = i % 2 ? ri : r;
    d += `${i ? 'L' : 'M'} ${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))} `;
  }
  return d + 'Z';
};

/** A wobbly blob around a center: n lobes, deterministic (clouds, bushes, puddles). */
export function blob(cx, cy, rx, ry, seed = 1, n = 9, wob = 0.18) {
  const r = rng(seed); const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2; const k = 1 + (r() - 0.5) * 2 * wob;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M ${f1((pts[0][0] + pts[n - 1][0]) / 2)} ${f1((pts[0][1] + pts[n - 1][1]) / 2)} `;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    d += `Q ${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)} `;
  }
  return d + 'Z';
}

/** A cloud/bush made of bumps along an arc: flat bottom. */
export function bumpy(x0, x1, yb, h, bumps = 5, seed = 3) {
  const r = rng(seed); const w = (x1 - x0) / bumps;
  let d = `M ${f1(x0)} ${f1(yb)} `;
  for (let i = 0; i < bumps; i++) {
    const a = x0 + i * w, b = a + w; const hh = h * (0.6 + 0.4 * Math.sin(((i + 0.5) / bumps) * Math.PI)) * (0.85 + r() * 0.3);
    d += `C ${f1(a)} ${f1(yb - hh)} ${f1(b)} ${f1(yb - hh)} ${f1(b)} ${f1(yb - hh * 0.25)} `;
  }
  return d + `L ${f1(x1)} ${f1(yb)} Z`;
}
