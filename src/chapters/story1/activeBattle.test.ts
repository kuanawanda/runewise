// @vitest-environment happy-dom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { G, freshSave, logCache, world } from '../../game/state';
import { migrate } from '../../save/migrations';
import { STORY_LESSONS } from './content';
import { duelKey, playActiveBattle } from './activeBattle';
import { Narrator } from './narration';
import { definitionKey, wordKnownKey } from './lantern';
vi.mock('../../game/audio', () => ({ sfx: vi.fn() }));
const L = STORY_LESSONS[0]!;
const click = (sel: string): void => { const b = document.querySelector<HTMLButtonElement>(sel); expect(b, sel).not.toBeNull(); expect(b!.disabled, sel).toBe(false); b!.click(); };
const next=async():Promise<void>=>{if(document.querySelector('.sr-duel')?.getAttribute('data-phase')==='6')await vi.advanceTimersByTimeAsync(1400);else click('#duel-next');};
const answer = (n: number): void => { if(document.querySelector('#duel-ready'))click('#duel-ready'); click(`[data-duel-answer="${n}"]`); click('#duel-cast'); };
const state = (key: string): number => world().counters[duelKey(L, key)] ?? 0;
const resume = (): void => { G.save = migrate(JSON.parse(JSON.stringify(G.save))); };
beforeEach(() => { G.save = freshSave('Robin',0);G.demo=true;G.muted=true;G.saves=null;G.mode='script';logCache.length=0;vi.useFakeTimers(); });
afterEach(() => {document.body.replaceChildren();vi.restoreAllMocks();vi.useRealTimers();});

