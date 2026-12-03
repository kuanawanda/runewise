// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { readingLessonList } from '../content/readingLessons';
import { handleReadingReviewClick, readingLessonCard } from './readingReview';
const lessons = readingLessonList();
afterEach(() => document.body.replaceChildren());
it('renders the actual Markdown lessons with original passages and downloadable source', () => {
  document.body.innerHTML = lessons.map(readingLessonCard).join('');
  expect(document.querySelectorAll('.reading-riddle')).toHaveLength(39);
  expect(document.body.textContent).toContain(lessons[0]!.text.pages[0]!.sentences[0]);
  const link = document.querySelector<HTMLAnchorElement>('a[download]')!;
  expect(decodeURIComponent(link.href.split(',').slice(1).join(','))).toContain('**Riddle (wordContext imp-narrow page 2):**');
});
it('lets a reviewer try wrong and correct evidence without affecting the game', () => {
  document.body.innerHTML = readingLessonCard(lessons[0]!);
  const box = document.querySelector('[data-question="imp-narrow"]')!;
  const wrong = box.querySelector<HTMLElement>('[data-reading-option="1"]')!;
  expect(handleReadingReviewClick(wrong, lessons)).toBe(true);
  expect(box.querySelector('.fb')?.textContent).toContain('opening');
  handleReadingReviewClick(box.querySelector<HTMLElement>('[data-reading-option="0"]')!, lessons);
  expect(box.querySelector('.fb')?.classList.contains('ok')).toBe(true);
  expect(handleReadingReviewClick(document.body, lessons)).toBe(false);
});
