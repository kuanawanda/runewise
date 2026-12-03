// Complete Story Road playthrough, using the current active-combat scenario.
// Build dist/game.html first. For environments that cannot launch Chromium,
// run `node scripts/browser-playtest.mjs` and open its Story URL instead.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
const port=process.env.PORT||'8128';
const server=spawn(process.execPath,['scripts/browser-playtest.mjs'],{env:{...process.env,PORT:port},stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error('QA server exited '+code)));});
 browser=await chromium.launch({executablePath:process.env.CHROME||join(homedir(),'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const result=new Promise(resolve=>page.on('console',m=>{const text=m.text();if(text.startsWith('BOT'))console.log(text);if(/^BOT (DONE|FAILED|ERROR)/.test(text))resolve(text);}));
 await page.goto(`http://127.0.0.1:${port}/story.html?road=reading`);
 let timer;const final=await Promise.race([result,new Promise(resolve=>{timer=setTimeout(()=>resolve('TIMEOUT'),Number(process.env.TIMEOUT||900000));})]);clearTimeout(timer);
 console.log('RESULT',final,'| page errors:',errors);
 if(final!=='BOT DONE'||errors.length)process.exitCode=1;
}finally{await browser?.close();server.kill();}
