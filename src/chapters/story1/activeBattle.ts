import { eatFood, emergencyHp, levelHp, scaledHit } from '../../hero/balance';
import './duel.css';
import { claimMimicReward } from './rewards';
import { svg } from '../../art/cel';
import { esc } from '../../ui/markup';
import { F } from '../../learning/fraction';
import { G, changed, counter, flag, hero, recordRiddle, saveNow, setFlag, world } from '../../game/state';
import { sfx } from '../../game/audio';
import { type Question, type StoryLesson } from './content';
import { mount } from './modal';
import { Narrator } from './narration';
import { foeArt, portraitArt, battleScenery } from './art';
import { heroBattleSvg, bgForest } from '../../art/battlers';
import { appearanceOf, itemDef } from '../../hero/hero';
import { receiveLantern, bindLantern, definitionKey, bindLearnedWords, learnedWordsHtml, lanternHtml, wordKnownKey } from './lantern';
import { spellFx, defeatFx, type SpellEffect } from './spellFx';

/** Explicit persisted phases prevent a pause from rerolling a claim or replaying damage. */
export const duelKey = (L: StoryLesson, key: string): string => `story:combat:v2:${L.id}:${key}`;
const CHOOSE = 0, ANSWER = 1, PROOF = 2, HIT = 3, CLAIM = 4, PARRY = 5, RESPONSE = 6, WON = 7, HEALED = 8;

