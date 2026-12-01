/** World-space foot planting for the Ink & Daylight walk. */
export type InkFrame = number;
export const INK_WALK_WIDTH = 104, INK_WALK_HEIGHT = 156;
export const INK_SOURCE_WIDTH = 128, INK_SOURCE_HEIGHT = 192;
export const INK_STRIDE = 80;
export const INK_CYCLE_MS = 720;
export const INK_STEP_MS = INK_CYCLE_MS * 64 / INK_STRIDE;
export const INK_POSES = 32;
export const INK_RIG_WIDTH = 152, INK_RIG_HEIGHT = 208, INK_RIG_ORIGIN_Y = 176 / 208;
export function inkWalkFrame(travelTiles: number): InkFrame {
  return 1 + Math.floor((travelTiles * 64 / INK_STRIDE % 1) * INK_POSES);
}
export function inkFoot(phase: number, leg: number): { along: number; lift: number; planted: boolean } {
  const p = ((phase + leg * .5) % 1 + 1) % 1;
  if (p < .5) return { along: INK_STRIDE / 4 - p * INK_STRIDE, lift: 0, planted: true };
  const t = (p - .5) * 2;
  return { along: -INK_STRIDE / 4 + INK_STRIDE / 2 * (1 - Math.cos(Math.PI * t)) / 2, lift: Math.sin(Math.PI * t) * 10, planted: false };
}
export function inkNpcSize(who: string): { width: number; height: number } {
  if (who === 'hollis') return { width: 132, height: 198 };
  if (who === 'wren' || who === 'fennick') return { width: 128, height: 192 };
  return { width: INK_WALK_WIDTH, height: INK_WALK_HEIGHT };
}
