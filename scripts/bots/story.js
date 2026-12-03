// Full Story Road scenario. Shared by the browser runner and story-playtest.mjs.
// Test hooks place the synthetic hero next to interactions, as in the math bots;
// exits, encounters, answers, items, choices and save/reload use the normal game flow.
(window.__botScenarios ??= {}).story = async bot => {
 const {$,$$,R,log,use,at,walk,fight,sleep,tap,settle}=bot;
 const need=(ok,msg)=>{if(!ok)throw Error(msg);};
 const saved=JSON.parse(sessionStorage.getItem('qa-story-resume')||'null');
 const checks=saved?.checks||{lantern:false,wrongParry:false,healing:false,correction:false,resume:false,autoWin:0,bossWind:false,bossSun:false};
 let resuming=!!saved;
 const click=selector=>{const b=$(selector);need(b&&!b.disabled,'Enabled control missing: '+selector);b.click();};
 bot.handle=async()=>{
  const duel=$('.sr-duel');
  if(duel){
   const phase=Number(duel.dataset.phase), id=duel.dataset.card;
   if(resuming){
    need(id===saved.card&&phase===saved.phase&&R.hero().hp===saved.hp,'Paused duel changed after reload');
    checks.resume=true;resuming=false;sessionStorage.removeItem('qa-story-resume');log('Story pause/reload preserved card, phase and HP');
   }
   if(duel.dataset.boss==='true'){checks.bossWind ||= duel.dataset.season==='wind';checks.bossSun ||= duel.dataset.season==='sun';}
   if(!checks.lantern&&$('#duel-ready')){
    click('#duel-lantern');const word=$('[data-define]:not(:disabled)');need(word&&word.closest('.duel-reading'),'Lantern words must be inside passage');
    const term=word.dataset.define;word.click();need($(`[data-known-word="${term}"]`),'Revealed word not highlighted');click('#duel-lantern-close');checks.lantern=true;log('Story inline Lantern reveal passed');return true;
   }
   if(phase===0){
    if(checks.wrongParry&&!checks.healing&&R.hero().hp<R.hero().maxHp){
     const hp=R.hero().hp,buns=R.hero().items.bun;click('#duel-items');click('[data-duel-food="bun"]');
     need(R.hero().hp>hp&&R.hero().items.bun===buns-1,'Bun did not restore HP/consume item');checks.healing=true;log('Story healing item passed');return true;
    }
    click($('[data-move="thread"]')&&!$('[data-move="thread"]').disabled?'[data-move="thread"]':'[data-move="spark"]');return true;
   }
   if($('#duel-ready')){click('#duel-ready');return true;}
   if([1,2,4,5].includes(phase)){
    const key=window.__STORY_KEYS[id];need(key,'No authored key for '+id);
    if(!checks.resume&&phase===4&&id.startsWith('bookmark-')){
     sessionStorage.setItem('qa-story-resume',JSON.stringify({card:id,phase,hp:R.hero().hp,checks}));
     click('#duel-pause');await sleep(600);location.reload();await new Promise(()=>{});
    }
    let answer=[2,5].includes(phase)?key.proof:key.key;
    if(phase===4&&!checks.wrongParry){answer=(answer+1)%3;checks.wrongParry=true;log('Story deliberately wrong parry');}
    else if(phase===1&&id.startsWith('bookmark-')&&!checks.correction){answer=(answer+1)%3;checks.correction=true;log('Story deliberately wrong gate answer');}
    click(`[data-duel-answer="${answer}"]`);click('#duel-cast');return true;
   }
   if($('#duel-retry')){need($('.duel-correction')?.textContent.trim(),'Wrong gate answer needs explanation');click('#duel-retry');checks.gateRetry=true;return true;}
   if(phase===3||phase===8){click('#duel-next');return true;}
   if(phase===6){need($('.duel-reading'),'Passage disappeared during parry');await sleep(1600);need(Number($('.sr-duel')?.dataset.phase)!==6,'Parry did not auto-resume');return true;}
   if(phase===7){need(!$('#duel-finish'),'Victory requires an extra click');await sleep(2500);need(!$('.sr-duel'),'Victory did not close automatically');checks.autoWin++;return true;}
   throw Error('Unknown story phase '+phase);
  }
  const reader=$('.story-reader');if(!reader)return false;
  if(reader.dataset.kind==='choice'&&$('[data-choice]'))click('[data-choice="1"]');
  else if($('#sr-roll'))click('#sr-roll');
  else if($('#sr-next')){if($('#sr-note')){$('#sr-note').value='The character acts kindly and solves the problem.';$('#sr-note').dispatchEvent(new Event('input'));}click('#sr-next');}
  else if($('#sr-finish'))click('#sr-finish');
  else throw Error('Unhandled story beat '+reader.dataset.kind);
  await sleep(100);return true;
 };
 if(saved?.finished){
  need(R.flag('story1:complete')&&R.hero().gear.hand==='sunbound-grimoire','Completed chapter/reward lost after reload');
  need(R.G.save.world.notes['story:reflection:story-cloak-gate'],'Journal note lost after reload');
  sessionStorage.removeItem('qa-story-resume');log('Story completed save/reload passed');log('SUMMARY',JSON.stringify(saved.checks));return;
 }
 if(!R.flag('lesson:story-first-thread')){
  await use(13,10,'up');need(R.flag('lesson:story-first-thread'),'Tutorial did not complete');
  need(!R.chapters.chapterById('story1').npcMark('story-dot'),'Dot marker still active');log('Story tutorial completed');
  await at(28,10,'right');await walk('right');
 }
 need(R.world().def.id==='story-grove','Grove transition failed');
 if(!saved){await fight('story-bookmark');await fight('story-mimic');await fight('story-imp');log('Story three roaming enemy types cleared');}
 await use(30,9,'up');need(R.flag('lesson:story-small-ally'),'Bookmark did not complete');log('Story Bookmark completed');
 await at(34,10,'right');await walk('right');need(R.world().def.id==='story-heart','Heart transition failed');
 // Moss, the merchant, uses the same shop controls as the rest of the game.
 await use(19,11,'down');log('Story merchant visited');
 await use(20,9,'up');need(R.flag('story1:complete'),'Mimic finale did not complete');
 need(R.hero().gear.hand==='sunbound-grimoire'&&R.hero().owned.filter(x=>x==='sunbound-grimoire').length===1,'Boss book missing or duplicated');
 for(const check of ['lantern','wrongParry','healing','correction','gateRetry','resume','bossWind','bossSun'])need(checks[check],'Missing check '+check);
 need(checks.autoWin>=3,'Expected automatic victories');
 await tap('KeyM');await sleep(500);click('[data-go="story-first-thread"]');await settle();need(R.world().def.id==='story-courtyard','Fast travel failed');
 await at(10,9,'up');await tap('Space');await sleep(300);need($('#sj-close'),'Reading journal did not open');click('#sj-close');await settle();
 checks.fastTravel=true;checks.journal=true;log('Story all lessons, boss covers, unique loot, fast travel and journal passed');
 await R.saveNow('browser-playtest-final');sessionStorage.setItem('qa-story-resume',JSON.stringify({finished:true,checks}));location.reload();await new Promise(()=>{});
};
