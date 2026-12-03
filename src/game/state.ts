/**
 * The running game: the current save (hero, world, learner), persistence, and
 * the one place where results of play are recorded. Scenes and scripts talk to
 * each other through `G` and its hooks, which keeps import cycles out.
 */
import { XP_PER_MISS, addInspiration, gainXP, notePerfect, statUp, xpForRiddle, type Hero, type ItemId } from '../hero/hero';
import { newAttemptId, type Attempt } from '../learning/attempts';
import { describe as describeEvent, newLearnerState, record as lmRecord, recover, type LearnerEvent, type LearnerState } from '../learning/learner';
import { makeRng, type Rng } from '../learning/rng';
import type { Riddle } from '../learning/riddles';
import { outcomeFor } from '../learning/outcome';
import { SKILLS, type StatId } from '../learning/skills';
import { GAME_ID, SAVE_VERSION, type SaveFile, type WorldState } from '../save/schema';
import type { Saves } from '../save/saves';
import { newHero } from '../hero/hero';
import type { RiddleResult } from '../ui/riddle';
import { MAPS, START_MAP } from '../content/maps';

export type Mode = 'boot' | 'title' | 'explore' | 'script' | 'battle' | 'menu' | 'end';

export interface Hooks {
  talk(id: string): Promise<void>;
  interact(id: string, x: number, y: number): Promise<void>;
  canLeave(to: string): Promise<boolean>;
  onEnter(map: string): Promise<void>;
  onStep(map: string, x: number, y: number): Promise<void> | void;
  encounter(foeKey: string, foeId: string): Promise<boolean>;
  npcMark(id: string): boolean;
  refreshWorld(): void;
  goMap(map: string, x: number, y: number, dir: WorldState['dir']): Promise<void>;
  afterChange(): void;
}

export interface Game {
  save: SaveFile;
  slot: number;
  saves: Saves | null;
  persistent: boolean;
  /** Demo jumps (#forest, #cave) run without saving over real slots. */
  demo: boolean;
  mode: Mode;
  rng: Rng;
  sessionStart: number;
  muted: boolean;
  /** Camera effects (tilt-shift, vignette). Off helps slow devices. */
  fx: boolean;
  brainLines: { text: string; cls: string }[];
  hooks: Partial<Hooks>;
  listeners: Set<() => void>;
}

export function freshSave(name: string, slot: number): SaveFile {
  const now = new Date().toISOString();
  const start = MAPS[START_MAP]!.start;
  return {
    game: GAME_ID, version: SAVE_VERSION, slot, createdAt: now, savedAt: now, playTimeMs: 0,
    hero: newHero(name),
    world: { map: START_MAP, x: start.x, y: start.y, dir: start.dir, flags: {}, defeated: [], quest: '', counters: {}, quests: {}, checks: {} },
    learner: newLearnerState(),
    checkpoint: null,
    lessons: {},
  };
}

export const G: Game = {
  save: freshSave('Juniper', 0),
  slot: 0,
  saves: null,
  persistent: false,
  demo: false,
  mode: 'boot',
  rng: makeRng((Date.now() ^ 0x5eed) >>> 0),
  sessionStart: Date.now(),
  muted: false,
  fx: fxDefault(),
  brainLines: [],
  hooks: {},
  listeners: new Set(),
};

/**
 * Camera effects start on, unless the player turned them off before or the
 * browser is drawing in software (common on managed Chromebooks), where the
 * tilt-shift blur would make the game crawl.
 */
function fxDefault(): boolean {
  try { const v = localStorage.getItem('rw-fx'); if (v === '0' || v === '1') return v === '1'; } catch { /* storage may be blocked */ }
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    return !/swiftshader|llvmpipe|software|basic render/i.test(r);
  } catch { return false; }
}

