/**
 * Chapter 1 data that people review: the dice checks (what each one costs and
 * pays) and the chapter's flow, beat by beat. The story script
 * (src/game/story/chapter1.ts) uses CHECKS directly, so the review page
 * (prototypes/curriculum) always shows what the game actually does.
 */
import { DC } from '../hero/checks';
import type { StatId } from '../learning/skills';

export interface CheckInfo {
  id: string;
  stat: StatId;
  dc: number;
  title: string;
  /** What the hero is trying to do, shown above the dice. */
  attempt: string;
  /** For reviewers: what success and failure mean. */
  success: string;
  fail: string;
  crit?: string;
  where: string;
}

export const CHECKS = {
  glowcap: { id: 'glowcap', stat: 'Insight', dc: DC.easy, title: 'Glowcap or Sneezecap?', where: 'Five mushrooms in Whisperwood clearings',
    attempt: 'Look closely: real Glowcaps have white speckles and a cool glow. Telling them apart is an Insight check.',
    success: 'A Glowcap (three of them finish Wren’s Moon Buns quest: 30 Glimmer, 2 buns, 20 XP).', fail: 'A Sneezecap. Nothing lost; look again after your next battle win.' },
  haggle: { id: 'haggle', stat: 'Eloquence', dc: DC.medium, title: 'Haggle with Fennick', where: 'Fennick the peddler, Whisperwood',
    attempt: 'Talk Fennick into a better price. Peddlers love a good story.',
    success: 'A quarter off everything at Fennick’s, for good.', fail: 'Full price. Try again after your next battle win.' },
  monolith: { id: 'monolith', stat: 'Lore', dc: DC.medium, title: 'The Speaking Stone', where: 'Standing stone, Whisperwood',
    attempt: 'Remember the old stories Elder Hollis tells. Do these carvings match one? Recalling history is a Lore check.',
    success: 'The legend, a Phoenix Feather and 1 Inspiration.', crit: '+10 Glimmer', fail: 'Try again after your next battle win.' },
  bridge: { id: 'bridge', stat: 'Artifice', dc: DC.medium, title: 'The Old Bridge', where: 'Broken bridge, north Whisperwood',
    attempt: 'Wedge loose planks into the gaps and lash them with vine. Tinkering is an Artifice check.',
    success: 'Reach the hidden glade: Lucky Pebble (+1 to every dice check) and 20 Glimmer.', crit: '+15 Glimmer coin purse', fail: 'A plank falls in the stream. Try again after your next battle win.' },
  thicket: { id: 'thicket', stat: 'Grit', dc: DC.easy + 2, title: 'The Thorny Thicket', where: 'Thorn thicket below the Shrine',
    attempt: 'Push through the thorns without turning back. Endurance is a Grit check, and Grit grows every time you keep going after a miss.',
    success: 'Reach a hidden chest: Explorer’s Boots (+1 Grit and Insight checks, +5 max HP) and 15 Glimmer.', fail: '−5 HP. Try again after your next battle win.' },
  runebox: { id: 'runebox', stat: 'Logic', dc: DC.medium, title: 'The Rune Lock', where: 'Stone box, Glimmerdeep Cave',
    attempt: 'Line up the rune rings so the slices make a whole. Puzzles like this are Logic checks.',
    success: '40 Glimmer and 1 Inspiration.', crit: '+1 Lens of Clues', fail: 'The rings spin back. Try again after your next battle win.' },
} satisfies Record<string, CheckInfo>;

export type BeatKind = 'story' | 'lesson' | 'side' | 'battle' | 'check' | 'trial' | 'boss' | 'puzzle';
export interface Beat { kind: BeatKind; where: string; what: string; /** lesson id, check id or foe key */ ref?: string }

/** The chapter in play order (side content can be done any time after it opens). */
export const FLOW: Beat[] = [
  { kind: 'story', where: 'Emberfall square', what: 'Elder Hollis: the Lumen Crystal has cracked and its shards came alive. The main quest begins.' },
  { kind: 'lesson', where: 'Wren’s bakery', what: 'Simplifying fractions. Unlocks True Sight. The road to Whisperwood opens after it.', ref: 'true-names' },
  { kind: 'side', where: 'Emberfall', what: 'Tamsin’s pie riddle (adding, same denominators) and the bounty board (practice goals for Glimmer).' },
  { kind: 'lesson', where: 'Forest edge', what: 'Adding with the same denominator. The rune gate opens the forest.', ref: 'rune-combo' },
  { kind: 'battle', where: 'Whisperwood', what: 'Shardlings (Rune Combo) and Veiled Shardlings (True Sight first).', ref: 'e1' },
  { kind: 'check', where: 'Whisperwood', what: 'Optional dice checks: glowcaps, the Speaking Stone, the Old Bridge, the Thorny Thicket, haggling.' },
  { kind: 'trial', where: 'Shrine of Thirds', what: 'Mastery check: three seals (simplify, add, add then simplify). Passing raises Logic by 1.', ref: 'warden' },
  { kind: 'lesson', where: 'Shrine of Thirds', what: 'Adding with different denominators. Unlocks Twin Strike; the cave seal breaks.', ref: 'twin-strike' },
  { kind: 'battle', where: 'East Whisperwood', what: 'Twinkle Shardlings and Veiled Twinklers (Twin Strike).', ref: 'e3' },
  { kind: 'lesson', where: 'Glimmerdeep Cave', what: 'Parts that make one whole. The checkpoint before the boss.', ref: 'one-whole' },
  { kind: 'check', where: 'Glimmerdeep Cave', what: 'The Rune Lock (Logic).', ref: 'runebox' },
  { kind: 'boss', where: 'Glimmerdeep Cave', what: 'The Gloomshard: phase 1 needs Twin Strike, phase 2 hides behind a disguise (True Sight). Winning raises Logic by 1.', ref: 'boss' },
  { kind: 'puzzle', where: 'Crystal Heart', what: 'Choose shards that add to exactly one whole to rebuild the Lumen.' },
  { kind: 'story', where: 'Emberfall square', what: 'The Lumen shines again, then the Chronicler’s report for parents and teachers.' },
];
