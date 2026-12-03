/** Browser fallback for the same scenario bots used by playtest.mjs.
 * Build dist/game.html first, then open the printed scenario URLs in a browser.
 * Keep this on a dedicated localhost port: scenarios use synthetic local saves.
 * Logs are written under dist/browser-checks; no test hooks enter release files.
 */
import { readFileSync, mkdirSync, appendFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, join } from 'node:path';
const root=resolve('.'), out=join(root,'dist/browser-checks'); mkdirSync(out,{recursive:true});
const scenarios=['ch1','ch2','ch3','ch4','cave','defeat','story','progression'];
const read=path=>readFileSync(join(root,path),'utf8');
// Only the author-maintained answer fields, never generated answers.
const keys={};
function cards(dir){ for(const e of readdirSync(join(root,dir),{withFileTypes:true})){
 const path=dir+'/'+e.name;if(e.isDirectory())cards(path);else if(e.name.endsWith('.md')){
  for(const block of read(path).split(/(?=^- \*\*Riddle \()/m)){
   const id=block.match(/^- \*\*Riddle \(\w+ ([\w-]+) page/m)?.[1];
   const key=block.match(/^  - \*\*Answer:\*\* (\d+)/m)?.[1];if(!id||!key)continue;
   const proof=block.match(/^  - \*\*Clue answer:\*\* (\d+)/m)?.[1]??block.match(/^  - \*\*Proof:\*\* (\d+)/m)?.[1];
   keys[id]={key:Number(key)-1,proof:proof?Number(proof)-1:null};
  }
 }} }
cards('curriculum/grade4/story-loom');
function html(name){
 const game=read('dist/game.html'), scen=name==='ch1'?'':name;
 const plug=['ch2','ch3','ch4','story','progression'].includes(name)?read(`scripts/bots/${name}.js`):'';
 const before=`<script>window.__RW_TEST__=true;window.__BOT_SCENARIO=${JSON.stringify(scen)};window.__STORY_KEYS=${JSON.stringify(keys)};try{localStorage.setItem('rw-fx','0')}catch{}</script>`;
 const ui=`<aside id="qa-progress" style="position:fixed;left:8px;bottom:8px;z-index:9999;background:#071421;color:white;font:12px monospace;max-width:75vw;max-height:100px;overflow:auto;padding:8px"><b>Scenario ${name}</b><pre id="qa-lines">Starting…</pre></aside>`;
 const code=`const qaOriginal=console.log.bind(console);let qaFailed=false;console.log=(...args)=>{qaOriginal(...args);if(typeof args[0]==='string'&&args[0].startsWith('BOT')){const line=args.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');qaFailed ||= /^BOT FAILED|^BOT ERROR/.test(line);const el=document.getElementById('qa-lines');el.textContent+='\\n'+line;el.parentElement.scrollTop=el.parentElement.scrollHeight;document.getElementById('qa-progress').dataset.result=qaFailed?'FAIL':/^BOT DONE/.test(line)?'PASS':'RUNNING';fetch('/log/${name}',{method:'POST',body:line}).catch(()=>{});}};window.__snap=async label=>console.log('BOT','SNAP',label);${plug}\n${read('scripts/gamebot.js')}`;
 const end=game.lastIndexOf('</body>');if(end<0)throw Error('No closing body');
 return (game.slice(0,end)+ui+'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>'+game.slice(end)).replace('<head>',()=>'<head>'+before);
}
const port=Number(process.env.PORT||8127);
createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const name=/^\/(?:log\/)?([a-z0-9-]+)(?:\.html)?$/.exec(path)?.[1];
 if(!scenarios.includes(name)){res.writeHead(404);res.end();return;}
 if(req.method==='POST'&&path.startsWith('/log/')){let b='';req.on('data',c=>b+=c);req.on('end',()=>{appendFileSync(join(out,name+'.log'),b+'\n');res.writeHead(204);res.end();});return;}
 try{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html(name));}catch(e){res.writeHead(500);res.end(String(e));}
}).listen(port,'127.0.0.1',()=>{for(const s of scenarios)console.log(`http://127.0.0.1:${port}/${s}.html${s==='story'?'?road=reading':['ch1','progression'].includes(s)?'':'#'+(s==='defeat'?'cave':s)}`);});
