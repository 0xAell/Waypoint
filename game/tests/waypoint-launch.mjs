// Smoke-test the actual release with one Play and an ordinary browser.
// The DOM and Web Audio output are the only observers. No development hooks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir,readFile,stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium,webkit,firefox } from 'playwright';
import { preview } from 'vite';
import { quietPage } from './quiet.mjs';
import { openingTrack } from '../src/waypoint/welcome.ts';

const [engine='chromium',target='preview',...args]=process.argv.slice(2);
const driver={chromium,webkit,firefox}[engine];
assert(driver && ['preview','offline','pages'].includes(target));
const touch=args.includes('--touch'),early=args.includes('--early');
assert.ok(!early || target!=='offline','The offline version is a single, inline application');
const proof=process.env.WAYPOINT_PROOFS;
if (proof) await mkdir(proof,{recursive:true});
const recordBook=JSON.parse(await readFile('src/waypoint/performances.json','utf8'));
const song=n=>recordBook.tracks.find(row=>row.number===n);
const server=target==='preview'?await preview({preview:{port:0,host:'127.0.0.1'},logLevel:'error'}):null;
const url=server?.resolvedUrls.local[0]??(target==='offline'
  ?pathToFileURL(resolve('offline/Waypoint.html')).href:'https://0xaell.github.io/Waypoint/');
