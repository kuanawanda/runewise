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
  // ---- Grade 4 Number Road, chapters 2–4 (curriculum/grade4/SCOPE.md §3.3) ----
  placeValue: { id: 'placeValue', label: 'Place value to 1,000,000', stat: 'Logic', tiers: ['4-digit numbers', '5–6 digits with inner zeros', 'up to 1,000,000, word form, ×10 relationships'] },
  roundWhole: { id: 'roundWhole', label: 'Rounding and comparing whole numbers', stat: 'Logic', tiers: ['4-digit to 10, 100 or 1,000', '5–6 digits to any place', 'rounding that ripples (296,500 → 297,000)'] },
  addMulti: { id: 'addMulti', label: 'Adding multi-digit numbers', stat: 'Logic', tiers: ['4-digit, one regroup, carry boxes', '5–6 digits, several regroups', 'three addends or sums near 1,000,000'] },
  subMulti: { id: 'subMulti', label: 'Subtracting multi-digit numbers', stat: 'Logic', tiers: ['one regroup', 'several regroups', 'across zeros (40,003 − 1,567)'] },
  compareTimes: { id: 'compareTimes', label: 'Times as many (multiplicative comparison)', stat: 'Logic', tiers: ['find the product', 'find the missing factor', 'tell "times as many" from "more than"'] },
  scaleTen: { id: 'scaleTen', label: 'Multiplying by 10, 100, 1,000 and multiples of ten', stat: 'Logic', tiers: ['7 × 100', '40 × 7, 300 × 6', '30 × 40, 500 × 60'] },
  mult1Digit: { id: 'mult1Digit', label: 'Multiplying by a 1-digit number', stat: 'Logic', tiers: ['2-digit, area model drawn', '3-digit, partial products', '4-digit, compact'] },
  mult2x2: { id: 'mult2x2', label: 'Multiplying 2-digit by 2-digit', stat: 'Logic', tiers: ['grid given, fill four cells', 'split the factors yourself', 'partial products without the grid'] },
  divideFacts: { id: 'divideFacts', label: 'Dividing with remainders', stat: 'Logic', tiers: ['2-digit, exact', '2-digit with a remainder', '3-digit using multiples of 10'] },
  interpretRemainder: { id: 'interpretRemainder', label: 'What to do with a remainder', stat: 'Logic', tiers: ['two choices', 'three choices, including a fraction', 'multistep'] },
  divideMulti: { id: 'divideMulti', label: 'Dividing up to 4 digits (partial quotients)', stat: 'Logic', tiers: ['3-digit, chunk menu given', '4-digit, you pick the chunks', 'quotients with an inner zero'] },
  factorPairs: { id: 'factorPairs', label: 'Factors, multiples and primes', stat: 'Logic', tiers: ['factor pairs of n ≤ 36', 'factor pairs of n ≤ 100', 'is d a factor of n? prime or composite?'] },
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
