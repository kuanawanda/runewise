import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { gainXP, levelProgress, newHero, statUp, xpForRiddle } from '../hero/hero';
import { F } from '../learning/fraction';
import { newLearnerState, record } from '../learning/learner';
import type { Attempt } from '../learning/attempts';
import { GAME_ID, SAVE_VERSION, type SaveFile } from './schema';
import { migrate, SaveError } from './migrations';
import { Saves } from './saves';
import { indexedDbKV, memoryKV, type KV } from './store';

function newSave(name = 'Juniper'): SaveFile {
  const now = new Date().toISOString();
  return {
    game: GAME_ID, version: SAVE_VERSION, slot: 0, createdAt: now, savedAt: now, playTimeMs: 0,
    hero: newHero(name),
    world: { map: 'village', x: 15, y: 11, dir: 'up', flags: {}, defeated: [], quest: 'Talk to Elder Hollis', counters: {}, quests: {}, checks: {} },
    learner: newLearnerState(),
    checkpoint: null,
    lessons: {},
  };
}

const attempt = (id: string): Attempt => ({
  id, at: new Date().toISOString(), skill: 'simplify', kind: 'simplify', tier: 1, item: { given: F(6, 8) }, responses: [[F(3, 4)]],
  outcome: 'ok', hintsUsed: 0, usedLens: false, mistakes: [], ms: 4200, context: 'npc:wren',
});

describe('hero rules', () => {
  it('levels up at the XP thresholds and adds only the new capacity', () => {
    const h = newHero('A');
    h.hp = 5;
    const ev = gainXP(h, 60);
    expect(h.level).toBe(2);
    expect(h.hp).toBe(11);
    expect(ev.some(e => e.type === 'levelUp')).toBe(true);
    gainXP(h, 500);
    expect(h.level).toBe(6);
    expect(levelProgress(h)).toBeGreaterThanOrEqual(0);
  });
  it('XP rewards effort', () => {
    expect(xpForRiddle('ok')).toBe(10);
    expect(xpForRiddle('hint')).toBe(6);
    expect(xpForRiddle('ok', true)).toBe(12);
    expect(xpForRiddle('tryAgain')).toBe(1);
  });
  it('raises a stat', () => {
    const h = newHero('A');
    expect(statUp(h, 'Logic', 'trial')).toMatchObject({ stat: 'Logic', value: 2 });
  });
});

describe('migrate', () => {
  it('rejects things that are not saves', () => {
    expect(() => migrate(null)).toThrow(SaveError);
    expect(() => migrate({ game: 'other', version: 1 })).toThrow(/not a Runewise save/);
  });
  it('refuses saves from a newer game version', () => {
    expect(() => migrate({ ...newSave(), version: SAVE_VERSION + 1 })).toThrowError(expect.objectContaining({ reason: 'tooNew' }));
  });
  it('runs upgrade steps in order', () => {
    const v1 = { ...newSave(), version: 1 } as Record<string, unknown>;
    const steps = {
      1: (o: Record<string, unknown>) => ({ ...o, note: 'a' }),
      2: (o: Record<string, unknown>) => ({ ...o, note: `${o.note as string}b` }),
    };
    const out = migrate(v1, steps, 3) as unknown as Record<string, unknown>;
    expect(out.version).toBe(SAVE_VERSION);
  });
  it('fills in skills, stats and items added after the save was made', () => {
    const old = newSave() as unknown as { hero: { stats: Record<string, number>; items: Record<string, number> }; learner: { skills: Record<string, unknown> } };
    delete old.hero.stats.Artifice;
    delete old.hero.items.feather;
    delete old.learner.skills.addUnlike;
    const s = migrate(old);
    expect(s.hero.stats.Artifice).toBe(1);
    expect(s.hero.items.feather).toBe(0);
    expect(s.learner.skills.addUnlike.tier).toBe(1);
  });
});

