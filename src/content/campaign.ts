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
  /** Unique within the grade: 'math-1', 'reading-3'... For playable chapters it matches nothing in code; modules are matched by road + n. */
  id: string;
  road: RoadId;
  /** Position on its road (1 = first). */
  n: number;
  region: string;
  title: string;
  stats: StatId[];
  focus: string;
  standards: string;
  weeks: number;
  status: 'playable' | 'building' | 'planned';
}

export interface Campaign {
  grade: number;
  title: string;
  premise: string;
  hub: string;
  chapters: Chapter[];
  /** The finale dungeon: each door needs one stat at this level (draft numbers). */
  finale: { name: string; requires: Partial<Record<StatId, number>>; focus: string };
}

type Row = [region: string, title: string, focus: string, standards: string, weeks: number, stats?: StatId[]];
const road = (id: RoadId, stat: StatId, rows: Row[], playable = 0, building = 0): Chapter[] =>
  rows.map(([region, title, focus, standards, weeks, stats], i) => ({
    id: `${id}-${i + 1}`, road: id, n: i + 1, region, title, focus, standards, weeks, stats: stats ?? [stat],
    status: i < playable ? 'playable' : i < playable + building ? 'building' : 'planned',
  }));

/**
 * Grade 4. Topics and standards follow curriculum/grade4/SCOPE.md (built from the
 * official CCSS, NGSS, C3, state and international documents). Social studies
 * content is state-specific; the Old Road lists C3 skills and is meant to take
 * swappable state packs. A teacher should review before each chapter is built.
 */