describe('active reading duel', () => {
  it('plays a complete attack/parry loop, earns and spends clues, and allows choosing Spark with Thread ready', async () => {
    const p=playActiveBattle(L);
    expect(document.querySelector<HTMLButtonElement>('[data-move="thread"]')!.disabled).toBe(true);
    click('[data-move="spark"]');expect(state('pages')).toBe(1);answer(1);expect(state('damage')).toBe(6);
    expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('spark');
    await next();answer(1);expect(state('phase')).toBe(5);answer(0);
    expect(state('clues')).toBe(1);expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('parry');
    await next();click('[data-move="spark"]');expect(state('pages')).toBe(2);answer(0);await next();answer(2);
    expect(state('clues')).toBe(2);await next();
    expect(document.querySelector<HTMLButtonElement>('[data-move="thread"]')!.disabled).toBe(false);
    click('[data-move="spark"]');click('#duel-rechoose');expect(state('clues')).toBe(2);
    click('[data-move="thread"]');answer(2);expect(state('damage')).toBe(12);answer(2);
    expect(state('damage')).toBe(24);expect(state('clues')).toBe(0);
    expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('thread');
    await next();answer(0);answer(1);await next();
    click('[data-move="spark"]');answer(2);expect(state('damage')).toBe(30);
    expect(world().flags[duelKey(L,'won')]).toBe(true);
    expect(document.querySelector('#duel-next, #duel-finish')).toBeNull();
    await vi.advanceTimersByTimeAsync(2200);expect(await p).toBe(true);expect(document.querySelector('.sr-duel')).toBeNull();
  });
  it('a missed attack does not hurt the hero, and a correct parry still earns a clue', async () => {
    const p=playActiveBattle(L), hp=G.save.hero.hp;
    click('[data-move="spark"]');answer(0);expect(G.save.hero.hp).toBe(hp);expect(state('damage')).toBe(0);
    expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('fizzle');
    await next();answer(1);answer(0);expect(G.save.hero.hp).toBe(hp);expect(state('clues')).toBe(1);
    click('#duel-pause');await p;
  });
  it('wrong evidence fails a parry, rescues at zero HP, and preserves clues and enemy damage', async () => {
    world().counters[duelKey(L,'phase')]=5;world().counters[duelKey(L,'card')]=8;world().counters[duelKey(L,'answer')]=0;world().counters[duelKey(L,'page')]=2;
    world().counters[duelKey(L,'clues')]=1;world().counters[duelKey(L,'damage')]=12;G.save.hero.hp=2;
    const p=playActiveBattle(L);answer(0);
    expect(state('rescues')).toBe(1);expect(G.save.hero.hp).toBe(Math.ceil(G.save.hero.maxHp/2));
    expect(state('clues')).toBe(1);expect(state('damage')).toBe(12);expect(logCache.at(-1)?.mistakes).toContain('wrongEvidence');
    expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('rescue');click('#duel-pause');await p;
  });
  it('resumes midway through a two-part spell without spending clues early or duplicating a resolved hit', async () => {
    world().counters[duelKey(L,'clues')]=2;
    let p=playActiveBattle(L);click('[data-move="thread"]');answer(2);click('#duel-pause');await p;resume();
    p=playActiveBattle(L);expect(state('phase')).toBe(2);expect(state('clues')).toBe(2);answer(2);
    expect(logCache.at(-1)?.independent).toBe(true);expect(logCache.at(-1)?.responses[0]).toHaveLength(2);
    const xp=G.save.hero.xp,count=logCache.length;click('#duel-pause');await p;resume();
    p=playActiveBattle(L);expect(state('damage')).toBe(12);expect(state('clues')).toBe(0);expect(document.querySelector('#duel-cast')).toBeNull();
    expect(G.save.hero.xp).toBe(xp);expect(logCache).toHaveLength(count);click('#duel-pause');await p;
  });
  it('failed Thread Link consumes its clues but never directly damages the hero', async () => {
    world().counters[duelKey(L,'clues')]=2;const hp=G.save.hero.hp;
    const p=playActiveBattle(L);click('[data-move="thread"]');answer(2);answer(0);
    expect(state('clues')).toBe(0);expect(state('damage')).toBe(0);expect(G.save.hero.hp).toBe(hp);click('#duel-pause');await p;
  });
  it('retains hint support across pause and never relabels a previously seen card independent', async () => {
    let p=playActiveBattle(L);click('[data-move="spark"]');click('#duel-ready');click('#duel-hint');click('#duel-pause');await p;resume();
    p=playActiveBattle(L);answer(1);expect(logCache.at(-1)?.independent).toBe(false);expect(logCache.at(-1)?.hintsUsed).toBe(1);
    const xp=G.save.hero.xp;click('#duel-pause');await p;
    world().counters[duelKey(L,'phase')]=0;world().counters[duelKey(L,'spark:index')]=0;
    p=playActiveBattle(L);click('[data-move="spark"]');answer(1);
    expect(logCache.at(-1)?.independent).toBe(false);expect(G.save.hero.xp).toBe(xp);click('#duel-pause');await p;
  });
  it('does not reroll a pending enemy claim or repeat its hit after pause', async () => {
    let p=playActiveBattle(L);click('[data-move="spark"]');answer(1);await next();
    const card=state('card');click('#duel-pause');await p;resume();
    p=playActiveBattle(L);expect(state('card')).toBe(card);const hp=G.save.hero.hp;answer(0);expect(G.save.hero.hp).toBe(hp-3);
    click('#duel-pause');await p;resume();p=playActiveBattle(L);expect(state('phase')).toBe(6);expect(G.save.hero.hp).toBe(hp-3);click('#duel-pause');await p;
  });
});
describe('Word Lantern economy', () => {
  it('charges once for a definition, persists it, and keeps unresolved Word Spark definitions locked', async () => {
    let p=playActiveBattle(L);click('[data-journal]');expect(world().counters['story:lantern:charges']).toBe(3);
    expect(document.querySelector('[data-define="spell"]')).toBeNull();click('[data-define="pitcher"]');
    expect(world().counters['story:lantern:charges']).toBe(2);expect(world().flags[definitionKey(L,'pitcher')]).toBe(true);
    click('#duel-pause');await p;resume();p=playActiveBattle(L);click('[data-journal]');expect(document.querySelector('[data-define="pitcher"]')).toBeNull();
    click('[data-journal]');click('[data-move="spark"]');answer(1);click('[data-journal]');expect(world().flags[wordKnownKey(L,'spell')]).toBe(true);
    expect(document.querySelector('.sr-lantern')?.textContent).toContain('a stretch of time');click('#duel-pause');await p;
  });
  it('buys charges for earned Glimmer and offers a free charge only when broke and empty', async () => {
    G.save.hero.glimmer=2;const p=playActiveBattle(L);click('[data-journal]');click('[data-buy-lantern]');expect(G.save.hero.glimmer).toBe(0);expect(world().counters['story:lantern:charges']).toBe(6);
    world().counters['story:lantern:charges']=0;click('[data-journal]');click('[data-journal]');click('[data-refill-lantern]');expect(world().counters['story:lantern:charges']).toBe(1);
    expect(document.querySelector('[data-refill-lantern]')).toBeNull();click('#duel-pause');await p;
  });
});