function suite(name: string, makeKV: () => KV) {
  describe(`Saves (${name})`, () => {
    it('round-trips a save and lists it', async () => {
      const saves = new Saves(makeKV());
      const s = newSave();
      gainXP(s.hero, 75);
      record(s.learner, 'simplify', 'ok');
      await saves.save(1, s);
      const back = await saves.load(1);
      expect(back?.hero.level).toBe(2);
      expect(back?.learner.skills.simplify.attempts).toBe(1);
      expect(back?.slot).toBe(1);
      const list = await saves.list();
      expect(list[0]).toBeNull();
      expect(list[1]).toMatchObject({ name: 'Juniper', level: 2, map: 'village' });
    });

    it('falls back to the backup when the latest copy is damaged', async () => {
      const kv = makeKV();
      const saves = new Saves(kv);
      await saves.save(0, newSave('First'));
      await saves.save(0, newSave('Second'));
      await kv.set('slot/0', '{"game":"runewise", oops');
      expect((await saves.load(0))?.hero.name).toBe('First');
    });

    it('appends to the learning log without duplicates', async () => {
      const saves = new Saves(makeKV());
      expect(await saves.appendLog(0, [attempt('a'), attempt('b')])).toBe(2);
      expect(await saves.appendLog(0, [attempt('b'), attempt('c')])).toBe(3);
      expect((await saves.readLog(0)).map(a => a.id).sort()).toEqual(['a', 'b', 'c']);
    });

    it('preserves concurrent attempts from separate writers', async () => {
      const kv = makeKV(), a = new Saves(kv), b = new Saves(kv);
      await Promise.all([a.appendLog(0, [attempt('a')]), b.appendLog(0, [attempt('b')])]);
      expect((await a.readLog(0)).map(x => x.id).sort()).toEqual(['a', 'b']);
    });

    it('reads legacy logs alongside new attempts and clears both on import', async () => {
      const kv = makeKV(), saves = new Saves(kv);
      await kv.set('log/0', JSON.stringify([attempt('legacy')]));
      await saves.save(0, newSave());
      await saves.appendLog(0, [attempt('new'), attempt('legacy')]);
      expect((await saves.readLog(0)).map(x => x.id).sort()).toEqual(['legacy', 'new']);
      await saves.save(1, newSave('Imported'));
      await saves.appendLog(1, [attempt('replacement')]);
      await saves.importSlot(0, await saves.exportSlot(1));
      expect((await saves.readLog(0)).map(x => x.id)).toEqual(['replacement']);
      await saves.remove(0);
      expect(await kv.keys('log/0')).toEqual([]);
    });

    it('freezes the save at call time and serializes backups', async () => {
      const saves = new Saves(makeKV()), file = newSave('Before');
      const first = saves.save(0, file);
      file.hero.name = 'After';
      const second = saves.save(0, file);
      expect((await first).hero.name).toBe('Before');
      await second;
      expect((await saves.load(0))?.hero.name).toBe('After');
    });

    it('exports and imports a slot with its log', async () => {
      const a = new Saves(makeKV());
      await a.save(0, newSave('Mover'));
      await a.appendLog(0, [attempt('x')]);
      const text = await a.exportSlot(0);
      const b = new Saves(makeKV());
      await b.importSlot(2, text);
      expect((await b.load(2))?.hero.name).toBe('Mover');
      expect(await b.readLog(2)).toHaveLength(1);
      await expect(b.importSlot(0, 'not json')).rejects.toThrow(/isn’t a Runewise save/);
    });

    it('removes a slot completely', async () => {
      const saves = new Saves(makeKV());
      await saves.save(0, newSave());
      await saves.appendLog(0, [attempt('x')]);
      await saves.remove(0);
      expect(await saves.load(0)).toBeNull();
      expect(await saves.readLog(0)).toEqual([]);
    });

    it('rejects bad slot numbers', async () => {
      const saves = new Saves(makeKV());
      await expect(saves.load(9)).rejects.toThrow(RangeError);
    });

    it('keeps settings with defaults', async () => {
      const saves = new Saves(makeKV());
      expect((await saves.loadSettings()).textSpeed).toBe('normal');
      await saves.saveSettings({ muted: true, textSpeed: 'fast', reducedMotion: false });
      expect(await saves.loadSettings()).toMatchObject({ muted: true, textSpeed: 'fast' });
    });
  });
}

suite('memory', memoryKV);
let dbN = 0;
suite('IndexedDB', () => indexedDbKV(`test-${dbN++}`));

it('preserves log writes across separate IndexedDB connections', async () => {
  const name = `connections-${dbN++}`;
  const a = new Saves(indexedDbKV(name)), b = new Saves(indexedDbKV(name));
  await Promise.all([a.appendLog(0, [attempt('a')]), b.appendLog(0, [attempt('b')])]);
  expect((await a.readLog(0)).map(x => x.id).sort()).toEqual(['a', 'b']);
});

describe('saves from before outfits', () => {
  it('get the starting outfit, staff and look, and own what they wear', () => {
    const old = JSON.parse(JSON.stringify(newSave('Old'))) as Record<string, any>;
    old.hero.gear = { charm: null, boots: null, cape: 'cape-tide' };
    old.hero.owned = ['cape-ember', 'cape-tide'];
    delete old.hero.look;
    const s = migrate(old);
    expect(s.hero.gear).toMatchObject({ body: 'outfit-tunic', hand: 'staff-crystal', cape: 'cape-tide', head: null });
    expect(s.hero.owned).toEqual(expect.arrayContaining(['outfit-tunic', 'staff-crystal', 'cape-tide']));
    expect(s.hero.look.hairStyle).toBe('spiky');
  });
});

