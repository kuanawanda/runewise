import { expect, it } from 'vitest';
import { inkWalkFrame, INK_GAIT_TILES, INK_STEP_MS } from './inkMotion';
it('takes three tiles for one leg cycle while retaining travel speed', () => {
  expect(INK_STEP_MS).toBe(240);
  expect(INK_GAIT_TILES * INK_STEP_MS).toBe(720);
  expect([0,.75,1.5,2.25,3].map(inkWalkFrame)).toEqual([1,3,2,4,1]);
});
it('keeps a continuous pose across tile boundaries without inserting idle', () => {
  for (let tile = 1; tile <= 12; tile++) {
    expect(inkWalkFrame(tile - 0.0001)).toBe(inkWalkFrame(tile));
    expect(inkWalkFrame(tile)).toBe(inkWalkFrame(tile + 0.0001));
  }
  for (let distance = 0; distance < 12; distance += .05) expect(inkWalkFrame(distance)).not.toBe(0);
});