it('focuses the opening on the hero and one action, then separates reading from answering', async () => {
  const p=playActiveBattle(L);
  expect(document.querySelector('.duel-hero')?.textContent).toContain('Robin');
  expect(document.querySelector('.duel-hero')?.textContent).not.toContain('Echo');
  expect(document.querySelector('[data-tutorial]')?.textContent).toContain('TUTORIAL');
  expect(document.querySelector('.duel-reading')).toBeNull();
  expect(document.querySelector('.sr-narration')).toBeNull();
  click('[data-move="spark"]');
  expect(document.querySelector('.duel-reading')?.textContent).toContain('In a spell of dry weather');
  expect(document.querySelector('[data-duel-answer]')).toBeNull();
  click('#duel-ready');
  expect(document.querySelectorAll('.sr-options [data-duel-answer]')).toHaveLength(3);
  expect(document.querySelector('.duel-reread')).toBeNull();
  expect(document.querySelector('.duel-reading')).not.toBeNull();
  click('#duel-pause');await p;
});
it('offers real phrase choices within an intact source sentence, with a meaningful wrong clue',async()=>{
  const p=playActiveBattle(L);click('[data-move="spark"]');answer(1);await next();
  expect(document.querySelector('.sr-options')?.textContent).toContain('The story doesn’t say');
  expect(document.querySelector('.sr-options')?.textContent).not.toMatch(/Supported|Contradicted/);
  answer(1);
  expect(document.querySelector('.duel-task h3')?.textContent).toBe('Which words show there WAS water?');
  const phrases=[...document.querySelectorAll('.duel-phrase')].map(el=>el.textContent);
  expect(phrases).toEqual(['dry weather','a thirsty Crow','a little water']);
  expect(document.querySelector('.sr-page')?.textContent).toBe(L.text.pages[0]!.sentences[0]);
  const hp=G.save.hero.hp;answer(1);expect(G.save.hero.hp).toBe(hp-3);
  expect(logCache.at(-1)?.mistakes).toContain('wrongEvidence');
  click('#duel-pause');await p;
});

