/** Level 1 · Grade 7 reading: "The Mimic's Testimony". Cite evidence to defeat a book that lies. */
import { GULL_POINT, GULL_POINT_ITEMS } from '../../content/reading/gull-point';
import { takeHintOffer } from '../../learning/learner';
import { checkChoice, checkEvidence, type ChoiceItem, type EvidenceItem } from '../../learning/subjects/reading';
import { bgArchive, mimic } from './art';
import { S, brainNote, echo, esc, h, levelStatUp, makeStage, md, record, report, sleep, tierOf, type LevelDef } from './kit';

export const READING: LevelDef = {
  id: 'reading', title: 'The Mimic’s Testimony', grade: 'Grade 7', subject: 'Reading comprehension', stat: 'Eloquence', cls: 'c-eloquence', foe: 'The Mimic',
  blurb: 'A spellbook that lies. Read the story, then cut through its twisted claims with quotes from the text.',
  skills: ['citeEvidence', 'inference', 'wordContext', 'centralIdea'],
  art: () => `${bgArchive()}<g transform="translate(200 14)">${mimic()}</g>`,
  plug: [
    ['Hero stat', 'Eloquence (reading and writing)'],
    ['Skills', 'Citing evidence · inference · word meaning · central idea (CCSS RL.7.1, RL.7.2, L.7.4a)'],
    ['Where items come from', 'An original passage plus a question bank, written by a person. Later an AI drafts new passages at the right reading level, and a person reviews every one before kids see it.'],
    ['How answers are checked', 'Code, against an answer key. Every wrong option carries a misconception tag (“too narrow”, “read too literally”, “quoted the question”), so feedback is instant and specific.'],
    ['How it adapts', 'Citing evidence at Tier 1–2 asks for one sentence; Tier 3 asks for two. Two misses in a row and Echo opens with a hint next time.'],
    ['Mechanic', 'Evidence is your weapon: click sentences in the story to quote them. Two-part questions (answer + proof) mirror state tests.'],
    ['Later, with AI', 'Open answers (“explain in your own words”) scored by an AI against a rubric, shown to a parent or teacher as a suggestion, never as the grade.'],
  ],
  run,
};

