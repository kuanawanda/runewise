import { describe, expect, it } from 'vitest';
import { F, numeratorOver } from '../learning/fraction';
import { LESSONS, buildRiddle, lessonList, parseLesson, parseSpec } from './lessons';

// Chapters register their riddle formats, practice generators and lesson speakers in skills.ts.
import.meta.glob('../chapters/*/skills.ts', { eager: true });

describe('curriculum lessons', () => {
  it('finds the Chapter 1 lessons in order', () => {
    expect(lessonList().filter(l => l.chapter === 1).map(l => l.id)).toEqual(['true-names', 'rune-combo', 'twin-strike', 'one-whole']);
  });

  for (const lesson of lessonList()) {
    describe(lesson.file, () => {
      it('parses without errors', () => expect(lesson.errors).toEqual([]));
      it('has at least three variants with dialog and riddles', () => {
        expect(lesson.variants.length).toBeGreaterThanOrEqual(3);
        for (const v of lesson.variants) {
          expect(v.steps.filter(s => s.type === 'say').length).toBeGreaterThan(2);
          expect(v.steps.filter(s => s.type === 'riddle').length).toBeGreaterThanOrEqual(2);
        }
      });
      it('builds every fixed riddle and its answer passes its own check', () => {
        for (const v of lesson.variants) for (const s of v.steps) {
          if (s.type !== 'riddle') continue;
          const q = buildRiddle(s.spec, lesson.title, s.prompt);
          const D = q.answer.d;
          const vals = q.solution ?? (q.blanks.length === 3 ? [F(numeratorOver(q.parts[0]!, D), D), F(numeratorOver(q.parts[1]!, D), D), q.answer] : [q.answer]);
          expect(q.check(vals).ok).toBe(true);
          expect(q.prompt).toBe(s.prompt);
        }
      });
      it('keeps sums within one whole (grade 4)', () => {
        for (const v of lesson.variants) for (const s of v.steps) {
          if (s.type === 'riddle' && s.spec.kind === 'add') { const { a, b } = s.spec.data as { a: { n: number; d: number }; b: { n: number; d: number } }; expect(a.n / a.d + b.n / b.d).toBeLessThanOrEqual(1); }
        }
      });
    });
  }

  it('reports format mistakes in plain words', () => {
    const l = parseLesson('---\nid: x\ntitle: X\nchapter: 1\norder: 1\nskill: simplify\n---\n# X\n## Variant A\n- **Wrenn:** hi\n- **Riddle (simplify 3/4):** p\n');
    expect(l.errors.join(' | ')).toMatch(/unknown speaker "Wrenn"/);
    expect(l.errors.join(' | ')).toMatch(/already in simplest form/);
    expect(l.errors.join(' | ')).toMatch(/at least two variants/);
  });

  it('parses riddle specs', () => {
    expect(parseSpec('simplify 6/8')).toMatchObject({ kind: 'simplify', data: { given: F(6, 8) } });
    expect(parseSpec('add 1/3 + 1/6')).toMatchObject({ kind: 'add', data: { D: 6, open: false } });
    expect(parseSpec('add 1/3 + 1/4 over 24 open')).toMatchObject({ data: { D: 24, open: true } });
    expect(typeof parseSpec('add 1/3 + 1/4 over 10')).toBe('string');
    expect(LESSONS['true-names']!.teaches).toBe('True Sight');
  });
});
