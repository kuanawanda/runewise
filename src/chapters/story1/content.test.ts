import { describe, expect, it } from 'vitest';
import { STORY_LESSONS, TEXTS, checkStoryAnswer, questionOptions } from './content';
const originals = import.meta.glob('../../../curriculum/grade4/story-loom/sources/*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('Story Road source and encounter contract', () => {
  it('preserves the source wording, including each closing moral', () => {
    const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
    for (const text of TEXTS) {
      const original = Object.entries(originals).find(([path]) => path.endsWith(`/${text.id}.txt`))?.[1];
      expect(original).toBeDefined();
      expect(normalize(text.pages.flatMap(p => p.sentences).join(' ') + ' ' + text.moral)).toBe(normalize(original!));
    }
  });
  it('uses complete, attributed texts with coherent short reading pages', () => {
    for (const text of TEXTS) {
      expect(text.url).toMatch(/^https:\/\/read.gov\/aesop\/\d+\.html$/);
      expect(text.moral.length).toBeGreaterThan(10);
      for (const page of text.pages) {
        const words = page.sentences.join(' ').split(/\s+/).length;
        expect(words).toBeGreaterThan(10);
        expect(words).toBeLessThanOrEqual(70);
      }
    }
  });
  it('every keyed answer is available only after its source page, with specific feedback for every alternative', () => {
    const ids = new Set();
    for (const lesson of STORY_LESSONS) {
      const read = new Set<number>();
      for (const beat of [...lesson.beats, ...(lesson.combat ?? []).map(question => ({ type: 'question' as const, question }))]) {
        if (beat.type === 'read') read.add(beat.page);
        if (beat.type === 'battle' && beat.guided) lesson.text.pages.forEach((_, i) => read.add(i));
        if (beat.type !== 'question') continue;
        const q = beat.question, options = questionOptions(lesson.text, q);
        expect(ids.has(q.id)).toBe(false); ids.add(q.id);
        expect(read.has(q.page)).toBe(true);
        expect(q.key).toBeGreaterThanOrEqual(0); expect(q.key).toBeLessThan(options.length);
        expect(q.hints).toHaveLength(3);
        for (let i = 0; i < options.length; i++) {
          const result = checkStoryAnswer(q, i);
          expect(result.ok).toBe(i === q.key);
          if (i !== q.key) { expect(result.mistake).toBeTruthy(); expect(q.feedback[i]!.length).toBeGreaterThan(15); }
        }
      }
      expect(read.size).toBe(lesson.text.pages.length);
      if(lesson.id==='story-first-thread') expect(lesson.beats).toEqual([expect.objectContaining({type:'battle',guided:true})]);
      else {
        expect(lesson.beats.some(b => b.type === 'reflect')).toBe(true);
        expect(lesson.beats.some(b => b.type === 'save')).toBe(true);
      }
    }
    expect(ids.size).toBe(39);
  });
});

it('uses short, distinct source phrases for each two-part combat challenge',()=>{
  for(const lesson of STORY_LESSONS) for(const q of lesson.combat!.filter(q=>q.proof!==undefined)){
    expect(q.proofChoices?.length).toBeGreaterThanOrEqual(3);
    expect(q.proofPrompt).toBeTruthy();
    for(const phrase of q.proofChoices!) expect(phrase.split(/\s+/).length).toBeLessThanOrEqual(10);
    const source=lesson.text.pages[q.page]!.sentences[q.proof!]!;
    expect(source).toContain(q.proofChoices![q.proofKey!]!);
    expect(source).not.toBe(q.proofChoices![q.proofKey!]);
  }
});
