import { expect, it } from 'vitest';
import { inkFoot, inkWalkFrame, inkNpcSize, INK_STRIDE, INK_CYCLE_MS, INK_STEP_MS, INK_POSES } from './inkMotion';
it('keeps the support foot fixed in world space throughout stance', () => {
  for(const leg of [0,1]) {
    const start=leg===0?0:.5;
    const positions=[.01,.1,.2,.3,.49].map(p=>{const phase=start+p;const foot=inkFoot(phase,leg);expect(foot.planted).toBe(true);expect(foot.lift).toBe(0);return phase*INK_STRIDE+foot.along;});
    for(const x of positions)expect(x).toBeCloseTo(positions[0]!,8);
  }
});
it('lifts the returning foot and lands continuously',()=>{
  expect(inkFoot(.75,0).lift).toBeGreaterThan(0);
  expect(inkFoot(.5-.000001,0).along).toBeCloseTo(inkFoot(.5,0).along,3);
  expect(inkFoot(.999999,0).along).toBeCloseTo(inkFoot(0,0).along,3);
});
it('matches travel to stride length at the calm 720ms cycle',()=>{
  expect(INK_STEP_MS/64).toBeCloseTo(INK_CYCLE_MS/INK_STRIDE);
  expect(INK_CYCLE_MS).toBe(720);
  for(let tile=0;tile<20;tile+=.05){expect(inkWalkFrame(tile)).toBeGreaterThanOrEqual(1);expect(inkWalkFrame(tile)).toBeLessThanOrEqual(INK_POSES);}
});
it('keeps grownups taller than child heroes and Tamsin',()=>{
  const child=inkNpcSize('tamsin');expect(child.height).toBe(156);
  for(const who of ['hollis','wren','fennick'])expect(inkNpcSize(who).height/child.height).toBeGreaterThan(1.2);
});
