/**
 * Skills the game can teach and assess. Each skill feeds one hero stat and has
 * three difficulty tiers. Adding a subject later means adding entries here plus
 * generators and riddles for it; the learner model below doesn't change.
 */
export type StatId = 'Logic' | 'Eloquence' | 'Insight' | 'Lore' | 'Artifice' | 'Grit';

export const STATS: Record<StatId, string> = {
  Logic: 'math',
  Eloquence: 'reading and writing',
  Insight: 'science',
  Lore: 'history',
  Artifice: 'coding',
  Grit: 'effort after a miss',
};

export type Tier = 1 | 2 | 3;

export interface SkillDef {
  id: SkillId;
  label: string;
  stat: StatId;
  /** What each tier means, shown in the brain view and to parents. */
  tiers: readonly [string, string, string];
}

export const SKILLS = {
  simplify: {
    id: 'simplify',
    label: 'Simplifying fractions',
    stat: 'Logic',
    tiers: ['halves to eighths, ÷2', 'up to twelfths, ÷2 or ÷3', 'bigger numbers, ÷3 to ÷5'],
  },
  addLike: {
    id: 'addLike',
    label: 'Adding, same denominator',
    stat: 'Logic',
    tiers: ['fourths to sixths', 'sixths to tenths', 'up to twelfths'],
  },
  addUnlike: {
    id: 'addUnlike',
    label: 'Adding, different denominators',
    stat: 'Logic',
    tiers: ['one slice size fits the other', 're-slice both', 'find the common slice yourself'],
  },
  linearSolve: {
    id: 'linearSolve',
    label: 'Solving linear equations',
    stat: 'Logic',
    tiers: ['two-step, the game applies moves', 'x on both sides, you write each step', 'distribute first, you write each step'],
  },
  citeEvidence: {
    id: 'citeEvidence',
    label: 'Citing text evidence',
    stat: 'Eloquence',
    tiers: ['one sentence, stated directly', 'evidence for an inference', 'two pieces of evidence'],
  },
  inference: {
    id: 'inference',
    label: 'Making inferences',
    stat: 'Eloquence',
    tiers: ['feelings from actions', 'what a character means', 'two-part: answer + evidence'],
  },
  wordContext: {
    id: 'wordContext',
    label: 'Word meaning from context',
    stat: 'Eloquence',
    tiers: ['clue in the same sentence', 'clue nearby', 'figurative meaning'],
  },
  centralIdea: {
    id: 'centralIdea',
    label: 'Central idea',
    stat: 'Eloquence',
    tiers: ['pick the main idea', 'main idea vs. a detail', 'theme across the text'],
  },
  chronology: {
    id: 'chronology',
    label: 'Timelines (BCE / CE)',
    stat: 'Lore',
    tiers: ['3 events far apart', '4 events', '5 events, some close together'],
  },
  sources: {
    id: 'sources',
    label: 'Primary vs. secondary sources',
    stat: 'Lore',
    tiers: ['clear cases', 'mixed cases', 'tricky cases (ancient but secondhand)'],
  },
  geography: {
    id: 'geography',
    label: 'River civilizations on the map',
    stat: 'Lore',
    tiers: ['match rivers', 'rivers + artifacts', 'rivers + artifacts, fewer clues'],
  },
  causeEffect: {
    id: 'causeEffect',
    label: 'Cause and effect',
    stat: 'Lore',
    tiers: ['3-link chain', '4-link chain', '5-link chain'],
  },
} as const satisfies Record<string, Omit<SkillDef, 'id'> & { id: string }>;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
