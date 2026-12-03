/** Reading cards in the same curriculum review page as the Number Road. */
import type { Beat, ReadingLesson } from '../content/readingTypes';
import { esc } from '../ui/markup';
const raw = import.meta.glob('../../curriculum/*/story-*/**/[0-9]*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const paragraphs = (s: string): string => s.split(/\n\s*\n/).map(p => `<p>${esc(p).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')}</p>`).join('');
const sourcePage = (L: ReadingLesson, page: number): string => `<blockquote class="reading-source">${L.text.pages[page]!.sentences.map(s => `<p>${esc(s)}</p>`).join('')}</blockquote>`;
function beatHtml(L: ReadingLesson, b: Beat): string {
  if (b.type === 'say') return `<b>${esc(b.who)}</b><p>${esc(b.text)}</p>${b.when ? `<details><summary>Alternate reply after choice ${b.when.value + 1}</summary><p>${esc(b.when.text)}</p><code>${esc(b.when.flag)}</code></details>` : ''}`;
  if (b.type === 'read') return `<b>Read · page ${b.page + 1}</b><p>${esc(b.purpose)}</p>${sourcePage(L, b.page)}`;
  if (b.type === 'model') return `<b>Echo models evidence · page ${b.page + 1}, sentence ${b.sentence + 1}</b><p>${esc(b.text)}</p>`;
  if (b.type === 'question') {
    const q = b.question, options = q.evidence ? L.text.pages[q.page]!.sentences : q.options!;
    return `<div class="reading-riddle" data-reading-lesson="${esc(L.id)}" data-question="${esc(q.id)}"><div class="chips"><span class="chip skill">${esc(q.skill)}</span><span class="chip">Page ${q.page + 1}</span></div><h4>${esc(q.prompt)}</h4><div class="reading-options">${options.map((s, i) => `<button type="button" class="ghost" data-reading-option="${i}">${i + 1}. ${esc(s)}</button>`).join('')}</div><p class="fb" role="status"></p><details><summary>Answer key, feedback and hints</summary><p><b>Answer ${q.key + 1}:</b> ${esc(options[q.key]!)}</p><p>${esc(q.success)}</p><ol>${options.map((_, i) => `<li>${i === q.key ? 'Correct' : `${esc(q.feedback[i]!)} <span class="muted">[${esc(q.tags[i]!)}]</span>`}</li>`).join('')}</ol><h4>Free hints</h4><ol>${q.hints.map(h => `<li>${esc(h)}</li>`).join('')}</ol></details></div>`;
  }
  if (b.type === 'choice') return `<b>Character choice · unscored</b><p>${esc(b.prompt)}</p><ol>${b.options.map((s, i) => `<li>${esc(s)}<blockquote>${esc(b.replies[i]!)}</blockquote></li>`).join('')}</ol>`;
  if (b.type === 'battle') return `<b>${b.guided ? L.id==='story-first-thread'?'Guided battle · starts immediately':'Battle · starts immediately' : 'Active spell duel'}</b><p>${esc(b.text)}</p><p><a href="#mechanics-reading">Combat rules and spell effects →</a></p>`;
  if (b.type === 'save') return `<b>Saving throw · ${esc(b.title)}</b><p>${esc(b.text)}</p><p class="muted">Grit + d20 against 10. Either outcome continues.</p>`;
  return `<b>Reflection · unscored</b><p>${esc(b.prompt)}</p><ul>${b.starters.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`;
}
export function readingLessonCard(L: ReadingLesson): string {
  const md = Object.entries(raw).find(([path]) => path.endsWith(L.file))?.[1] ?? '';
  return `<article class="card" id="lesson-${esc(L.id)}"><div class="eyebrow">Story Road · ${L.file.includes("/encounters/")?`Encounter ${L.order} · optional practice`:`Lesson ${L.order} · checkpoint`}</div><h3>${esc(L.heading)}</h3><div class="chips"><span class="chip std">${esc(L.standard)}</span><span class="chip skill">${esc(L.skill)}</span><span class="chip teach">${esc(L.reward)}</span></div><dl class="meta"><dt>Where</dt><dd>${esc(L.place)}</dd><dt>Gate</dt><dd>${esc(L.gate)}</dd><dt>File</dt><dd><code>${esc(L.file)}</code> · <a href="data:text/markdown;charset=utf-8,${encodeURIComponent(md)}" download="${esc(L.file.split('/').at(-1)!)}">Download Markdown</a></dd><dt>Source</dt><dd><a href="${esc(L.text.url)}" target="_blank" rel="noopener noreferrer">${esc(L.text.title)}</a> · ${esc(L.edition)}</dd></dl><div class="notes">${paragraphs(L.notes)}</div><h4>Variant A · ${esc(L.variants[0]!.name)}</h4><ol class="reading-steps">${L.beats.map(b => `<li>${beatHtml(L, b)}</li>`).join('')}</ol>${L.guide ? `<details class="review-help"><summary>Echo’s in-battle guidance · one prompt at a time</summary><dl>${Object.entries(L.guide).map(([phase,text])=>`<dt><b>${esc(phase)}</b></dt><dd>${esc(text)}</dd>`).join('')}</dl></details>` : ''}${L.combat ? `<h4>Combat cards · player-selected attacks and enemy claims</h4>${L.encounter?`<p><b>${esc(L.foe)} · ${L.encounter.hp} HP · ${esc(L.encounter.attackLabel)}</b><br>Story gates require correction before advancing. Optional encounters rotate their cards. Every page remains available before victory. This is a card bank; one playthrough does not use every card.</p>`:''}<p>Word Spark: 6 damage. Thread Link: 12 damage, costs 2 clues, requires an idea and its evidence. Quote Blade: choose Yes, No, or The story doesn’t say; then tap a source phrase if the story settles it. A successful parry earns a clue; a miss costs 3 HP.</p>${L.combat.map(q => `<details class="review-help"><summary>${esc(q.move!)} · ${esc(q.prompt)}</summary>${beatHtml(L, {type: 'question', question: q})}${q.proof === undefined ? '' : `<p><b>Second step · evidence:</b> page ${q.page + 1}, sentence ${q.proof + 1}: ${esc(L.text.pages[q.page]!.sentences[q.proof]!)}${q.proofChoices ? `<br><b>Player goal:</b> ${esc(q.proofPrompt!)}<br><b>Glowing choices:</b> ${q.proofChoices.map((word,i)=>`${i+1}. ${esc(word)}${i===q.proofKey?" ✓":""}`).join(" · ")}` : ""}</p>`}</details>`).join('')}` : ''}<details><summary>Source pages, closing moral and word help</summary>${L.beats.some(b => b.type === 'battle' && b.guided) ? L.text.pages.map((_,i)=>`<h4>Page ${i+1} · revealed during combat</h4>${sourcePage(L,i)}`).join('') : ''}<p>${esc(L.text.moral)}</p><dl>${Object.entries(L.text.glossary).map(([word, gloss]) => `<dt><b>${esc(word)}</b></dt><dd>${esc(gloss)}</dd>`).join('')}</dl></details></article>`;
}
export function handleReadingReviewClick(target: HTMLElement, lessons: ReadingLesson[]): boolean {
  const button = target.closest<HTMLElement>('[data-reading-option]');
  if (!button) return false;
  const box = button.closest<HTMLElement>('[data-reading-lesson]')!;
  const lesson = lessons.find(l => l.id === box.dataset.readingLesson)!;
  const beat = lesson.beats.find(b => b.type === 'question' && b.question.id === box.dataset.question);
  const q = beat?.type === 'question' ? beat.question : lesson.combat?.find(q => q.id === box.dataset.question);
  if (!q) return false;
  const selected = Number(button.dataset.readingOption), ok = selected === q.key;
  const fb = box.querySelector<HTMLElement>('.fb')!;
  fb.className = `fb ${ok ? 'ok' : 'no'}`; fb.textContent = ok ? q.success : q.feedback[selected]!;
  return true;
}
