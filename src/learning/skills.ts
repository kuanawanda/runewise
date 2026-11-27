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
} as const satisfies Record<string, Omit<SkillDef, 'id'> & { id: string }>;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
