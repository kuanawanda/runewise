import { paidRest } from '../../game/ui/panels';
// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FOOTPRINT, MAPS, WALKABLE_PROPS, type MapDef } from '../../content/maps';
import { terrainOf } from '../../content/terrain';
import { G, flag, freshSave, hero, setFlag, world } from '../../game/state';
import { ask, say } from '../../game/talk';
import { playStoryLesson } from './reader';
import { STORY1 } from './index';
import { LESSON_SPOTS, STORY_MAPS, STORY_START } from './maps';
vi.mock('../../game/chapters', () => ({ registerChapter: vi.fn() }));
vi.mock('../../game/talk', () => ({ NAMES: {}, ask: vi.fn(), say: vi.fn(), endTalk: vi.fn() }));
vi.mock('../../game/ui/panels', () => ({ shop: vi.fn(), paidRest: vi.fn() }));
vi.mock('./reader', () => ({ playStoryLesson: vi.fn(), showStoryJournal: vi.fn() }));
vi.mock('../../game/audio', () => ({ sfx: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks(); G.save = freshSave('Robin', 0); G.demo = true; G.saves = null; G.hooks = {};
  Object.assign(world(), STORY_START); vi.mocked(playStoryLesson).mockResolvedValue(false);
});

function open(m: MapDef, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  const prop = m.props.find(p => { const [w, h] = FOOTPRINT[p.kind] ?? [1, 1]; return x >= p.x && x < p.x + w && y >= p.y && y < p.y + h; });
  if (prop && WALKABLE_PROPS.has(prop.kind)) return true;
  return !terrainOf(m.ground[y]![x]).solid && !prop && !m.npcs.some(n => n.x === x && n.y === y);
}
function reachable(m: MapDef): Set<string> {
  const found = new Set<string>(), queue = [[m.start.x, m.start.y]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    if (!open(m, x!, y!) || found.has(`${x},${y}`)) continue;
    found.add(`${x},${y}`);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) queue.push([x! + dx!, y! + dy!]);
  }
  return found;
}

