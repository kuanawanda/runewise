/** Raster-pose cadence for one tile of travel (half a gait cycle). */
export type InkFrame = 0 | 1 | 2 | 3 | 4;
export const INK_WALK_WIDTH = 86, INK_WALK_HEIGHT = 130;
export const INK_SOURCE_WIDTH = 128, INK_SOURCE_HEIGHT = 192;
export const INK_STEP_MS = 240;
export function inkStepFrame(progress: number, firstHalf: boolean): InkFrame {
  if (progress < 0.25) return firstHalf ? 1 : 2;
  if (progress < 0.75) return firstHalf ? 3 : 4;
  return firstHalf ? 2 : 1;
}
