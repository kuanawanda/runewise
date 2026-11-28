import { describe, expect, it } from 'vitest';
import { newHero } from '../hero/hero';
import { newLearnerState } from '../learning/learner';
import { CARD_VERSION, CardError, cardToCode, codeToCard, makeCard, readCard, saveFromCard } from './heroCard';
import { migrate } from './migrations';
import { GAME_ID, SAVE_VERSION, type SaveFile } from './schema';

function save(): SaveFile {
  const now = new Date().toISOString();
  const hero = newHero('Casper');
  hero.level = 5; hero.xp = 400; hero.stats.Logic = 3; hero.stats.Grit = 2; hero.glimmer = 120;
  hero.owned.push('hat-wizard'); hero.gear.head = 'hat-wizard';
  hero.look.hairStyle = 'curly';
  const learner = newLearnerState();
  learner.skills.simplify = { ...learner.skills.simplify, tier: 3, mastery: 0.8, attempts: 12, correct: 11 };
  return {
    game: GAME_ID, version: SAVE_VERSION, slot: 0, createdAt: now, savedAt: now, playTimeMs: 45 * 60000, hero, learner,
    world: { map: 'cave', x: 3, y: 3, dir: 'up', flags: { restored: true, 'lesson:true-names': true }, defeated: [], quest: '', counters: { riddles: 30, wins: 6 }, quests: { lumen: { status: 'done', step: 7 } }, checks: {} },
    checkpoint: null, lessons: {},
  };
}

describe('character sheet', () => {
  it('round-trips through a code', () => {
    const card = makeCard(save(), ['ch1'], 'test');
    const code = cardToCode(card);
    expect(code).toMatch(/^RWH1-[A-Za-z0-9_-]+-[a-z0-9]{6}$/);
    const back = codeToCard(code);
    expect(back.hero).toMatchObject({ name: 'Casper', level: 5, glimmer: 120, gear: { head: 'hat-wizard' }, look: { hairStyle: 'curly' } });
    expect(back.hero.stats).toMatchObject({ Logic: 3, Grit: 2 });
    expect(back.learning.skills.simplify).toMatchObject({ tier: 3, mastery: 0.8 });
    expect(back.progress).toMatchObject({ chapters: ['ch1'], lessons: ['true-names'], playMinutes: 45 });
  });

  it('also reads the plain JSON (a saved .json file)', () => {
    const card = makeCard(save(), ['ch1']);
    expect(codeToCard(JSON.stringify(card)).hero.name).toBe('Casper');
  });

  it('catches cut-off, mistyped and foreign codes with plain messages', () => {
    const code = cardToCode(makeCard(save(), []));
    expect(() => codeToCard(code.replace(/^RWH1-(.{4})/, 'RWH1-zzzz'))).toThrow(/missing or changed/);
    expect(() => codeToCard(code.slice(0, 40) + code.slice(-7))).toThrow(/missing or changed/);
    expect(() => codeToCard('hello')).toThrow(/start with RWH1/);
    expect(() => readCard({ format: 'other' })).toThrow(CardError);
    expect(() => readCard({ format: 'runewise-hero', version: CARD_VERSION + 1, hero: { name: 'X' } })).toThrow(/newer version/);
  });

  it('keeps gear and skills this version doesn’t know, and clamps nonsense', () => {
    const card = makeCard(save(), []) as unknown as Record<string, any>;
    card.hero.owned.push('mod-pirate-hat'); card.hero.gear.head = 'mod-pirate-hat';
    card.hero.stats.Logic = 9999; card.hero.glimmer = -5;
    card.learning.skills.futureSkill = { tier: 2, mastery: 0.5, attempts: 3, correct: 2, hintsUsed: 0 };
    const back = readCard(card);
    expect(back.hero.gear.head).toBe('mod-pirate-hat');
    expect(back.hero.stats.Logic).toBe(30);
    expect(back.hero.glimmer).toBe(0);
    expect(back.learning.skills.futureSkill?.tier).toBe(2);
  });

  it('makes a new save that starts at home with finished chapters marked done', () => {
    const card = codeToCard(cardToCode(makeCard(save(), ['ch1'])));
    const s = saveFromCard(card, 2, (ch): Record<string, boolean> => (ch === 'ch1' ? { restored: true, 'ch1:complete': true } : {}), { map: 'village', x: 15, y: 11, dir: 'up' });
    expect(s.world.map).toBe('village');
    expect(s.world.flags).toMatchObject({ restored: true, 'ch1:complete': true, 'lesson:true-names': true });
    expect(s.hero.hp).toBe(s.hero.maxHp);
    expect(s.learner.skills.simplify.tier).toBe(3);
    // and it is a valid save file
    expect(migrate(JSON.parse(JSON.stringify(s))).hero.name).toBe('Casper');
  });
});
