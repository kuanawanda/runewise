/**
 * Extra textures a chapter needs (foes, NPC portraits, battle sprites, effects),
 * rasterized at boot with the rest of the art. Register at module load:
 *   defineSprite('crab-0', () => crabSvg(0), 64, 64)
 * then use the key in Phaser (this.add.image(x, y, 'crab-0')).
 */
export interface SpriteDef { svg: () => string; w: number; h: number }
export const SPRITES: Record<string, SpriteDef> = {};
export function defineSprite(key: string, svg: () => string, w: number, h: number): void { SPRITES[key] = { svg, w, h }; }