it('keeps the source open through answering, attack feedback, and the Imp turn',async()=>{
 const p=playActiveBattle(L);click('[data-move="spark"]');
 const passage=document.querySelector('.sr-page')!.textContent;
 click('#duel-ready');expect(document.querySelector('.sr-page')!.textContent).toBe(passage);
 answer(1);expect(document.querySelector('.sr-page')!.textContent).toBe(passage);
 await next();expect(document.querySelector('.sr-page')!.textContent).toBe(passage);
 expect(document.querySelector('.duel-workspace')?.firstElementChild?.classList.contains('duel-reading')).toBe(true);
 click('#duel-pause');await p;
});
it('overlays dismissible guidance on the arena and can turn tutorial help off without blocking play',async()=>{
 const p=playActiveBattle(L);
 expect(document.querySelector('.duel-arena .duel-coach')).not.toBeNull();
 expect(document.querySelector('[data-move="spark"]')?.getAttribute('aria-describedby')).toBe('echo-tutorial-text');
 click('#duel-guide-dismiss');expect(document.querySelector('.duel-coach')).toBeNull();
 click('[data-move="spark"]');expect(document.querySelector('.duel-coach')).not.toBeNull();
 click('[data-journal]');click('#duel-guidance');click('[data-journal]');expect(document.querySelector('.duel-coach')).toBeNull();
 answer(1);expect(state('damage')).toBe(6);click('#duel-pause');await p;
});
it('ends on the final hit automatically, without victory speech or acknowledgement buttons',async()=>{
 const speak=vi.spyOn(Narrator.prototype,'speak').mockReturnValue(true);G.muted=false;
 world().counters[duelKey(L,'damage')]=24;
 const p=playActiveBattle(L);click('[data-move="spark"]');answer(1);
 expect(world().flags[duelKey(L,'won')]).toBe(true);
 expect(document.querySelector('.duel-arena')?.getAttribute('data-effect')).toBe('spark');
 expect(document.querySelector('#duel-next, #duel-finish')).toBeNull();
 expect(speak.mock.calls.some(call=>call[0][0]===L.guide!.victory)).toBe(false);
 await vi.advanceTimersByTimeAsync(2199);expect(document.querySelector('.sr-duel')).not.toBeNull();
 await vi.advanceTimersByTimeAsync(1);expect(await p).toBe(true);expect(document.querySelector('.sr-duel')).toBeNull();
 const xp=G.save.hero.xp;expect(await playActiveBattle(L)).toBe(true);expect(G.save.hero.xp).toBe(xp);
 expect(document.querySelector('.sr-duel')).toBeNull();
});
it('recovers an older save paused on the last hit without replaying it',async()=>{
 world().counters[duelKey(L,'damage')]=30;world().counters[duelKey(L,'phase')]=3;
 expect(await playActiveBattle(L)).toBe(true);expect(world().flags[duelKey(L,'won')]).toBe(true);
 expect(document.querySelector('.sr-duel')).toBeNull();expect(logCache).toHaveLength(0);
});

it('teaches the lantern beside the passage and returns to the same pending question',async()=>{
 const p=playActiveBattle(L);click('[data-move="spark"]');
 expect(document.querySelector('.duel-coach')?.textContent).toContain('Word Lantern');
 expect(document.querySelector('#duel-lantern')?.getAttribute('data-guide-target')).toBe('true');
 expect(document.querySelector('.duel-guide-line')).toBeNull();
 click('#duel-lantern');expect(document.querySelector('.duel-reading [data-define]')).not.toBeNull();
 expect(document.querySelector('.duel-coach')?.textContent).toContain('1 charge');
 expect(document.querySelector('[data-define="spell"]')).toBeNull();
 click('[data-define="pitcher"]');click('#duel-lantern-close');
 const word=document.querySelector<HTMLButtonElement>('[data-known-word="pitcher"]')!;
 expect(word).not.toBeNull();word.focus();
 expect(document.querySelector<HTMLElement>('.duel-definition')?.hidden).toBe(false);
 expect(document.querySelector('.duel-definition')?.textContent).toContain('A jug for holding');
 expect(world().counters['story:lantern:charges']).toBe(2);
 word.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 expect(document.querySelector<HTMLElement>('.duel-definition')?.hidden).toBe(true);
 expect(document.querySelector('.sr-duel')).not.toBeNull();
 click('#duel-ready');click('[data-duel-answer="1"]');
 expect(document.querySelector('#duel-cast')?.getAttribute('data-guide-target')).toBe('true');
 click('#duel-lantern');click('#duel-lantern-close');
 expect(document.querySelector('[data-duel-answer="1"]')?.getAttribute('aria-pressed')).toBe('true');
 click('#duel-cast');expect(state('damage')).toBe(6);
 expect(document.querySelector('[data-known-word="spell"]')).not.toBeNull();
 await next();answer(1);
 expect(document.querySelector('.sr-page')?.textContent).toBe(L.text.pages[0]!.sentences.join(' '));
 expect(document.querySelector('.duel-phrase button')).toBeNull();
 answer(0);expect(state('clues')).toBe(1);
 click('#duel-pause');await p;
});

