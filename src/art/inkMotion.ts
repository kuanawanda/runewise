/** Sprite size and distance-based gait for the Ink & Daylight preview. */
export type InkFrame = 0 | 1 | 2 | 3 | 4;
export const INK_WALK_WIDTH = 104, INK_WALK_HEIGHT = 156;
export const INK_SOURCE_WIDTH = 128, INK_SOURCE_HEIGHT = 192;
export const INK_STEP_MS = 240;
export const INK_GAIT_TILES = 3;
/** One full cycle per three tiles, independent of tile/tween boundaries. */
export function inkWalkFrame(travelTiles: number): InkFrame {
  const poses: readonly InkFrame[] = [1, 3, 2, 4];
  return poses[Math.floor(travelTiles * poses.length / INK_GAIT_TILES + 0.5) % poses.length]!;
}