export const GRADE4: Campaign = {
  grade: 4,
  title: 'The Shattered Lumen',
  premise: 'The Lumen Crystals that light the realm have cracked. Each chapter restores one, and the year ends at the Shattered Spire where the cracks began.',
  hub: 'Emberfall',
  finale: { name: 'The Shattered Spire', requires: { Logic: 6, Eloquence: 4, Insight: 4, Lore: 3, Grit: 3 }, focus: 'Year finale: mixed review of every road' },
  chapters: [
    ...road('math', 'Logic', [
      ['Whisperwood', 'The First Shard', 'Equivalent fractions, simplest form, adding like fractions, one whole (stretch: related denominators)', '4.NF.A.1, 4.NF.B.3a–b, 4.NF.B.3d (stretch 5.NF.A.1)', 4, ['Logic', 'Grit']],
      ['Brightwater Docks', 'The Counting House', 'Place value to 1,000,000; comparing; rounding; adding and subtracting with regrouping; estimating to check', '4.NBT.A.1–3, 4.NBT.B.4, 4.OA.A.3', 4],
      ['Anvilridge Forge', 'The Smith’s Arrays', '"Times as many"; ×10, ×100, ×1000; up to 4-digit × 1-digit; 2-digit × 2-digit with the area model', '4.OA.A.1–2, 4.NBT.A.1, 4.NBT.B.5, 4.OA.A.3', 5, ['Logic', 'Artifice']],
      ['Millbrook Granary', 'The Fair Share', 'Division with remainders and what they mean; partial quotients; factors, multiples and primes', '4.NBT.B.6, 4.OA.A.3, 4.OA.B.4', 5],
      ['Honeyfen Meadows', 'The Beekeeper’s Ledger', 'Comparing fractions, subtracting, mixed numbers, fraction × whole number, line plots', '4.NF.A.2, 4.NF.B.3a, 4.NF.B.3c–d, 4.NF.B.4a–c, 4.MD.B.4', 5],
      ['Lantern Festival', 'A Fair Trade', 'Tenths and hundredths, decimal notation, comparing decimals, money', '4.NF.C.5–7, 4.MD.A.2', 4],
      ['Waystone Crossing', 'The Surveyor’s Chain', 'Unit conversions, area and perimeter, rule patterns and tables', '4.MD.A.1–3, 4.OA.C.5', 4],
      ['Clockwork Workshop', 'The Gearwright’s Puzzle', 'Angles and degrees, lines, classifying shapes, symmetry', '4.MD.C.5–7, 4.G.A.1–3', 5, ['Logic', 'Artifice']],
    ], 1, 3),
    ...road('reading', 'Eloquence', [
      ['The Story Loom', 'Threads of a Tale', 'Character, setting and events; details and inference', 'RL.4.1, RL.4.3, W.4.9a, L.4.4a', 5],
      ['The Hall of Myths', 'Morals and Monsters', 'Theme, summary, quest patterns across cultures, mythological words', 'RL.4.2, RL.4.4, RL.4.9, L.4.4b, L.4.5b', 5],
      ['The Masked Theatre', 'Who Tells the Tale', 'Point of view; poems, plays and prose; similes and metaphors', 'RL.4.5–7, L.4.5a', 4],
      ['The Tale-Spinner’s Workshop', 'A Story of Your Own', 'Narrative writing: dialogue, transitions, sensory detail, endings; editing', 'W.4.3a–e, W.4.4–5, L.4.1f, L.4.2b', 4],
      ['The Great Library', 'How Things Work', 'Main idea, procedures, text structure, diagrams; informative writing', 'RI.4.2–5, RI.4.7, W.4.2a–e', 5],
      ['The Witness Stones', 'Two Tellings', 'Firsthand and secondhand accounts; combining two texts; short research', 'RI.4.6, RI.4.9, W.4.7–8', 4],
      ['The Debating Square', 'The Council of Owls', 'Reasons and evidence; opinion writing', 'RI.4.8, W.4.1a–d, W.4.9b, L.4.3a', 5],
    ]),
    ...road('science', 'Insight', [
      ['Weathered Cliffs', 'What the Water Carved', 'Weathering, erosion, rock layers and fossils', '4-ESS2-1, 4-ESS1-1', 5],
      ['The Shaking Peaks', 'Maps of Fire and Stone', 'Patterns of mountains, volcanoes and earthquakes; designing against hazards', '4-ESS2-2, 4-ESS3-2, 3-5-ETS1-1–2', 4],
      ['Boulder Run', 'Speed and Spark', 'Speed and energy; collisions', '4-PS3-1, 4-PS3-3', 4],
      ['The Lightning Mill', 'Energy on the Move', 'Energy transfer by sound, light, heat and current; build a converter', '4-PS3-2, 4-PS3-4, 3-5-ETS1-3', 5, ['Insight', 'Artifice']],
      ['The Ember Wells', 'Fuel for the Realm', 'Renewable and non-renewable resources and their effects', '4-ESS3-1', 3],
      ['Echo Caverns', 'Songs in the Dark', 'Waves (amplitude, wavelength); sending messages with patterns', '4-PS4-1, 4-PS4-3', 4],
      ['The Beastwarden’s Grove', 'Eyes, Thorns and Hearts', 'Structures and functions; senses and the brain; how we see', '4-LS1-1–2, 4-PS4-2', 5],
    ]),
    ...road('history', 'Lore', [
      ['The Cartographer’s Tower', 'Lines on the World', 'Latitude and longitude, hemispheres, map elements, regions', 'C3 D2.Geo.1–3.3-5 (+ state pack)', 4],
      ['The Old Capital', 'Voices in the Archive', 'Primary and secondary sources; who made a source, when and why; fact and opinion', 'C3 D2.His.9–11, 13.3-5; D3.1–2.3-5', 4, ['Lore', 'Eloquence']],
      ['The Elder Grove', 'People of the Land', 'First peoples; adapting to and changing the environment; economies and government', 'C3 D2.Geo.4, 8.3-5; D2.His.2.3-5 (+ state pack)', 5],
      ['The Mission Coast', 'Sails and Missions', 'Exploration and colonization; differing perspectives', 'C3 D2.His.4, 14.3-5; D2.Geo.7.3-5 (+ state pack)', 4],
      ['The Road to Statehood', 'Revolution to Statehood', 'Time lines, causes and effects, claims', 'C3 D2.His.1, 14, 16.3-5 (+ state pack)', 5],
      ['Railhead Junction', 'Builders of the Realm', 'Railroads, immigration, industry, resources, trade and money', 'C3 D2.Eco.1, 3–5.3-5; D2.Geo.8.3-5 (+ state pack)', 5],
      ['The Council Hall', 'Who Makes the Rules', 'Constitutions, three branches, levels of government, taking part', 'C3 D2.Civ.1, 3, 5, 12.3-5; D4.8.3-5 (+ state pack)', 4],
    ]),
  ],
};