for (const lesson of STORY_LESSONS.slice(1)) {
 it.each(['spark','mixed'])(`${lesson.title}: completes a %s route with every page in order`,async route=>{
   const get=(key:string)=>world().counters[duelKey(lesson,key)]??0;
   let p=playActiveBattle(lesson), attacks=0;
   const pages:number[]=[];
   const solve=()=>{const card=lesson.combat![get('card')]!;answer(card.key);if(document.querySelector('[data-phase="2"], [data-phase="5"]'))answer(card.proofKey??card.proof!);};
   expect(document.querySelector('.sr-head h2')?.textContent).toBe(lesson.foe);
   expect(document.querySelector('[aria-label="Enemy HP"]')?.getAttribute('aria-valuemax')).toBe(String(lesson.encounter!.hp));
   while(get('damage')<lesson.encounter!.hp && attacks<10){
     click(`[data-move="${route==='mixed'&&get('clues')>=2?'thread':'spark'}"]`);
     expect(document.querySelector('#duel-ready')).toBeNull(); // No repeated tutorial acknowledgement.
     pages.push(get('page'));
     solve();attacks++;
     const attackPage=get('page');
     if(get('phase')===7)break;
     await next();
     expect(get('page')).toBe(attackPage); // Counterattack uses the passage just read.
     expect(document.querySelector('.duel-imp-bubble')?.textContent).toContain(lesson.id==='story-cloak-gate'?(get('page')>=3?'Sunflare':'Paper gale'):lesson.encounter!.attackLabel);
     if(attacks===1){click('#duel-pause');await p;resume();p=playActiveBattle(lesson);expect(get('page')).toBe(attackPage);}
     solve();await next();
   }
   expect([...new Set(pages)]).toEqual(lesson.text.pages.map((_,i)=>i));
   expect(attacks).toBe(route==='spark'?(lesson.id==='story-cloak-gate'?6:lesson.encounter!.hp/6):lesson.text.pages.length);
   expect(document.querySelector('#duel-next, #duel-finish')).toBeNull();
   expect(document.querySelector('.duel-imp-bubble')).toBeNull();
   await vi.advanceTimersByTimeAsync(2200);expect(await p).toBe(true);
 });
 it(`${lesson.title}: a miss requires correction without awarding damage or advancing`,async()=>{
   const get=(key:string)=>world().counters[duelKey(lesson,key)]??0;
   const p=playActiveBattle(lesson);
   click('[data-move="spark"]');const card=lesson.combat![get('card')]!;answer((card.key+1)%3);
   expect(get('damage')).toBe(0);expect(document.querySelector('#duel-next')).toBeNull();
   click('#duel-retry');expect(get('page')).toBe(0);answer(card.key);await next();
   const claim=lesson.combat![get('card')]!;answer(claim.key);if(get('phase')===5)answer(claim.proofKey!);
   await next();click('[data-move="spark"]');expect(get('page')).toBe(1);
   click('#duel-pause');await p;
 });
}

it('explains when a passage has no new Lantern words instead of leaving an empty choice area',async()=>{
 const bare={...L,text:{...L.text,glossary:{spell:'A stretch of time.'}}};
 const p=playActiveBattle(bare);click('#duel-items');click('#duel-item-lantern');
 expect(document.querySelector('.lantern-passage')?.textContent).toContain('No new Lantern words here');
 expect(document.querySelector('.lantern-passage')?.textContent).toContain('Hint button');
 expect(document.querySelector('[data-define]')).toBeNull();
 expect(world().counters['story:lantern:charges']).toBe(3);
 click('#duel-lantern-close');click('#duel-pause');await p;
});

