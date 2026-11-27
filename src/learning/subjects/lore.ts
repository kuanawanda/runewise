/**
 * Grade 6 social studies (early river civilizations). Content is a curated fact
 * bank with sources; the question formats (put in order, sort, match, build a
 * cause-and-effect chain) are all checkable in code.
 */
export type LoreMistake =
  | 'bceDirection' // ordered BCE years as if bigger numbers were later
  | 'closeCall' // one neighbouring pair swapped
  | 'sequence'
  | 'reversedCause' // effect placed before its cause
  | 'oldMeansPrimary' // thought "ancient" = primary source
  | 'modernMeansSecondary'
  | 'wrongSort'
  | 'wrongRiver'
  | 'wrongArtifact';

export type LoreCheck = { ok: true; msg: string } | { ok: false; partial?: boolean; mistake: LoreMistake; msg: string; wrongIds?: string[] };

/** Year as a signed number: 3100 BCE → -3100. */
export interface TimedEvent { id: string; label: string; year: number; approx?: boolean; source?: string }

export const fmtYear = (y: number, approx = true): string => `${approx ? 'c. ' : ''}${Math.abs(y)} ${y < 0 ? 'BCE' : 'CE'}`;

export function checkTimeline(events: TimedEvent[], order: string[]): LoreCheck {
  const byId = new Map(events.map(e => [e.id, e]));
  const correct = [...events].sort((a, b) => a.year - b.year).map(e => e.id);
  if (order.join() === correct.join()) return { ok: true, msg: 'The timeline is whole again!' };
  const allBce = events.every(e => e.year < 0);
  if (allBce && order.join() === [...correct].reverse().join())
    return { ok: false, mistake: 'bceDirection', msg: 'Backwards! With BCE, bigger numbers are *longer ago*. 3000 BCE came before 1000 BCE.' };
  const wrongIds = order.filter((id, i) => id !== correct[i]);
  let swaps = 0;
  for (let i = 0; i < order.length - 1; i++) if (order[i] === correct[i + 1] && order[i + 1] === correct[i]) swaps++;
  if (swaps === 1 && wrongIds.length === 2) {
    const [a, b] = wrongIds.map(id => byId.get(id)!);
    return { ok: false, partial: true, mistake: 'closeCall', wrongIds, msg: `So close! Check ${a!.label} and ${b!.label}. Which number is bigger?` };
  }
  if (allBce) {
    const asc = order.map(id => byId.get(id)!.year);
    const mostlyBackwards = asc.filter((y, i) => i > 0 && y < asc[i - 1]!).length > asc.length / 2;
    if (mostlyBackwards) return { ok: false, mistake: 'bceDirection', wrongIds, msg: 'Most of these run backwards. Remember: with BCE, the biggest number is the oldest.' };
  }
  return { ok: false, mistake: 'sequence', wrongIds, msg: 'Some events are out of place. Compare the dates two at a time.' };
}

export interface SortCard { id: string; label: string; bin: string; mistake?: LoreMistake; why: string }

export function checkSort(cards: SortCard[], placed: Record<string, string>): LoreCheck {
  const wrong = cards.filter(c => placed[c.id] !== c.bin);
  if (!wrong.length) return { ok: true, msg: 'Every source is in the right place.' };
  const first = wrong.find(c => c.mistake) ?? wrong[0]!;
  return {
    ok: false, partial: wrong.length < cards.length / 2, mistake: first.mistake ?? 'wrongSort', wrongIds: wrong.map(c => c.id),
    msg: `${wrong.length === 1 ? 'One card is' : `${wrong.length} cards are`} in the wrong place. ${first.why}`,
  };
}

/** Ordered chain with no dates: each step causes the next. */
export function checkChain(correct: string[], order: string[]): LoreCheck & { firstWrong?: number } {
  if (order.join() === correct.join()) return { ok: true, msg: 'Each link causes the next. The chain holds!' };
  if (order.join() === [...correct].reverse().join()) return { ok: false, mistake: 'reversedCause', msg: 'That runs from effect back to cause. Start with what happened *first*, in nature.' };
  const firstWrong = order.findIndex((id, i) => id !== correct[i]);
  const prev = correct.indexOf(order[firstWrong]!) < firstWrong;
  return {
    ok: false, partial: firstWrong >= 2, mistake: prev ? 'reversedCause' : 'sequence', firstWrong, wrongIds: order.slice(firstWrong),
    msg: firstWrong === 0 ? 'Start with the thing that happens on its own, before people do anything.' : `The first ${firstWrong} link${firstWrong > 1 ? 's hold' : ' holds'}. What does the last good link make possible?`,
  };
}

export interface MatchRow { id: string; label: string; river: string; artifact: string }

export function checkMatch(rows: MatchRow[], rivers: Record<string, string>, artifacts: Record<string, string>): LoreCheck {
  const badRiver = rows.filter(r => rivers[r.id] !== r.river);
  const badArt = rows.filter(r => artifacts[r.id] !== r.artifact);
  if (!badRiver.length && !badArt.length) return { ok: true, msg: 'Every civilization is home on its river.' };
  if (badRiver.length)
    return { ok: false, partial: badRiver.length <= 1, mistake: 'wrongRiver', wrongIds: badRiver.map(r => r.id), msg: `${badRiver.map(r => r.label).join(' and ')} ${badRiver.length > 1 ? 'are' : 'is'} on the wrong river. Check the map clues.` };
  return { ok: false, partial: true, mistake: 'wrongArtifact', wrongIds: badArt.map(r => r.id), msg: `Rivers are right! Now check which artifact belongs to ${badArt.map(r => r.label).join(' and ')}.` };
}