export const hero = (): Hero => G.save.hero;
export const world = (): WorldState => G.save.world;
export const learner = (): LearnerState => G.save.learner;
export const flag = (k: string): boolean => !!G.save.world.flags[k];
export const setFlag = (k: string, v = true): void => { G.save.world.flags[k] = v; changed(); };
export const counter = (k: string): number => G.save.world.counters[k] ?? 0;
export const bump = (k: string, n = 1): void => { G.save.world.counters[k] = counter(k) + n; };

/** Tell the HUD and anything else listening that state changed. */
export function changed(): void { for (const f of G.listeners) f(); }

/* ---------- toasts (set by the UI at boot) ---------- */
let toaster: (html: string, cls?: string) => void = () => {};
export const setToaster = (f: typeof toaster): void => { toaster = f; };
export const toast = (html: string, cls = ''): void => toaster(html, cls);

/* ---------- rewards ---------- */
let levelUpHandler: (level: number) => void = () => {};
export const onLevelUp = (f: (level: number) => void): void => { levelUpHandler = f; };

export function giveXP(n: number): void {
  for (const e of gainXP(hero(), n)) if (e.type === 'levelUp') { toast(`Level up! Lv ${e.level} · Max HP ${e.maxHp}`); levelUpHandler(e.level); }
  changed();
}
export function giveItem(item: ItemId, n = 1, quiet = false): void {
  hero().items[item] = (hero().items[item] ?? 0) + n;
  if (!quiet) toast(`Got ${n > 1 ? `${n} × ` : ''}${ITEM_NAME[item]}`, 'leaf');
  changed();
}
export function giveGlimmer(n: number, quiet = false): void {
  hero().glimmer += n;
  bump('glimmerEarned', n);
  if (!quiet) toast(`+${n} <span class="gl">◆</span> Glimmer`, 'gold');
  changed();
}
export function spendGlimmer(n: number): boolean {
  if (hero().glimmer < n) return false;
  hero().glimmer -= n;
  bump('glimmerSpent', n);
  changed();
  return true;
}
export function giveInspiration(n = 1, why = ''): void {
  const got = addInspiration(hero(), n);
  if (got) toast(`Inspiration ✦${why ? ` · ${why}` : ''}`, 'teal');
  else toast('Inspiration is full (✦✦✦)', 'teal');
  changed();
}
export function raiseStat(stat: StatId, why: string): void {
  statUp(hero(), stat, why);
  toast(`${stat} ${hero().stats[stat] - 1} → ${hero().stats[stat]} · ${why}`, 'teal');
  changed();
}
export function perfectStrike(): void {
  bump('perfects');
  if (notePerfect(hero())) toast('Inspiration ✦ from your Perfect Strikes', 'teal');
  changed();
}
const ITEM_NAME: Record<ItemId, string> = { 'honey-cake':'Honey Cake', 'lantern-oil':'Lantern Oil', bun: 'Honey Bun', lens: 'Lens of Clues', feather: 'Phoenix Feather', dust: 'Shard Dust', glowcap: 'Glowcap' };

/* ---------- learning ---------- */
export function brain(text: string, cls = ''): void {
  G.brainLines.push({ text, cls });
  if (G.brainLines.length > 40) G.brainLines.shift();
  changed();
}

/**
 * Records one riddle: learner model, XP, Grit, the learning log, counters.
 * `lesson` riddles (not in battle) let the player keep trying, so a miss and the
 * fix in the same sitting count as one recovery.
 */
