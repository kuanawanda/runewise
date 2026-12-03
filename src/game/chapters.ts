/**
 * Chapters as modules. A chapter owns some maps and the story that happens on
 * them: who you talk to, what props do, what happens when you enter a map or
 * step on a tile, its lessons' spots, its minimap layout and its report. The
 * game routes every hook to the chapter that owns the current map.
 *
 * Adding a chapter: docs/adding-a-chapter.md. Register it in chapterList.ts.
 */
import { runConversation } from '../ui/dialog';
import type { RoadId } from '../content/campaign';
import type { Dir } from '../content/maps';
import type { SkillId } from '../learning/skills';
import { battle } from './battle/battle';
import { setDoneLine, setMainQuest } from './quests';
import { G, flag, setFlag, world } from './state';
import { endTalk, say } from './talk';

export interface Spot { map: string; x: number; y: number; dir: Dir }

export interface ChapterModule {
  /** Stable id, also used as a prefix for its flags: 'ch1', 'ch2'... */
  id: string;
  grade: number;
  road: RoadId;
  /** Order on its road (1, 2, 3...). */
  n: number;
  title: string;
  region: string;
  /** Map ids it owns (must be unique across chapters). */
  maps: string[];
  /** Where the chapter starts when you travel to it. */
  start: Spot;
  /** How to walk here from the chapter before it, for the "chapter complete" line: 'take the south fork…'. */
  way?: string;
  /** Main quest id (quests.ts). The HUD shows its current step. */
  mainQuest: string;
  talk: Record<string, () => Promise<void>>;
  interact(id: string, x: number, y: number): Promise<void>;
  canLeave?(to: string): Promise<boolean>;
  onEnter?(map: string): Promise<void>;
  onStep?(map: string, x: number, y: number): Promise<void> | void;
  /** A road can supply its own battle UI while retaining roaming map enemies. */
  encounter?(key: string, id: string): Promise<boolean>;
  npcMark?(id: string): boolean;
  /** Battle backdrop for a map (a key registered with defineBackdrop, or forest/shrine/cave/village). */
  backdrop(map: string): string;
  /** Lesson id → where the hero stands for it (respawn and fast travel). */
  lessonSpots: Record<string, Spot>;
  /** Labels for chapters with a specialized lesson player (e.g. original-source reading). */
  lessonLabels?: Record<string, { title: string; place: string }>;
  checkpointNote?: string;
  /** The region view of the map (M): where each of its maps is drawn, and when it's been seen. */
  minimap: { id: string; x: number; y: number; seen: () => boolean }[];
  /** Plays the first time the chapter is entered (after travel). */
  opening?(): Promise<void>;
  /** True once the main quest is done. */
  complete(): boolean;
  /** Flags that mean "this chapter is finished" when a hero is brought in from a character sheet (the world looks restored). */
  doneFlags?: Record<string, boolean>;
  /** For the end-of-chapter report. */
  report: { skills: SkillId[]; heading: string };
  /** For #<id> demo links: set up a hero who could plausibly be here. */
  demo?(): void;
}

export const CHAPTERS: ChapterModule[] = [];
/**
 * Which chapters a build includes. Set VITE_CHAPTERS=ch1,ch2 when building a
 * public release to leave out chapters that haven't been reviewed yet; they
 * then show as planned on the realm map and can't be traveled to. Empty = all.
 */
const RELEASE = String(import.meta.env.VITE_CHAPTERS ?? '').split(',').map(s => s.trim()).filter(Boolean);
export const inRelease = (id: string): boolean => !RELEASE.length || RELEASE.includes(id);

export function registerChapter(c: ChapterModule): void {
  if (!inRelease(c.id)) return;
  if (CHAPTERS.some(x => x.id === c.id)) return;
  CHAPTERS.push(c);
  CHAPTERS.sort((a, b) => a.grade - b.grade || a.road.localeCompare(b.road) || a.n - b.n);
}
export const chapterById = (id: string): ChapterModule | undefined => CHAPTERS.find(c => c.id === id);
export const chapterOfMap = (map: string): ChapterModule | undefined => CHAPTERS.find(c => c.maps.includes(map));
export const currentChapter = (): ChapterModule | undefined => chapterOfMap(world().map);
/** The chapter before this one on the same road. */
export const previousOnRoad = (c: ChapterModule): ChapterModule | undefined => CHAPTERS.find(x => x.grade === c.grade && x.road === c.road && x.n === c.n - 1);
export const nextOnRoad = (c: ChapterModule): ChapterModule | undefined => CHAPTERS.find(x => x.grade === c.grade && x.road === c.road && x.n === c.n + 1);
/** Finished: its main quest is done, or the hero finished it in another save (character sheet). */
export const chapterDone = (c: ChapterModule): boolean => c.complete() || flag(`${c.id}:complete`);
export const doneChapterIds = (): string[] => CHAPTERS.filter(chapterDone).map(c => c.id);
/** A chapter opens when the one before it on its road is complete. The first on a road is always open. */
export const unlocked = (c: ChapterModule): boolean => { const p = previousOnRoad(c); return !p || chapterDone(p) || flag(`${c.id}:unlocked`); };

/** Routes the game's hooks to the chapter that owns the current map. */
export function installChapters(): void {
  const ch = (): ChapterModule | undefined => currentChapter();
  G.hooks.talk = async id => { await runConversation(async () => { await ch()?.talk[id]?.(); }, { cancelable: id === 'tamsin' }); };
  G.hooks.interact = async (id, x, y) => { await ch()?.interact(id, x, y); };
  G.hooks.canLeave = async to => {
    // Roads between chapters: open once the chapter on the other side is unlocked, and closed if it isn't in this build.
    const c = ch(), dest = chapterOfMap(to);
    if (c && dest !== c) {
      const line = !dest ? 'Hoo, the road ahead is still being built. We’ll come back this way later!'
        : !unlocked(dest) ? `Hoo! This road leads to ${dest.region}. Let’s finish our quest here first.` : '';
      if (line) { await say('echo', line); endTalk(); return false; }
    }
    return c?.canLeave ? c.canLeave(to) : true;
  };
  G.hooks.onEnter = async map => {
    const c = chapterOfMap(map);
    if (c && !flag(`${c.id}:started`)) { setFlag(`${c.id}:started`); if (c.opening) { G.mode = 'script'; await c.opening(); G.mode = 'explore'; } }
    await c?.onEnter?.(map);
  };
  G.hooks.onStep = (map, x, y) => chapterOfMap(map)?.onStep?.(map, x, y);
  G.hooks.npcMark = id => !!ch()?.npcMark?.(id);
  setMainQuest(() => ch()?.mainQuest ?? 'lumen');
  setDoneLine(() => {
    const c = ch(), next = c && nextOnRoad(c);
    if (!next) return 'Chapter complete! Explore and finish side quests. The next chapter is coming soon.';
    return next.way ? `Chapter complete! Next stop: ${next.region}. ${next.way[0]!.toUpperCase()}${next.way.slice(1)}, or travel from the map (M).`
      : `Chapter complete! Explore, finish side quests, or travel to ${next.region} from the map (M).`;
  });
  G.hooks.encounter = async (key, id) => {
    const c=ch();
    return c?.encounter ? c.encounter(key,id) : battle(key,c?.backdrop(world().map)??'forest');
  };

}

/** Travels to a chapter's start (from the map, or a demo link). */
export async function travelTo(c: ChapterModule): Promise<void> {
  G.mode = 'script';
  await G.hooks.goMap!(c.start.map, c.start.x, c.start.y, c.start.dir);
  if (G.mode === 'script') G.mode = 'explore';
}