describe('Story Road arrival and progression', () => {
  it('arrives safely with a quest and waits for the player to talk to Dot', async () => {
    await STORY1.opening!(); await STORY1.onEnter!('story-courtyard');
    expect(world().quests['story1-main']?.step).toBe(0);
    expect(MAPS['story-courtyard']!.foes).toHaveLength(0);
    expect(playStoryLesson).not.toHaveBeenCalled(); expect(ask).not.toHaveBeenCalled(); expect(say).not.toHaveBeenCalled();
    expect(STORY1.npcMark!('story-dot')).toBe(true);
  });
  it('lets the player decline, then start and resume the tutorial through Dot', async () => {
    vi.mocked(ask).mockResolvedValueOnce(1).mockResolvedValue(0);
    await STORY1.talk['story-dot']!(); expect(playStoryLesson).not.toHaveBeenCalled();
    await STORY1.talk['story-dot']!(); expect(flag('story:met-dot')).toBe(true);
    expect(playStoryLesson).toHaveBeenCalledTimes(1);
    await STORY1.talk['story-dot']!(); expect(ask).toHaveBeenLastCalledWith('story-dot', expect.any(String), ['Continue the tutorial', 'Explore the courtyard']);
    expect(playStoryLesson).toHaveBeenCalledTimes(2);
  });
  it('keeps the tutorial at Dot and opens each eastbound route only after its story encounter', async () => {
    await STORY1.interact('story-loom-0', 14, 8); expect(playStoryLesson).not.toHaveBeenCalled();
    expect(await STORY1.canLeave!('story-grove')).toBe(false);
    vi.mocked(ask).mockResolvedValue(0); vi.mocked(playStoryLesson).mockResolvedValue(true);
    await STORY1.opening!(); hero().hp=7; await STORY1.talk['story-dot']!();
    expect(hero().hp).toBe(7);
    expect(flag('lesson:story-first-thread')).toBe(true); expect(STORY1.npcMark!('story-dot')).toBe(false);
    expect(world().quests['story1-main']?.step).toBe(1);
    expect(await STORY1.canLeave!('story-grove')).toBe(true);
    world().map = 'story-grove'; expect(await STORY1.canLeave!('story-heart')).toBe(false);
    setFlag('lesson:story-small-ally'); expect(await STORY1.canLeave!('story-heart')).toBe(true);
    expect(await STORY1.canLeave!('story-courtyard')).toBe(true);
  });
  it('keeps later map arrivals nonblocking, with no automatic character speeches', async () => {
    hero().hp=5;await STORY1.onEnter!('story-grove'); await STORY1.onEnter!('story-heart');expect(hero().hp).toBe(5);
    expect(say).not.toHaveBeenCalled(); expect(playStoryLesson).not.toHaveBeenCalled();
  });
  it('repairs a tutorial save left on the old recap once, clearing Dot and updating the quest', async () => {
    await STORY1.opening!();
    world().counters['story:combat:v2:story-first-thread:damage'] = 30;
    const glimmer = hero().glimmer; G.hooks.refreshWorld = vi.fn();
    await STORY1.onEnter!('story-courtyard');
    expect(STORY1.npcMark!('story-dot')).toBe(false);
    expect(world().quests['story1-main']?.step).toBe(1);
    expect(await STORY1.canLeave!('story-grove')).toBe(true);
    expect(G.hooks.refreshWorld).toHaveBeenCalled();
    await STORY1.onEnter!('story-courtyard');
    expect(hero().glimmer).toBe(glimmer + 10);
    expect(playStoryLesson).not.toHaveBeenCalled();
  });
  it('offers paid rest without healing on arrival and awards the picnic chest only once', async () => {
    hero().hp = 1; await STORY1.interact('story-rest', 2, 13); expect(hero().hp).toBe(1);expect(paidRest).toHaveBeenCalledOnce();
    const buns = hero().items.bun, glimmer = hero().glimmer;
    await STORY1.interact('story-grove-chest', 13, 15); await STORY1.interact('story-grove-chest', 13, 15);
    expect(hero().items.bun).toBe(buns + 1); expect(hero().glimmer).toBe(glimmer + 5);
  });
});

for (const id of STORY_MAPS) it(`${id}: all exits, encounter starts and interactive landmarks are reachable`, () => {
  const m = MAPS[id]!, reached = reachable(m);
  for (const e of m.exits) {
    expect(reached.has(`${e.x},${e.y}`), `${id} exit ${e.to}`).toBe(true);
    expect(open(MAPS[e.to]!, e.tx, e.ty), `${e.to} arrival`).toBe(true);
  }
  for (const f of m.foes) expect(reached.has(`${f.x},${f.y}`), f.id).toBe(true);
  for (const p of [...m.props.filter(p => p.id), ...m.npcs]) {
    const [w, h] = 'kind' in p ? FOOTPRINT[p.kind] ?? [1, 1] : [1, 1];
    const perimeter = Array.from({ length: w }, (_, dx) => [[p.x + dx, p.y - 1], [p.x + dx, p.y + h]])
      .concat(Array.from({ length: h }, (_, dy) => [[p.x - 1, p.y + dy], [p.x + w, p.y + dy]])).flat();
    expect(perimeter.some(([x, y]) => reached.has(`${x},${y}`)), p.id).toBe(true);
  }
  for (const spot of Object.values(LESSON_SPOTS).filter(s => s.map === id)) expect(reached.has(`${spot.x},${spot.y}`)).toBe(true);
});

it('puts twelve ordinary monsters outside town and keeps landings away from their roaming range', () => {
  expect(STORY_MAPS.flatMap(id => MAPS[id]!.foes)).toHaveLength(12);
  for (const id of STORY_MAPS) for (const e of MAPS[id]!.exits) {
    for (const f of MAPS[e.to]!.foes) expect(Math.abs(f.x - e.tx) + Math.abs(f.y - e.ty)).toBeGreaterThan(5);
  }
});
