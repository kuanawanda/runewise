import { defineConfig } from 'vitest/config';

// `base` is relative so the same build works at /, at a GitHub Pages subpath, or opened from a folder.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  test: { include: ['src/**/*.test.ts'] },
});
