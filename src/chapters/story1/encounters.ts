import { loadReadingLessons } from '../../content/readingLessons';
import { G, bump, counter, flag, giveGlimmer, saveNow, setFlag, toast, world } from '../../game/state';
import { FOES } from '../../game/battle/foes';
import { defineSprite } from '../../art/registry';
import { svg } from '../../art/cel';
import { foeArt } from './art';
import { playActiveBattle } from './activeBattle';
import type { StoryLesson } from './content';

const raw=import.meta.glob('../../../curriculum/grade4/story-loom/encounters/[0-9]*.md',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
export const ENCOUNTER_PASSAGES=loadReadingLessons(raw);
export const ROAD_ENEMIES=[
  {key:'story-imp',name:'Ink Imp',attack:'Ink splash',art:'story-first-thread'},
  {key:'story-bookmark',name:'Boastful Bookmark',attack:'Paper slash',art:'story-small-ally'},
  {key:'story-mimic',name:'Margin Mimic',attack:'Page snap',art:'story-cloak-gate'},
];
for(const foe of ROAD_ENEMIES){
  defineSprite(foe.key,()=>svg(180,160,foeArt(foe.art)),72,64);
  FOES[foe.key]={name:foe.name,mode:'story-road',sprite:{world:foe.key,battle:foe.key},atk:[3,3],xp:0,glimmer:[3,3]};
}
/** The passage stays assigned through a pause. A new encounter draws the next unused excerpt. */
export function roadEncounter(key:string,id:string):StoryLesson {
  const enemy=ROAD_ENEMIES.find(e=>e.key===key)??ROAD_ENEMIES[0]!;
  const run=counter(`story:road:${id}:run`),instance=`${id}:${run}`,assignment=`story:road:${instance}:passage`;
  if(!flag(`${assignment}:set`)){
    const cursor=counter('story:road:passage-cursor');
    world().counters[assignment]=cursor%ENCOUNTER_PASSAGES.length;
    world().counters['story:road:passage-cursor']=cursor+1;setFlag(`${assignment}:set`);
  }
  const source=ENCOUNTER_PASSAGES[counter(assignment)]!;
  return {...source,id:`road:${instance}`,practice:true,art:enemy.art,foe:enemy.name,encounter:{...source.encounter!,attackLabel:enemy.attack}};
}
export async function playRoadEncounter(key:string,id:string):Promise<boolean>{
  G.mode='script';
  const lesson=roadEncounter(key,id);
  const done=await playActiveBattle(lesson);
  if(done){
    giveGlimmer(3);bump('wins');bump('story:road:wins');
    world().counters[`story:road:${id}:run`]=counter(`story:road:${id}:run`)+1;
    toast('Victory · +3 Glimmer','teal');
  }
  await saveNow('story-road-encounter');return done;
}
