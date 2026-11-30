import { expect, it } from 'vitest';
import { BAKERY_STOCK, GENERAL_STORE, FENNICK_STOCK } from './shops';
import { GEAR, ITEMS } from '../hero/hero';
import { itemIcon } from '../ui/itemIcons';
it('keeps each catalogue small and every entry valid', () => {
  for (const stock of [BAKERY_STOCK, GENERAL_STORE, FENNICK_STOCK]) {
    expect(stock.length).toBeLessThanOrEqual(10);
    expect(new Set(stock.map(s => s.kind + s.id)).size).toBe(stock.length);
    for (const s of stock) expect((s.kind === 'gear' ? GEAR : ITEMS)[s.id]).toBeDefined();
  }
});
it('preserves the former shop inventory across standard and specialist shops', () => {
  const ids = new Set([...GENERAL_STORE, ...FENNICK_STOCK].map(s => s.id));
  expect(ids.size).toBe(19);
  for (const id of ['bun','lens','feather','abacus','quill','hat-cap','hat-hood','hat-wizard','outfit-robe','outfit-coat','outfit-vest','wand-star','sword-wood','slingshot','lantern','book','cape-tide','cape-royal','cape-sun']) expect(ids.has(id)).toBe(true);
});
it('gives every sold item an accessible inline thumbnail without external assets', () => {
  for (const s of [...GENERAL_STORE, ...FENNICK_STOCK, ...BAKERY_STOCK]) {
    const svg = itemIcon(s);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label=');
    expect(svg).not.toMatch(/https?:|<script/);
  }
  expect(itemIcon({kind:'item',id:'<unknown>'})).toContain('&lt;unknown&gt;');
});
