import { expect, it } from 'vitest';
import { inkStepFrame } from './inkMotion';
it('passes between opposite contacts instead of holding one pose for a tile', () => {
  expect([0,.25,.5,.75,1].map(p => inkStepFrame(p,true))).toEqual([1,3,3,2,2]);
  expect([0,.25,.5,.75,1].map(p => inkStepFrame(p,false))).toEqual([2,4,4,1,1]);
});
it('keeps contact poses continuous across consecutive tiles without inserting idle', () => {
  expect(inkStepFrame(1,true)).toBe(inkStepFrame(0,false));
  expect(inkStepFrame(1,false)).toBe(inkStepFrame(0,true));
  for (const half of [true,false]) for (const p of [0,.1,.3,.6,.8,1]) expect(inkStepFrame(p,half)).not.toBe(0);
});