it('automatically resumes a missed parry, keeps its explanation and never applies its damage twice',async()=>{
 const p=playActiveBattle(L);click('[data-move="spark"]');answer(1);await next();
 const hp=G.save.hero.hp;answer(0);
 expect(document.querySelector('#duel-next, #duel-retry')).toBeNull();
 expect(G.save.hero.hp).toBe(hp-3);
 const explanation=document.querySelector('.duel-correction')?.textContent;
 click('#duel-lantern');await vi.advanceTimersByTimeAsync(2000);expect(state('phase')).toBe(6);
 click('#duel-lantern-close');await vi.advanceTimersByTimeAsync(1400);expect(state('phase')).toBe(0);
 expect(document.querySelector('.duel-correction')?.textContent).toBe(explanation);
 expect(G.save.hero.hp).toBe(hp-3);click('[data-move="spark"]');expect(document.querySelector('.duel-correction')).toBeNull();
 click('#duel-pause');await p;
});
it('lets Lantern discover words inside the evidence passage without nesting or changing a selected clue',async()=>{
 const p=playActiveBattle(L);click('[data-move="spark"]');answer(1);await next();answer(1);
 click('[data-duel-answer="0"]');click('#duel-lantern');
 expect(document.querySelector('.duel-phrase')).toBeNull();expect(document.querySelector('.duel-reading [data-define="pitcher"]')).not.toBeNull();
 expect(document.querySelector('.duel-task [data-define]')).toBeNull();
 click('[data-define="pitcher"]');expect(document.querySelector('.duel-reading [data-known-word="pitcher"]')).not.toBeNull();
 expect(document.querySelector<HTMLElement>('.duel-definition')!.hidden).toBe(false);
 click('#duel-lantern-close');expect(document.querySelector('[data-duel-answer="0"]')?.getAttribute('aria-pressed')).toBe('true');
 expect(document.querySelector('.sr-page')?.textContent).toBe(L.text.pages[0]!.sentences.join(' '));
 click('#duel-pause');await p;
});
it('Lantern Keeper grants one free reveal per battle and remembers it across a save',async()=>{
 G.save.hero.talents.push('lanternKeeper');
 let p=playActiveBattle(L);click('[data-move="spark"]');click('#duel-lantern');click('[data-define="pitcher"]');
 expect(world().counters['story:lantern:charges']).toBe(3);click('#duel-pause');await p;resume();
 p=playActiveBattle(L);click('[data-journal]');
 const other=document.querySelector<HTMLButtonElement>('[data-define]');expect(other).not.toBeNull();other!.click();
 expect(world().counters['story:lantern:charges']).toBe(2);click('#duel-pause');await p;
});
it('Margin Guard reduces only the first missed parry, including after pause',async()=>{
 G.save.hero.talents.push('marginGuard');world().counters[duelKey(L,'phase')]=4;world().counters[duelKey(L,'card')]=6;
 let p=playActiveBattle(L);const hp=G.save.hero.hp;answer(0);expect(G.save.hero.hp).toBe(hp-2);click('#duel-pause');await p;resume();
 p=playActiveBattle(L);await next();click('[data-move="spark"]');answer(1);await next();
 const card=L.combat![state('card')]!;answer((card.key+1)%3);expect(G.save.hero.hp).toBe(hp-5);
 click('#duel-pause');await p;
});
it('Threadkeeper restores one spent clue once, without refunding the whole spell',async()=>{
 G.save.hero.talents.push('threadkeeper');world().counters[duelKey(L,'clues')]=2;
 let p=playActiveBattle(L);click('[data-move="thread"]');answer(0);expect(state('clues')).toBe(1);
 click('#duel-pause');await p;resume();world().counters[duelKey(L,'phase')]=0;world().counters[duelKey(L,'clues')]=2;
 p=playActiveBattle(L);click('[data-move="thread"]');const card=L.combat![state('card')]!;answer((card.key+1)%3);expect(state('clues')).toBe(0);
 click('#duel-pause');await p;
});
it('Mimic cracks after a parry, spends the bonus on one spell, and hits harder in its Sun cover',async()=>{
 const boss=STORY_LESSONS[2]!,key=(k:string)=>duelKey(boss,k),get=(k:string)=>world().counters[key(k)]??0;
 const p=playActiveBattle(boss);const solve=()=>{const card=boss.combat![get('card')]!;answer(card.key);if(get('phase')===5)answer(card.proofKey!);};
 click('[data-move="spark"]');solve();await next();solve();await next();
 expect(document.querySelector('[data-move="spark"]')?.textContent).toContain('9 damage');
 click('[data-move="spark"]');solve();expect(get('damage')).toBe(15);expect(get('exposed')).toBe(0);
 await next();solve();await next();click('[data-move="spark"]');solve();await next();solve();await next();
 click('[data-move="spark"]');solve();await next();const hp=G.save.hero.hp;answer((boss.combat![get('card')]!.key+1)%3);
 expect(document.querySelector('.sr-duel')?.getAttribute('data-season')).toBe('sun');expect(G.save.hero.hp).toBe(hp-4);
 expect(document.querySelector('.fx-caption')?.textContent).toContain('−4');await next();expect(get('phase')).toBe(0);
 click('#duel-pause');await p;
});
it('scatters the defeated enemy, awards the book once, and retains the old staff in inventory',async()=>{
 const boss=STORY_LESSONS[2]!,baseHP=G.save.hero.maxHp;
 world().counters[duelKey(boss,'damage')]=boss.encounter!.hp-6;
 const p=playActiveBattle(boss);click('[data-move="spark"]');answer(boss.combat![0]!.key);
 expect(document.querySelectorAll('.defeat-page')).toHaveLength(16);expect(document.querySelector('.duel-loot-book')).not.toBeNull();
 await vi.advanceTimersByTimeAsync(2200);expect(await p).toBe(true);
 expect(G.save.hero.gear.hand).toBe('sunbound-grimoire');expect(G.save.hero.owned).toContain('staff-crystal');
 // XP may have leveled the hero; compare the actual HP with and without the book.
 expect(G.save.hero.maxHp).toBeGreaterThanOrEqual(baseHP+4);const hp=G.save.hero.maxHp;
 resume();expect(await playActiveBattle(boss)).toBe(true);expect(G.save.hero.maxHp).toBe(hp);
 expect(G.save.hero.owned.filter(id=>id==='sunbound-grimoire')).toHaveLength(1);
});

