import { describe, expect, it } from 'vitest';
import { loadReadingLessons, parseReadingLesson, readingLessonList } from './readingLessons';
const raw = import.meta.glob('../../curriculum/grade4/story-loom/0*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const first = Object.entries(raw).find(([path]) => path.includes('01-first-thread'))![1];

describe('reading Markdown authoring', () => {
  it('loads ordered lessons with the same review metadata as math and explicit resume semantics', () => {
    const lessons = readingLessonList();
    expect(lessons.map(l => [l.id, l.order])).toEqual([['story-first-thread', 1], ['story-small-ally', 2], ['story-cloak-gate', 3]]);
    for (const l of lessons) {
      expect(l.notes).toContain('**Goal.**'); expect(l.notes).toContain('**Watch for.**'); expect(l.notes).toContain('**In the game.**');
      expect(l.place).toBeTruthy(); expect(l.gate).toBeTruthy(); expect(l.standard).toBeTruthy();
      expect(l.variants.map(v => v.key)).toEqual(['A']); expect(l.recovery).toBe('resume');
      expect(l.beats).toBe(l.variants[0]!.beats);
    }
  });
  it('uses edits to Markdown dialogue, prompts and hints as the playable content', () => {
    const edited = first.replace('The pitcher has a “narrow neck”. What is narrow?', 'Find the obstacle in the story.')
      .replace('Look at what stops the beak reaching the water.', 'Look closely at the pitcher.')
      .replace('## Battle guide', '- **Echo:** Your spells restored the story.\n\n## Battle guide');
    const { lesson, errors } = parseReadingLesson(edited);
    expect(errors).toEqual([]);
    expect(lesson.combat?.find(q => q.id === 'imp-narrow')).toMatchObject({ prompt: 'Find the obstacle in the story.', hints: ['Look closely at the pitcher.', expect.any(String), expect.any(String)] });
    expect(lesson.beats.find(b => b.type === 'say')).toMatchObject({ text: expect.stringContaining('Your spells restored the story.') });
  });
  it.each([
    ['nonexistent page', (s: string) => s.replace('imp-narrow page 2', 'imp-narrow page 99'), /page 99 does not exist/],
    ['invalid answer', (s: string) => s.replace('**Answer:** 1', '**Answer:** 99'), /Answer is outside/],
    ['missing hint', (s: string) => s.replace(/  - \*\*Hint 2:\*\*[^\n]*\n/, ''), /needs Hint 2/],
    ['unknown speaker', (s: string) => s.replace('- **Guided battle:**', '- **Echho:**'), /unknown reading script label/],
    ['unknown field', (s: string) => s.replace('**Answer:**', '**Anser:**'), /unexpected detail "Anser"/],
    ['duplicate field', (s: string) => s.replace('  - **Answer:** 1', '  - **Answer:** 1\n  - **Answer:** 2'), /duplicate detail/],
    ['unread question', (s: string) => s.replace('**Guided battle:**', '**Battle:**'), /read every source page before battle/],
    ['wrong recovery', (s: string) => s.replace('recovery: resume', 'recovery: rewind'), /require recovery: resume/],
    ['unsupported variant', (s: string) => s.replace('## Variant A', '## Variant B'), /exactly one Variant A/],
    ['unsafe source URL', (s: string) => s.replace('https://read.gov/aesop/012.html', 'javascript:alert(1)'), /HTTPS URL/],
  ])('reports %s with a useful error', (_name, edit, message) => {
    expect(parseReadingLesson(edit(first), 'lesson.md').errors.join('\n')).toMatch(message);
  });
  it('fails the content loader on invalid or duplicate lessons instead of silently skipping them', () => {
    expect(() => loadReadingLessons({ 'broken.md': first.replace('**Answer:** 1', '**Answer:** 99') })).toThrow(/broken.md: line/);
    expect(() => loadReadingLessons({ 'a.md': first, 'b.md': first })).toThrow(/duplicate id/);
  });
  it('parses the conditional Nib reply from Markdown, using the saved zero-based choice', () => {
    const l = readingLessonList()[1]!;
    expect(l.beats.find(b => b.type === 'say' && b.when)).toMatchObject({ when: { flag: 'story:nib-role', value: 1, text: expect.stringContaining('From your shoulder') } });
  });
});

it.each([
  ['missing move', (s: string) => s.replace('  - **Move:** spark\n', ''), /combat cards need Move/],
  ['invalid proof', (s: string) => s.replace('**Proof:** 3', '**Proof:** 99'), /Proof sentence does not exist/],
  ['missing thread proof', (s: string) => s.replace('  - **Proof:** 3\n', ''), /Thread Link needs Proof/],
  ['invalid verdict', (s: string) => s.replace('**Option 1:** Yes', '**Option 1:** Definitely true'), /parry needs Yes/],
])('validates combat authoring: %s', (_label, edit, message) => {
  expect(parseReadingLesson(edit(first)).errors.join('\n')).toMatch(message);
});

it.each([
 ['invented phrase', (s:string)=>s.replace('**Clue 1:** a little water','**Clue 1:** a bucket of juice'), /each clue must occur exactly once/],
 ['wrong source sentence', (s:string)=>s.replace('**Clue answer:** 3','**Clue answer:** 1'), /correct clue must belong/],
 ['missing phrase goal', (s:string)=>s.replace(/  - \*\*Clue prompt:\*\*[^\n]*\n/,''), /needs Clue prompt/],
])('rejects unusable proof choices: %s',(_label,edit,message)=>{
 expect(parseReadingLesson(edit(first)).errors.join('\n')).toMatch(message);
});

it('rejects staged battles that can skip the ending or lack a spell on a page',()=>{
 const second=Object.entries(raw).find(([path])=>path.includes('02-small-ally'))![1];
 expect(parseReadingLesson(second.replace('battleHP: 30','battleHP: 24')).errors.join(' ')).toContain('before victory');
 expect(parseReadingLesson(second.replace('**Move:** thread','**Move:** spark')).errors.join(' ')).toContain('page 1 needs thread');
});
