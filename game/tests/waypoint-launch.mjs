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
const denied=args.includes('--no-webgl'),chosen=args.includes('--listen');
const handsOff=args.includes('--hands-off');
const listener=denied||chosen;
const street=args.includes('--street');
assert(!street || (!listener && !touch), 'The pavement test uses a keyboard in the 3D game.');
const allowMute=args.includes('--mute-if-stalled');
assert(!allowMute || (engine!=='chromium' && !listener && !handsOff),
  'Output recovery is a separate test from the hands-off and signal tests.');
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
  const probe = engine === 'chromium';
  await page.addInitScript(quietPage,probe?'master':null);
  const checkMix = async (audible) => {
    if (!probe) return;
    await page.waitForFunction(active => {
      const peak = window.waypointPeak?.();
      return active ? peak > .005 && peak < 1 : peak < .0001;
    },audible,{timeout:8000});
  };
  if(denied)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(type==='webgl'||type==='webgl2')return null;
      return get.call(this,type,...args);
    };
  });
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
        window.recordState=()=>this.context.state;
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
  const reveal=async()=>{
    if(!touch)await page.mouse.move(141,202);
    else if(await page.locator('.night-rail.nr-dim').count()){
      // On a phone a tap on an empty patch of window wakes the faded rail.
      await page.touchscreen.tap(14,235);
      await page.waitForSelector('.night-rail.nr-dim',{state:'detached'});
    }
  };
  const waitSong=async n=>{
    const secs=song(n).length;
    await page.waitForFunction(duration=>window.proof.records.some(r=>Math.abs(r.seconds-duration)<.1 && r.peak>.01),secs);
    await page.waitForFunction(()=>/^0:0[1-9]|^0:[1-9]/.test(document.querySelector('.nr-info small, .ls-time span')?.textContent||''));
    await page.waitForFunction(()=>window.recordState?.()==='running',null,{timeout:6500});
    assert.equal(await page.locator('.nr-preview').count(),0);
  };
  const openMenu=async()=>{await tap('[data-night=menu]');await page.waitForSelector('.nr-drawer:visible')};
  const quietRide=async()=>assert.deepEqual(await page.locator('button:visible').evaluateAll(
    list=>list.map(el=>el.getAttribute('aria-label')||el.textContent.trim())),['Ride controls']);
  const touchCabinet=async()=>{
    const {width,height}=page.viewportSize();
    if(touch)await page.touchscreen.tap(width*.35,height*.575);
    else await page.mouse.click(width*.38,height*.57);
  };
  const now=Date.now();
  await page.goto(chosen?url+'?listen':url,{waitUntil:early?'commit':'domcontentloaded',timeout:80000});
  if(early||listener)await page.waitForSelector('#platform .wp-play');
  else await page.waitForSelector('#platform',{state:'detached',timeout:90000});
  await page.locator('.wp-play:visible').waitFor();
  // Firefox and WebKit can keep document.fonts.ready pending while we
  // deliberately stall the bundle. Test the Play gesture regardless.
  if(!early || engine==='chromium')await shot('title');
  const before=Date.now();
  assert.deepEqual((await page.locator('button:visible').allTextContents()).map(s=>s.trim()),['Play']);
  assert.equal(requests.length,0);
  await tap('.wp-play');
  if(early){
    await page.waitForSelector('#platform [aria-busy=true]');
    assert.equal(await page.locator('#platform button span').textContent(),'Boarding');
    if(engine==='chromium')await shot('boarding');
  }
  release();
  await page.waitForSelector(listener?'.listening-seat':'.night-rail[data-role=seat]',{state:'attached',timeout:90000});
  console.log('Boarding ms',{before:before-now,after:Date.now()-before,early,engine,target,touch,listener});
  assert.equal(await page.evaluate(()=>!!window.waypoint),false);
  if(!listener){
    await page.waitForSelector('.night-rail[data-foyer]',{state:'attached'});
    await page.waitForSelector('[data-night=menu]');
    await quietRide();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await shot('rear-aisle');
  }
  if(!listener&&!handsOff){
    await touchCabinet();
    const panel=page.locator('.bus-stereo[open]');
    await panel.waitFor({timeout:6500});
    assert.equal(await panel.locator('[data-st=tune]').count(),89);
    await panel.locator('input[type=search]').fill('K');
    assert.equal(await panel.locator('[data-st=tune]:visible').count(),8);
    await tap('[data-st=close]');
    await panel.waitFor({state:'detached'});
  }
  if(allowMute){
    // Headless WebKit on a Mac with no audio output can decode a full
    // recording and report "running" while currentTime is stuck at zero.
    // Exercise the visible mute recovery. Don't substitute a fake clock.
    const state=await page.waitForFunction(()=>{
      if(document.querySelector('.nr-warning:not([hidden])')?.textContent.includes('Waiting for sound'))return 'stalled';
      if(/^0:0[1-9]/.test(document.querySelector('.nr-info small')?.textContent||''))return 'playing';
    });
    if(await state.jsonValue()==='stalled'){
      await reveal();
      await openMenu();
      await tap('[data-night=mute]');
      await page.waitForSelector('[data-night=mute][title="Unmute sound"]');
      await tap('[data-night=menu]');
      console.log('No hardware clock · continuing in the user-selected silent ride');
    }
  }
  await waitSong(openingTrack);
  if(target!=='offline')assert.deepEqual(requests,[String(openingTrack).padStart(3,'0')+'.mp3']);
  await page.waitForFunction(()=>/^0:(0[7-9]|[1-5]\d)/.test(document.querySelector('.nr-info small, .ls-time span')?.textContent||''));
  if(!listener)await page.waitForSelector('.night-rail[data-foyer]',{state:'detached',timeout:18000});
  await checkMix(true);
  if(handsOff&&!listener){
    // A passive ride must reach the first verse without another input.
    await page.waitForFunction(()=>/^0:(1[3-9]|[2-5]\d)/.test(document.querySelector('.nr-info small')?.textContent||''),null,{timeout:21000});
    assert.equal(await page.locator('.nr-copy:visible').count(),0,'The first verse belongs on the TV');
    assert.equal(requests.length,target==='offline'?0:1);
    assert.equal(await page.evaluate(()=>window.recordState()),'running');
    await shot('first-verse');
  }
  await reveal();
  if(!listener){
    await quietRide();
    await shot('window');
    await openMenu();
    const title=page.locator('.nr-info strong');
    assert(await title.textContent());
    await shot('guide');
    await tap('[data-night=turn]');
    await page.waitForSelector('.night-rail[data-foyer]',{state:'attached'});
    await page.waitForSelector('.night-rail[data-at-rear]',{state:'attached'});
    await touchCabinet();
  }else{
    await shot('window');
    await tap('[data-ls=open]');
  }
  const stereo=page.locator('.bus-stereo[open]');
  await stereo.waitFor();
  assert.equal(await stereo.locator('[data-st=tune]').count(),89);
  await page.waitForTimeout(320);
  assert.equal(await stereo.locator('#st-name').textContent(),'Jukebox');
  assert.equal(await stereo.locator('.st-face canvas').count(),1);
  const slots=await stereo.locator('[data-st=tune]>span').allTextContents();
  assert.equal(new Set(slots).size,89);
  assert.equal(slots[1],'A2');
  await shot('jukebox');
  await tap('[data-st=more]');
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
  if(listener){
    await page.waitForFunction(()=>!!document.querySelector('.ls-speech p')?.textContent);
    await tap('[data-ls=controls]');
    await tap('[data-ls=play]');
    await page.waitForSelector('[data-ls=play][aria-label=Play]');
    await page.waitForFunction(()=>document.querySelector('.ls-window img.on')?.naturalWidth>100);
    assert.equal(await page.locator('.ls-route b').textContent(),'Lantern Marsh');
    assert.equal(await page.locator('.ls-deck canvas').count(),1);
    assert.match(await page.locator('[data-ls=drive]').textContent(),chosen?/Play in 3D/:/Retry 3D/);
    assert.equal(await page.locator('a[href="./film/"]').count(),0);
    const time=await page.locator('.ls-time span').first().textContent();
    await checkMix(false);
    await shot('listening');
    await tap('[data-ls=open]');
    await stereo.waitFor();
    assert.equal(await stereo.locator('.st-face canvas').count(),1);
    await tap('[data-st=close]');
    await page.waitForTimeout(1100);
    assert.equal(await page.locator('.ls-time span').first().textContent(),time);
    await tap('[data-ls=controls]');
    await tap('[data-ls=mute]');
    await page.waitForSelector('[data-ls=mute][aria-label=Unmute]');
    await tap('[data-ls=mute]');
    await tap('[data-ls=play]');
    await page.waitForFunction(t=>document.querySelector('.ls-time span').textContent!==t,time);
    await checkMix(true);
    await tap('[data-ls=mute]');
    await checkMix(false);
    await tap('[data-ls=mute]');
    await checkMix(true);
    assert.equal(requests.length,target==='offline'?0:2);
    assert.equal(await page.locator('#platform').count(),0);
    // Take the real seek control to a different photo and let the song
    // finish. The photo edition has no 18-second street interlude.
    await tap('[data-ls=play]');
    await page.waitForSelector('[data-ls=play][aria-label=Play]');
    await tap('.ls-time input');
    await page.waitForFunction(()=>/^2:/.test(document.querySelector('.ls-time span').textContent));
    await shot('seek');
    await page.locator('.ls-time input').press('End');
    await tap('[data-ls=play]');
    await page.waitForFunction(()=>document.querySelector('.ls-route b').textContent!=='Lantern Marsh',null,{timeout:7800});
    await checkMix(true);
    assert.equal(requests.length,target==='offline'?0:3);
    await shot('handoff');
  }else{
    await reveal();
    await openMenu();
    await tap('[data-night=wheel]');
    await page.waitForSelector('.night-rail[data-role=drive]',{state:'attached',timeout:13000});
    await shot('cab');
    await reveal();
    await openMenu();
    await tap('[data-night=turn]');
    await page.waitForSelector('.night-rail[data-foyer][data-at-rear][data-role=foot]',{state:'attached'});
    await openMenu();
    await tap('[data-night=arcade]');
    await page.waitForSelector('[data-do=arc-menu]');
    await page.waitForTimeout(1500);
    await quietRide();
    await shot('arcade');
    if(args.includes('--walk')){
      // Turn by dragging in the actual release. Two strokes also fit on
      // a phone. Tap the ground to return without using the seat shortcut.
      await page.waitForTimeout(2250);
      const {width:w,height:h}=page.viewportSize();
      for(let i=0;i<2;i++){
        await page.mouse.move(w/2+148,h*.5);
        await page.mouse.down();
        await page.mouse.move(w/2-148,h*.5,{steps:9});
        await page.mouse.up();
      }
      await page.waitForTimeout(710);
      await shot('line-13');
      if(touch)await page.touchscreen.tap(w*.5,h*.75);
      else await page.mouse.click(w*.5,h*.75);
      await page.waitForSelector('.night-rail[data-role=foot]',{state:'attached',timeout:18000});
      assert.equal(await page.evaluate(()=>window.proof.records.length),2);
    }else{
      await tap('[data-do=arc-menu]');
      await tap('[data-do=arc-seat]');
      await page.waitForSelector('.night-rail[data-role=seat]',{state:'attached'});
    }
    await waitSong(119);
    await shot('return');
    if(street){
      // No developer clock or state changes. Walk a few paces away, then
      // return to the step and take the wheel using only public controls.
      const role=(name,timeout=15000)=>page.waitForSelector('.night-rail[data-role='+name+']',{state:'attached',timeout});
      const hold=async(key,ms)=>{
        await page.keyboard.down(key);
        try{await page.waitForTimeout(ms)}finally{await page.keyboard.up(key)}
      };
      const current=()=>page.locator('.nr-info small').first().textContent();
      await page.waitForTimeout(1100);
      await page.keyboard.press('q');
      await role('street',120000);
      await page.waitForTimeout(1800);
      const before=await current();
      await shot('step');
      await hold('d',2250);
      await page.keyboard.press('e');
      await page.waitForTimeout(1250);
      await role('street',1500);
      await shot('street');
      await page.keyboard.press('r');
      await page.waitForTimeout(5900);
      await page.keyboard.press('e');
      await role('foot');
      await page.waitForTimeout(1550);
      await shot('back-on');
      await page.keyboard.press('b');
      await role('drive');
      await hold('w',1500);
      await shot('relieve');
      assert.notEqual(await current(),before,'The same record keeps playing on the pavement');
      assert.equal(await page.evaluate(()=>window.proof.records.length),2);
      assert.equal(await page.locator('.nr-drawer:visible, dialog[open]').count(),0);
      console.log('Requested a real stop · left the bus · no distant boarding · walked back · drove');
    }
  }
  const result=await page.evaluate(()=>window.proof);
  assert.equal(result.lost,0);
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('#problem:visible').count(),0);
  console.log(listener?'One Play · listening seat · jukebox · change song · caption · pause · reopen · resume · seek · handoff'
    :'One Play · quiet window · rear jukebox · change song · cab · arcade · '+(args.includes('--walk')?'walk back':'seat'),result,requests);
}finally{
  release();
  await browser?.close();
  await server?.close();
}
