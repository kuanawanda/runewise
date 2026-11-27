/**
 * Grade 6: early river-valley civilizations. Dates are the approximate ones
 * used in most middle-school textbooks; historians debate exact years, which is
 * why they're shown with "c." (circa).
 *
 * REVIEW NEEDED before kids use this: have a teacher check every date and card
 * against the textbook your target schools use.
 */
import type { MatchRow, SortCard, TimedEvent } from '../../learning/subjects/lore';

export const EVENTS: TimedEvent[] = [
  { id: 'cuneiform', label: 'Sumerians write in cuneiform', year: -3200, approx: true },
  { id: 'unify', label: 'Upper and Lower Egypt unite', year: -3100, approx: true },
  { id: 'pyramid', label: 'Great Pyramid of Giza built', year: -2560, approx: true },
  { id: 'mohenjo', label: 'Mohenjo-daro at its height', year: -2500, approx: true },
  { id: 'hammurabi', label: 'Hammurabi’s code of laws', year: -1754, approx: true },
  { id: 'oracle', label: 'Shang kings use oracle bones', year: -1200, approx: true },
];

/** Which events appear at each tier: far apart first, close calls later. */
export const TIMELINE_BY_TIER: Record<1 | 2 | 3, string[]> = {
  1: ['cuneiform', 'hammurabi', 'oracle'],
  2: ['cuneiform', 'pyramid', 'hammurabi', 'oracle'],
  3: ['cuneiform', 'unify', 'pyramid', 'mohenjo', 'hammurabi'],
};

export const SOURCE_BINS = [
  { id: 'primary', label: 'Primary source', blurb: 'made by people who were there, at the time' },
  { id: 'secondary', label: 'Secondary source', blurb: 'made later, by people retelling or explaining' },
];

export const SOURCE_CARDS: SortCard[] = [
  { id: 'tablet', label: 'A stone carved with Hammurabi’s laws during his reign', bin: 'primary', why: 'It was made in Hammurabi’s own time, so it’s primary.' },
  { id: 'bone', label: 'An oracle bone with a Shang king’s question to his ancestors', bin: 'primary', why: 'The king’s own question, written at the time: primary.' },
  { id: 'tomb', label: 'Hieroglyphs painted on an Egyptian tomb wall', bin: 'primary', why: 'Egyptians painted it themselves, at the time: primary.' },
  { id: 'textbook', label: 'Your textbook’s chapter about ancient Egypt', bin: 'secondary', why: 'A textbook explains the past from today: secondary.' },
  { id: 'museum', label: 'A museum sign explaining an Indus Valley seal', bin: 'secondary', why: 'The sign was written recently, by someone explaining the seal: secondary.' },
  { id: 'herodotus', label: 'A Greek historian, Herodotus, describing the pyramids about 2,000 years after they were built', bin: 'secondary', mistake: 'oldMeansPrimary', why: 'Herodotus is ancient, but he lived about 2,000 years after the pyramids were built. Old doesn’t automatically mean primary!' },
];

export const SOURCES_BY_TIER: Record<1 | 2 | 3, string[]> = {
  1: ['tablet', 'bone', 'textbook', 'museum'],
  2: ['tablet', 'tomb', 'bone', 'textbook', 'museum'],
  3: ['tablet', 'bone', 'tomb', 'textbook', 'museum', 'herodotus'],
};

export const RIVERS = [
  { id: 'nile', label: 'Nile', clue: 'flows north through desert into the Mediterranean Sea' },
  { id: 'tigris', label: 'Tigris & Euphrates', clue: 'two rivers that run side by side into the Persian Gulf' },
  { id: 'indus', label: 'Indus', clue: 'flows from the Himalaya mountains south to the Arabian Sea' },
  { id: 'huang', label: 'Huang He (Yellow River)', clue: 'carries yellow silt east toward the Yellow Sea' },
];

export const ARTIFACTS = [
  { id: 'cuneiform', label: 'Clay tablet with wedge-shaped writing' },
  { id: 'papyrus', label: 'Papyrus scroll with hieroglyphs' },
  { id: 'seal', label: 'Stone stamp seal with an animal and symbols' },
  { id: 'oracle', label: 'Oracle bone with carved characters' },
];

export const CIVS: MatchRow[] = [
  { id: 'mesopotamia', label: 'Mesopotamia (Sumer)', river: 'tigris', artifact: 'cuneiform' },
  { id: 'egypt', label: 'Ancient Egypt', river: 'nile', artifact: 'papyrus' },
  { id: 'indus', label: 'Indus Valley (Harappa)', river: 'indus', artifact: 'seal' },
  { id: 'shang', label: 'Shang China', river: 'huang', artifact: 'oracle' },
];

export const CHAIN = [
  { id: 'flood', label: 'Rivers flood every year' },
  { id: 'silt', label: 'Floods leave rich, wet soil (silt) behind' },
  { id: 'surplus', label: 'Farmers grow more food than they need (a surplus)' },
  { id: 'jobs', label: 'Not everyone has to farm, so people take other jobs' },
  { id: 'cities', label: 'Cities, writing and governments grow to organize it all' },
];

export const CHAIN_BY_TIER: Record<1 | 2 | 3, string[]> = {
  1: ['flood', 'surplus', 'cities'],
  2: ['flood', 'silt', 'surplus', 'cities'],
  3: ['flood', 'silt', 'surplus', 'jobs', 'cities'],
};
