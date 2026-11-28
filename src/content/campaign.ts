/**
 * A grade-long main quest. One campaign per grade; the hero (stats, level, gear)
 * carries over from grade to grade. Each chapter is a region of the world built
 * around a curriculum unit, with a main quest, side quests, bounties and a
 * chapter trial (the mastery check that raises a stat).
 *
 * Standards are a first draft (Common Core math and ELA, NGSS science); social
 * studies varies by state. Sue and a teacher should review before building.
 */
import type { StatId } from '../learning/skills';

/**
 * A grade is one realm. Each school subject is a road leading out of the home
 * town; its chapters sit along it in curriculum order, and roads unlock
 * independently so each subject can follow the class's own pacing. Every road
 * ends at the realm's finale dungeon, whose doors need stats from all of them.
 */
export type RoadId = 'math' | 'reading' | 'science' | 'history';
export interface Road { id: RoadId; name: string; subject: string; stat: StatId; color: string }
export const ROADS: Road[] = [
  { id: 'reading', name: 'The Story Road', subject: 'Reading and writing', stat: 'Eloquence', color: '#ff8fb1' },
  { id: 'history', name: 'The Old Road', subject: 'Social studies', stat: 'Lore', color: '#b48cf0' },
  { id: 'science', name: 'The Wonder Road', subject: 'Science', stat: 'Insight', color: '#57d9c9' },
  { id: 'math', name: 'The Number Road', subject: 'Math', stat: 'Logic', color: '#f5c451' },
];

export interface Chapter {
  n: number;
  road: RoadId | 'finale';
  region: string;
  title: string;
  stats: StatId[];
  focus: string;
  standards: string;
  weeks: number;
  status: 'playable' | 'planned';
}

export interface Campaign {
  grade: number;
  title: string;
  premise: string;
  hub: string;
  chapters: Chapter[];
  /** The finale dungeon: each door needs one stat at this level (draft numbers). */
  finale: { name: string; requires: Partial<Record<StatId, number>> };
}

export const GRADE4: Campaign = {
  grade: 4,
  title: 'The Shattered Lumen',
  premise: 'The Lumen Crystals that light the realm have cracked. Each chapter restores one, and the year ends at the Shattered Spire where the cracks began.',
  hub: 'Emberfall',
  finale: { name: 'The Shattered Spire', requires: { Logic: 6, Eloquence: 4, Insight: 4, Lore: 3, Grit: 3 } },
  chapters: [
    { n: 1, road: 'math', region: 'Whisperwood', title: 'The First Shard', stats: ['Logic', 'Grit'], focus: 'Equivalent fractions, adding fractions (stretch: unlike denominators)', standards: '4.NF.A.1, 4.NF.B.3 (stretch 5.NF.A.1)', weeks: 4, status: 'playable' },
    { n: 2, road: 'math', region: 'Brightwater Docks', title: 'The Counting House', stats: ['Logic'], focus: 'Multi-digit multiplication and division, reading tables', standards: '4.NBT.B.5, 4.NBT.B.6', weeks: 5, status: 'planned' },
    { n: 3, road: 'reading', region: 'The Story Loom', title: 'Threads of a Tale', stats: ['Eloquence'], focus: 'Character, setting, theme; citing details', standards: 'RL.4.1, RL.4.2, RL.4.3', weeks: 4, status: 'planned' },
    { n: 4, road: 'science', region: 'Weathered Cliffs', title: 'What the Water Carved', stats: ['Insight'], focus: 'Weathering, erosion and rock layers', standards: '4-ESS1-1, 4-ESS2-1', weeks: 4, status: 'planned' },
    { n: 5, road: 'math', region: 'Clockwork Workshop', title: 'The Gearwright’s Puzzle', stats: ['Logic', 'Artifice'], focus: 'Angles, lines and shapes; sequences and loops', standards: '4.MD.C.5–7, 4.G.A.1 (+ intro coding)', weeks: 4, status: 'planned' },
    { n: 6, road: 'history', region: 'The Old Capital', title: 'Voices in the Archive', stats: ['Lore', 'Eloquence'], focus: 'State history and geography, primary sources', standards: 'State standards (varies)', weeks: 4, status: 'planned' },
    { n: 7, road: 'science', region: 'Echo Caverns', title: 'Songs in the Dark', stats: ['Insight'], focus: 'Energy, waves, sound and light', standards: '4-PS3, 4-PS4', weeks: 4, status: 'planned' },
    { n: 8, road: 'math', region: 'Lantern Festival', title: 'A Fair Trade', stats: ['Logic', 'Eloquence'], focus: 'Decimals and money; opinion writing', standards: '4.NF.C.6–7, W.4.1', weeks: 4, status: 'planned' },
    { n: 9, road: 'finale', region: 'The Shattered Spire', title: 'The Last Lumen', stats: ['Logic', 'Eloquence', 'Insight', 'Lore', 'Artifice', 'Grit'], focus: 'Year finale: mixed review of every chapter', standards: 'All of the above', weeks: 3, status: 'planned' },
  ],
};