it('locks veteran damage on entry and saves it through leveling, equipment changes and pause',async()=>{
 const boss=STORY_LESSONS[2]!,h=G.save.hero;h.level=11;h.maxHp=90;h.hp=90;
 const get=(k:string)=>world().counters[duelKey(boss,k)]??0;
 let p=playActiveBattle(boss);expect(get('attack-reference')).toBe(90);
 click('[data-move="spark"]');answer(boss.combat![get('card')]!.key);await next();
 expect(document.querySelector('.duel-imp-bubble')?.textContent).toContain('6 HP');
 answer(0);expect(h.hp).toBe(84);click('#duel-pause');await p;resume();
 G.save.hero.level=16;G.save.hero.maxHp=124;
 p=playActiveBattle(boss);await next();expect(get('attack-reference')).toBe(90);
 click('[data-move="spark"]');const card=boss.combat![get('card')]!;answer(card.key);await next();
 expect(document.querySelector('.duel-imp-bubble')?.textContent).toContain('6 HP');
 click('#duel-pause');await p;
});
it('keeps the guided tutorial gentle for a veteran and consumes a cake only once',async()=>{
 G.save.hero.level=11;G.save.hero.maxHp=90;G.save.hero.hp=20;G.save.hero.items['honey-cake']=1;
 let p=playActiveBattle(L);expect(state('attack-reference')).toBe(30);click('#duel-items');click('[data-duel-food="honey-cake"]');
 expect(G.save.hero.hp).toBe(55);expect(G.save.hero.items['honey-cake']).toBe(0);click('#duel-pause');await p;resume();
 p=playActiveBattle(L);expect(G.save.hero.hp).toBe(55);await next();expect(document.querySelector('.duel-imp-bubble')?.textContent).toContain('3 HP');
 click('#duel-pause');await p;
});
