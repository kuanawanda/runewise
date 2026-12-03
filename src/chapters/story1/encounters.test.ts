// @vitest-environment happy-dom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { ENCOUNTER_PASSAGES, roadEncounter } from './encounters';
import { playActiveBattle, duelKey } from './activeBattle';
import { STORY_LESSONS } from './content';
import { freshSave, G, world, logCache } from '../../game/state';
import { Narrator } from './narration';
vi.mock('../../game/audio',()=>({sfx:vi.fn()}));
beforeEach(()=>{G.save=freshSave('Robin',0);G.demo=true;G.muted=true;G.saves=null;logCache.length=0;vi.useFakeTimers();});
afterEach(()=>{document.body.replaceChildren();vi.restoreAllMocks();vi.useRealTimers();});
const click=(selector:string)=>{const b=document.querySelector<HTMLButtonElement>(selector);expect(b,selector).not.toBeNull();expect(b!.disabled).toBe(false);b!.click();};
const next=async():Promise<void>=>{if(document.querySelector('.sr-duel')?.getAttribute('data-phase')==='6')await vi.advanceTimersByTimeAsync(1400);else click('#duel-next');};
const answer=(i:number)=>{click(`[data-duel-answer="${i}"]`);click('#duel-cast');};
it('validates twelve original passages with sixty cards and phrase evidence',()=>{
 expect(ENCOUNTER_PASSAGES).toHaveLength(12);
 expect(ENCOUNTER_PASSAGES.flatMap(p=>p.combat!)).toHaveLength(60);
 for(const L of ENCOUNTER_PASSAGES){
  expect(L.text.pages).toHaveLength(1);
  expect(L.text.pages[0]!.sentences.join(' ').split(/\s+/).length).toBeLessThanOrEqual(65);
  for(const q of L.combat!) if(q.proofChoices)expect(q.proofChoices.length).toBeGreaterThan(1);
 }
});
it('deals every passage before repeating and preserves an interrupted assignment',()=>{
 const ids=Array.from({length:12},(_,i)=>roadEncounter('story-bookmark',`enemy-${i}`).text.id);
 expect(new Set(ids).size).toBe(12);
 expect(roadEncounter('story-bookmark','enemy-0').text.id).toBe(ids[0]);
 expect(world().counters['story:road:passage-cursor']).toBe(12);
 expect(roadEncounter('story-mimic','enemy-12').text.id).toBe(ids[0]);
});
it('keeps an incorrect gate answer on its passage and gives the correct answer before retry',async()=>{
 const L=STORY_LESSONS[1]!,get=(k:string)=>world().counters[duelKey(L,k)]??0;
 const speak=vi.spyOn(Narrator.prototype,'speak').mockReturnValue(true);G.muted=false;
 const p=playActiveBattle(L);expect(document.querySelector('[data-tutorial]')).toBeNull();
 click('[data-move="spark"]');answer(1);
 expect(document.querySelector('.duel-correction')?.textContent).toMatch(/easily frightened/i);
 expect(document.querySelector('#duel-next')).toBeNull();expect(get('frontier')).toBe(0);
 click('#duel-retry');answer(0);expect(get('damage')).toBe(6);expect(logCache.at(-1)?.independent).toBe(false);
 await next();const q=L.combat![get('card')]!;answer((q.key+1)%3);
 expect(document.body.textContent).not.toContain('Ink hit');
 expect(document.querySelector('#duel-next')).toBeNull();
 expect(document.querySelector('#duel-retry')).toBeNull();await next();expect(document.querySelector('.duel-correction')).not.toBeNull();
 expect(get('frontier')).toBe(1);expect(speak.mock.calls.some(c=>c[1]==='echo')).toBe(false);
 click('#duel-pause');await p;
});
it('heals using inventory, caps HP and gives the enemy a turn without advancing the passage',async()=>{
 const L=STORY_LESSONS[1]!,h=G.save.hero;h.hp=h.maxHp-5;h.items.bun=1;
 let p=playActiveBattle(L);click('#duel-items');click('#duel-heal');
 expect(h.hp).toBe(h.maxHp);expect(h.items.bun).toBe(0);expect(document.body.textContent).toContain('+5 HP');
 click('#duel-pause');await p;p=playActiveBattle(L);expect(h.items.bun).toBe(0);await next();
 const get=(k:string)=>world().counters[duelKey(L,k)]??0,q=L.combat![get('card')]!;answer(q.key);answer(q.proofKey!);await next();
 expect(get('frontier')).toBe(0);click('#duel-items');expect(document.querySelector<HTMLButtonElement>('#duel-heal')!.disabled).toBe(true);
 click('#duel-pause');await p;
});
for(const source of ENCOUNTER_PASSAGES)it(`${source.text.id}: an ordinary encounter finishes without consuming an exhausted bank`,async()=>{
 const L={...source,id:`test:${source.id}`,practice:true},get=(k:string)=>world().counters[duelKey(L,k)]??0;
 const p=playActiveBattle(L);
 click('#duel-items');click('#duel-item-lantern');
 const word=document.querySelector<HTMLButtonElement>('.duel-reading [data-define]');
 expect(word,`${source.text.id} must offer a non-quiz word`).not.toBeNull();
 expect(L.text.pages[0]!.sentences.join(' ').toLowerCase()).toContain(word!.dataset.define!.toLowerCase());
 word!.click();expect(world().counters['story:lantern:charges']).toBe(2);click('#duel-lantern-close');
 for(let turn=0;turn<2;turn++){
  click('[data-move="spark"]');answer(L.combat![get('card')]!.key);
  if(get('phase')===7)break;
  await next();
  const q=L.combat![get('card')]!;answer(q.key);if(q.proof!==undefined)answer(q.proofKey!);await next();
 }
 expect(document.querySelector('#duel-next, #duel-finish')).toBeNull();
 await vi.advanceTimersByTimeAsync(2200);expect(await p).toBe(true);
});
it('does not award new-question XP when a passage returns in a different fight',async()=>{
 const source=ENCOUNTER_PASSAGES[0]!;
 const one={...source,id:'practice:first',practice:true},two={...source,id:'practice:repeat',practice:true};
 let p=playActiveBattle(one);click('[data-move="spark"]');answer(one.combat![0]!.key);const xp=G.save.hero.xp;click('#duel-pause');await p;
 p=playActiveBattle(two);click('[data-move="spark"]');expect(document.querySelector('.duel-review')).not.toBeNull();answer(two.combat![0]!.key);
 expect(G.save.hero.xp).toBe(xp);expect(logCache.at(-1)?.independent).toBe(false);click('#duel-pause');await p;
});

it('keeps every excerpt verbatim in its archived Library of Congress source',()=>{
 const sources=import.meta.glob('../../../curriculum/grade4/story-loom/encounters/source-*.txt',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
 for(const L of ENCOUNTER_PASSAGES){
  const number=L.text.url.match(/(\d+)\.html$/)![1];
  const original=Object.entries(sources).find(([path])=>path.endsWith(`source-${number}.txt`))![1];
  expect(original.replace(/\s+/g,' ')).toContain(L.text.pages[0]!.sentences.join(' '));
 }
});
