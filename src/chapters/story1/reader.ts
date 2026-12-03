import './reader.css';
import { heroBattleSvg, bgForest } from '../../art/battlers';
import { appearanceOf } from '../../hero/hero';
import { svg } from '../../art/cel';
import { checkBonuses } from '../../hero/hero';
import { rollCheck, successChance } from '../../hero/checks';
import { F } from '../../learning/fraction';
import type { Riddle } from '../../learning/riddles';
import type { RiddleResult } from '../../ui/riddle';
import { esc } from '../../ui/markup';
import { mount } from './modal';
import { Narrator } from './narration';
import { playActiveBattle } from './activeBattle';
import { lanternHtml, bindLantern, collectedWordsHtml } from './lantern';
import { sfx } from '../../game/audio';
import { G, bump, changed, counter, flag, giveGlimmer, hero, recordRiddle, saveNow, setFlag, world } from '../../game/state';
import { STORY_LESSONS, checkStoryAnswer, questionOptions, type Question, type StoryLesson } from './content';
import { foeArt, nibArt, portraitArt } from './art';

export const progressKey = (id: string): string => `story:beat:${id === 'story-first-thread' ? 'guided-v3:' : 'active-v1:'}${id}`;
const readKey = (id: string): string => `story:read:${id}`;
const qKey = (q: Question, part: string): string => `story:${q.id}:${part}`;
const noteKey = (id: string): string => `story:reflection:${id}`;

/** Adapter to the realm's existing, durable learning log. Choices include the
 * actual source sentences, so the evidence selection remains reconstructable. */
export function storyRiddle(L: StoryLesson, q: Question): Riddle {
  return {
    kind: q.evidence ? 'storyEvidence' : 'storyChoice', skill: q.skill,
    title: `${L.text.title} · ${q.id} · ${L.text.url}`,
    prompt: q.prompt, expr: '', blanks: [], parts: [], answer: F(q.key, 1),
    choices: questionOptions(L.text, q), hints: q.hints,
    check: ([v]) => {
      const result = checkStoryAnswer(q, v?.n ?? -1);
      return result.ok ? { ok: true, msg: result.msg } : { ok: false, msg: result.msg, mistake: result.mistake! };
    },
  };
}

