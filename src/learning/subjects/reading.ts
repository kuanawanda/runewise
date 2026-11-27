/**
 * Grade 7 reading comprehension. Passages are authored (later: drafted by an
 * LLM, reviewed by a person); questions carry an answer key AND a tag on every
 * wrong option, so code can grade instantly and name the misconception.
 *
 * Aligned to CCSS RL.7.1 (cite textual evidence), RL.7.2 (central idea),
 * L.7.4a (word meaning from context).
 */
export type ReadingMistake =
  | 'notEvidence' // the sentence doesn't support the claim
  | 'relatedNotEvidence' // on the right topic, but doesn't prove it
  | 'restatesQuestion' // quotes the line being asked about instead of evidence for it
  | 'tooFewSentences'
  | 'literalOnly' // picked what the words say on the surface, not what they mean
  | 'unsupported' // sounds plausible, isn't in the text
  | 'contradicted' // the text says the opposite
  | 'opposite' // word meaning reversed
  | 'nearMiss'
  | 'tooNarrow' // a detail, not the central idea
  | 'tooBroad' // true in general, not about this text
  | 'offFocus';

export interface Sentence { id: string; text: string }
export interface Passage { id: string; title: string; byline?: string; paragraphs: Sentence[][] }

export type ReadingSkill = 'citeEvidence' | 'inference' | 'wordContext' | 'centralIdea';

/** Pick sentences from the passage. */
export interface EvidenceItem {
  type: 'evidence';
  id: string;
  skill: 'citeEvidence';
  tier: 1 | 2 | 3;
  prompt: string;
  /** Any of these count; the player must pick `need` of them. */
  key: string[];
  need: number;
  /** Specific feedback for tempting wrong sentences. */
  traps?: Record<string, { mistake: ReadingMistake; msg: string }>;
  /** Paragraph index that holds the evidence (hint 1) and a short list to choose from (hint 2). */
  hintParagraph: number;
  hintShortlist: string[];
}

export interface ChoiceOption { text: string; correct?: boolean; mistake?: ReadingMistake; msg?: string }

/** Multiple choice, optionally followed by "Part B: which sentence supports your answer?" */
export interface ChoiceItem {
  type: 'choice';
  id: string;
  skill: Exclude<ReadingSkill, 'citeEvidence'>;
  tier: 1 | 2 | 3;
  prompt: string;
  options: ChoiceOption[];
  partB?: EvidenceItem;
  hints: [string, string];
}

export type ReadingItem = EvidenceItem | ChoiceItem;

export type Check = { ok: true; msg: string } | { ok: false; partial?: boolean; mistake: ReadingMistake; msg: string };

export function checkEvidence(item: EvidenceItem, picked: string[]): Check {
  const unique = [...new Set(picked)];
  const wrong = unique.filter(id => !item.key.includes(id));
  const right = unique.filter(id => item.key.includes(id));
  if (wrong.length) {
    const trap = item.traps?.[wrong[0]!];
    if (trap) return { ok: false, partial: right.length > 0, mistake: trap.mistake, msg: trap.msg };
    return { ok: false, partial: right.length > 0, mistake: 'notEvidence', msg: right.length ? 'One of those is solid evidence. The other doesn’t prove the point.' : 'That sentence doesn’t prove the point. Look for words that show it directly.' };
  }
  if (right.length < item.need)
    return { ok: false, partial: right.length > 0, mistake: 'tooFewSentences', msg: `Good evidence! You need ${item.need} sentences, though. Find one more.` };
  return { ok: true, msg: item.need > 1 ? 'Two pieces of evidence. That’s airtight.' : 'That sentence proves it.' };
}

export function checkChoice(item: ChoiceItem, index: number): Check {
  const o = item.options[index];
  if (!o) return { ok: false, mistake: 'offFocus', msg: 'Pick one of the answers.' };
  if (o.correct) return { ok: true, msg: o.msg ?? 'Yes.' };
  return { ok: false, mistake: o.mistake ?? 'unsupported', msg: o.msg ?? 'The text doesn’t support that.' };
}

/** Sanity checks for authored content; run in tests so a typo can't ship. */
export function validateReading(p: Passage, items: ReadingItem[]): string[] {
  const ids = new Set(p.paragraphs.flat().map(s => s.id));
  const errs: string[] = [];
  const ev = (e: EvidenceItem): void => {
    for (const k of [...e.key, ...e.hintShortlist, ...Object.keys(e.traps ?? {})]) if (!ids.has(k)) errs.push(`${e.id}: unknown sentence ${k}`);
    if (e.key.length < e.need) errs.push(`${e.id}: key has fewer sentences than needed`);
    if (!e.key.every(k => e.hintShortlist.includes(k)) && !e.key.some(k => e.hintShortlist.includes(k))) errs.push(`${e.id}: shortlist hides every answer`);
    if (e.hintParagraph < 0 || e.hintParagraph >= p.paragraphs.length) errs.push(`${e.id}: bad hint paragraph`);
  };
  for (const it of items) {
    if (it.type === 'evidence') ev(it);
    else {
      const correct = it.options.filter(o => o.correct).length;
      if (correct !== 1) errs.push(`${it.id}: needs exactly one correct option (has ${correct})`);
      if (it.options.some(o => !o.correct && !o.mistake)) errs.push(`${it.id}: every wrong option needs a mistake tag`);
      if (it.partB) ev(it.partB);
    }
  }
  return errs;
}
