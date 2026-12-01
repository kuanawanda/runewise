/**
 * Quests: the main quest (story spine of the chapter), side quests (optional,
 * enrichment and secrets) and bounties (short practice goals with rewards).
 * Definitions are data; progress lives in the save (world.quests).
 */
import type { ItemId, GearId } from '../hero/hero';
import { changed, counter, giveGlimmer, giveInspiration, giveItem, giveXP, hero, toast, world } from './state';

export interface Reward { glimmer?: number; xp?: number; items?: Partial<Record<ItemId, number>>; inspiration?: number; gear?: GearId }
export interface QuestDef {
  id: string;
  kind: 'main' | 'side' | 'bounty';
  title: string;
  giver: string;
  steps: string[];
  reward?: Reward;
  /** Bounties: counter to watch and how many are needed. */
  goal?: { counter: string; need: number };
}

export const QUESTS: Record<string, QuestDef> = {
  lumen: {
    id: 'lumen', kind: 'main', title: 'The Shattered Lumen', giver: 'Elder Hollis',
    steps: [
      'Talk to Elder Hollis in the square.',
      'Visit Wren at the bakery, northwest of the square.',
      'Head east to Whisperwood and open the rune gate.',
      'Pass the trial at the Shrine of Thirds.',
      'Enter Glimmerdeep Cave at the end of the path.',
      'Open the Gate of Wholes and defeat the Gloomshard.',
      'Rebuild the Lumen at the cave pedestal.',
      'Bring the Lumen home to Elder Hollis.',
    ],
  },
  pie: { id: 'pie', kind: 'side', title: 'Tamsin’s Pie Riddle', giver: 'Tamsin', steps: ['Answer Tamsin’s pie riddle.'], reward: { items: { lens: 1 }, glimmer: 5 } },
  dust: { id: 'dust', kind: 'side', title: 'Fennick’s Shard Dust', giver: 'Fennick', steps: ['Collect 2 Shard Dust from Perfect Strikes, then visit Fennick.'], reward: { items: { feather: 1 } } },
  glowcaps: { id: 'glowcaps', kind: 'side', title: 'Moon Buns', giver: 'Wren', steps: ['Gather 3 Glowcaps in Whisperwood (an Insight check tells good from bad).', 'Bring the Glowcaps to Wren.'], reward: { glimmer: 30, items: { bun: 2 }, xp: 20 } },
  bridge: { id: 'bridge', kind: 'side', title: 'The Old Bridge', giver: 'Echo', steps: ['Fix the broken bridge north of the path (Artifice check).', 'Explore the hidden glade.'], reward: { xp: 15 } },
  monolith: { id: 'monolith', kind: 'side', title: 'The Speaking Stone', giver: 'Echo', steps: ['Recall the legend carved on the standing stone (Lore check).'], reward: { xp: 15 } },
  'b-wins': { id: 'b-wins', kind: 'bounty', title: 'Shardling Sweep', giver: 'Bounty board', steps: ['Win 3 battles.'], goal: { counter: 'wins', need: 3 }, reward: { glimmer: 25 } },
  'b-perfect': { id: 'b-perfect', kind: 'bounty', title: 'Sharp Eye', giver: 'Bounty board', steps: ['Land 2 Perfect Strikes.'], goal: { counter: 'perfects', need: 2 }, reward: { glimmer: 15, inspiration: 1 } },
  'b-first': { id: 'b-first', kind: 'bounty', title: 'Steady Mind', giver: 'Bounty board', steps: ['Solve 5 riddles right on the first try.'], goal: { counter: 'firstTry', need: 5 }, reward: { glimmer: 10, items: { lens: 1 } } },
};

export const BOUNTIES = ['b-wins', 'b-perfect', 'b-first'];

export const questState = (id: string) => world().quests[id];
export const isActive = (id: string): boolean => questState(id)?.status === 'active';
export const isDone = (id: string): boolean => questState(id)?.status === 'done';
export const stepOf = (id: string): number => questState(id)?.step ?? -1;

export function startQuest(id: string, quiet = false): void {
  if (questState(id)) return;
  const q = QUESTS[id]!;
  world().quests[id] = { status: 'active', step: 0, base: q.goal ? counter(q.goal.counter) : undefined };
  if (!quiet) toast(`${q.kind === 'main' ? 'Main quest' : q.kind === 'bounty' ? 'Bounty' : 'Side quest'}: ${q.title}`, 'teal');
  changed();
}

/** Main/side quests: move to a later step (never backwards). */
export function setStep(id: string, step: number): void {
  const s = questState(id);
  if (!s) { startQuest(id, true); world().quests[id]!.step = step; changed(); return; }
  if (s.status === 'done' || step <= s.step) return;
  s.step = step;
  changed();
}

export function grant(r: Reward | undefined): void {
  if (!r) return;
  if (r.glimmer) giveGlimmer(r.glimmer);
  if (r.xp) giveXP(r.xp);
  for (const [k, n] of Object.entries(r.items ?? {})) if (n) giveItem(k as ItemId, n);
  if (r.inspiration) giveInspiration(r.inspiration);
  if (r.gear && !hero().owned.includes(r.gear)) { hero().owned.push(r.gear); toast('New gear! Equip it from your Hero sheet (C).', 'leaf'); }
}

export function completeQuest(id: string): void {
  const s = questState(id);
  if (s?.status === 'done') return;
  world().quests[id] = { status: 'done', step: QUESTS[id]!.steps.length, base: s?.base };
  toast(`Quest complete: ${QUESTS[id]!.title}`, 'gold');
  grant(QUESTS[id]!.reward);
  changed();
}

export function bountyProgress(id: string): { have: number; need: number } {
  const q = QUESTS[id]!, s = questState(id);
  const need = q.goal?.need ?? 1;
  if (!s) return { have: 0, need };
  if (s.status === 'done') return { have: need, need };
  return { have: Math.min(need, counter(q.goal!.counter) - (s.base ?? 0)), need };
}

/** The line shown in the HUD. */
/** Which main quest the HUD follows: the current chapter's (set by chapters.ts). */
let mainQuest: () => string = () => 'lumen';
export const setMainQuest = (f: () => string): void => { mainQuest = f; };
/** What the HUD says once the main quest is done (chapters.ts knows whether a next chapter exists in this build). */
let doneLine: () => string = () => 'Chapter complete! Explore, finish side quests, or travel to the next chapter from the map (M).';
export const setDoneLine = (f: () => string): void => { doneLine = f; };
/** The main quest of the chapter the hero is in. */
export const mainQuestId = (): string => mainQuest();
export function questLine(): string {
  const id = mainQuest(), s = questState(id);
  if (!s) return '';
  if (s.status === 'done') return doneLine();
  return QUESTS[id]?.steps[s.step] ?? '';
}

export const allQuests = (): QuestDef[] => Object.values(QUESTS);