export async function playStoryLesson(L: StoryLesson): Promise<boolean> {
  const oldMode = G.mode;
  G.mode = 'script';
  let beatIndex = Math.min(counter(progressKey(L.id)), L.beats.length);
  const first = L.beats[beatIndex];
  if (first?.type === 'battle' && first.guided) {
    const won = flag(`story:combat:v2:${L.id}:won`) || await playActiveBattle(L);
    if (!won) { G.mode = oldMode; return false; }
    beatIndex++; world().counters[progressKey(L.id)] = beatIndex;
    world().counters[readKey(L.text.id)] = L.text.pages.length;
    changed(); await saveNow('guided-battle-complete');
  }
  if (beatIndex >= L.beats.length) { G.mode = oldMode; return true; }
  const view = mount(L.title), root = view.root;
  let page = Math.max(0, counter(readKey(L.text.id)) - 1);
  let selected = -1, feedback = '', wrongFeedback = false, closing = false;
  let entries: RiddleResult['entries'] = [], mistakes: string[] = [], wrong = 0, start = performance.now();
  let journalOpen = false, speaking = false;
  const narrator = new Narrator(() => {
    speaking = narrator.active;
    if (!closing) { const id = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).id : ''; render(); if (id) root.querySelector<HTMLElement>(`#${id}`)?.focus({preventScroll:true}); }
  });
  let impact: 'hit' | 'hurt' | 'block' | 'rescue' | '' = '';
  const spell = (q: Question): string => q.evidence ? 'Quote Blade' : q.skill === 'wordContext' ? 'Word Spark' : 'Thread Link';
  const battleHealth = (): { hp: number; max: number } => {
    const questions = L.beats.filter(b => b.type === 'question');
    return { hp: questions.filter(b => b.type === 'question' && !flag(qKey(b.question, 'solved'))).length * 10, max: questions.length * 10 };
  };
  const healthBar = (name: string, hp: number, max: number, enemy = false): string => `<div class="sr-health ${enemy ? 'sr-enemy-health' : ''}"><div><b>${esc(name)}</b><span>${hp} / ${max} HP</span></div><div class="sr-hp-track" role="progressbar" aria-label="${enemy ? 'Enemy' : 'Your'} HP" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${hp}"><i style="width:${100 * hp / max}%"></i></div></div>`;
  const arena = (q: Question): string => {
    const { hp, max } = battleHealth(), solved = flag(qKey(q, 'solved'));
    const status = impact === 'block' ? 'Blocked!' : impact === 'hurt' ? 'Ink attack! −3 HP' : impact === 'rescue' ? 'Nib to the rescue!' : solved ? hp ? 'Spell hit! −10 HP' : 'Victory!' : 'Your turn';
    return `<section class="sr-arena" data-impact="${impact}" aria-label="Battle arena">
      <div class="sr-fighter sr-party">${healthBar(hero().name + ' + Nib', hero().hp, hero().maxHp)}<div class="sr-sprite" aria-hidden="true">${svg(180, 160, nibArt())}</div></div>
      <div class="sr-battle-status"><strong role="status">${status}</strong><span>${hp === 0 ? 'The scene is safe' : 'Each correct spell deals 10 damage'}</span><div class="sr-spell-trail" aria-hidden="true">✦ ━━━ ✦</div></div>
      <div class="sr-fighter sr-enemy">${healthBar(L.foe, hp, max, true)}<div class="sr-sprite" aria-hidden="true">${svg(180, 160, foeArt(L.id, hp === 0))}</div></div>
    </section>`;
  };
  let resolve!: (done: boolean) => void;
  const result = new Promise<boolean>(r => { resolve = r; });
  const current = () => L.beats[beatIndex];
  const currentQuestion = (): Question | undefined => { const b = current(); return b?.type === 'question' ? b.question : undefined; };
  const persisted = (): void => { changed(); void saveNow('story-beat'); };
  const support = (q: Question): boolean => counter(qKey(q, 'hints')) > 0 || flag(qKey(q, 'supported')) || flag(`story:audio:${L.text.id}`) || (q.targetWord ? flag(`story:gloss:${L.text.id}:${q.targetWord}`) : false);
  const record = (q: Question, solved: boolean): void => {
    const helped = support(q);
    recordRiddle(storyRiddle(L, q), { solved, outcome: solved ? wrong || helped ? 'hint' : 'ok' : 'bad', tidy: false,
      wrong, hintsUsed: counter(qKey(q, 'hints')), usedLens: false, entries, mistakes, ms: performance.now() - start }, `lesson:${L.id}:${q.id}`, true);
  };
  const close = async (done = false): Promise<void> => {
    if (closing) return;
    closing = true;
    const q = currentQuestion();
    if (q && !flag(qKey(q, 'solved')) && entries.length) { record(q, false); setFlag(qKey(q, 'supported')); }
    await saveNow('story-pause');
    narrator.dispose(); view.close(); G.mode = oldMode; resolve(done);
  };
  root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); void close(); } });
  const advance = (): void => {
    if (closing) return;
    beatIndex++; world().counters[progressKey(L.id)] = beatIndex;
    selected = -1; feedback = ''; wrongFeedback = false; entries = []; mistakes = []; wrong = 0; start = performance.now();
    narrator.stop(false); speaking = false;
    enterBeat(); persisted(); render(true);
  };
  const enterBeat = (): void => {
    const b = current();
    if (!b) { void close(true); return; }
    if ('page' in b && b.page !== undefined) page = b.page;
    if (b.type === 'question') { page = b.question.page; if (flag(qKey(b.question, 'solved'))) feedback = b.question.success; }
    if (b.type === 'read' || b.type === 'model') world().counters[readKey(L.text.id)] = Math.max(counter(readKey(L.text.id)), b.page + 1);
  };
  const speak = (): void => {
    if (narrator.active) { narrator.stop(); return; }
    if (narrator.available) { setFlag(`story:audio:${L.text.id}`); persisted(); }
    narrator.speak(L.text.pages[page]!.sentences);
  };
  const on = (selector: string, f: (b: HTMLButtonElement) => void): void => root.querySelectorAll<HTMLButtonElement>(selector).forEach(b => b.onclick = () => f(b));
  const scene = (): string => {
    const b = current();
    if (journalOpen) return journalHtml();
    if (!b) return '';
    if (b.type === 'say') {
      const line = b.when && world().counters[b.when.flag] === b.when.value ? b.when.text : b.text;
      return `<div class="sr-portrait">${portraitArt(b.who)}</div><div class="sr-kicker">${esc(b.who)}</div><h3>${esc(L.subtitle)}</h3><p>${esc(line)}</p><button class="sr-primary" id="sr-next">Continue</button>`;
    }
    if (b.type === 'read') return `<div class="sr-portrait">${portraitArt('Echo')}</div><div class="sr-kicker">Read to discover</div><h3>A piece of the story</h3><p>${esc(b.purpose)}</p><button class="sr-primary" id="sr-next">${b.page === L.text.pages.length - 1 ? 'I reached the ending' : 'Continue the adventure'}</button>`;
    if (b.type === 'model') return `<div class="sr-portrait">${portraitArt('Echo')}</div><div class="sr-kicker">Watch Echo</div><h3>Words become a spell</h3><p>${esc(b.text)}</p><button class="sr-primary" id="sr-next">Let me try</button>`;
    if (b.type === 'choice') {
      const choice = world().counters[b.flag];
      return `<div class="sr-portrait">${portraitArt(L.id==='story-cloak-gate'?'Mimic':'Nib')}</div><div class="sr-kicker">Your choice · both paths continue</div><h3>What will you say?</h3><p>${esc(b.prompt)}</p>${choice === undefined ? `<div class="sr-options">${b.options.map((s, i) => `<button data-choice="${i}">${esc(s)}</button>`).join('')}</div>` : `<p class="sr-feedback">${esc(b.replies[choice]!)}</p><button class="sr-primary" id="sr-next">Continue</button>`}`;
    }
    if (b.type === 'save') {
      const key = `story:save:${L.id}`, rolled = counter(key), bonus = checkBonuses(hero(), 'Grit'), n = bonus.reduce((s, x) => s + x.value, 0), passed = flag(`${key}:passed`);
      return `<div class="sr-portrait">${portraitArt(L.combat ? 'Echo' : 'Nib')}</div><div class="sr-kicker">Saving throw · a lucky moment</div><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p>${rolled ? `<div class="sr-die">${rolled}</div><p class="sr-feedback">${rolled} + ${counter(`${key}:bonus`)} against 10. ${passed ? L.combat ? 'You catch it! Echo gives an approving hoot.' : 'You catch it! Nib cheers so hard he hiccups.' : 'It slips—but your friends help. The scene is safe, and you keep your progress.'}</p><button class="sr-primary" id="sr-next">Carry on together</button>` : `<p>Roll a d20 and add ${n} for Grit. Aim for 10. Chance: ${Math.round(successChance(n, 10) * 100)}%.</p><p class="sr-sub">Luck changes the moment, never whether your reading answer is correct.</p><button class="sr-primary" id="sr-roll">Roll the saving throw</button>`}`;
    }
    if (b.type === 'battle') return `<div class="sr-portrait">${portraitArt('Echo')}</div><div class="sr-kicker">Spell duel</div><h3>Outwit ${esc(L.foe)}</h3><p>${esc(b.text)}</p><button class="sr-primary" id="sr-battle">${flag(`story:combat:v2:${L.id}:won`) ? 'Continue' : 'Enter the spell duel'}</button>`;
    if (b.type === 'reflect') return `<div class="sr-kicker">Your field journal</div><h3>Make the story your own</h3><p>${esc(b.prompt)}</p><p class="sr-sub">${b.starters.map(esc).join(' · ')}</p><label for="sr-note">Write a thought, or say it aloud to yourself.</label><textarea id="sr-note" maxlength="2000" placeholder="My thought…">${esc(world().notes?.[noteKey(L.id)] ?? '')}</textarea><p class="sr-sub">This is your own response. It is saved, not scored.</p><button class="sr-primary" id="sr-next">Continue · writing is optional</button>`;
    const q = b.question, solved = flag(qKey(q, 'solved')), hints = counter(qKey(q, 'hints'));
    const stance = world().counters[qKey(q, 'stance')];
    const step = solved ? 'A direct hit!' : stance === undefined ? '1 · Choose your move' : selected < 0 ? q.evidence ? '2 · Select a sentence in the story' : '2 · Choose your answer' : '3 · Cast your spell';
    return `<div class="sr-command-title"><span class="sr-spell-icon" aria-hidden="true">${q.evidence ? '✦' : q.skill === 'wordContext' ? '✧' : '⌁'}</span><div><div class="sr-kicker">${esc(spell(q))}</div><h3>${step}</h3></div></div>
      ${!solved && stance === undefined ? `<div class="sr-stances"><button data-stance="0"><strong>⚔ Strike</strong><small>First-try hit: +1 Glimmer</small></button><button data-stance="1"><strong>◇ Guard</strong><small>Block the first counterattack</small></button></div>` : !solved ? `<div class="sr-stance-tag">${stance === 1 ? '◇ Guard ready' : '⚔ Strike ready'}</div>` : ''}
      ${!solved && stance !== undefined && !q.evidence ? `<div class="sr-options">${questionOptions(L.text, q).map((s, i) => `<button data-answer="${i}" aria-pressed="${selected === i}"><span class="sr-option-letter">${String.fromCharCode(65 + i)}</span>${esc(s)}</button>`).join('')}</div>` : ''}
      ${!solved && q.evidence && stance !== undefined ? `<p class="sr-selection">${selected < 0 ? 'Tap the sentence that answers the goal.' : '✓ Evidence selected. Ready to cast.'}</p>` : ''}
      ${feedback ? `<p class="sr-feedback ${wrongFeedback ? 'sr-wrong' : ''}" role="status">${esc(feedback)}</p>` : ''}
      ${hints && !solved ? `<p class="sr-hint">Echo: ${esc(q.hints[Math.min(2, hints - 1)]!)}</p>` : ''}
      <div class="sr-actions">${solved ? '<button class="sr-primary" id="sr-next">Continue →</button>' : stance !== undefined ? `<button class="sr-primary" id="sr-cast" ${selected < 0 ? 'disabled' : ''}>Cast ${esc(spell(q))} <span>−10 HP</span></button><button id="sr-hint">${hints >= 3 ? 'Echo’s answer' : 'Hint'}</button>` : ''}</div>`;
  };
  const journalHtml = (): string => `<div class="sr-kicker">Field journal</div><h3>Our adventure so far</h3><p>Quote Blade uses a detail. Thread Link connects clues. Word Spark uses context. Saving throws test luck.</p>${STORY_LESSONS.map(l => `<div class="sr-journal-card"><b>${esc(l.title)}</b><p>${flag(`lesson:${l.id}`) ? 'Scene restored' : counter(progressKey(l.id)) ? 'In progress' : 'Still ahead'}</p>${world().notes?.[noteKey(l.id)] ? `<p>${esc(world().notes![noteKey(l.id)]!)}</p>` : ''}</div>`).join('')}<p>Your choices and original responses are not marked right or wrong.</p><button class="sr-primary" id="sr-back">Back to this scene</button>`;
  function render(focus = false): void {
    if (closing) return;
    const narratorOpen = root.querySelector<HTMLDetailsElement>('.sr-narration')?.open ?? false;
    const b = current(), q = currentQuestion(), unlocked = Math.max(1, counter(readKey(L.text.id)));
    const picking = !journalOpen && q?.evidence && !flag(qKey(q, 'solved')) && world().counters[qKey(q, 'stance')] !== undefined && q.page === page;
    const fighting = !!q && !journalOpen;
    root.classList.toggle('sr-combat', fighting);
    root.dataset.turn = q && !flag(qKey(q, 'solved')) ? world().counters[qKey(q, 'stance')] === undefined ? 'stance' : 'answer' : 'resolved';
    root.dataset.lesson = L.id; root.dataset.beat = String(beatIndex); root.dataset.kind = b?.type ?? 'complete'; root.dataset.question = q?.id ?? '';
    root.innerHTML = `<header class="sr-head"><div><div class="sr-kicker">Story Road · ${STORY_LESSONS.findIndex(l => l.id === L.id) + 1} / 3</div><h2>${esc(L.title)}</h2></div><div class="sr-tools"><button id="sr-journal">Journal</button><button id="sr-close">Pause</button></div></header>
      ${fighting ? `${arena(q!)}<div class="sr-goal"><span>YOUR GOAL</span><h3>${esc(q!.prompt)}</h3></div>` : ''}
      <div class="sr-layout"><article class="sr-book" aria-label="Original reading"><div class="sr-book-heading"><h3>${esc(L.text.title)}</h3><span>Page ${page + 1} / ${L.text.pages.length}</span></div>
      <nav class="sr-pages" aria-label="Story pages">${L.text.pages.map((_, i) => `<button data-page="${i}" aria-label="Page ${i + 1}" aria-current="${i === page ? 'page' : 'false'}" ${i >= unlocked ? 'disabled' : ''}>${i + 1}</button>`).join('')}</nav>
      <div class="sr-page">${L.text.pages[page]!.sentences.map((s, i) => picking ? `<button class="sr-sentence ${selected === i ? 'sr-selected' : ''}" data-answer="${i}" aria-pressed="${selected === i}">${esc(s)}</button> ` : `<span class="${b?.type === 'model' && b.page === page && b.sentence === i ? 'sr-model' : ''}">${esc(s)}</span> `).join('')}</div>
      <div class="sr-tools">${narrator.available ? `<button id="sr-listen">${speaking ? 'Stop listening' : 'Listen'}</button>` : ''}${q && page !== q.page ? '<button id="sr-return-page">Back to the clue</button>' : ''}</div>
      ${narrator.controls()}<details class="sr-reading-tools"><summary>Words & source</summary>${L.combat ? lanternHtml(L) : `<details id="sr-glossary"><summary>Word help</summary><dl>${Object.entries(L.text.glossary).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>`}
      ${unlocked === L.text.pages.length ? `<details><summary>The edition’s closing moral</summary><p>${esc(L.text.moral)}</p></details>` : ''}
      <details><summary>Where this story comes from</summary><p>From <i>The Aesop for Children</i>, Rand McNally, 1919. This text is preserved; we divided it into short pages. Game characters and dialogue belong to RuneWise.</p><a href="${L.text.url}" target="_blank" rel="noopener noreferrer">Read the Library of Congress edition</a></details></details></article>
      <section class="sr-scene" aria-label="Adventure">${scene()}</section></div>
      <footer class="sr-foot"><span>${G.demo ? 'Preview · not saved' : G.persistent ? 'Progress saved as you go' : 'Saving unavailable · keep this tab open'}</span><span>Hints are free</span></footer>`;
    root.classList.toggle('sr-after-duel',!!L.encounter && !q);
    if(L.encounter && !q){
      if(!journalOpen)root.querySelector('.sr-book')?.remove();
      const companion=L.id==='story-small-ally'?portraitArt('Nib'):svg(180,160,foeArt(L.id,true));
      root.querySelector('.sr-layout')?.insertAdjacentHTML('beforebegin',`<section class="sr-restored-stage" aria-label="Restored scene"><div class="sr-restored-bg" aria-hidden="true">${svg(640,360,bgForest()).replace('<svg','<svg preserveAspectRatio="xMidYMid slice"')}</div><div class="sr-restored-character" aria-label="Your character">${heroBattleSvg(appearanceOf(hero()))}</div><div class="sr-restored-label">SCENE RESTORED</div><div class="sr-restored-character">${companion}</div></section>`);
    }
    if (narratorOpen) root.querySelector<HTMLDetailsElement>('.sr-narration')?.setAttribute('open', '');
    on('#sr-close', () => void close()); on('#sr-next', advance);
    on('#sr-journal', () => { journalOpen = true; render(true); }); on('#sr-back', () => { journalOpen = false; render(true); });
    on('[data-page]', el => { page = Number(el.dataset.page); narrator.stop(false); speaking = false; render(); });
    on('#sr-return-page', () => { page = q!.page; render(); });
    on('#sr-listen', speak); narrator.bind(root);
    bindLantern(root, L, () => { persisted(); render(); });
    on('#sr-battle', () => {
      if (flag(`story:combat:v2:${L.id}:won`)) { advance(); return; }
      narrator.stop(false); root.hidden = true; root.style.display = 'none';
      void playActiveBattle(L).then(done => { root.hidden = false; root.style.display = ''; if (done) advance(); else void close(); });
    });
    const glossary = root.querySelector<HTMLDetailsElement>('#sr-glossary');
    if (glossary) glossary.ontoggle = e => {
      if (!(e.currentTarget as HTMLDetailsElement).open) return;
      for (const term of Object.keys(L.text.glossary)) setFlag(`story:gloss:${L.text.id}:${term}`);
      persisted();
    };
    on('[data-choice]', el => { const b = current(); if (b?.type !== 'choice') return; world().counters[b.flag] = Number(el.dataset.choice); persisted(); render(true); });
    on('[data-stance]', el => { if (!q) return; world().counters[qKey(q, 'stance')] = Number(el.dataset.stance); persisted(); render(true); });
    on('[data-answer]', el => { selected = Number(el.dataset.answer); render(); root.querySelector<HTMLButtonElement>(`[data-answer="${selected}"]`)?.focus(); });
    on('#sr-hint', () => { if (!q) return; world().counters[qKey(q, 'hints')] = Math.min(3, counter(qKey(q, 'hints')) + 1); setFlag(qKey(q, 'supported')); persisted(); render(); root.querySelector<HTMLButtonElement>('#sr-hint')?.focus(); });
    on('#sr-cast', () => {
      if (!q || selected < 0 || flag(qKey(q, 'solved'))) return;
      const answer = checkStoryAnswer(q, selected); entries.push([F(selected, 1)]); feedback = answer.msg; wrongFeedback = !answer.ok;
      if (answer.ok) {
        record(q, true); setFlag(qKey(q, 'solved'));
        if (counter(qKey(q, 'wrong')) === 0 && counter(qKey(q, 'stance')) === 0) giveGlimmer(1, true);
        impact = 'hit'; bump('story:claims'); sfx('ok');
      } else {
        wrong++; mistakes.push(answer.mistake!); setFlag(qKey(q, 'supported')); bump(qKey(q, 'wrong'));
        const guarded = counter(qKey(q, 'stance')) === 1 && counter(qKey(q, 'wrong')) === 1;
        impact = guarded ? 'block' : 'hurt';
        if (!guarded) hero().hp = Math.max(0, hero().hp - 3);
        if (hero().hp === 0) {
          impact = 'rescue'; hero().hp = Math.ceil(hero().maxHp / 2); bump('story:rescues');
          world().counters[qKey(q, 'hints')] = Math.max(2, counter(qKey(q, 'hints')));
          feedback = `Nib restores your HP; your pages and progress are safe. ${answer.msg}`;
        }
        sfx('bad');
      }
      persisted(); render(); root.querySelector<HTMLButtonElement>(answer.ok ? '#sr-next' : '#sr-hint')?.focus();
    });
    on('#sr-roll', () => {
      const key = `story:save:${L.id}`;
      if (counter(key)) return;
      const r = rollCheck(G.rng, checkBonuses(hero(), 'Grit'), 10);
      world().counters[key] = r.kept; world().counters[`${key}:bonus`] = r.bonus; setFlag(`${key}:passed`, r.success);
      bump(r.success ? 'checksPassed' : 'checksFailed'); if (r.success) giveGlimmer(3, true);
      sfx('dice'); persisted(); render(true);
    });
    const note = root.querySelector<HTMLTextAreaElement>('#sr-note');
    if (note) note.oninput = () => { (world().notes ??= {})[noteKey(L.id)] = note.value.slice(0, 2000); persisted(); };
    impact = '';
    if (focus) (root.querySelector<HTMLElement>(picking ? '.sr-sentence' : '.sr-scene button:not(:disabled)') ?? root).focus();
  }
  // The opening world key can still be released after this modal mounts.
  // Focus the dialog, not Continue, so that release cannot skip its first beat.
  enterBeat(); render(); root.focus();
  return result;
}