export function recordRiddle(q: Riddle, r: RiddleResult, context: string, _lesson: boolean, reward?: { solvedXP: number }): void {
  const L = learner();
  const tier = L.skills[q.skill].tier;
  // Normalize older chapter callers as well as the shared riddle panel.
  const outcome = outcomeFor(r.solved, r.wrong, r.outcome === 'hint' || r.hintsUsed > 0 || r.usedLens || r.entries.length > 1);
  const events: LearnerEvent[] = lmRecord(L, q.skill, outcome, { hintsUsed: r.hintsUsed });
  if (r.wrong > 0 && r.solved && !events.some(e => e.type === 'recovery')) events.push(...recover(L, q.skill));
  for (const e of events) {
    brain(describeEvent(e), e.type === 'tierUp' ? 'up' : e.type === 'tierDown' || e.type === 'offerHint' ? 'down' : '');
    if (e.type === 'tierUp') toast(`Riddles getting harder: ${SKILLS[e.skill].label}`, 'teal');
    if (e.type === 'gritUp') raiseStat('Grit', 'you kept going after a miss');
  }
  if (outcome === 'ok') bump('firstTry');
  bump('riddles');
  bump('hints', r.hintsUsed);
  const entry: Attempt = {
    id: newAttemptId(), at: new Date().toISOString(), skill: q.skill, kind: q.kind, tier,
    item: { parts: q.parts, answer: q.answer, solution: q.solution, title: q.title, prompt: q.prompt, expr: q.expr, choices: q.choices }, responses: r.entries, outcome,
    solved: r.solved, firstAttemptCorrect: r.solved && r.wrong === 0 && r.entries.length === 1,
    independent: outcome === 'ok', wrongCount: r.wrong, workedExampleShown: r.usedLens || r.hintsUsed >= 3,
    hintsUsed: r.hintsUsed, usedLens: r.usedLens, mistakes: r.mistakes, ms: r.ms, context,
  };
  if (G.saves && !G.demo && G.persistent) {
    const save = G.save, saves = G.saves, slot = G.slot;
    const pending = pendingLogs.get(save) ?? new Map<string, Attempt>();
    pending.set(entry.id, entry);
    pendingLogs.set(save, pending);
    void saves.appendLog(slot, [entry]).then(() => pending.delete(entry.id), () => {
      if (G.save === save) toast('Learning progress could not be saved. Keep this tab open; the next save will retry.', 'rose');
    });
  }
  logCache.push(entry);
  const xp = (r.solved ? reward?.solvedXP ?? xpForRiddle(outcome, r.tidy) : 0) + (reward ? 0 : XP_PER_MISS * Math.min(1, Math.max(0, r.wrong)));
  if (xp) giveXP(xp);
  changed();
}
/** This session's attempts (the saved log may hold more). */
export const logCache: Attempt[] = [];

/* ---------- persistence ---------- */
let saveTimer = 0;
/** Failed log writes stay with their session and are retried on the next save. */
const pendingLogs = new WeakMap<SaveFile, Map<string, Attempt>>();
export function autosave(reason = ''): void {
  if (!G.saves || G.demo || !G.persistent) return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void saveNow(reason), 250);
}
export async function saveNow(reason = ''): Promise<void> {
  // The title screen holds a placeholder hero, not a selected save slot.
  if (G.mode === 'boot' || G.mode === 'title') return;
  if (!G.saves || G.demo || !G.persistent) return;
  const save = G.save, saves = G.saves, slot = G.slot;
  const now = Date.now();
  G.save.playTimeMs += now - G.sessionStart;
  G.sessionStart = now;
  try {
    const pending = pendingLogs.get(save);
    const entries = [...(pending?.values() ?? [])];
    // Enqueue the snapshot immediately: later calls must not overtake this one.
    const writing = saves.save(slot, save);
    const logging = saves.appendLog(slot, entries);
    const [saved] = await Promise.all([writing, logging]);
    for (const entry of entries) pending?.delete(entry.id);
    // A storage acknowledgement is metadata, never a replacement for live state.
    if (G.save === save && G.slot === slot && G.saves === saves && !G.demo) {
      save.savedAt = saved.savedAt;
      document.dispatchEvent(new CustomEvent('rw:saved', { detail: reason }));
    }
  } catch (e) {
    console.warn('save failed', e);
    if (G.save === save) toast('Progress could not be saved. Keep this tab open; the next save will retry.', 'rose');
  }
}
export const playMinutes = (): number => Math.max(1, Math.round((G.save.playTimeMs + Date.now() - G.sessionStart) / 60000));
