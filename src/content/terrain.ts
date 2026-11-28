/**
 * Ground types, keyed by the one-character codes used in map grids. Chapters
 * add their own (docks, sand, snow...) with defineTerrain(). Each entry says
 * which tile art to use, how high the ground sits in the 3/4 view (one step =
 * STEP px; see art/depth.ts), whether you can walk on it, and its minimap color.
 */
import type { FaceKind } from '../art/depth';

export interface Terrain {
  /** Tile art keys (see GROUND_ART); picked by position for variety. */
  tiles: string[];
  height: number;
  solid?: boolean;
  /** Minimap color. */
  color: string;
  /** What its front face looks like when it's higher than the tile below. Default earth. */
  face?: FaceKind;
  /** A raised face over this terrain is drawn as steps (paths). */
  steps?: boolean;
}

export const TERRAIN: Record<string, Terrain> = {
  '.': { tiles: ['grass', 'grass2', 'grass3', 'grass'], height: 1, color: '#62b354' },
  ',': { tiles: ['flowers'], height: 1, color: '#69ba58' },
  '"': { tiles: ['flowers2'], height: 1, color: '#73c45f' },
  g: { tiles: ['forest', 'forest2'], height: 1, color: '#3f8a4a' },
  '=': { tiles: ['path', 'path2'], height: 0, color: '#dcb77e', steps: true },
  s: { tiles: ['stone'], height: 3, color: '#aaa4bb', face: 'stone' },
  p: { tiles: ['plaza'], height: 3, color: '#d4c7a7', face: 'stone' },
  '~': { tiles: ['water'], height: -3, solid: true, color: '#3f86d6' },
  c: { tiles: ['cave', 'cave2'], height: 0, color: '#4c426c' },
  C: { tiles: ['cavewall', 'cavewall2'], height: 6, solid: true, color: '#1c172e', face: 'rock' },
  H: { tiles: ['forest', 'forest2'], height: 4, solid: true, color: '#2f6e3a' },
};

export function defineTerrain(code: string, t: Terrain): void {
  if (code.length !== 1) throw new Error(`terrain code must be one character: "${code}"`);
  TERRAIN[code] = t;
}
export const terrainOf = (code: string | undefined): Terrain => TERRAIN[code ?? '.'] ?? TERRAIN['.']!;