const base=new URL('.',url);
const requests=[],errors=[];
let browser,release;
const gate=new Promise(done=>{release=done});
try {
  browser=await driver.launch({
    headless:true, executablePath:process.env.WAYPOINT_TEST_BROWSER||undefined,
    args:engine==='chromium'?['--mute-audio','--disable-background-networking',
      ...process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[]]:[],
    ...(engine==='firefox'?{firefoxUserPrefs:{'media.volume_scale':'0.0'}}:{}),
  });
  const page=await browser.newPage({
    offline:target==='offline',viewport:touch?{width:390,height:844}:{width:1440,height:900},
    hasTouch:touch,isMobile:touch&&engine!=='firefox',deviceScaleFactor:1,
  });
  page.setDefaultTimeout(42000);
  await page.addInitScript(quietPage);
  await page.addInitScript(()=>{
    const capture=window.proof={lost:0,records:[],press:0};
    addEventListener('webglcontextlost',()=>capture.lost++,true);
    addEventListener('click',e=>{if(e.target.closest?.('.wp-play'))capture.press=performance.now()},true);
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...params){
      const result=start.apply(this,params);
      const b=this.buffer;
      // Voice cues are short excerpts from longer reels. An entire track
      // uses its own unlooped buffer, with no excerpt duration.
      if(b && b.duration>40 && !this.loop && params.length<3 && !(this.context instanceof OfflineAudioContext)){
        let peak=0;
        const x=b.getChannelData(0);
        for (let i=0;i<x.length;i+=257)peak=Math.max(peak,Math.abs(x[i]));
        capture.records.push({seconds:b.duration,peak,state:this.context.state,ms:Math.round(performance.now()-capture.press)});
      }
      return result;
    };
  });
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])});
  page.on('request',r=>{
    const u=new URL(r.url());
    if(u.pathname.includes('/orchestra/'))errors.push('Unrequested score');
    if(u.pathname.includes('/pressings/'))requests.push(u.pathname.split('/').pop());
    if(/^https?:$/.test(u.protocol) && u.origin!==base.origin)errors.push('External service '+u.origin);
  });
  if(early)await page.route('**/assets/*.js',async r=>{await gate;await r.continue().catch(()=>{})});
  if(target==='pages'){
    // The live HTML, game, art and first-party sound effects come from Pages.
    // Verify the hosted recording's URL, size and type without downloading
    // another copy. Supply the exact release bytes from the owner's library.
    await page.route('**/pressings/*.mp3*',async route=>{
      try{
        const u=new URL(route.request().url());
        const file=u.pathname.split('/').pop();
        assert.match(file,/^\d{3}\.mp3$/);
        const entry=song(Number(file.slice(0,3)));
        assert.equal(u.href,new URL('pressings/'+file+'?v='+entry.checksum.slice(0,12),base).href);
        const res=await page.request.head(u.href,{maxRedirects:0});
        const path=resolve('public/pressings',file);
        assert.equal(res.status(),200);
        assert.equal(Number(res.headers()['content-length']),(await stat(path)).size);
        assert.match(res.headers()['content-type'],/^audio\//);
        assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),entry.checksum);
        await route.fulfill({path,contentType:res.headers()['content-type']});
      }catch(e){errors.push(e.message);await route.abort().catch(()=>{})}
    });
  }
  const shot=async(name)=>{
    if(proof) await page.screenshot({path:resolve(proof,name+'.jpg'),type:'jpeg',quality:92});
  };
  const tap=async selector=>{
    const button=page.locator(selector+':visible').first();
    if(touch)await button.tap();else await button.click();
  };
  const reveal=async()=>{if(!touch)await page.mouse.move(104+Math.random()*80,202)};
  const waitSong=async n=>{
    const secs=song(n).length;
    await page.waitForFunction(duration=>window.proof.records.some(r=>Math.abs(r.seconds-duration)<.1 && r.peak>.01),secs);
    await page.waitForFunction(()=>/^0:0[1-9]|^0:[1-9]/.test(document.querySelector('.nr-info small')?.textContent||''));
    assert.equal(await page.locator('.nr-preview').count(),0);
  };
  const now=Date.now();
  await page.goto(url,{waitUntil:early?'commit':'domcontentloaded',timeout:80000});
  if(early)await page.waitForSelector('#platform .wp-play');
  else await page.waitForSelector('#platform',{state:'detached',timeout:90000});
  await page.locator('.wp-play:visible').waitFor();
  // WebKit can keep document.fonts.ready pending while an ES module is
  // deliberately held. Check the live button and defer that screenshot.
  if(!early || engine!=='webkit')await shot('title');
  const before=Date.now();
  assert.deepEqual((await page.locator('button:visible').allTextContents()).map(s=>s.trim()),['Play']);
  assert.equal(requests.length,0);
  await tap('.wp-play');
  if(early){
    await page.waitForSelector('#platform [aria-busy=true]');
    assert.equal(await page.locator('#platform button span').textContent(),'Boarding');
    if(engine!=='webkit')await shot('boarding');
  }
  release();
  await page.waitForSelector('.night-rail[data-role=seat]',{state:'attached',timeout:90000});
  console.log('Boarding ms',{before:before-now,after:Date.now()-before,early,engine,target,touch});
  assert.equal(await page.evaluate(()=>!!window.waypoint),false);
  await waitSong(openingTrack);
  if(target!=='offline')assert.deepEqual(requests,[String(openingTrack).padStart(3,'0')+'.mp3']);
  await page.waitForFunction(()=>/^0:(0[7-9]|[1-5]\d)/.test(document.querySelector('.nr-info small')?.textContent||''));
  await reveal();
  await shot('window');
  await tap('[data-night=radio]');
  const stereo=page.locator('.bus-stereo[open]');
  await stereo.waitFor();
  assert.equal(await stereo.locator('[data-st=tune]').count(),89);
  await page.waitForTimeout(320);
  await shot('stereo');
  await tap('[data-st=notes]');
  await tap('.wpt-letter summary');
  await page.waitForSelector('.wpt-letter[open]');
  await shot('letter');
  await tap('.wpt-liner [data-leave]');
  const search=stereo.locator('input[type=search]');
  await search.fill('Lantern Marsh');
  assert.equal(await stereo.locator('[data-st=tune]:visible').count(),1);
  await tap('[data-st=tune][data-track="119"]');
  await waitSong(119);
  await reveal();
  await tap('[data-night=wheel]');
  await page.waitForSelector('.night-rail[data-role=drive]',{state:'attached',timeout:13000});
  await shot('cab');
  await reveal();
  await tap('.ms-utility .ms-onboard');
  await page.waitForTimeout(330);
  await shot('guide');
  await tap('[data-board=arcade]');
  await page.waitForSelector('.arc-board');
  await page.waitForTimeout(1500);
  await shot('arcade');
  await tap('[data-do=arc-seat]');
  await page.waitForSelector('.night-rail[data-role=seat]',{state:'attached'});
  await waitSong(119);
  await shot('return');
  const result=await page.evaluate(()=>window.proof);
  assert.equal(result.lost,0);
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('#problem:visible').count(),0);
  console.log('One Play · TV and stereo · change song · cab · guide · arcade · seat',result,requests);
}finally{
  release();
  await browser?.close();
  await server?.close();
}