export async function playActiveBattle(L: StoryLesson): Promise<boolean> {
  if (!L.combat?.length) throw new Error('Active battle needs authored combat cards');
  receiveLantern();
  const boss = L.id === 'story-cloak-gate';
  const cards = L.combat, MAX_HP = L.encounter?.hp ?? 30;
  // Older saves may stop on the final hit, before the old Finish button.
  if (flag(duelKey(L, 'won')) || counter(duelKey(L, 'damage')) >= MAX_HP) {
    setFlag(duelKey(L, 'won')); world().counters[duelKey(L, 'phase')] = WON;
    if(boss)claimMimicReward(); changed(); await saveNow('story-duel-complete'); return true;
  }
  const foeName=L.foe.replace(/^The /,'');
  const view = mount(`${L.foe} · spell duel`), root = view.root;
  root.classList.add('sr-duel');
  const get = (key: string): number => counter(duelKey(L, key));
  const put = (key: string, value: number): void => { world().counters[duelKey(L, key)] = value; };
  if(L.practice&&!flag(duelKey(L,'initialized'))){put('clues',counter('story:road:clues'));setFlag(duelKey(L,'initialized'));}
  const phase = (): number => get('phase');
  const q = (): Question => cards[get('card')]!;
  let started = performance.now();
  let selected = -1, effect: SpellEffect | '' = '', journal = false, lanternOpen = false, itemsOpen = false, closing = false, speaking = false;
  let victoryTimer: ReturnType<typeof setTimeout> | undefined, responseTimer: ReturnType<typeof setTimeout> | undefined;
  const tutorialBattle = !L.encounter && !L.practice;
  // Persist the entry reference: leveling, injuries and reloads never reroll this fight.
  if(!get('attack-reference')){put('attack-reference',tutorialBattle?30:levelHp(hero()));changed();void saveNow('story-attack-reference');}
  const incomingDamage=():number=>scaledHit(boss&&page()>=3?4:3,get('attack-reference'));
  const correctionRequired = (): boolean => !L.practice && !!L.encounter && !get('last-ok') && phase()===HIT;
  let voicesOn = !G.muted, lastVoice = '', dismissedGuide = '';
  const guideKey = (): string => `${phase()}:${get('card')}:${reading()}:${lanternOpen}`;
  let resolve!: (done: boolean) => void;
  const done = new Promise<boolean>(r => { resolve = r; });
  const persist = (): void => { changed(); void saveNow('story-duel'); };
  const hp = (): number => Math.max(0, MAX_HP - get('damage'));
  const narrator = new Narrator(() => {
    speaking = narrator.active;
    if(closing)return;
    // Audio events must not rebuild the arena or restart its attack animation.
    if(journal){render();return;}
    const listen=root.querySelector<HTMLButtonElement>('#duel-listen');
    if(listen)listen.textContent=speaking&&narrator.role==='narrator'?'■ Stop':'▶ Listen';
    const status=root.querySelector<HTMLElement>('#duel-audio-status');
    if(status)status.textContent=narrator.error || (narrator.active&&narrator.role!=='narrator'?`${narrator.role==='echo'?'Echo':foeName} is speaking…`:'');

  });
  const page = (): number => Math.min(get('page'), L.text.pages.length - 1);
  const helped = (item: Question): boolean => flag(duelKey(L, `${item.id}:help`)) || flag(`story:audio:${L.text.id}`);
  const close = async (win = false): Promise<void> => {
    if (closing) return;
    closing = true; clearTimeout(victoryTimer); clearTimeout(responseTimer); narrator.dispose();
    if(boss)claimMimicReward();
    await saveNow('story-duel-pause'); view.close(); resolve(win || flag(duelKey(L, 'won')));
  };
  root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); void close(); } });
  const attackLabel = (): string => boss ? page()>=3 ? 'Sunflare' : 'Paper gale' : L.encounter?.attackLabel ?? 'Ink attack';
  const resumeTurn = (): void => {
    clearTimeout(responseTimer);
    if(closing || phase()!==RESPONSE)return;
    if(L.encounter)put('frontier',get('next-page'));
    put('phase',CHOOSE);selected=-1;persist();render(true);
  };
  const queueTurn = (): void => {
    clearTimeout(responseTimer);
    if(phase()===RESPONSE && !journal && !lanternOpen && !itemsOpen)responseTimer=setTimeout(resumeTurn,1400);
  };
  const pick = (move: Question['move'], fromPage?: number): void => {
    put('retry',0);put('parry-note',0);
    narrator.stop(false); speaking = false;
    const pool = cards.map((card, i) => ({ card, i })).filter(x => x.card.move === move && (!L.encounter || x.card.page===Math.min(fromPage??(move==='parry'?q().page:get('frontier')),L.text.pages.length-1)));
    const indexKey=L.encounter?`${move}:page:${fromPage??(move==='parry'?q().page:get('frontier'))}:index`:`${move}:index`;
    put('card', pool[get(indexKey) % pool.length]!.i);
    put('page', q().page); put('pages', Math.max(get('pages'), q().page + 1));
    world().counters[`story:read:${L.text.id}`] = Math.max(counter(`story:read:${L.text.id}`), q().page + 1);
    selected = -1; started = performance.now();
  };
  const log = (ok: boolean, proof?: number): void => {
    const item = q(), seen = flag(duelKey(L, `${item.id}:seen`));
    const supported = helped(item) || seen || !!L.practice && flag(`story:card:${item.id}:seen`);
    const selections = [F(get('answer'), 1), ...(proof === undefined ? [] : [F(proof, 1)])];
    const rewarded = flag(duelKey(L, `${item.id}:rewarded`)) || !!L.practice && flag(`story:card:${item.id}:rewarded`);
    recordRiddle({ kind: `story-${item.move}`, skill: item.skill, title: `${L.text.title} · ${item.id} · ${L.text.url}`,
      prompt: item.prompt, expr: item.proof === undefined ? '' : `Answer, then ${item.proofChoices ? 'source phrase' : 'sentence'} (zero-based indexes in responses): ${(item.proofChoices ?? L.text.pages[item.page]!.sentences).map((s, i) => `${i}: ${s}`).join(' | ')}`,
      parts: [], blanks: [], answer: F(item.key, 1), choices: item.options, hints: item.hints,
      check: () => ok ? ({ ok: true, msg: item.success }) : ({ ok: false, msg: item.hints[2], mistake: 'unsupported' }) },
    { solved: ok, outcome: ok ? supported ? 'hint' : 'ok' : 'bad', tidy: false, wrong: ok ? 0 : 1,
      hintsUsed: get(`${item.id}:hints`), usedLens: false, entries: [selections], mistakes: ok ? [] : [proof === undefined ? item.tags[get('answer')] ?? 'unsupported' : 'wrongEvidence'], ms: Math.round(performance.now() - started) },
    `lesson:${L.id}:active:${item.id}`, true, rewarded || !ok ? { solvedXP: 0 } : undefined);
    // Keep the selected source sentence reconstructable in the learning record.
    setFlag(duelKey(L, `${item.id}:seen`));
    if(L.practice){setFlag(`story:card:${item.id}:seen`);if(ok)setFlag(`story:card:${item.id}:rewarded`);}
    if (ok) setFlag(duelKey(L, `${item.id}:rewarded`)); else setFlag(duelKey(L, `${item.id}:help`));
  };
  const finishAnswer = (ok: boolean, proof?: number): void => {
    const item = q(), defense = item.move === 'parry';
    put('last-rescue', 0);
    if (![ANSWER, PROOF, CLAIM, PARRY].includes(phase())) return;
    put('last-ok', Number(ok)); put('last-proof-miss', Number(proof !== undefined && !ok));
    log(ok, proof);
    put(`${item.move}:index`, get(`${item.move}:index`) + 1);
    if(L.encounter)put(`${item.move}:page:${item.page}:index`,get(`${item.move}:page:${item.page}:index`)+1);
    if (defense) {
      if (ok) { put('clues', Math.min(2, get('clues') + 1)); if(boss)put('exposed',1); effect = 'parry'; sfx('perfect'); }
      else {
        const guarded=hero().talents.includes('marginGuard')&&!get('guard-used');
        const damage=incomingDamage()-(guarded?1:0);if(guarded)put('guard-used',1);put('last-hurt',damage);
        hero().hp = Math.max(0, hero().hp - damage); effect = 'ink'; sfx('hurt');
        if (!hero().hp) { hero().hp = emergencyHp(hero()); effect = 'rescue'; put('last-rescue', 1); put('rescues', get('rescues') + 1); }
      }
      put('parry-note',Number(!ok));put('phase', RESPONSE);
    } else {
      if(L.encounter)put('next-page',Math.min(item.page+1,L.text.pages.length-1));
      if (item.move === 'thread' && !get('retry')) put('clues', Math.max(0, get('clues') - 2));
      if (ok) {
        const damage=(item.move === 'thread' ? 12 : 6)+(boss&&get('exposed')?3:0);
        put('last-hit',Math.min(damage,MAX_HP-get('damage')));put('damage', Math.min(MAX_HP, get('damage') + damage));
        effect = item.move === 'thread' ? 'thread' : 'spark'; sfx('hit');
        if (item.targetWord) setFlag(wordKnownKey(L, item.targetWord));
      } else { effect = 'fizzle'; sfx('bad');
        if(item.move==='thread' && hero().talents.includes('threadkeeper') && !get('threadkeeper-used')){put('clues',Math.min(2,get('clues')+1));put('threadkeeper-used',1);}
      }
      if(boss)put('exposed',0);
      put('phase', HIT);
      if (!hp()) { put('phase', WON); setFlag(duelKey(L, 'won')); }
    }
    if(L.practice)world().counters['story:road:clues']=get('clues');
    selected = -1; persist(); render(true);
    // Let the final spell land, then return automatically, like the math battles.
    if (phase() === WON) victoryTimer = setTimeout(() => { sfx('ok'); void close(true); }, 2200);
  };
  const health = (name: string, value: number, max: number, enemy = false): string => `<div class="sr-health ${enemy ? 'sr-enemy-health' : ''}"><div><b>${esc(name)}</b><span>${value} / ${max} HP</span></div><div class="sr-hp-track" role="progressbar" aria-label="${enemy ? 'Enemy' : 'Your'} HP" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><i style="width:${100 * value / max}%"></i></div></div>`;
  const feedback = (): string => {
    const item=q(), answer=choices(item)[item.key];
    const why=item.hints[2];
    const clue=item.proofChoices?.[item.proofKey??0];
    const label=answer?.replace(/[.!]$/,'').toLowerCase()??'';
    const alreadyExplained=why.toLowerCase().startsWith(label) || item.move==='spark' && why.toLowerCase().includes(label);
    return `${get('last-proof-miss')?'That clue does not prove the answer. ':''}${alreadyExplained?'':`Answer: ${answer} `}${why}${clue&&!why.includes(clue)?` The clue is “${clue}”.`:''}`;
  };
  const reading = (): boolean => !L.encounter && phase() === ANSWER && !flag(duelKey(L, `${q().id}:read-ready`));
  const proofStep = (): boolean => [PROOF, PARRY].includes(phase());
  const isTask = (): boolean => [ANSWER, PROOF, CLAIM, PARRY].includes(phase());
  const choices = (item: Question): string[] => item.move === 'parry' ? ['Yes', 'No', 'The story doesn’t say'] : item.options!;
  const book = (interactive = false): string => {
    const source = L.text.pages[page()]!.sentences.join(' ');
    let html = learnedWordsHtml(source,L,lanternOpen);
    if (interactive && q().proofChoices) {
      const chunks = q().proofChoices!.map((text,i)=>({text,i,at:source.indexOf(text)})).sort((a,b)=>a.at-b.at);
      let from = 0; html = '';
      for (const c of chunks) { html += learnedWordsHtml(source.slice(from,c.at),L)+`<button class="duel-phrase ${selected===c.i?'sr-selected':''}" data-duel-answer="${c.i}" aria-pressed="${selected===c.i}" aria-label="Clue: ${esc(c.text)}">${esc(c.text)}</button>`; from=c.at+c.text.length; }
      html += learnedWordsHtml(source.slice(from),L);
    } else if (interactive) html = L.text.pages[page()]!.sentences.map((text,i)=>`<button class="duel-phrase" data-duel-answer="${i}" aria-pressed="${selected===i}">${esc(text)}</button>`).join(' ');
    return `<article class="duel-reading ${interactive?'duel-proof':''}" aria-label="Original reading"><div class="duel-book-label"><span>${lanternOpen?'TAP A GOLD WORD':interactive?'TAP THE GLOWING WORDS':reading()?'READ THIS FIRST':'STORY PASSAGE'}</span><div class="duel-book-tools"><button id="duel-lantern" aria-expanded="${lanternOpen}">✧ Word Lantern</button>${narrator.available?`<button id="duel-listen" aria-label="Read the passage aloud">${speaking&&narrator.role==='narrator'?'■ Stop':'▶ Listen'}</button>`:''}</div></div><div class="sr-page">${html}</div><small>${esc(L.text.title)} · ${page()+1} / ${L.text.pages.length}</small></article>`;
  };
  const command = (): string => {
    if (itemsOpen) return `<div class="duel-lantern-heading"><h3>Items · ${hero().hp} / ${hero().maxHp} HP</h3><button id="duel-items-close">Back to battle</button></div><div class="duel-items">${['bun','honey-cake'].filter(id=>id==='bun'||hero().level>=6||(hero().items[id]??0)>0).map(id=>`<button ${id==='bun'?'id="duel-heal"':''} data-duel-food="${id}" ${(hero().items[id]??0)<1||hero().hp>=hero().maxHp||phase()!==CHOOSE?'disabled':''}><b>${itemDef(id).name} × ${hero().items[id]??0}</b><span>Restore up to ${itemDef(id).healing} HP · uses your turn</span></button>`).join('')}<button id="duel-oil" ${(hero().items['lantern-oil']??0)<1?'disabled':''}><b>Lantern Oil × ${hero().items['lantern-oil']??0}</b><span>Refill 3 charges · no turn cost</span></button><button id="duel-item-lantern"><b>Word Lantern</b><span>Reveal a word · no turn cost</span></button></div>${phase()!==CHOOSE?'<p>Healing is available when you choose your next spell.</p>':''}`;
    if (lanternOpen) return `<div class="duel-lantern-heading"><h3>Word Lantern</h3><button id="duel-lantern-close" class="sr-primary">Back to battle →</button></div>${lanternHtml(L,L.text.pages[page()]!.sentences.join(' '))}`;
    if (journal) return `<h3>Settings</h3><button data-journal class="sr-primary">Back to battle</button><button id="duel-voices" aria-pressed="${voicesOn}">Character voices: ${voicesOn?'on':'off'}</button><button id="duel-guidance" aria-pressed="${!flag('story:guide-off')}">Tutorial help: ${flag('story:guide-off')?'off':'on'}</button>${narrator.controls()}${lanternHtml(L)}<details class="duel-source"><summary>Story & source</summary><nav class="sr-pages" aria-label="Story pages">${L.text.pages.map((_,i)=>`<button data-duel-page="${i}" ${i>=Math.max(1,get('pages'))?'disabled':''}>${i+1}</button>`).join('')}</nav>${book()}<a href="${esc(L.text.url)}" target="_blank" rel="noopener noreferrer">Original text · Library of Congress</a></details>`;
    if (phase() === HEALED) return `<div class="duel-result"><h3>+${get('healed')} HP</h3><button class="sr-primary" id="duel-next">${foeName}’s turn</button></div>`;
    if (phase() === WON) return `<div class="duel-result" role="status"><h3>${boss?'Sunbound Grimoire found!':'Victory!'}</h3>${boss?'<p>+4 max HP · +1 Eloquence & Lore checks</p>':''}</div>`;
    if (phase() === CHOOSE) return `${get('parry-note')?`<p class="duel-correction" role="status">${esc(feedback())}</p>`:''}<h3>Choose your spell</h3><div class="duel-spells"><button class="${get('spark:index')===0?'duel-spotlight':''}" data-move="spark"><span class="duel-icon">✧</span><b>Word Spark</b><small>Find a word’s meaning</small><strong>${6+(boss&&get('exposed')?3:0)} damage</strong></button><button class="${get('clues')>=2?'duel-spotlight':''}" data-move="thread" ${get('clues') < 2 ? 'disabled' : ''}><span class="duel-icon">⌁</span><b>Thread Link</b><small>${get('clues')<2?'Block attacks to earn clues':'Link an idea to story words'}</small><strong>${get('clues')<2?`${get('clues')} / 2 clues`:`${12+(boss&&get('exposed')?3:0)} damage · 2 clues`}</strong></button><button id="duel-items"><span class="duel-icon">▣</span><b>Items</b><small>Honey Buns · Word Lantern</small><strong>${hero().items.bun} buns · ${hero().hp} / ${hero().maxHp} HP</strong></button></div>`;
    if (phase() === HIT || phase() === RESPONSE) return `<div class="duel-result"><span class="duel-result-icon">${get('last-ok')?'✦':'✧'}</span><h3>${get('last-ok') ? phase() === HIT ? `Hit! −${get('last-hit')||(q().move==='thread'?12:6)} HP` : 'Parried! +1 clue' : phase() === HIT ? 'Spell fizzled' : get('last-rescue') ? 'Back on your feet!' : `${attackLabel()} hit! −${get('last-hurt')||incomingDamage()} HP`}</h3>${get('last-ok')?'':`<p class="duel-correction" role="status">${esc(feedback())}</p>`}${phase()===RESPONSE?'':`<button class="sr-primary" id="${correctionRequired()?'duel-retry':'duel-next'}">${correctionRequired()?'Try again':phase() === HIT ? hp() ? `${foeName}’s turn` : 'Finish battle' : 'Your turn'}</button>`}</div>`;
    const item = q(), proof = proofStep();
    if (reading()) return `<h3>Ready to power your spell?</h3><button class="sr-primary duel-wide" id="duel-ready">${item.move==='spark'?'Choose a meaning':'Choose an idea'} →</button><button class="duel-back" id="duel-rechoose">← Change spell</button>`;
    const prompt = proof ? item.proofPrompt ?? 'Which words prove your answer?' : item.move==='parry' ? `Is the ${foeName.replace(/^The /,'')} right?` : item.prompt;
    return `${L.practice&&flag(`story:card:${item.id}:seen`)?'<small class="duel-review">Review · you have seen this challenge before</small>':''}<h3 id="duel-task-title" tabindex="-1">${esc(prompt)}</h3>
      ${proof&&L.practice&&item.move==='thread'?`<p class="duel-proof-context">${esc(item.prompt)}</p>`:''}${proof?'':`<div class="sr-options" aria-label="Choose an answer">${choices(item).map((text,i)=>`<button data-duel-answer="${i}" aria-pressed="${selected===i}"><span class="duel-choice-mark">${selected===i?'✓':String.fromCharCode(65+i)}</span>${esc(text)}</button>`).join('')}</div>`}
      ${get(`${item.id}:hints`)?`<p class="sr-hint">${esc(item.hints[Math.min(2,get(`${item.id}:hints`)-1)]!)}</p>`:''}
      <div class="sr-actions"><button class="sr-primary" id="duel-cast" ${selected<0?'disabled':''}>${proof?item.move==='parry'?'Parry with these words':'Cast Thread Link':item.proof!==undefined?'Find the words →':item.move==='parry'?'Parry':'Cast Word Spark'}</button><button id="duel-hint" aria-label="Get a hint">Hint</button></div>${phase()===ANSWER?'<button class="duel-back" id="duel-rechoose">← Change spell</button>':''}`;
  };
  const hasLearnedWord = (): boolean => Object.keys(L.text.glossary).some(word => L.text.pages[page()]!.sentences.join(' ').toLowerCase().includes(word.toLowerCase()) && (flag(definitionKey(L,word)) || flag(wordKnownKey(L,word))));
  const coach = (): string => {
    if (lanternOpen && hasLearnedWord()) return L.guide?.['lantern-known'] ?? '';
    if (lanternOpen) return L.guide?.lantern ?? '';
    if (reading() && !flag('story:lantern:taught')) return L.guide?.['lantern-intro'] ?? L.guide?.read ?? '';
    let key = 'choose';
    if (phase() === CHOOSE) key = get('clues') >= 2 ? 'ready' : 'choose';
    else if (reading()) key = 'read';
    else if (phase() === ANSWER) key = q().move === 'spark' ? 'spark' : 'thread';
    else if (phase() === PROOF) key = 'thread-proof';
    else if (phase() === CLAIM) key = 'claim';
    else if (phase() === PARRY) key = 'parry';
    else if (phase() === HIT) key = !hp() ? 'victory' : get('last-ok') ? 'hit' : 'miss';
    else if (phase() === RESPONSE) key = get('last-ok') ? 'blocked' : 'hurt';
    else if (phase() === WON) key = 'victory';
    return L.guide?.[key] ?? '';
  };
  function render(focus = false): void {
    if (closing) return;
    const narratorOpen = root.querySelector<HTMLDetailsElement>('.sr-narration')?.open ?? false;
    const castingOpen=root.querySelector<HTMLDetailsElement>('.sr-character-voices')?.open??false;
    const proof = proofStep() && !lanternOpen;
    const tutorial = tutorialBattle && phase()!==WON && !journal && !itemsOpen && !flag('story:guide-off') && dismissedGuide!==guideKey() && (lanternOpen || (phase()===CHOOSE || reading() || isTask()) && (get(`${q().move}:index`)===0 || phase()===CHOOSE && get('clues')>=2));
    const impSpeaking = !journal && !lanternOpen && [CLAIM,PARRY].includes(phase());
    root.dataset.boss=String(boss);root.dataset.exposed=String(!!get('exposed'));root.dataset.theme=L.encounter?.theme??'forest'; root.dataset.season=page()>=3?'sun':'wind'; root.dataset.phase=String(phase()); root.dataset.card=isTask()?q().id:''; root.dataset.effect=effect; root.dataset.reading=String(reading());
    root.innerHTML = `<header class="sr-head"><div><div class="sr-kicker">Story Road · ${L.practice?'road encounter':L.encounter?'story gate':'first battle'}</div><h2>${esc(L.foe)}</h2></div>${phase()===WON?'':'<div class="sr-tools"><button data-journal aria-label="Open settings">Settings</button><button id="duel-pause">Pause</button></div>'}</header>
      <div class="duel-stage-layout"><section class="duel-arena" data-effect="${effect}" aria-label="Spell duel arena"><div class="duel-backdrop" aria-hidden="true">${svg(640,360,bgForest()).replace('<svg', '<svg preserveAspectRatio="xMidYMid slice"')}</div>${battleScenery(L.encounter?.theme,page(),L.text.pages.length)}<div class="duel-fighter duel-hero">${health(hero().name,hero().hp,hero().maxHp)}<div class="duel-sprite" aria-label="Your character">${heroBattleSvg(appearanceOf(hero()))}</div></div><div class="duel-clues"><span>CLUES</span><b aria-label="${get('clues')} of 2 clues">${get('clues')>0?'◆':'◇'} ${get('clues')>1?'◆':'◇'}</b><small>${get('clues')} / 2</small></div><div class="duel-fighter duel-enemy">${health(L.foe,hp(),MAX_HP,true)}<div class="duel-sprite">${svg(180,160,foeArt(L.art??L.id,false))}</div></div>${spellFx(effect,attackLabel(),get(effect==='ink'?'last-hurt':'last-hit'))}${phase()===WON?defeatFx(boss):''}${boss&&phase()!==WON?`<div class="duel-boss-rule" role="status"><b>${page()>=3?'☀ SUN COVER':'≋ WIND COVER'}</b><span>${get('exposed')?'Cover cracked! Next spell +3 damage':`Parry to crack its cover · ${attackLabel()} · ${incomingDamage()} damage`}</span></div>`:''}${tutorial?`<aside class="duel-coach" aria-label="Echo’s tutorial" data-tutorial="true"><span class="duel-coach-portrait" aria-hidden="true">${portraitArt('Echo')}</span><div><b>ECHO <span>· TUTORIAL</span></b><p id="echo-tutorial-text">${esc(coach())}</p></div><button id="duel-guide-listen" aria-label="Hear Echo">▶</button><button id="duel-guide-dismiss" aria-label="Dismiss this tutorial tip">×</button></aside>`:''}</section>
      <div class="duel-workspace">${!journal && (lanternOpen || get('pages')>0 || isTask()) ? book(proof) : ''}${impSpeaking?`<div class="duel-imp-bubble"><span>${esc(attackLabel())}<br>${incomingDamage()} HP</span><p>${esc(q().prompt)}</p><button id="duel-imp-listen" aria-label="Hear ${esc(L.foe)}">▶</button></div>`:''}

      <section class="duel-task sr-scene" aria-label="Current battle action">${command()}</section></div></div>
      <footer class="sr-foot"><span>${G.demo?'Practice battle · not saved':'Progress saved'}</span><span id="duel-audio-status" role="status"></span><span>No timer · hints are free</span></footer>`;
    if(castingOpen)root.querySelector<HTMLDetailsElement>('.sr-character-voices')?.setAttribute('open','');
    if (narratorOpen) root.querySelector<HTMLDetailsElement>('.sr-narration')?.setAttribute('open', '');
    const on = (sel: string, fn: (b: HTMLButtonElement)=>void): void => root.querySelectorAll<HTMLButtonElement>(sel).forEach(b=>b.onclick=()=>fn(b));
    on('#duel-pause',()=>void close());
    on('#duel-items',()=>{itemsOpen=true;narrator.stop(false);render();});
    on('#duel-items-close',()=>{itemsOpen=false;render();});
    on('#duel-item-lantern',()=>{itemsOpen=false;lanternOpen=true;setFlag('story:lantern:taught');persist();render(true);});
    on('#duel-oil',()=>{if((hero().items['lantern-oil']??0)<1)return;hero().items['lantern-oil']!--;world().counters['story:lantern:charges']=counter('story:lantern:charges')+3;setFlag('story:lantern:received');itemsOpen=false;lanternOpen=true;persist();render(true);});
    on('[data-duel-food]',b=>{
      if(phase()!==CHOOSE)return;const restored=eatFood(hero(),b.dataset.duelFood!);if(!restored)return;
      put('healed',restored);put('next-page',get('frontier'));put('phase',HEALED);
      itemsOpen=false;effect='heal';sfx('heal');persist();render(true);
    });
    on('#duel-retry',()=>{
      if(!correctionRequired())return;put('retry',1);put('phase',q().move==='parry'?CLAIM:ANSWER);selected=-1;persist();render(true);
    });
    on('[data-journal]',()=>{narrator.stop(false);journal=!journal;lanternOpen=false;itemsOpen=false;if(!journal)put('page',q().page);render(true);});
    on('#duel-guide-dismiss',()=>{dismissedGuide=guideKey();if(narrator.role==='echo')narrator.stop(false);render();root.querySelector<HTMLElement>('#duel-task-title, #duel-ready, [data-move="spark"]')?.focus({preventScroll:true});});
    on('#duel-lantern',()=>{narrator.stop(false);lanternOpen=!lanternOpen;if(lanternOpen)setFlag('story:lantern:taught');persist();render(true);speakScene();});
    on('#duel-lantern-close',()=>{narrator.stop(false);lanternOpen=false;render();root.querySelector<HTMLButtonElement>('#duel-lantern')?.focus({preventScroll:true});});
    on('#duel-guidance',()=>{setFlag('story:guide-off',!flag('story:guide-off'));persist();render();});
    on('#duel-voices',()=>{voicesOn=!voicesOn;narrator.stop(false);render();});
    on('#duel-ready',()=>{setFlag(duelKey(L,`${q().id}:read-ready`));persist();render(true);speakScene();});
    on('[data-move]',b=>{if(phase()!==CHOOSE)return; const move=b.dataset.move as 'spark'|'thread'; if(move==='thread'&&get('clues')<2)return; pick(move);put('phase',ANSWER);persist();render(true);speakScene();});
    on('[data-duel-answer]',b=>{selected=Number(b.dataset.duelAnswer);render();root.querySelector<HTMLButtonElement>(`[data-duel-answer="${selected}"]`)?.focus();});
    on('#duel-rechoose',()=>{if(phase()===ANSWER){narrator.stop(false);put('phase',CHOOSE);selected=-1;persist();render(true);}});
    on('#duel-hint',()=>{narrator.stop(false);put(`${q().id}:hints`,Math.min(3,get(`${q().id}:hints`)+1));setFlag(duelKey(L,`${q().id}:help`));persist();render();if(tutorialBattle&&voicesOn&&!G.muted)narrator.speak([q().hints[Math.min(2,get(`${q().id}:hints`)-1)]!], 'echo');root.querySelector<HTMLButtonElement>('#duel-hint')?.focus();});
    on('#duel-cast',()=>{
      if(selected<0 || reading() || ![ANSWER,PROOF,CLAIM,PARRY].includes(phase()))return;
      if(phase()===PROOF || phase()===PARRY){finishAnswer(selected===(q().proofKey??q().proof),selected);speakScene();return;}
      put('answer',selected);
      if(selected===q().key && q().proof!==undefined){put('phase',q().move==='parry'?PARRY:PROOF);put('page',q().page);selected=-1;persist();render(true);}
      else finishAnswer(selected===q().key);
      speakScene();
    });
    on('#duel-next',()=>{
      if(phase()===HEALED){pick('parry',get('frontier'));put('phase',CLAIM);}
      else if(phase()===HIT){if(correctionRequired())return;pick('parry');put('phase',CLAIM);}
      else if(phase()===RESPONSE){resumeTurn();return;} else return;
      selected=-1;persist();render(true);speakScene();
    });
    const stopSpeech = ():void=>{narrator.stop(false);speaking=false;};
    on('[data-duel-page]',b=>{stopSpeech();if(Number(b.dataset.duelPage)>=Math.max(1,get('pages'),q().page+1))return;put('page',Number(b.dataset.duelPage));selected=-1;persist();render();root.querySelector<HTMLButtonElement>(`[data-duel-page="${page()}"]`)?.focus();});
    on('#duel-clue-page',()=>{put('page',q().page);render(true);});
    on('#duel-listen',()=>{if(narrator.active&&narrator.role==='narrator'){narrator.stop();return;}if(narrator.available){setFlag(`story:audio:${L.text.id}`);persist();}narrator.speak(L.text.pages[page()]!.sentences);});
    on('#duel-guide-listen',()=>narrator.speak([coach()], 'echo'));
    on('#duel-imp-listen',()=>narrator.speak([q().prompt], 'imp'));
    narrator.bind(root);
    bindLantern(root,L,()=>{persist();render();});
    bindLearnedWords(root,L);
    const targetSelector = lanternOpen ? (hasLearnedWord()?'#duel-lantern-close':'[data-define]:not(:disabled)') : selected>=0 ? '#duel-cast' : phase()===CHOOSE ? (get('clues')>=2?'[data-move="thread"]':'[data-move="spark"]') : reading() ? (!flag('story:lantern:taught')?'#duel-lantern':'#duel-ready') : proof ? '.duel-phrase' : '.sr-options button';
    if(tutorial) root.querySelectorAll<HTMLElement>(targetSelector).forEach(target=>{target.dataset.guideTarget='true';target.setAttribute('aria-describedby','echo-tutorial-text');});
    queueTurn();
    effect='';
    if(focus) {
      root.scrollTop=0;
      const workspace=root.querySelector<HTMLElement>('.duel-workspace');if(workspace)workspace.scrollTop=0;
      const target=lanternOpen
        ? root.querySelector<HTMLElement>('[data-define]:not(:disabled)') ?? root.querySelector<HTMLElement>('#duel-lantern-close')
        : root.querySelector<HTMLElement>('#duel-task-title, #duel-ready, [data-move="spark"], #duel-next, #duel-retry');
      target?.focus({preventScroll:true});
    }
  }
  function speakScene(): void {
    if (!voicesOn || G.muted || journal || [RESPONSE,WON].includes(phase())) return;
    const key=!hp() && [HIT,WON].includes(phase()) ? 'victory' : `${phase()}:${get('card')}:${reading()}:${lanternOpen}`;
    if (key===lastVoice) return;
    lastVoice=key;
    if(phase()===CLAIM && !lanternOpen) narrator.speak([q().prompt], 'imp');
    else if(tutorialBattle && coach() && (root.querySelector('.duel-coach') || [HIT,RESPONSE,WON].includes(phase()))) narrator.speak([coach()], 'echo');
  }

  render(); root.focus(); return done;
}
