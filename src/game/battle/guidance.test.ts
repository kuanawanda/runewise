// @vitest-environment happy-dom
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { G,freshSave } from '../state';
import { completeGuide,guideSeen,hideBattleGuide,showBattleGuide } from './guidance';
import { menu } from '../ui/menu';
const guide={id:'test-clasp',command:'pinch',text:'Use *Claw Pinch* to open its shell.'};
beforeEach(()=>{vi.useFakeTimers();G.save=freshSave('Robin',0);G.demo=true;G.saves=null;G.hooks={};document.body.innerHTML='<div id="stage"><div id="cmd"></div></div>';});
afterEach(()=>vi.useRealTimers());
it('does not consume a tip just by displaying it; successful use or dismissal persists it, while Check can replay',()=>{
  expect(showBattleGuide(guide)).toBe(true);hideBattleGuide();expect(guideSeen(guide.id)).toBe(false);
  completeGuide(guide.id);expect(showBattleGuide(guide)).toBe(false);expect(showBattleGuide(guide,{force:true})).toBe(true);
  document.querySelector<HTMLButtonElement>('#battle-guide button')!.click();expect(document.getElementById('battle-guide')).toBeNull();
  expect(showBattleGuide(guide)).toBe(false);
});
it('keeps a correction visible even after the concept was practiced',()=>{
  completeGuide(guide.id);showBattleGuide(guide,{correction:'Include 20 × 5 = 100 in the area.'});
  expect(document.getElementById('battle-guide')!.textContent).toContain('20 × 5');
  hideBattleGuide();expect(document.getElementById('battle-guide')).toBeNull();
});
it('preserves highlights through keyboard menu redraws and removes them after dismissal without picking a command',async()=>{
  showBattleGuide(guide);
  const el=document.getElementById('cmd')!;
  const chosen=menu(el,[{label:'Shell Read'},{label:'Claw Pinch',guide:()=>!!document.getElementById('battle-guide')}]);
  await vi.advanceTimersByTimeAsync(0);
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));
  expect(el.querySelector('.battle-guide-target')!.textContent).toContain('Claw Pinch');
  const dismiss=document.querySelector<HTMLButtonElement>('#battle-guide button')!;
  dismiss.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',bubbles:true}));expect(document.getElementById('battle-guide')).not.toBeNull();
  dismiss.click();window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp'}));expect(el.querySelector('.battle-guide-target')).toBeNull();
  el.querySelector<HTMLButtonElement>('button')!.click();expect(await chosen).toBe(0);
});
