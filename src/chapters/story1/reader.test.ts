// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { G, freshSave, logCache, world } from '../../game/state';
import { migrate } from '../../save/migrations';
import { STORY_LESSONS, type StoryLesson } from './content';
import { playStoryLesson, progressKey } from './reader';

vi.mock('../../game/audio', () => ({ sfx: vi.fn() }));
const source = STORY_LESSONS[0]!;
const base: StoryLesson = { ...source, combat: undefined, beats: [
  { type: 'say', who: 'Dot', text: 'Welcome.' }, { type: 'say', who: 'Nib', text: 'Hello.' },
  ...[0, 1, 2].map((key, i) => ({ type: 'question' as const, question: { id: `legacy-${i}`, skill: 'inference' as const, page: i ? 2 : 1, key, prompt: 'Explain why the Crow cannot reach the water.', options: ['First', 'Second', 'Third'], feedback: ['Look at the pitcher.', 'Find its shape.', 'Try the text.'], tags: ['unsupported', 'unsupported', 'unsupported'], hints: ['Read.', 'Look.', 'Answer.'] as [string, string, string], success: 'A direct hit!' } })),
] };
const questionBeat = base.beats.find(b => b.type === 'question')!;
const tiny: StoryLesson = { ...base, beats: [questionBeat] };
const click = (sel: string): void => { const b = document.querySelector<HTMLButtonElement>(sel); expect(b, sel).not.toBeNull(); b!.click(); };
beforeEach(() => { G.save = freshSave('Robin', 0); G.demo = true; G.muted = true; G.saves = null; G.mode = 'script'; logCache.length = 0; world().counters['story:read:crow'] = 2; });
afterEach(() => { document.body.replaceChildren(); });

describe('reading recovery and persistence', () => {
  it('shows persistent enemy HP, deals ten per solved question, and reaches victory without duplicate damage', async () => {
    const battle: StoryLesson = { ...base, beats: base.beats.filter(b => b.type === 'question') };
    const hp = () => Number(document.querySelector('[aria-label="Enemy HP"]')?.getAttribute('aria-valuenow'));
    let p = playStoryLesson(battle);
    expect(hp()).toBe(30);
    expect(document.querySelector('.sr-goal')?.textContent).toContain('why the Crow cannot reach');
    click('[data-stance="1"]'); click('[data-answer="1"]'); click('#sr-cast');
    expect(hp()).toBe(30);
    expect(document.querySelector('.sr-arena')?.getAttribute('data-impact')).toBe('block');
    click('[data-answer="0"]'); click('#sr-cast'); expect(hp()).toBe(20);
    click('#sr-close'); await p;
    G.save = migrate(JSON.parse(JSON.stringify(G.save)));
    p = playStoryLesson(battle);
    expect(hp()).toBe(20); expect(document.querySelector('#sr-cast')).toBeNull();
    click('#sr-next'); click('[data-stance="0"]'); click('[data-answer="1"]'); click('#sr-cast');
    expect(hp()).toBe(10);
    click('#sr-next'); click('[data-stance="0"]'); click('[data-answer="2"]'); click('#sr-cast');
    expect(hp()).toBe(0); expect(document.querySelector('.sr-battle-status')?.textContent).toContain('Victory!');
    click('#sr-next'); await p;
  });
  it('opens on the first beat with dialog focus, leaving the opening key no button to activate', async () => {
    const p = playStoryLesson(base);
    const root = document.querySelector<HTMLElement>('.story-reader')!;
    expect(root.dataset.beat).toBe('0');
    expect(document.activeElement).toBe(root);
    click('#sr-next');
    expect(root.dataset.beat).toBe('1');
    click('#sr-close'); await p;
  });
  it('logs supported completion after a wrong answer and free hint, without replaying the source', async () => {
    const p = playStoryLesson(tiny);
    click('[data-stance="0"]'); click('[data-answer="1"]'); click('#sr-cast'); click('#sr-hint');
    click('[data-answer="0"]'); click('#sr-cast');
    expect(logCache).toHaveLength(1);
    expect(logCache[0]).toMatchObject({ independent: false, solved: true, wrongCount: 1, hintsUsed: 1, outcome: 'hint' });
    expect(logCache[0]!.responses).toHaveLength(2);
    click('#sr-next'); expect(await p).toBe(true);
    expect(world().counters[progressKey(tiny.id)]).toBe(1);
  });
  it('preserves help across save normalization and prevents duplicate XP after reopening a solved question', async () => {
    let p = playStoryLesson(tiny);
    click('[data-stance="0"]'); click('#sr-hint'); click('#sr-close'); await p;
    G.save = migrate(JSON.parse(JSON.stringify(G.save)));
    p = playStoryLesson(tiny);
    expect(document.querySelector('.sr-hint')).not.toBeNull();
    click('[data-answer="0"]'); click('#sr-cast');
    expect(logCache.at(-1)?.independent).toBe(false);
    const xp = G.save.hero.xp, count = logCache.length;
    click('#sr-close'); await p;
    G.save = migrate(JSON.parse(JSON.stringify(G.save)));
    p = playStoryLesson(tiny);
    expect(document.querySelector('#sr-cast')).toBeNull();
    click('#sr-next'); await p;
    expect(G.save.hero.xp).toBe(xp); expect(logCache).toHaveLength(count);
  });
  it('blocks a counterattack with guard and rescues the hero without resetting progress', async () => {
    const p = playStoryLesson(tiny); G.save.hero.hp = 1;
    click('[data-stance="1"]'); click('[data-answer="1"]'); click('#sr-cast');
    expect(G.save.hero.hp).toBe(1);
    click('#sr-cast');
    expect(G.save.hero.hp).toBeGreaterThan(0);
    expect(world().counters['story:rescues']).toBe(1);
    expect(document.querySelector('.sr-feedback')?.textContent).toContain('pages and progress are safe');
    expect(world().counters['story:read:crow']).toBe(2);
    click('#sr-close'); await p;
  });
  it('saves original journal text, filters malformed notes and keeps it safely rendered as text', async () => {
    const L: StoryLesson = { ...base, beats: [{ type: 'reflect', prompt: 'Your idea?', starters: [] }] };
    const p = playStoryLesson(L);
    const field = document.querySelector<HTMLTextAreaElement>('#sr-note')!;
    field.value = '<script>not executable</script> The water rose.'; field.dispatchEvent(new Event('input'));
    click('#sr-close'); await p;
    const raw = JSON.parse(JSON.stringify(G.save)); raw.world.notes.invalid = 42;
    G.save = migrate(raw);
    expect(world().notes?.invalid).toBeUndefined();
    const again = playStoryLesson(L);
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector<HTMLTextAreaElement>('#sr-note')!.value).toBe(field.value);
    click('#sr-close'); await again;
  });
  it('a failed saving throw continues and cannot be rerolled by reopening', async () => {
    const L: StoryLesson = { ...base, beats: [{ type: 'save', title: 'Catch!', text: 'An ally helps if you miss.' }] };
    const old = G.rng; G.rng = { ...old, int: () => 1 };
    const p = playStoryLesson(L); click('#sr-roll');
    expect(document.querySelector('.sr-feedback')?.textContent).toContain('It slips');
    click('#sr-close'); await p;
    const again = playStoryLesson(L);
    expect(document.querySelector('#sr-roll')).toBeNull(); click('#sr-next'); expect(await again).toBe(true);
    G.rng = old;
  });
});

