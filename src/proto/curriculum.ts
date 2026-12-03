import { ENCOUNTER_PASSAGES } from '../chapters/story1/encounters';
/**
 * Curriculum review page: every Chapter 1 lesson (all variants) with playable
 * riddles, the chapter flow, and the game rules, rendered from the same files
 * the game uses (curriculum/*.md and the rules tables). Build:
 *   npx vite build --mode curriculum && node scripts/inline.mjs curriculum
 */
import { mechanicsHtml, showMechanicRoute } from './mechanicsReview';
import { readingLessonList } from '../content/readingLessons';
import { readingLessonCard, handleReadingReviewClick } from './readingReview';
import { CHECKS, FLOW, type CheckInfo } from '../content/chapter1';
import { GRADE4, ROADS } from '../content/campaign';
import { LESSONS, buildRiddle, lessonList, practiceFor, type Lesson, type LessonStep } from '../content/lessons';
import { FOES } from '../game/battle/foes';
import { BOUNTIES, QUESTS } from '../game/quests';
import { DC, successChance } from '../hero/checks';
import { BASE_HP, FIELD_VERBS, GEAR, itemDef, HP_PER_LEVEL, ITEMS, LEVEL_XP, MAX_INSPIRATION, TALENTS, XP_PER_MISS, xpForRiddle } from '../hero/hero';
import { F, type Frac } from '../learning/fraction';
import { makeRng } from '../learning/rng';
import type { Riddle } from '../learning/riddles';
import { SKILLS, STATS, type SkillId, type StatId, type Tier } from '../learning/skills';
import { LEARNING_COUNTERS } from '../save/checkpoint';
import { esc, markup } from '../ui/markup';

// Chapters register their lesson riddle formats, practice generators and speakers in skills.ts.
import.meta.glob('../chapters/*/skills.ts', { eager: true });

const REPO = 'https://github.com/kuanawanda/runewise';
const SPEAKER_NAME: Record<string, string> = { echo: 'Echo', wren: 'Wren', hollis: 'Elder Hollis', warden: 'Shrine Warden', tamsin: 'Tamsin', fennick: 'Fennick', gloom: 'Gloomshard', hero: 'Player' };
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const sign = (n: number): string => (n >= 0 ? `+${n}` : String(n));
const app = document.getElementById('app')!;