export async function showStoryJournal(): Promise<void> {
  const old = G.mode; G.mode = 'script';
  const view = mount('Story Road journal');
  await new Promise<void>(resolve => {
    view.root.innerHTML = `<header class="sr-head"><h2>The Story Road journal</h2><button id="sj-close">Back to the path</button></header><div class="sr-scene">${STORY_LESSONS.map(L => `<section class="sr-journal-card"><h3>${esc(L.title)}</h3><p>${flag(`lesson:${L.id}`) ? 'Scene restored' : counter(progressKey(L.id)) ? 'Adventure in progress' : 'Still ahead'}</p><p>${esc(world().notes?.[noteKey(L.id)] ?? 'No written note yet. Spoken reflections are welcome too.')}</p>${collectedWordsHtml(L)}<details><summary>Read the original story</summary>${L.text.pages.map(p => `<p>${p.sentences.map(esc).join(' ')}</p>`).join('')}<p>${esc(L.text.moral)}</p><a href="${L.text.url}" target="_blank" rel="noopener noreferrer">Source: Library of Congress</a></details></section>`).join('')}<p>Practice records distinguish independent answers from answers completed after help. Personal choices and journal entries are not scored.</p></div>`;
    const close = (): void => { view.close(); G.mode = old; resolve(); };
    view.root.querySelector<HTMLButtonElement>('#sj-close')!.onclick = close;
    view.root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    view.root.focus();
  });
}
