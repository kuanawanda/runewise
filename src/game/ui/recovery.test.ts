// @vitest-environment happy-dom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { G, freshSave, hero } from '../state';
import { paidRest, shop } from './panels';
import { refreshMaxHp } from '../../hero/hero';
vi.mock('../audio',()=>({sfx:vi.fn()}));
vi.mock('../heroArt',()=>({ensureHeroArt:vi.fn(),heroWalkKey:vi.fn()}));
vi.mock('../portraits',()=>({getArt:vi.fn()}));
vi.mock('../chapters',()=>({chapterById:vi.fn(),doneChapterIds:()=>[]}));
beforeEach(()=>{
  vi.useFakeTimers();G.save=freshSave('Robin',0);G.demo=true;G.saves=null;G.hooks={};
  document.body.innerHTML='<div id="panel"></div>';
});
afterEach(()=>vi.useRealTimers());
const click=(selector:string)=>document.querySelector<HTMLButtonElement>(selector)!.click();
it('quotes rest before spending, respects funds, and disables repeated purchases at full health',async()=>{
  hero().hp=5;hero().glimmer=4;
  const done=paidRest('A warm meal');await vi.advanceTimersByTimeAsync(0);
  const button=document.querySelector<HTMLButtonElement>('[data-paid-rest]')!;
  expect(button.textContent).toContain('5');expect(button.disabled).toBe(true);
  click('[data-paid-rest]');expect(hero().hp).toBe(5);expect(hero().glimmer).toBe(4);
  click('.pclose');await done;
  hero().glimmer=10;const funded=paidRest('A warm meal');await vi.advanceTimersByTimeAsync(0);
  click('[data-paid-rest]');expect(hero().hp).toBe(30);expect(hero().glimmer).toBe(5);
  expect(document.querySelector<HTMLButtonElement>('[data-paid-rest]')!.disabled).toBe(true);
  click('[data-paid-rest]');expect(hero().glimmer).toBe(5);click('.pclose');await funded;
});
it('adds larger food at level 6 in existing supply shops, purchases without healing, then offers priced recovery',async()=>{
  hero().level=6;refreshMaxHp(hero());hero().hp=20;hero().glimmer=30;
  const done=shop('Moss','Welcome',[{kind:'item',id:'bun'}],false);await vi.advanceTimersByTimeAsync(0);
  expect(document.querySelector('#panel')!.textContent).toContain('Honey Cake');
  click('[data-i="1"]');expect(hero().items['honey-cake']).toBe(1);expect(hero().glimmer).toBe(10);expect(hero().hp).toBe(20);
  click('[data-paid-rest]');expect(hero().hp).toBe(60);expect(hero().glimmer).toBe(2);
  click('.pclose');await done;
});