/* ---------- Markdown notes (just what the lesson notes use) ---------- */
function mdInline(t: string): string {
  return markup(t.replace(/\*\*([^*]+)\*\*/g, '\u0001$1\u0002')).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
}
const mdBlock = (t: string): string => t.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${mdInline(p.replace(/\n/g, ' '))}</p>`).join('');

/* ---------- playable riddles ---------- */
const RIDDLES = new Map<string, Riddle>();
let rid = 0;
function riddleHtml(q: Riddle, label: string, cls = ''): string {
  const id = `r${rid++}`;
  RIDDLES.set(id, q);
  let k = 0;
  const expr = markup(q.expr).replace(/%(\d)/g, (_, i: string) => {
    const b = q.blanks[Number(i)]!;
    const n = `<input inputmode="numeric" aria-label="top number" data-b="${k}" data-p="n">`;
    const d = b.den ? `<span class="fixed">${b.den}</span>` : `<input inputmode="numeric" aria-label="bottom number" data-b="${k}" data-p="d">`;
    k++;
    return `<span class="blank" data-den="${b.den ?? ''}">${n}${d}</span>`;
  });
  return `<div class="riddle ${cls}" data-rid="${id}">
    <div class="rh"><b>${esc(label)}</b><span class="chip skill">${esc(SKILLS[q.skill].label)}</span></div>
    <div>${markup(q.prompt)}</div>
    <div class="expr">${expr}</div>
    <div class="row"><button type="button" class="act" data-check>Check</button><button type="button" class="ghost" data-show>Show answer</button></div>
    <div class="fb" aria-live="polite"></div>
    <details class="hints"><summary>Echo’s hints and the worked example</summary><ol>${q.hints.map(h => `<li>${markup(h)}</li>`).join('')}</ol></details>
  </div>`;
}
function checkRiddle(box: HTMLElement, reveal = false): void {
  const q = RIDDLES.get(box.dataset.rid!)!;
  const fb = box.querySelector('.fb')!;
  const blanks = [...box.querySelectorAll<HTMLElement>('.blank')];
  if (reveal) {
    const D = q.answer.d;
    const vals: Frac[] = q.blanks.length === 3 ? [F((q.parts[0]!.n * D) / q.parts[0]!.d, D), F((q.parts[1]!.n * D) / q.parts[1]!.d, D), q.answer] : [q.answer];
    blanks.forEach((b, i) => { b.querySelector<HTMLInputElement>('[data-p="n"]')!.value = String(vals[i]!.n); const d = b.querySelector<HTMLInputElement>('[data-p="d"]'); if (d) d.value = String(vals[i]!.d); });
  }
  const raw = blanks.map(b => [b.querySelector<HTMLInputElement>('[data-p="n"]')!.value.trim(), b.dataset.den || b.querySelector<HTMLInputElement>('[data-p="d"]')!.value.trim()]);
  if (raw.some(([n, d]) => !/^\d+$/.test(n!) || !/^\d+$/.test(d!) || Number(d) === 0)) { fb.className = 'fb no'; fb.textContent = 'Fill in every box with a whole number first.'; return; }
  const values = raw.map(([n, d]) => F(Number(n), Number(d)));
  const r = q.check(values);
  fb.className = `fb ${r.ok ? 'ok' : 'no'}`;
  fb.innerHTML = markup(r.msg) + (!r.ok ? `<span class="tag">${r.partial ? 'counts as needing help' : `mistake: ${r.mistake}`}</span>` : '');
}

/* ---------- lessons ---------- */
function stepHtml(L: Lesson, s: LessonStep, vi: string): string {
  if (s.type === 'say') {
    const who = s.who ? SPEAKER_NAME[s.who] ?? s.who : '';
    return `<div class="line ${s.who ? '' : 'narr'}"><span class="who ${s.who ?? ''}">${esc(who || 'Narrator')}</span><span class="txt">${markup(s.text.replace(/\{name\}/g, 'Robin'))}</span></div>`;
  }
  if (s.type === 'riddle') return `<div class="line"><span class="who">Riddle</span>${riddleHtml(buildRiddle(s.spec, L.title, s.prompt), `${L.title} · ${s.source}`)}</div>`;
  return `<div class="line"><span class="who">Practice</span><div data-practice="${s.skill}" data-prompt="${esc(s.prompt)}" data-title="${esc(L.title)}" data-v="${vi}">${practiceHtml(s.skill, s.prompt, L.title, 2, 1)}</div></div>`;
}
function practiceHtml(skill: SkillId, prompt: string, title: string, tier: Tier, seed: number): string {
  const q = { ...practiceFor(skill, tier, makeRng(seed * 7919 + tier)), title, prompt: prompt || '' };
  return `<div class="small muted" style="margin-bottom:6px">Made fresh for each player at their level, so this one is different every time. Example at level
      ${([1, 2, 3] as Tier[]).map(t => `<button type="button" class="ghost" data-tier="${t}" ${t === tier ? 'aria-pressed="true" style="font-weight:900;border-color:var(--teal)"' : ''}>${t}</button>`).join(' ')}
      <button type="button" class="ghost" data-again="${seed + 1}" data-cur="${tier}">Another</button> <span class="muted">(${esc(SKILLS[skill].tiers[tier - 1]!)})</span></div>
    ${riddleHtml(q, `${title} · practice`, 'practice')}`;
}
function lessonCard(L: Lesson, i: number): string {
  const tabs = L.variants.map((v, k) => `<button type="button" role="tab" data-vt="${L.id}:${v.key}" aria-selected="${k === 0}">Variant ${esc(v.key)} · ${esc(v.name)}</button>`).join('');
  const bodies = L.variants.map((v, k) => `<div class="script" data-vb="${L.id}:${v.key}" ${k ? 'hidden' : ''}>${v.steps.map(s => stepHtml(L, s, v.key)).join('')}</div>`).join('');
  return `<article class="card" id="lesson-${L.id}">
    <div class="eyebrow">Lesson ${i + 1}${L.checkpoint ? ' · checkpoint' : ''}</div>
    <h3>${esc(L.heading || L.title)}</h3>
    <div class="chips"><span class="chip std">${esc(L.standard)}</span><span class="chip skill">${esc(SKILLS[L.skill].label)}</span>${L.teaches ? `<span class="chip teach">Unlocks ${esc(L.teaches)}</span>` : ''}${L.checkpoint ? '<span class="chip cp">Checkpoint</span>' : ''}</div>
    <dl class="meta"><dt>Where</dt><dd>${esc(L.place)}</dd><dt>Gate</dt><dd>${esc(L.gate)}</dd><dt>File</dt><dd><a class="edit" href="${REPO}/blob/main/${L.file}" target="_blank" rel="noopener">${esc(L.file)}</a> · <a class="edit" href="${REPO}/edit/main/${L.file}" target="_blank" rel="noopener">edit on GitHub</a></dd></dl>
    <div class="notes">${mdBlock(L.notes)}</div>
    <div class="vtabs" role="tablist">${tabs}</div>${bodies}
  </article>`;
}

/* ---------- rules ---------- */
function checksTable(): string {
  const rows = (Object.values(CHECKS) as CheckInfo[]).map(c => `<tr><td><b>${esc(c.title)}</b><div class="muted small">${esc(c.where)}</div></td><td>${c.stat}</td><td class="num">${c.dc}</td><td>${esc(c.success)}${c.crit ? `<div class="muted small">Natural 20: ${esc(c.crit)}</div>` : ''}</td><td>${esc(c.fail)}</td></tr>`).join('');
  return `<div class="scroll"><table><thead><tr><th>Check</th><th>Stat</th><th class="num">DC</th><th>Success</th><th>Failure</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function oddsTable(): string {
  const bonuses = [0, 1, 2, 3, 4];
  const dcs: [string, number][] = [['Easy', DC.easy], ['Medium', DC.medium], ['Hard', DC.hard], ['Epic', DC.epic]];
  return `<div class="scroll"><table><thead><tr><th>Target (DC)</th>${bonuses.map(b => `<th class="num">bonus ${sign(b)}</th>`).join('')}</tr></thead><tbody>
    ${dcs.map(([n, dc]) => `<tr><td><b>${n}</b> ${dc}</td>${bonuses.map(b => `<td class="num">${pct(successChance(b, dc))} <span class="muted">→ ${pct(successChance(b, dc, true))}</span></td>`).join('')}</tr>`).join('')}
  </tbody></table></div><p class="small muted">Chance to succeed with one d20, then (→) with advantage: roll two, keep the higher. A natural 20 always succeeds, a natural 1 always fails.</p>`;
}
function foesTable(): string {
  const mode: Record<string, string> = { like: 'Rune Combo (same denominators)', unlike: 'Twin Strike (different denominators)', trial: 'Three seals (one riddle each)' };
  return `<div class="scroll"><table><thead><tr><th>Foe</th><th>How to beat it</th><th class="num">Hits for</th><th class="num">XP</th><th class="num">Glimmer</th><th>Drop</th></tr></thead><tbody>
    ${Object.entries(FOES).map(([, f]) => `<tr><td><b>${esc(f.name)}</b>${f.veil ? ' <span class="muted small">(disguised: True Sight first)</span>' : ''}${f.phases ? ` <span class="muted small">(${f.phases} phases)</span>` : ''}</td><td>${mode[f.mode] ?? f.mode}</td><td class="num">${f.atk[0]}–${f.atk[1]} HP</td><td class="num">${f.xp}</td><td class="num">${f.glimmer[0]}${f.glimmer[1] !== f.glimmer[0] ? `–${f.glimmer[1]}` : ''}</td><td>${f.drop ? itemDef(f.drop).name : ''}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function rulesHtml(): string {
  const lv = LEVEL_XP.slice(1, 11).map(x => `<td class="num">${x}</td>`).join('');
  return `<div class="grid2">
    <div class="card rule"><h3>Two kinds of progress</h3>
      <p><b>Level and XP</b> come from effort. They raise max HP (${BASE_HP} at level 1, +${HP_PER_LEVEL} per level) and give a talent pick.</p>
      <p><b>Stats</b> also reflect adventure progression and practice rewards. Supported trials are not validated mastery assessments. The Story Road opening does not raise Eloquence for completion.</p></div>
    <div class="card rule"><h3>XP per riddle</h3>
      <div class="scroll"><table><tbody>
        <tr><td>Solved on the first try</td><td class="num">${xpForRiddle('ok')}</td></tr>
        <tr><td>Solved with a hint or after a miss</td><td class="num">${xpForRiddle('hint')}</td></tr>
        <tr><td>Named in simplest form when not required</td><td class="num">+${xpForRiddle('ok', true) - xpForRiddle('ok')}</td></tr>
        <tr><td>Effort per completed question interaction (capped)</td><td class="num">${XP_PER_MISS}</td></tr>
      </tbody></table></div>
      <p class="small muted">A miss still counts for something, but guessing earns far less than solving.</p></div>
  </div>
  <div class="card"><h3>Level curve</h3><div class="scroll"><table><thead><tr><th>Level</th>${LEVEL_XP.slice(1, 11).map((_, i) => `<th class="num">${i + 2}</th>`).join('')}</tr></thead><tbody><tr><td>Total XP</td>${lv}</tr></tbody></table></div></div>
  <div class="card rule"><h3>Defeat and checkpoints · Number Road</h3>
    <p>Every lesson is a checkpoint, saved as the lesson begins. Losing a battle (0 HP) shows a short “Echo carries you to safety” screen, then rewinds to the last checkpoint: the hero stands in front of the lesson again and takes it in a <b>different variant</b> before going on.</p>
    <p><b>Rewinds:</b> Glimmer, items, XP, level, chests, quests and the map since the checkpoint. <b>Kept:</b> the learner model and the full learning log, the hero’s stats, which variants the player has seen, and the learning tallies (${LEARNING_COUNTERS.join(', ')}). Finishing a checkpoint lesson restores HP.</p></div>
  <div class="card rule"><h3>Riddles get harder (and easier) on their own</h3>
    <p>Each skill has three tiers. Three right in a row moves a skill up a tier; misses move the estimate down, and after a couple of misses Echo offers a hint before you ask.</p>
    <div class="scroll"><table><thead><tr><th>Skill</th><th>Tier 1</th><th>Tier 2</th><th>Tier 3</th></tr></thead><tbody>${(Object.keys(SKILLS) as SkillId[]).filter(k => ['simplify', 'addLike', 'addUnlike'].includes(k)).map(k => `<tr><td><b>${esc(SKILLS[k].label)}</b></td>${SKILLS[k].tiers.map(t => `<td>${esc(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
  <div class="card rule"><h3>Dice checks</h3>
    <p>Optional shortcuts and secrets use a d20 + the stat’s bonus (stat ÷ 2, rounded down) + gear and talents, against a target number. Learning tilts the odds: solving a quick <b>Focus</b> riddle right on the first try, or spending <b>Inspiration</b> ✦ (max ${MAX_INSPIRATION}), gives advantage. A failed check can be retried after the next battle win. Dice never block the main quest.</p>
    ${oddsTable()}
    <h3 style="margin-top:14px">Chapter 1 checks</h3>${checksTable()}
    <h3 style="margin-top:14px">What each stat does in the world</h3>
    <div class="scroll"><table><tbody>${(Object.keys(STATS) as StatId[]).map(s => `<tr><td><b>${s}</b></td><td>${esc(STATS[s])}</td><td><b>${FIELD_VERBS[s].verb}</b>: ${esc(FIELD_VERBS[s].desc)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card rule"><h3>Foes · Number Road</h3><p>A foe’s health is a fraction bar. A hit that matches its health exactly is a <b>Perfect Strike</b>: bonus Glimmer and Shard Dust, and every second one earns Inspiration. Foes strike back after every turn, so misses cost HP.</p>${foesTable()}</div>
  <div class="grid2">
    <div class="card rule"><h3>Glimmer ◆: what it buys</h3><p class="small muted">Earned in play only. There is no way to buy it.</p>
      <div class="scroll"><table><tbody>${Object.values(ITEMS).filter((i): i is NonNullable<typeof i> => !!i?.price).map(i => `<tr><td><b>${esc(i.name)}</b><div class="muted small">${esc(i.desc)}</div></td><td class="num">${i.price}</td></tr>`).join('')}
      ${Object.values(GEAR).filter(g => g.price).map(g => `<tr><td><b>${esc(g.name)}</b><div class="muted small">${esc(g.desc)}</div></td><td class="num">${g.price}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted">Gear helps dice checks and HP, never riddles, so friends at different levels can play together fairly.</p></div>
    <div class="card rule"><h3>Talents (one per level-up)</h3><div class="scroll"><table><tbody>${Object.values(TALENTS).map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${esc(t.desc)}</td></tr>`).join('')}</tbody></table></div></div>
  </div>
  <div class="card rule"><h3>Quests and bounties</h3><div class="scroll"><table><thead><tr><th>Quest</th><th>Kind</th><th>Steps</th><th>Reward</th></tr></thead><tbody>
    ${Object.values(QUESTS).map(q => `<tr><td><b>${esc(q.title)}</b><div class="muted small">${esc(q.giver)}</div></td><td>${q.kind}</td><td>${q.steps.length > 2 ? `${q.steps.length} steps` : q.steps.map(esc).join(' ')}</td><td>${q.reward ? [q.reward.glimmer ? `${q.reward.glimmer} ◆` : '', q.reward.xp ? `${q.reward.xp} XP` : '', ...Object.entries(q.reward.items ?? {}).map(([k, n]) => `${n} ${itemDef(k as keyof typeof ITEMS).name}`), q.reward.inspiration ? `${q.reward.inspiration} ✦` : ''].filter(Boolean).join(', ') : ''}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">Bounties (${BOUNTIES.length}) are short practice goals on the village board; they’re where spaced review will live.</p></div>`;
}

/* ---------- overview and grade map ---------- */
function flowHtml(): string {
  return `<ol class="flow">${FLOW.map(b => {
    const L = b.kind === 'lesson' && b.ref ? LESSONS[b.ref] : undefined;
    return `<li><span class="k ${b.kind}">${b.kind}</span><div><span class="where">${esc(b.where)}</span> · ${L ? `<a href="#lesson-${L.id}"><b>${esc(L.title)}</b></a>: ` : ''}${esc(b.what)}</div></li>`;
  }).join('')}</ol>`;
}
function gradeHtml(): string {
  const req = Object.entries(GRADE4.finale.requires).map(([s, v]) => `${s} ${v}`).join(', ');
  return `<p class="muted">${esc(GRADE4.premise)} Each subject is its own road out of ${esc(GRADE4.hub)}, so math, reading, science and history can each follow the class’s pacing. All roads end at <b>${esc(GRADE4.finale.name)}</b>, whose doors need ${req} (draft numbers).</p>
    ${ROADS.map(r => {
      const chs = GRADE4.chapters.filter(c => c.road === r.id);
      return `<div class="road" style="--c:${r.color}"><h4>${esc(r.name)} · ${esc(r.subject)} <span class="muted small">raises ${r.stat}</span></h4>
        ${chs.map(c => `<div class="small"><b>Ch. ${c.n} ${esc(c.region)}</b> (${c.status}) · ${esc(c.focus)} <span class="muted">${esc(c.standards)} · ~${c.weeks} wk</span></div>`).join('') || '<div class="small muted">No units planned yet.</div>'}</div>`;
    }).join('')}
    <p class="small muted">Gaps are visible on purpose: the reading and history roads need more units to run all year alongside math. Standards are a first draft for a teacher to check.</p>`;
}

/* ---------- page ---------- */
const lessons = lessonList();
const readingLessons = readingLessonList();
const chapterNums = [...new Set(lessons.map(l => l.chapter))].sort((a, b) => a - b);
const regionOf = (n: number): string => GRADE4.chapters.find(c => c.road === 'math' && c.n === n)?.region ?? `Chapter ${n}`;
const indexLink = (id: string, title: string, detail: string, n: number): string => `<a class="lesson-index-card" href="#lesson-${esc(id)}"><span class="lesson-number">${n}</span><span><b>${esc(title)}</b><small>${esc(detail)}</small></span><span aria-hidden="true">→</span></a>`;
app.innerHTML = `<header class="top">
    <div class="eyebrow">Runewise · curriculum review</div>
    <h1>Grade 4 curriculum</h1>
    <p class="lede">Explore each road’s combat abilities or choose a lesson to review its story, questions and hints.</p>
  </header>
  <nav class="tabs road-tabs" aria-label="Choose a road or reference"><a href="#reading" data-road="reading">Story Road <small>Reading · ${readingLessons.length} lessons</small></a><a href="#math" data-road="math">Number Road <small>Math · ${lessons.length} lessons</small></a><a href="#mechanics" data-road="mechanics">Combat & abilities <small>Moves · effects · design notes</small></a><a href="#rules" data-road="rules">Game rules</a><a href="#grade" data-road="grade">Whole grade</a></nav>
  <div class="lesson-toolbar" id="lesson-toolbar" hidden><a id="back-to-road" href="#reading">← All reading lessons</a><label>Jump to lesson <select id="lesson-jump" aria-label="Jump to lesson"></select></label><a id="lesson-mechanics" href="#mechanics-reading">Combat & abilities →</a><div class="lesson-paging"><a id="previous-lesson">← Previous</a><a id="next-lesson">Next →</a></div></div>
  <section id="reading" data-review-view="reading"><div data-review-index="reading"><div class="review-intro"><div><div class="eyebrow">Reading & writing</div><h2>Story Road · The Story Loom</h2><p>Three connected adventures: learn the reading spells, help a small ally, then challenge the Margin Mimic.</p></div><span class="review-count">3 lessons</span></div><a class="mechanic-entry" href="#mechanics-reading"><b>Explore Story Road combat & abilities →</b><span>Quote Blade · Thread Link · Word Spark · Items</span></a><a class="mechanic-entry" href="#reading-encounters"><b>Review the roaming encounter bank</b><span>Passages · answer explanations · source links</span></a><div class="lesson-index">${readingLessons.map((l, i) => indexLink(l.id, l.title, l.text.title, i + 1)).join('')}</div><details class="review-help"><summary>About these lessons and how to review</summary><p>Both roads load their lessons from Markdown. Reading uses original published passages, evidence selection, choices and reflections. These opening adventures have one Variant A and resume after a rescue.</p><p>Each lesson includes a Markdown download. Describe suggested edits in chat, using its lesson title and question. The reading files have not been published to GitHub yet.</p></details></div>${readingLessons.map(readingLessonCard).join('')}<section id="reading-encounters"><h2>Roaming encounter bank</h2><p>12 source excerpts · 60 authored challenges · 12 enemies on the maps. These are short optional fights between story gates. Once all passages have appeared, repeats are review.</p>${ENCOUNTER_PASSAGES.map(l=>`<details class="review-help"><summary>${l.text.title} · passage ${l.order} · ${l.text.pages[0]!.sentences.join(" ").split(/\s+/).length} words</summary>${readingLessonCard(l).replace(`id="lesson-${l.id}"`,`id="encounter-${l.id}"`)}</details>`).join('')}</section></section>
  <section id="math" data-review-view="math" hidden><div data-review-index="math"><div class="review-intro"><div><div class="eyebrow">Math</div><h2>The Number Road</h2><p>Choose a chapter and lesson. Each lesson includes its alternate replay variants and playable practice questions.</p></div><span class="review-count">${lessons.length} lessons</span></div><a class="mechanic-entry" href="#mechanics-math"><b>Explore Number Road combat & abilities →</b><span>True Sight · Rune Combo · Twin Strike · chapter-specific moves</span></a>${chapterNums.map(n => `<h3 class="chaphead">Chapter ${n} · ${esc(regionOf(n))}</h3><div class="lesson-index">${lessons.filter(l => l.chapter === n).map((l, i) => indexLink(l.id, l.title, SKILLS[l.skill].label, i + 1)).join('')}</div>`).join('')}<details id="flow" class="review-help"><summary>Whisperwood chapter flow</summary><div class="card">${flowHtml()}</div></details><details class="review-help"><summary>How to review or edit a math lesson</summary><p>Open a lesson to switch variants, try a riddle or view its hints. Its file link opens the Markdown on GitHub. You can also describe changes in chat.</p></details></div><div id="lessons">${chapterNums.map(n => lessons.filter(l => l.chapter === n).map(lessonCard).join('')).join('')}</div></section>
  <section id="mechanics" data-review-view="mechanics" hidden>${mechanicsHtml()}</section>
  <section id="rules" data-review-view="rules" hidden><h2>Game rules</h2><p><a href="#mechanics">Combat & abilities: named moves and road-specific design notes →</a></p><div class="card"><h3>Story Road encounters</h3><p>Every Story Road battle uses active spell choice: Word Spark deals 6 damage, Thread Link deals 12 and spends two clues, and Quote Blade parries enemy claims to earn clues. The Ink Imp has 30 HP. Hints are free. Later story gates require correct answers before advancing. Twelve roaming enemies draw from a separate bank of twelve original passages.</p><p>A missed attack does no damage; a missed parry costs 3 HP. At zero HP, the hero recovers half health. Honey Buns restore up to 15 HP and use a turn. Wrong answers explain the correction; success uses sound and animation. Saving throws change the scene, but either outcome continues. Choices and reflections are unscored.</p><a href="#reading">Review the reading lessons →</a></div><details class="review-help"><summary>Shared progression and Number Road mechanics</summary>${rulesHtml()}</details></section>
  <section id="grade" data-review-view="grade" hidden><h2>The whole grade</h2><div class="card">${gradeHtml()}</div></section>`;

const reviewItems = [
  ...readingLessons.map(l => ({ id: l.id, title: l.title, road: 'reading', group: 'The Story Loom' })),
  ...lessons.map(l => ({ id: l.id, title: l.title, road: 'math', group: regionOf(l.chapter) })),
];
function showReviewRoute(scroll = false): void {
  const hash = location.hash.slice(1);
  const item = reviewItems.find(l => `lesson-${l.id}` === hash);
  const road = item?.road ?? (hash === 'mechanics' || hash.startsWith('mechanics-') ? 'mechanics' : hash === 'math' || hash === 'lessons' || hash === 'flow' ? 'math' : hash === 'rules' || hash === 'grade' ? hash : 'reading');
  app.querySelectorAll<HTMLElement>('[data-review-view]').forEach(el => { el.hidden = el.dataset.reviewView !== road; });
  app.querySelectorAll<HTMLElement>('[data-review-index]').forEach(el => { el.hidden = !!item; });
  app.querySelectorAll<HTMLElement>('article[id^="lesson-"]').forEach(el => { el.hidden = !item || el.id !== `lesson-${item.id}`; });
  app.querySelectorAll<HTMLAnchorElement>('nav.road-tabs a').forEach(a => { if (a.dataset.road === road) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const toolbar = document.getElementById('lesson-toolbar')!;
  toolbar.hidden = !item;
  if (item) {
    const siblings = reviewItems.filter(l => l.road === road), index = siblings.indexOf(item);
    const back = document.getElementById('back-to-road') as HTMLAnchorElement;
    (document.getElementById('lesson-mechanics') as HTMLAnchorElement).href = `#mechanics-${road}`;
    back.href = `#${road}`; back.textContent = `← All ${road === 'reading' ? 'reading' : 'math'} lessons`;
    const jump = document.getElementById('lesson-jump') as HTMLSelectElement;
    jump.innerHTML = siblings.map(l => `<option value="${esc(l.id)}" ${l.id === item.id ? 'selected' : ''}>${esc(l.group)} · ${esc(l.title)}</option>`).join('');
    for (const [id, sibling] of [['previous-lesson', siblings[index - 1]], ['next-lesson', siblings[index + 1]]] as const) {
      const a = document.getElementById(id) as HTMLAnchorElement;
      a.hidden = !sibling;
      if (sibling) { a.href = `#lesson-${sibling.id}`; a.setAttribute('aria-label', `${id === 'previous-lesson' ? 'Previous' : 'Next'} lesson: ${sibling.title}`); }
    }
  }
  const mechanic = road === 'mechanics' ? showMechanicRoute(hash) : null;
  document.getElementById('reading-encounters')!.hidden=!!item;
  const target = item ? toolbar : hash==='reading-encounters'?document.getElementById('reading-encounters')!:mechanic ?? document.getElementById(road)!;
  if (hash === 'flow') (document.getElementById('flow') as HTMLDetailsElement).open = true;
  if (scroll || hash) target.scrollIntoView({ block: 'start' });
  if (scroll) {
    const heading = item ? document.querySelector<HTMLElement>(`#lesson-${item.id} h3`) : target.querySelector<HTMLElement>('h2, summary');
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
  document.title = item ? `${item.title} · RuneWise review` : `${road === 'reading' ? 'Story Road' : road === 'math' ? 'Number Road' : road === 'mechanics' ? 'Combat & abilities' : road === 'rules' ? 'Game rules' : 'Whole grade'} · RuneWise review`;
}
document.getElementById('lesson-jump')!.addEventListener('change', e => { location.hash = `lesson-${(e.target as HTMLSelectElement).value}`; });
window.addEventListener('hashchange', () => showReviewRoute(true));
showReviewRoute();

app.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (handleReadingReviewClick(t, [...readingLessons,...ENCOUNTER_PASSAGES])) return;
  const vt = t.closest<HTMLElement>('[data-vt]');
  if (vt) {
    const [id] = vt.dataset.vt!.split(':');
    app.querySelectorAll<HTMLElement>(`[data-vt^="${id}:"]`).forEach(b => b.setAttribute('aria-selected', String(b === vt)));
    app.querySelectorAll<HTMLElement>(`[data-vb^="${id}:"]`).forEach(b => (b.hidden = b.dataset.vb !== vt.dataset.vt));
    return;
  }
  const box = t.closest<HTMLElement>('[data-rid]');
  if (box && t.closest('[data-check]')) { checkRiddle(box); return; }
  if (box && t.closest('[data-show]')) { checkRiddle(box, true); return; }
  const pr = t.closest<HTMLElement>('[data-practice]');
  if (pr && (t.dataset.tier || t.dataset.again)) {
    const tier = Number(t.dataset.tier ?? t.dataset.cur) as Tier, seed = Number(t.dataset.again ?? 1);
    pr.innerHTML = practiceHtml(pr.dataset.practice as SkillId, pr.dataset.prompt!, pr.dataset.title!, tier, seed);
  }
});
app.addEventListener('keydown', e => {
  const box = (e.target as HTMLElement).closest<HTMLElement>('[data-rid]');
  if (box && e.key === 'Enter') { e.preventDefault(); checkRiddle(box); }
});
