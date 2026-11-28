import { defineConfig } from 'vitest/config';

/**
 * One build per page, so each page is a single self-contained chunk that
 * scripts/inline.mjs can fold into one HTML file:
 *   npx vite build --mode game       (the game, index.html)
 *   npx vite build --mode levels     (subject prototypes)
 *   npx vite build --mode artsheet   (art contact sheet, dev tool)
 *   npx vite build --mode curriculum (lessons and mechanics, for review)
 *   npx vite build --mode hd2d       (2.5D rendering spike)
 * `base` is relative so builds work at /, at a subpath, or opened from a folder.
 */
export const ENTRIES: Record<string, string> = {
  game: 'index.html',
  levels: 'prototypes/levels/index.html',
  artsheet: 'prototypes/artsheet/index.html',
  curriculum: 'prototypes/curriculum/index.html',
  hd2d: 'prototypes/hd2d/index.html',
};

export default defineConfig(({ mode }) => {
  const entry = ENTRIES[mode] ?? ENTRIES.game!;
  const name = ENTRIES[mode] ? mode : 'game';
  return {
    base: './',
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 3000,
      outDir: `dist/${name}`,
      rollupOptions: { input: { [name]: entry } },
    },
    test: { include: ['src/**/*.test.ts'] },
  };
});
