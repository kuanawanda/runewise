// @vitest-environment happy-dom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
vi.mock('../audio', () => ({ sfx: vi.fn() }));
vi.mock('../heroArt', () => ({ ensureHeroArt: async () => {}, heroWalkKey: () => 'hero' }));
vi.mock('../portraits', () => ({ getArt: () => ({ canvases: {} }) }));
vi.mock('../chapters', () => ({ chapterById: () => undefined, doneChapterIds: () => [] }));
import { heroSheet, shop } from './panels';
import { G, freshSave } from '../state';
import { defineGear } from '../../hero/hero';
const click = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!.click();
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="panel" hidden></div>';
  G.save = freshSave('Tester', 0); G.mode = 'explore'; G.demo = false; G.persistent = false; G.saves = null;
  G.save.hero.glimmer = 500;
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
it('shows shop thumbnails and stores purchased gear without silently changing the outfit', async () => {
  const previous = { ...G.save.hero.gear };
  const panel = shop('Test store', '', [{kind:'gear',id:'book'}], false);
  await vi.advanceTimersByTimeAsync(0);
  expect(document.querySelectorAll('.item-thumb')).toHaveLength(1);
  click('[data-i="0"]');
  expect(G.save.hero.owned).toContain('book');
  expect(G.save.hero.gear).toEqual(previous);
  expect(document.querySelector<HTMLButtonElement>('[data-i="0"]')!.disabled).toBe(true);
  click('.pclose'); await panel;
});
it('opens to six equipped slots and lets the player explicitly wear an owned item', async () => {
  G.save.hero.owned.push('hat-wizard');
  const panel = heroSheet();
  await vi.advanceTimersByTimeAsync(0);
  expect(document.querySelectorAll('[data-slot]')).toHaveLength(6);
  click('[data-slot="head"]');
  expect(document.querySelector('[data-equip="hat-wizard"]')?.textContent).toBe('Wear');
  click('[data-equip="hat-wizard"]');
  await vi.advanceTimersByTimeAsync(0);
  expect(G.save.hero.gear.head).toBe('hat-wizard');
  expect(document.querySelector('[data-equip="hat-wizard"]')?.textContent).toBe('Wearing');
  click('.pclose'); await panel;
});
it('shows at most six stored options at once and preserves the rest without packing', async () => {
  for (let i=0; i<8; i++) {
    const id = `test-collection-hat-${i}`;
    defineGear(id, {name: id, slot:'head', desc:'Test', price:1});
    G.save.hero.owned.push(id);
  }
  const panel = heroSheet();
  await vi.advanceTimersByTimeAsync(0);
  click('[data-slot="head"]');
  expect(document.querySelectorAll('.collection-card')).toHaveLength(6);
  click('[data-page="1"]');
  expect(document.querySelectorAll('.collection-card')).toHaveLength(2);
  expect(G.save.hero.owned.filter(x=>x.startsWith('test-collection'))).toHaveLength(8);
  click('.pclose'); await panel;
});
