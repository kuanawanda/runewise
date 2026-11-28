/** Bridges the character sheet format (save/heroCard.ts) and the running game. */
import { MAPS, START_MAP } from '../content/maps';
import { cardToCode, codeToCard, makeCard, saveFromCard, type HeroCard } from '../save/heroCard';
import type { SaveFile } from '../save/schema';
import { chapterById, doneChapterIds } from './chapters';
import { QUESTS } from './quests';
import { G } from './state';

export const BUILD = 'Runewise web build 2026-11';

/** The current hero as a character sheet. */
export const currentCard = (): HeroCard => makeCard(G.save, doneChapterIds(), BUILD);
export const heroCode = (): string => cardToCode(currentCard());

/**
 * A new save from a hero code or a character sheet file. Finished chapters
 * come back finished (their world flags and main quest); the hero starts in
 * the home town. `isNew` is true when chapter 1 isn't finished, so the
 * opening plays.
 */
export function saveFromCode(code: string, slot: number): { save: SaveFile; isNew: boolean; card: HeroCard } {
  const card = codeToCard(code);
  const start = MAPS[START_MAP]!.start;
  const save = saveFromCard(card, slot, id => ({ [`${id}:complete`]: true, ...(chapterById(id)?.doneFlags ?? {}) }), { map: START_MAP, x: start.x, y: start.y, dir: start.dir });
  for (const id of card.progress.chapters) {
    const q = chapterById(id)?.mainQuest;
    if (q && QUESTS[q]) save.world.quests[q] = { status: 'done', step: QUESTS[q]!.steps.length - 1 };
  }
  return { save, isNew: !card.progress.chapters.includes('ch1'), card };
}