async function run(root: HTMLElement): Promise<void> {
  const items = GULL_POINT_ITEMS;
  let hp = items.length;
  const stage = makeStage(bgArchive(), mimic(), 'The Mimic', hp);
  root.append(stage.el);
  const grid = h(`<div class="read-grid"></div>`);
  const passage = h(`<article class="passage" aria-label="Story"><h4>${esc(GULL_POINT.title)}</h4>${GULL_POINT.paragraphs.map((p, i) =>
    `<p data-p="${i}"><span class="pn">¶${i + 1}</span>${p.map(s => `<span class="s" data-id="${s.id}">${esc(s.text)}</span>`).join(' ')}</p>`).join('')}</article>`);
  const work = h(`<section class="win work"></section>`);
  grid.append(passage, work);
  root.append(grid);

  stage.say('<b>The Mimic</b> swallowed the last page of this story and now it’s twisting the truth. Read it first.');
  work.innerHTML = `<h3>Read the story</h3><p class="prompt">Read <b>The Lamp at Gull Point</b>. Then face the Mimic. You’ll prove it wrong with quotes from the text.</p><div class="row"><button type="button" class="btn go" id="ready">I’ve read it, fight!</button></div>`;
  await new Promise<void>(r => ((work.querySelector('#ready') as HTMLButtonElement).onclick = () => r()));

  for (const item of items) {
    if (item.type === 'evidence') await evidence(item, `level:reading:${item.id}`);
    else await choice(item);
    hp--;
    stage.setFoe(hp, items.length);
    await stage.hitFoe();
  }
  stage.say('The Mimic snaps shut. The last page floats free!');
  await stage.defeatFoe();
  levelStatUp('Eloquence', 'defeated the Mimic');
  work.hidden = true;
  report(root, () => (location.hash = ''), () => window.dispatchEvent(new CustomEvent('replay')));

  /* ---------- evidence: click sentences ---------- */
  async function evidence(base: EvidenceItem, context: string, partB = false): Promise<void> {
    const tier = tierOf('citeEvidence');
    let item = base;
    if (base.need > 1 && tier < 3) {
      item = { ...base, need: 1, prompt: base.prompt.replace('Pick TWO sentences', 'Pick ONE sentence') };
      brainNote(`Citing evidence is Tier ${tier}, so the Mimic asks for one sentence instead of two.`, 'up');
    }
    const t0 = performance.now();
    let wrong = 0, helped = false, hintLv = 0;
    const responses: string[][] = [], mistakes: string[] = [];
    const sel = new Set<string>();
    if (!partB) stage.say(`<b>The Mimic:</b> “${esc(item.prompt.match(/“([^”]+)”/)?.[1] ?? 'Prove it!')}”`);
    work.innerHTML = `<h3>${partB ? 'Part B · Evidence' : 'Quote Blade'} <span class="tierflag">Tier ${tier}</span></h3>
      <p class="prompt">${md(item.prompt)}</p>
      <p class="dim small">Click ${item.need > 1 ? `${item.need} sentences` : 'a sentence'} in the story to quote ${item.need > 1 ? 'them' : 'it'}.</p>
      <div class="row"><button type="button" class="btn go" id="cite" disabled>Quote it</button><button type="button" class="btn" id="hint">Ask Echo</button></div>
      <div class="fb" aria-live="polite"></div><div class="hintbox"></div>`;
    const fb = work.querySelector('.fb') as HTMLElement, hintbox = work.querySelector('.hintbox') as HTMLElement, cite = work.querySelector('#cite') as HTMLButtonElement;
    passage.classList.add('picking');
    const spans = [...passage.querySelectorAll<HTMLElement>('.s')];
    const clearMarks = (): void => spans.forEach(s => s.classList.remove('bad'));
    const refresh = (): void => { spans.forEach(s => s.classList.toggle('sel', sel.has(s.dataset.id!))); cite.disabled = sel.size === 0; };
    const onPick = (e: Event): void => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      clearMarks();
      if (sel.has(id)) sel.delete(id);
      else { if (sel.size >= item.need) sel.delete([...sel][0]!); sel.add(id); }
      refresh();
    };
    spans.forEach(s => { s.addEventListener('click', onPick); s.tabIndex = 0; s.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick({ currentTarget: s } as unknown as Event); } }; });
    const hint = (free = false): void => {
      hintLv = Math.min(2, hintLv + 1); helped = true;
      if (hintLv === 1) {
        passage.querySelectorAll('p').forEach((p, i) => p.classList.toggle('focus', i === item.hintParagraph));
        echo(hintbox, `${free ? '<b>Let’s do this one together.</b> ' : ''}Look closely at paragraph ${item.hintParagraph + 1}.`);
      } else {
        spans.forEach(s => s.classList.toggle('shortlist', item.hintShortlist.includes(s.dataset.id!)));
        passage.classList.add('dim-others');
        echo(hintbox, `It’s one of the bright sentences. Which one <i>shows</i> it, instead of just mentioning the topic?`);
      }
    };
    (work.querySelector('#hint') as HTMLButtonElement).onclick = () => hint();
    if (takeHintOffer(S.learner, 'citeEvidence')) hint(true);

    await new Promise<void>(resolve => {
      cite.onclick = async () => {
        const picked = [...sel];
        responses.push(picked);
        const r = checkEvidence(item, picked);
        if (r.ok) {
          spans.forEach(s => s.classList.toggle('good', sel.has(s.dataset.id!)));
          fb.className = 'fb ok'; fb.innerHTML = md(r.msg);
          cite.disabled = true;
          record({ skill: 'citeEvidence', kind: 'evidence', item: { passage: GULL_POINT.id, id: item.id, need: item.need }, responses, outcome: wrong ? 'bad' : helped ? 'hint' : 'ok', recovered: wrong > 0, wrong, hints: hintLv, mistakes, ms: performance.now() - t0, context });
          await sleep(1100);
          resolve();
          return;
        }
        mistakes.push(r.mistake);
        fb.className = 'fb no'; fb.innerHTML = md(r.msg);
        picked.filter(id => !item.key.includes(id)).forEach(id => passage.querySelector(`[data-id="${id}"]`)?.classList.add('bad'));
        if (r.partial) { helped = true; return; }
        wrong++;
        stage.say('<b>The Mimic</b> cackles and snaps at you!');
        await stage.hurtHero(4);
        if (hintLv === 0) hint();
      };
    });
    passage.classList.remove('picking', 'dim-others');
    spans.forEach(s => { s.removeEventListener('click', onPick); s.classList.remove('sel', 'good', 'bad', 'shortlist'); s.removeAttribute('tabindex'); s.onkeydown = null; });
    passage.querySelectorAll('p').forEach(p => p.classList.remove('focus'));
  }

  /* ---------- multiple choice (+ optional Part B) ---------- */
  async function choice(item: ChoiceItem): Promise<void> {
    const tier = tierOf(item.skill);
    const t0 = performance.now();
    let wrong = 0, hintLv = 0;
    const responses: number[] = [], mistakes: string[] = [];
    stage.say(`<b>The Mimic:</b> “Bet you can’t answer <i>this</i>.”`);
    work.innerHTML = `<h3>${item.partB ? 'Part A · ' : ''}${item.skill === 'wordContext' ? 'Word Lore' : item.skill === 'centralIdea' ? 'True Name of the Story' : 'Read Between the Lines'} <span class="tierflag">Tier ${tier}</span></h3>
      <p class="prompt">${md(item.prompt)}</p>
      <div class="opts">${item.options.map((o, i) => `<button type="button" class="opt" data-i="${i}"><b>${'ABCD'[i]}</b><span>${md(o.text)}</span></button>`).join('')}</div>
      <div class="row"><button type="button" class="btn" id="hint">Ask Echo</button></div>
      <div class="fb" aria-live="polite"></div><div class="hintbox"></div>`;
    const fb = work.querySelector('.fb') as HTMLElement, hintbox = work.querySelector('.hintbox') as HTMLElement;
    const hint = (free = false): void => { if (hintLv >= 2) return; echo(hintbox, `${free ? '<b>Let’s do this one together.</b> ' : ''}${md(item.hints[hintLv]!)}`); hintLv++; };
    (work.querySelector('#hint') as HTMLButtonElement).onclick = () => hint();
    if (takeHintOffer(S.learner, item.skill)) hint(true);
    await new Promise<void>(resolve => {
      work.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => (b.onclick = async () => {
        const i = Number(b.dataset.i);
        responses.push(i);
        const r = checkChoice(item, i);
        if (r.ok) {
          b.classList.add('right');
          work.querySelectorAll<HTMLButtonElement>('.opt').forEach(x => (x.disabled = true));
          fb.className = 'fb ok'; fb.innerHTML = md(r.msg);
          record({ skill: item.skill, kind: 'choice', item: { passage: GULL_POINT.id, id: item.id }, responses, outcome: wrong ? 'bad' : hintLv ? 'hint' : 'ok', recovered: wrong > 0, wrong, hints: hintLv, mistakes, ms: performance.now() - t0, context: `level:reading:${item.id}` });
          await sleep(1100);
          resolve();
          return;
        }
        mistakes.push(r.mistake);
        wrong++;
        b.classList.add('wrong'); b.disabled = true;
        fb.className = 'fb no'; fb.innerHTML = md(r.msg);
        stage.say('<b>The Mimic</b> twists the words and bites!');
        await stage.hurtHero(4);
      }));
    });
    if (item.partB) await evidence(item.partB, `level:reading:${item.partB.id}`, true);
  }
}