it('opens the revised first lesson directly in the guided duel with one action and no introductory dialog clicks', async () => {
  const p = playStoryLesson(STORY_LESSONS[0]!);
  expect(document.querySelector('.sr-duel')).not.toBeNull();
  expect(document.querySelector('#sr-next')).toBeNull();
  expect(document.querySelector('.duel-coach')?.textContent).toContain('ECHO');
  expect(document.querySelector('.sr-duel')?.textContent).not.toContain('Nib');
  expect(document.querySelector('.duel-reading')).toBeNull();
  expect(document.querySelector('[aria-label="Your character"]')).not.toBeNull();
  expect(document.querySelector<HTMLButtonElement>('[data-move="spark"]')?.disabled).toBe(false);
  click('#duel-pause'); expect(await p).toBe(false);
  expect(document.querySelector('.story-reader')).toBeNull();
});

it.each(STORY_LESSONS.slice(1))('$title resumes its post-battle choice, save and reflection without replaying combat',async lesson=>{
 world().flags[`story:combat:v2:${lesson.id}:won`]=true;
 let p=playStoryLesson(lesson);
 await vi.waitFor(()=>expect(document.querySelector('[data-choice="1"]')).not.toBeNull());
 expect(document.querySelector('.sr-after-duel .sr-restored-stage')).not.toBeNull();
 expect(document.querySelector('.sr-book')).toBeNull();
 click('[data-choice="1"]');const choice=lesson.beats.find(b=>b.type==='choice')!;
 expect(world().counters[choice.flag]).toBe(1);click('#sr-close');await p;
 G.save=migrate(JSON.parse(JSON.stringify(G.save)));p=playStoryLesson(lesson);
 expect(document.querySelector('[data-choice]')).toBeNull();click('#sr-next');
 click('#sr-roll');const rolled=world().counters[`story:save:${lesson.id}`];
 click('#sr-close');await p;p=playStoryLesson(lesson);
 expect(document.querySelector('#sr-roll')).toBeNull();expect(world().counters[`story:save:${lesson.id}`]).toBe(rolled);
 let steps=0;while(document.querySelector('#sr-next') && steps++<8)click('#sr-next');
 expect(await p).toBe(true);expect(document.querySelector('.story-reader')).toBeNull();
});

it('takes the tutorial from the final spell directly back to exploration, with no more clicks', async () => {
 vi.useFakeTimers();G.mode='explore';
 world().counters[`story:combat:v2:${source.id}:damage`]=24;
 const p=playStoryLesson(source);
 click('[data-move="spark"]');click('#duel-ready');click('[data-duel-answer="1"]');click('#duel-cast');
 expect(document.querySelector('#duel-next, #duel-finish, #sr-next, #sr-note, #sr-roll')).toBeNull();
 await vi.advanceTimersByTimeAsync(2200);
 expect(await p).toBe(true);expect(G.mode).toBe('explore');
 expect(document.querySelector('.story-reader')).toBeNull();
 expect(world().counters[progressKey(source.id)]).toBe(1);
 vi.useRealTimers();
});
it('skips removed tutorial steps when loading old progress', async () => {
 world().counters[progressKey(source.id)]=3;
 expect(await playStoryLesson(source)).toBe(true);
 expect(document.querySelector('.story-reader')).toBeNull();
});
