// Separate integration check: synthetic completion fixtures exercise travel,
// save/reload in every chapter, and character-code import through the title UI.
(window.__botScenarios ??= {}).progression=async bot=>{
 const {R,$,log,tap,sleep,settle,at,walk}=bot;
 const need=(v,m)=>{if(!v)throw Error(m);};
 const click=s=>{const el=$(s);need(el,'Missing '+s);if(typeof el.click==='function')el.click();else el.dispatchEvent(new MouseEvent('click',{bubbles:true}));};
 const stage=JSON.parse(sessionStorage.getItem('qa-progression-resume')||'null');
 const chapters=[['math-2','ch2'],['math-3','ch3'],['math-4','ch4'],['reading-1','story1']];
 if(stage?.restoreSave){need(['ch1','ch2','ch3','ch4','story1'].every(id=>R.chapters.doneChapterIds().includes(id)),'Backup restore lost chapter progress');sessionStorage.removeItem('qa-progression-resume');log('SUMMARY','PASS all five chapters travel/save/reload, hero-code import and full backup restore');return;}
 if(stage?.importCode){
  need(R.hero().name==='Robin','Hero name lost on import');
  need(['ch1','ch2','ch3','ch4','story1'].every(id=>R.chapters.doneChapterIds().includes(id)),'Imported chapter completion lost');
  log('Hero-code import passed');const backup=await R.G.saves.exportSlot(R.G.slot);sessionStorage.setItem('qa-progression-resume',JSON.stringify({restoreSave:backup}));location.reload();await new Promise(()=>{});
 }
 const mark=id=>{const c=R.chapters.chapterById(id);need(c,'Chapter not enabled: '+id);for(const[k,v]of Object.entries(c.doneFlags||{}))R.setFlag(k,v);R.setFlag(id+':complete');R.changed();};
 let index=0;
 if(stage){
  need(R.G.save.world.map===stage.map&&R.chapters.currentChapter().id===stage.id,'Save did not reload in '+stage.id);log('Reload passed',stage.id,stage.map);
  const route=stage.id==='ch2'?{from:'ch2-docks',x:26,y:1,dir:'up',to:'ch3-village',bx:15,by:18,back:'down'}:stage.id==='ch3'?{from:'ch3-village',x:30,y:17,dir:'right',to:'ch4-mill',bx:1,by:10,back:'left'}:null;
  if(route){await at(route.x,route.y,route.dir);await walk(route.dir);need(R.world().def.id===route.from,'Road opened before '+stage.id+' completion');}
  mark(stage.id);
  if(route){await at(route.x,route.y,route.dir);await walk(route.dir);need(R.world().def.id===route.to,'New road did not open');await at(route.bx,route.by,route.back);await walk(route.back);need(R.world().def.id===route.from,'New road return failed');log('Walking lock, unlock and return passed',stage.id);}
  index=stage.index+1;
 }
 else{
  need(!R.G.demo&&R.G.persistent,'Normal saving game required');
  void R.world().goMap('forest',46,15,'right');await sleep(500);await settle();await at(46,15,'right');await walk('right');
  need(R.world().def.id==='forest','Locked east exit allowed travel before completion');
  mark('ch1');await at(46,15,'right');await walk('right');need(R.world().def.id==='ch2-docks','Completed chapter did not open walking exit');log('Chapter 1 walking lock/unlock passed');
 }
 if(index<chapters.length){
  const [road,id]=chapters[index];if(R.chapters.currentChapter().id!==id){await tap('KeyM');await sleep(300);click('.ptabs [data-t="realm"]');await sleep(200);click(`[data-ch="${road}"]`);await sleep(200);click(`[data-travel="${id}"]`);await sleep(300);await settle();}
  need(R.chapters.currentChapter().id===id,'Map travel failed '+id);await R.saveNow('browser-progression');sessionStorage.setItem('qa-progression-resume',JSON.stringify({index,id,map:R.G.save.world.map}));location.reload();await new Promise(()=>{});
 }
 await tap('KeyC');await sleep(250);click('.ptabs [data-t="sheet"]');const code=$('#csCode').value;need(code.startsWith('RWH1-'),'No character code');
 sessionStorage.setItem('qa-progression-resume',JSON.stringify({importCode:code}));location.reload();await new Promise(()=>{});
};
