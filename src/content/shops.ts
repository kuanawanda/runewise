/** Small catalogues: standard supplies live in town; NPCs carry specialties. */
import type { GearId, ItemId } from '../hero/hero';
export type Stock = { kind: 'item'; id: ItemId } | { kind: 'gear'; id: GearId };
const item = (id: ItemId): Stock => ({ kind: 'item', id });
const gear = (id: GearId): Stock => ({ kind: 'gear', id });
export const GENERAL_STORE: Stock[] = [item('bun'), ...['hat-cap', 'hat-hood', 'outfit-coat', 'outfit-vest', 'sword-wood', 'slingshot', 'cape-tide', 'cape-sun'].map(gear)];
export const FENNICK_STOCK: Stock[] = [item('lens'), item('feather'), ...['abacus', 'quill', 'hat-wizard', 'outfit-robe', 'wand-star', 'lantern', 'book', 'cape-royal'].map(gear)];
export const BAKERY_STOCK: Stock[] = [item('bun'), gear('hat-flowers')];
