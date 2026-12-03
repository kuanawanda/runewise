/** Shared survival economy. Encounter length and academic difficulty stay separate. */
import { BASE_HP, HP_PER_LEVEL, itemDef, type Hero, type ItemId } from './hero';

export const levelHp = (h: Pick<Hero,'level'>): number => BASE_HP + HP_PER_LEVEL * (h.level - 1);
/** Half-rate scaling; gear and talents keep their full defensive value. */
export const scaledHit = (base: number, referenceHp: number): number => Math.max(1, Math.round(base * (.5 + .5 * Math.max(BASE_HP, referenceHp) / BASE_HP)));
export const attackRange = (base: [number,number], h: Pick<Hero,'level'>): [number,number] => base.map(n=>scaledHit(n,levelHp(h))) as [number,number];
export const emergencyHp = (h: Pick<Hero,'maxHp'>): number => Math.max(1,Math.ceil(h.maxHp / 2));
/** Paid recovery is cheaper at a safe stop than portable food. No charge at full HP. */
export const restCost = (h: Pick<Hero,'maxHp'|'hp'>): number => h.hp>=h.maxHp ? 0 : Math.max(2,Math.ceil((h.maxHp-h.hp)/5));
export function eatFood(h: Hero, id: ItemId): number {
  const healing=itemDef(id).healing;
  if(!healing || (h.items[id]??0)<1 || h.hp>=h.maxHp || h.hp<=0)return 0;
  const restored=Math.min(healing,h.maxHp-h.hp);
  h.items[id]!--;h.hp+=restored;return restored;
}
/** Guarded transaction so a stale or repeated button cannot charge twice. */
export function buyRest(h: Hero): number {
  const cost=restCost(h);
  if(!cost || h.glimmer<cost)return 0;
  h.glimmer-=cost;h.hp=h.maxHp;return cost;
}
