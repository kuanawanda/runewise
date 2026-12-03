import { describe, expect, it } from 'vitest';
import { newHero } from '../hero/hero';
import { newLearnerState } from '../learning/learner';
import { makeCheckpoint, pickVariant, rewind } from './checkpoint';
import { migrate } from './migrations';
import { GAME_ID, SAVE_VERSION, type SaveFile } from './schema';

function save(): SaveFile {
  const now = new Date().toISOString();
  return {
    game: GAME_ID, version: SAVE_VERSION, slot: 0, createdAt: now, savedAt: now, playTimeMs: 0, hero: newHero('Robin'),
    world: { map: 'forest', x: 3, y: 9, dir: 'right', flags: { wren: true }, defeated: [], quest: '', counters: { wins: 1, riddles: 4 }, quests: {}, checks: {} },
    learner: newLearnerState(), checkpoint: null, lessons: {},
  };
}

describe('checkpoints', () => {
  it('rewinds the adventure but keeps stats and learning tallies', () => {
    const s = save();
    s.checkpoint = makeCheckpoint(s, 'rune-combo', 'The Gate of Sums');
    s.hero.glimmer = 99; s.hero.items.bun = 0; s.hero.xp = 300; s.hero.stats.Grit = 3; s.hero.hp = 0;
    s.world.map = 'cave'; s.world.flags.trial = true; s.world.counters.wins = 5; s.world.counters.riddles = 12; s.world.counters.defeats = 1;
    expect(rewind(s)).toBe(true);
    expect(s.world.map).toBe('forest');
    expect(s.world.flags.trial).toBeUndefined();
    expect(s.world.counters.wins).toBe(1);
    expect(s.world.counters.riddles).toBe(12);
    expect(s.world.counters.defeats).toBe(1);
    expect(s.hero.glimmer).toBe(0);
    expect(s.hero.stats.Grit).toBe(3);
    expect(s.hero.hp).toBe(Math.ceil(s.hero.maxHp/2));
  });

  it('can rewind to the same checkpoint more than once', () => {
    const s = save();
    s.checkpoint = makeCheckpoint(s, 'rune-combo', 'Gate');
    s.hero.glimmer = 10; rewind(s);
    s.hero.glimmer = 20; rewind(s);
    expect(s.hero.glimmer).toBe(0);
  });

  it('does nothing without a checkpoint', () => expect(rewind(save())).toBe(false));

  it('survives a save round trip, and old saves get empty defaults', () => {
    const s = save();
    s.checkpoint = makeCheckpoint(s, 'true-names', 'Wren');
    s.lessons['true-names'] = { seen: ['A'], done: 1 };
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.checkpoint?.world.map).toBe('forest');
    expect(back.lessons['true-names']).toEqual({ seen: ['A'], done: 1 });
    const old = JSON.parse(JSON.stringify(s)); delete old.checkpoint; delete old.lessons;
    expect(migrate(old)).toMatchObject({ checkpoint: null, lessons: {} });
    expect(migrate({ ...old, checkpoint: { id: 'x' } }).checkpoint).toBeNull();
  });
});

describe('pickVariant', () => {
  it('prefers unseen variants, then the oldest, never repeating the last', () => {
    expect(['B', 'C']).toContain(pickVariant(['A', 'B', 'C'], ['A']));
    expect(pickVariant(['A', 'B', 'C'], ['A', 'B', 'C'])).toBe('A');
    expect(pickVariant(['A', 'B', 'C'], ['C', 'A', 'B', 'A'])).toBe('C');
    expect(pickVariant(['A', 'B'], ['A', 'B'])).toBe('A');
    expect(pickVariant(['A', 'B'], ['B', 'A'])).toBe('B');
  });
});
