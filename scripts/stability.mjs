import {chromium} from 'playwright-core';
import fs from 'node:fs';
const out=process.argv[2]||'stability',duration=Number(process.argv[3]||1800);
const url=new URL(process.env.STADIUM_URL||'http://127.0.0.1:5296/');
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-precise-memory-info']});
const page=await browser.newPage({viewport:{width:1100,height:740}});page.setDefaultTimeout(10000);
const cdp=await page.context().newCDPSession(page);
await page.addInitScript(()=>{window.audioContexts=0;const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...args){super(...args);window.audioContexts++;}};});
const errors=[],samples=[],external=[];
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==url.origin)external.push(r.url())});
const click=s=>page.locator(s).first().click(),menu=async(id,val)=>{await click('#'+id);await click('[data-val="'+val+'"]')},home=()=>page.keyboard.press('r'), wait=n=>page.waitForTimeout(n);
const steps=[
['广场步行',async()=>{await menu('explore','walk');await click('[data-val=plaza]');await wait(1600);await page.keyboard.down('w');await wait(400);await page.keyboard.up('w')}],
['雨夜包厢',()=>menu('moments','rain')],['午夜展厅',()=>menu('moments','museum')],['1947',()=>menu('heritage','1947')],
['欧洲之夜',()=>menu('moments','europe')],['地下养护',async()=>{await click('#engineeringEntry');await click('[data-eng=down]')}],
['活动屋盖',async()=>{await click('#roof');await click('[data-val="1"]');await click('#close')}],
['纪念收藏',()=>menu('madrid','ticket')],['摄影',async()=>{await click('#photo');await page.selectOption('#photoPreset','upper');await click('#freeze')}],
['比赛日',async()=>{await click('#matchEntry');await click('[data-game=day]')}],
['建筑总览',async()=>{await click('#roof');await click('[data-val="0"]');await click('#close');await click('#orbit')}]];
let start=0;let completed=false;
try{
await page.goto(url.href);await click('#skipIntro');await page.waitForFunction(()=>window.stadiumMetrics.frames>3);
start=Date.now();let i=0;
do{
const [label,action]=steps[i++%steps.length];await home();const t=Date.now();await action();const switchMs=Date.now()-t;
await wait(4500);
if(label==='建筑总览'){
  const buffer=await page.locator('#stage canvas').screenshot();
  const pixels=await page.evaluate(async data=>{const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();const canvas=document.createElement('canvas');canvas.width=48;canvas.height=36;const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0,48,36);const rgb=ctx.getImageData(0,0,48,36).data;let lo=255,hi=0;for(let i=0;i<rgb.length;i+=4){lo=Math.min(lo,rgb[i]);hi=Math.max(hi,rgb[i]);}return hi-lo;},buffer.toString('base64'));
  if(pixels<20)errors.push('low contrast on overview at '+i);
}
const sample=await page.evaluate(()=>{const m=window.stadiumMetrics;return {audioContexts:window.audioContexts,frames:m.frames,view:m.view,zone:m.zone,geometry:m.memory.geometries,textures:m.memory.textures,draws:m.drawCalls,heap:performance.memory.usedJSHeapSize}});Object.assign(sample,await cdp.send('Memory.getDOMCounters'),{label,switchMs,seconds:(Date.now()-start)/1000});samples.push(sample);fs.appendFileSync(out+'.jsonl',JSON.stringify(sample)+'\n');
}while(Date.now()-start<duration*1000);completed=true;
}finally{fs.writeFileSync(out+'.json',JSON.stringify({completed,elapsed:(Date.now()-start)/1000,version:browser.version(),errors,external,samples},null,2));await browser.close();}
