import { describe, expect, it } from 'vitest';
import { makeRng } from '../learning/rng';
import { rollCheck, successChance, DC } from './checks';
import { BASE_HP, GEAR, LEVEL_XP, addInspiration, appearanceOf, checkBonuses, computeMaxHp, equip, gainXP, gearDef, learnTalent, newHero, notePerfect, priceFor, statMod, talentChoices, unequip } from './hero';

describe('levels', () => {
  it('XP thresholds keep rising across grades', () => {
    expect(LEVEL_XP.length).toBeGreaterThanOrEqual(25);
    for (let i = 1; i < LEVEL_XP.length; i++) expect(LEVEL_XP[i]).toBeGreaterThan(LEVEL_XP[i - 1]!);
  });
  it('each level up grants a talent pick and adds only its new HP', () => {
    const h = newHero('A');
    h.hp = 3;
    gainXP(h, 140);
    expect(h.level).toBe(3);
    expect(h.talentPicks).toBe(2);
    expect(h.hp).toBe(15);
    expect(h.maxHp).toBe(30 + 2 * 6);
  });
});

describe('stats and checks', () => {
  it('modifier is stat ÷ 2, rounded down', () => {
    expect([1, 2, 3, 4, 5, 20].map(statMod)).toEqual([0, 1, 1, 2, 2, 10]);
  });
  it('gear and talents add to the right checks only', () => {
    const h = newHero('A');
    h.owned.push('abacus');
    equip(h, 'abacus');
    expect(checkBonuses(h, 'Logic').reduce((t, b) => t + b.value, 0)).toBe(1);
    expect(checkBonuses(h, 'Grit').reduce((t, b) => t + b.value, 0)).toBe(0);
    h.talentPicks = 1;
    learnTalent(h, 'lucky');
    expect(checkBonuses(h, 'Grit').reduce((t, b) => t + b.value, 0)).toBe(1);
  });
  it('a natural 20 always succeeds and a natural 1 always fails', () => {
    const rng = makeRng(1);
    for (let i = 0; i < 2000; i++) {
      const r = rollCheck(rng, [{ label: 'x', value: 3 }], DC.epic + 10);
      if (r.kept === 20) expect(r.success).toBe(true);
      else expect(r.success).toBe(false);
      const easy = rollCheck(rng, [{ label: 'x', value: 30 }], 2);
      if (easy.kept === 1) expect(easy.success).toBe(false);
    }
  });
  it('advantage keeps the higher of two dice and improves the odds', () => {
    const rng = makeRng(7);
    const r = rollCheck(rng, [], 12, true);
    expect(r.rolls).toHaveLength(2);
    expect(r.kept).toBe(Math.max(...r.rolls));
    expect(successChance(0, 12)).toBeCloseTo(0.45);
    expect(successChance(0, 12, true)).toBeCloseTo(1 - 0.55 * 0.55);
    expect(successChance(0, 30)).toBeCloseTo(0.05);
  });
  it('the shown odds match what actually happens', () => {
    const rng = makeRng(99);
    let wins = 0;
    const N = 20000;
    for (let i = 0; i < N; i++) if (rollCheck(rng, [{ label: 'x', value: 2 }], 12, true).success) wins++;
    expect(wins / N).toBeCloseTo(successChance(2, 12, true), 1);
  });
});

describe('gear, talents, currency', () => {
  it('boots and Hearty raise max HP; removing boots lowers it', () => {
    const h = newHero('A');
    h.owned.push('boots');
    equip(h, 'boots');
    expect(h.maxHp).toBe(35);
    h.talentPicks = 1;
    learnTalent(h, 'hearty');
    expect(computeMaxHp(h)).toBe(43);
    unequip(h, 'boots');
    expect(h.maxHp).toBe(38);
    expect(h.hp).toBeLessThanOrEqual(h.maxHp);
  });
  it('can’t equip gear you don’t own; outfits and held items can’t be removed, capes and hats can', () => {
    const h = newHero('A');
    equip(h, 'quill');
    expect(h.gear.charm).toBeNull();
    unequip(h, 'body'); unequip(h, 'hand');
    expect(h.gear.body).toBe('outfit-tunic');
    expect(h.gear.hand).toBe('staff-crystal');
    unequip(h, 'cape');
    expect(h.gear.cape).toBeNull();
  });
  it('what you wear changes how you look, and gear never touches riddles', () => {
    const h = newHero('A');
    expect(appearanceOf(h)).toMatchObject({ body: { style: 'tunic' }, hand: { style: 'staff' }, cape: { slot: 'cape' } });
    h.owned.push('hat-wizard', 'outfit-robe', 'lantern');
    equip(h, 'hat-wizard'); equip(h, 'outfit-robe'); equip(h, 'lantern');
    expect(appearanceOf(h)).toMatchObject({ head: { style: 'wizard' }, body: { style: 'robe', pattern: 'stars' }, hand: { style: 'lantern' } });
    expect(checkBonuses(h, 'Insight').map(b => b.label)).toEqual(expect.arrayContaining(['Wizard Hat', 'Glow Lantern']));
    for (const g of Object.values(GEAR)) expect(Object.keys(g)).not.toContain('hints');
  });
  it('unknown gear from a mod or newer game is harmless', () => {
    const h = newHero('A');
    h.owned.push('mod-pirate-hat'); h.gear.head = 'mod-pirate-hat';
    expect(gearDef('mod-pirate-hat').name).toBe('mod-pirate-hat');
    expect(computeMaxHp(h)).toBe(BASE_HP);
    expect(appearanceOf(h).head).toBeUndefined();
  });
  it('talent choices never repeat owned talents', () => {
    const h = newHero('A');
    h.talents = ['lucky', 'hearty', 'bargain'];
    for (let i = 0; i < 20; i++) {
      const c = talentChoices(h, makeRng(i).next);
      expect(c.length).toBe(3);
      c.forEach(t => expect(h.talents).not.toContain(t));
    }
  });
  it('discounts stack and prices never hit zero', () => {
    const h = newHero('A');
    expect(priceFor(h, 40)).toBe(40);
    expect(priceFor(h, 40, true)).toBe(30);
    h.talents.push('bargain');
    expect(priceFor(h, 40, true)).toBe(24);
    expect(priceFor(h, 1, true)).toBe(1);
  });
  it('Perfect Strikes earn Inspiration every second one (every one with Keen Eye), capped at 3', () => {
    const h = newHero('A');
    expect(notePerfect(h)).toBe(false);
    expect(notePerfect(h)).toBe(true);
    expect(h.inspiration).toBe(1);
    h.talents.push('keenEye');
    notePerfect(h); notePerfect(h); notePerfect(h);
    expect(h.inspiration).toBe(3);
    expect(addInspiration(h)).toBe(0);
  });
});

it('the Sunbound Grimoire applies and removes its gear bonuses without changing learned stats',()=>{
 const h=newHero('Robin'),stats={...h.stats},base=computeMaxHp(h);
 h.owned.push('sunbound-grimoire');equip(h,'sunbound-grimoire');
 expect(h.maxHp).toBe(base+4);expect(h.stats).toEqual(stats);
 expect(checkBonuses(h,'Eloquence').some(b=>b.value===1&&b.label.includes('Sunbound'))).toBe(true);
 expect(appearanceOf(h).hand?.style).toBe('book');
 equip(h,'staff-crystal');expect(h.maxHp).toBe(base);expect(h.hp).toBeLessThanOrEqual(base);
});
