import { describe,it,expect } from 'vitest';
import { attackRange,buyRest,eatFood,emergencyHp,levelHp,restCost,scaledHit } from './balance';
import { equip,gainXP,learnTalent,newHero,refreshMaxHp,unequip } from './hero';
import { freshSave } from '../game/state';
import { migrate } from '../save/migrations';

describe('survival balance across roads',()=>{
 it.each([[1,30,3,4],[6,60,5,6],[11,90,6,8],[16,120,8,10]])('level %i keeps advancement useful', (level,hp,ordinary,sun)=>{
  const h=newHero('Robin');h.level=level!;
  expect(levelHp(h)).toBe(hp);expect(scaledHit(3,levelHp(h))).toBe(ordinary);expect(scaledHit(4,levelHp(h))).toBe(sun);
 });
 it('equipment, talents, and wounds never increase the attack range',()=>{
  const h=newHero('Robin');h.level=11;refreshMaxHp(h);const range=attackRange([3,5],h);
  h.owned.push('sunbound-grimoire','boots');equip(h,'sunbound-grimoire');equip(h,'boots');h.talentPicks=1;learnTalent(h,'hearty');h.hp=1;
  expect(attackRange([3,5],h)).toEqual(range);expect(range).toEqual([6,10]);
 });
 it('swapping HP gear repeatedly cannot manufacture healing, including at zero HP',()=>{
  const h=newHero('Robin');h.owned.push('sunbound-grimoire','boots');h.hp=7;
  for(let i=0;i<8;i++){equip(h,'sunbound-grimoire');equip(h,'boots');equip(h,'staff-crystal');unequip(h,'boots');expect(h.hp).toBe(7);}
  h.hp=0;equip(h,'sunbound-grimoire');expect(h.hp).toBe(0);
 });
 it('level-ups preserve missing HP, including multiple levels and an equipped book',()=>{
  const h=newHero('Robin');h.owned.push('sunbound-grimoire');equip(h,'sunbound-grimoire');h.hp=10;const missing=h.maxHp-h.hp;
  gainXP(h,140);expect(h.hp).toBe(22);expect(h.maxHp-h.hp).toBe(missing);expect(h.talentPicks).toBe(2);
 });
 it('food consumes exactly one item, caps actual healing and never wastes a full-health purchase',()=>{
  const h=newHero('Robin');h.level=11;refreshMaxHp(h);h.hp=20;h.items.bun=1;h.items['honey-cake']=2;
  expect(eatFood(h,'bun')).toBe(15);expect(h.hp).toBe(35);expect(h.items.bun).toBe(0);
  expect(eatFood(h,'honey-cake')).toBe(35);expect(h.hp).toBe(70);
  expect(eatFood(h,'honey-cake')).toBe(20);expect(h.hp).toBe(90);
  h.items.bun=1;expect(eatFood(h,'bun')).toBe(0);expect(h.items.bun).toBe(1);
  h.hp=10;expect(eatFood(h,'dust')).toBe(0);expect(h.hp).toBe(10);
 });
 it('paid recovery quotes the missing health, refuses insufficient funds and cannot double-charge',()=>{
  const h=newHero('Robin');h.level=11;refreshMaxHp(h);h.hp=20;h.glimmer=13;
  expect(restCost(h)).toBe(14);expect(buyRest(h)).toBe(0);expect(h.hp).toBe(20);expect(h.glimmer).toBe(13);
  h.glimmer=20;expect(buyRest(h)).toBe(14);expect(h.hp).toBe(90);expect(h.glimmer).toBe(6);
  expect(buyRest(h)).toBe(0);expect(h.glimmer).toBe(6);
 });
 it('normal save round-trips preserve injuries, food and spent currency',()=>{
  const save=freshSave('Robin',0),h=save.hero;h.level=11;refreshMaxHp(h);h.hp=20;h.items['honey-cake']=2;h.glimmer=30;
  eatFood(h,'honey-cake');const back=migrate(JSON.parse(JSON.stringify(save)));
  expect(back.hero.hp).toBe(55);expect(back.hero.maxHp).toBe(90);expect(back.hero.items['honey-cake']).toBe(1);
  expect(buyRest(back.hero)).toBe(7);expect(back.hero.glimmer).toBe(23);
 });
 it('emergency recovery remains usable without money or supplies',()=>{
  const h=newHero('Robin');h.hp=0;h.glimmer=0;h.items.bun=0;
  expect(emergencyHp(h)).toBe(15);h.level=11;refreshMaxHp(h);expect(emergencyHp(h)).toBe(45);
 });
});
