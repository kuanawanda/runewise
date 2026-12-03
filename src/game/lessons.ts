import { emergencyHp } from '../hero/balance';
/**
 * Plays the Markdown lessons in curriculum/ and handles defeat.
 *
 * A lesson is a checkpoint: it snapshots the hero and world as it begins. If a
 * battle is lost, the game rewinds to that snapshot, puts the hero back in front
 * of the lesson and replays it in a different variant before they try again.
 * Learning (the learner model, the log, stats, learning tallies) is never rewound.
 */
import { LESSONS, buildRiddle, practiceFor, type Lesson } from '../content/lessons';
import { takeHintOffer } from '../learning/learner';
import type { Riddle } from '../learning/riddles';
import type { SkillId } from '../learning/skills';
import { makeCheckpoint, pickVariant, rewind } from '../save/checkpoint';
import { $, esc } from '../ui/markup';
import { askRiddle } from '../ui/riddle';
import { sfx } from './audio';
import { owlCanvas } from './portraits';
import { G, autosave, bump, changed, flag, hero, learner, recordRiddle, saveNow, setFlag, toast } from './state';
import { endTalk, say } from './talk';

export const lessonDone = (id: string): boolean => flag(`lesson:${id}`);

const lessonOpts = () => ({
  lenses: hero().items.lens, useLens: () => { hero().items.lens--; changed(); }, owl: owlCanvas(), goLabel: 'Answer',
  freeHints: hero().talents.includes('patience') ? 3 : 2,
});

/** A riddle made fresh at the player's current tier, so practice is different every time. */
export const practiceRiddle = (skill: SkillId): Riddle => practiceFor(skill, learner().skills[skill].tier, G.rng);

/**
 * Plays one variant of a lesson: a checkpoint first, then the script. Sets the
 * flag `lesson:<id>` when finished. Story effects (abilities, opening a gate)
 * are up to the caller.
 */
export async function playLesson(id: string): Promise<void> {
  const L = LESSONS[id];
  if (!L) throw new Error(`no lesson "${id}" in curriculum/`);
  if (L.checkpoint) G.save.checkpoint = makeCheckpoint(G.save, L.id, L.title);
  const rec = (G.save.lessons[id] ??= { seen: [], done: 0 });
  const key = pickVariant(L.variants.map(v => v.key), rec.seen, () => G.rng.next());
  rec.seen.push(key);
  const v = L.variants.find(x => x.key === key)!;
  for (const step of v.steps) {
    if (step.type === 'say') { await say(step.who, step.text); continue; }
    endTalk();
    let q: Riddle;
    if (step.type === 'riddle') q = buildRiddle(step.spec, L.title, step.prompt);
    else { const p = practiceRiddle(step.skill); q = { ...p, title: L.title, prompt: step.prompt || p.prompt }; }
    const r = await askRiddle(q, { ...lessonOpts(), offerHint: takeHintOffer(learner(), q.skill) });
    recordRiddle(q, r, `lesson:${id}:${key}`, true);
  }
  endTalk();
  rec.done++;
  bump('lessons');
  setFlag(`lesson:${id}`);
  if (L.checkpoint) toast(`Checkpoint: ${esc(L.title)} · progress saved`, 'teal');
  autosave('lesson');
}

/* ---------- defeat ---------- */

/** Chapter scripts register how to restart each lesson (walk-up lines, gate effects). */
export const RESUME: Record<string, () => Promise<void>> = {};
/** Specialized chapters may preserve completed reading instead of replaying it. */
export const RECOVERY_NOTES: Record<string, string> = {};

function defeatScreen(L: Lesson | undefined, label: string, recoveryNote?: string): Promise<void> {
  const el = $('#defeat');
  el.hidden = false;
  el.innerHTML = `<div class="eyebrow">Defeated</div><h1>Echo carries you to safety</h1>
    <p>${recoveryNote ? esc(recoveryNote) : `You’ll wake up at your last checkpoint, <b>${esc(label)}</b>, and go over ${L ? 'that lesson' : 'it'} again, told a different way.`}</p>
    <p class="dim">Defeat rewinds the adventure to the checkpoint: Glimmer, items and progress since then. Everything you learned stays with you.</p>
    <button type="button" class="bigbtn" id="defeatGo">Back to ${esc(label)}</button>`;
  sfx('bad');
  return new Promise(res => {
    const go = (): void => { window.removeEventListener('keydown', onKey); el.hidden = true; res(); };
    const onKey = (e: KeyboardEvent): void => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); go(); } };
    ($('#defeatGo') as HTMLButtonElement).onclick = go;
    setTimeout(() => window.addEventListener('keydown', onKey), 600);
  });
}

/** After a lost battle: rewind to the checkpoint, respawn, replay its lesson. */
export async function onDefeat(): Promise<void> {
  const cp = G.save.checkpoint;
  bump('defeats');
  if (!cp) { // only possible before the first lesson
    hero().hp = emergencyHp(hero()); changed();
    await say('echo', 'Hoo, that was close! Let’s rest a moment. Up you get.');
    endTalk();
    return;
  }
  const L = LESSONS[cp.id];
  await defeatScreen(L, cp.label, RECOVERY_NOTES[cp.id]);
  rewind(G.save);
  changed();
  const w = G.save.world;
  await G.hooks.goMap!(w.map, w.x, w.y, w.dir);
  G.mode = 'script';
  await say('echo', RECOVERY_NOTES[cp.id] ?? 'Hoo… that one got the better of us. Let’s go over it again, a different way this time. Then we’ll be ready.');
  endTalk();
  if (RESUME[cp.id]) await RESUME[cp.id]!(); else await playLesson(cp.id);
  G.mode = 'explore';
  G.hooks.refreshWorld?.();
  await saveNow('respawn');
}
