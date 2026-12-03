/** Compatibility adapter: authored lesson content comes only from curriculum Markdown. */
import { readingLessonList } from '../../content/readingLessons';
import type { Question, StoryText } from '../../content/readingTypes';
export type { Beat, Question, StoryLesson, StoryText, TextPage } from '../../content/readingTypes';

export const STORY_LESSONS = readingLessonList();
export const TEXTS = STORY_LESSONS.map(l => l.text);

export function questionOptions(text: StoryText, q: Question): string[] {
  return q.evidence ? text.pages[q.page]!.sentences : q.options!;
}
export function checkStoryAnswer(q: Question, answer: number): { ok: boolean; msg: string; mistake?: string } {
  return answer === q.key ? { ok: true, msg: q.success } : { ok: false, msg: q.feedback[answer] || 'Choose a detail from the text.', mistake: q.tags[answer] || 'notEvidence' };
}
