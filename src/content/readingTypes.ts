import type { SkillId } from '../learning/skills';

export interface TextPage { sentences: string[] }
export interface StoryText {
  id: string; title: string; url: string; pages: TextPage[]; moral: string;
  glossary: Record<string, string>;
}
export interface Question {
  id: string; skill: Extract<SkillId, 'citeEvidence' | 'inference' | 'wordContext'>;
  prompt: string; page: number;
  /** Evidence answers are sentence indexes on page; choice answers are option indexes. */
  evidence?: boolean;
  options?: string[];
  key: number;
  feedback: string[];
  tags: string[];
  hints: [string, string, string];
  success: string;
  /** Every clue consulted for this item counts as support, including its target glossary term. */
  targetWord?: string;
  move?: 'spark' | 'thread' | 'parry';
  /** A second, sentence-based step for Thread Link and supported/contradicted claims. */
  proof?: number;
  /** Exact source phrases, with an independent choice key; source sentence remains in proof. */
  proofChoices?: string[];
  proofKey?: number;
  proofPrompt?: string;
}
export type Beat =
  | { type: 'say'; who: string; text: string; page?: number; when?: { flag: string; value: number; text: string } }
  | { type: 'read'; page: number; purpose: string }
  | { type: 'model'; page: number; sentence: number; text: string }
  | { type: 'question'; question: Question }
  | { type: 'battle'; text: string; guided?: boolean }
  | { type: 'choice'; prompt: string; options: [string, string]; replies: [string, string]; flag: string }
  | { type: 'save'; title: string; text: string }
  | { type: 'reflect'; prompt: string; starters: string[] };
export interface StoryLesson {
  /** Short repeatable map encounter; story lessons instead require correction before continuing. */
  practice?: boolean;
  art?: string;
  id: string; title: string; subtitle: string; text: StoryText; foe: string;
  reward: string; encounter?: { hp: number; flow: 'pages'; attackLabel: string; theme: 'grove' | 'sunwind' }; beats: Beat[]; combat?: Question[]; guide?: Record<string, string>;
}


/** Shared authoring metadata plus the reading-specific script. */
export interface ReadingLesson extends StoryLesson {
  format: 'reading'; road: 'reading'; chapter: number; order: number;
  skill: Question['skill']; standard: string; teaches: string; place: string; gate: string;
  checkpoint: boolean; recovery: 'resume'; heading: string; notes: string;
  edition: string; rights: string; file: string;
  variants: { key: string; name: string; beats: Beat[] }[];
}
