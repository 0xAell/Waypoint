// One unbroken service through the actual 3D game. Use the test clock for
// movement and an isolated Web Audio output for decoding. No ship-time hook.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { runningOrder } from '../src/album/sequence.ts';
import { openingTrack } from '../src/waypoint/welcome.ts';
import letters from '../src/album/letters.json' with { type: 'json' };

await shift(async page => {
  const urls=new Set();
  page.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(path.includes('/pressings/'))urls.add(path);
    assert(!path.includes('/orchestra/'),'A substitute score was requested');
  });
  const update=dt=>page.evaluate(dt=>{ waypoint.run(dt); waypoint.draw(); },dt);
  await update(.01);
  assert.deepEqual(await page.locator('button:visible').allTextContents().then(list=>list.map(s=>s.trim())),['Play']);
  await page.locator('.wp-play').click();
  const ride=async() => page.evaluate(async() => {
    const g=window.waypoint, c=g.city, n=c.night;
    await n.conductor.ready;
    g.run(8.25);
    g.draw();
    const f=n.frame, w=c.duty.voyage.performance.worlds;
    return { track:f?.number, preview:f?.preview, clock:f?.time, visible:w.substituted,
      built:w.ready, captions:n.conductor.text?.number, warning:n.conductor.warning, seat:n.saloon.seated };
  });
  const check=(r,n)=>{
    assert.equal(r.track,n,JSON.stringify(r));
    assert.ok(!r.preview && !r.warning,JSON.stringify(r));
    assert.ok(r.clock>=6.4 && r.built && r.visible,JSON.stringify(r));
    assert.equal(r.captions,n);
    assert(r.seat);
  };
  check(await ride(),openingTrack);
  assert.equal(urls.size,1);
  // Project both parts of the real cabinet and activate them with a pointer.
  const project = (surface) => page.evaluate(surface=>{
    const g=waypoint, c=g.city, cam=c.street.camera, T=g.THREE;
    const cabinet = c.night.saloon.cabinets;
    const receivers = surface === 'screen' ? cabinet.displays : cabinet.stereo.receivers;
    const points=[];
    for(let i=0;i<receivers.count;i++){
      const position=new T.Vector3(), m=new T.Matrix4();
      receivers.getMatrixAt(i,m);
      position.setFromMatrixPosition(m).applyMatrix4(receivers.matrixWorld);
      const distance=position.distanceTo(cam.getWorldPosition(new T.Vector3()));
      position.project(cam);
      if(Math.abs(position.x)<1 && Math.abs(position.y)<1 && Math.abs(position.z)<1)
        points.push({x:(position.x+1)*innerWidth/2, y:(1-position.y)*innerHeight/2, distance});
    }
    return points.sort((a,b)=>a.distance-b.distance)[0];
  },surface);
  const tap=await project('cassette');
  assert.ok(tap&&tap.distance<2.7,'A cassette unit should be in reach of the opening seat');
  await page.mouse.click(tap.x,tap.y);
  const stereo=page.locator('.bus-stereo[open]');
  await stereo.waitFor({timeout:4000});
  assert.equal(await stereo.locator('[data-st=tune]').count(),89);
  await stereo.locator('[data-st=notes]').click();
  const liner=page.locator('.wpt-liner[open]');
  await liner.locator('.wpt-letter summary').click();
  assert.deepEqual(await liner.locator('.wpt-letter p:visible').allTextContents(),letters[openingTrack]);
  assert.equal(await liner.locator('.wpt-local').count(),0);
  await page.keyboard.press('Escape');
  assert.equal(await liner.count(),0);
  assert.equal(await stereo.count(),1);
  await page.keyboard.press('Escape');
  await update(.15);
  assert.equal(await stereo.count(),0);
  const tv=await project('screen');
  assert.ok(tv&&tv.distance<2.7,'A television should be in reach of the opening seat');
  await page.mouse.click(tv.x,tv.y);
  await stereo.waitFor({timeout:4000});
  await page.keyboard.press('Escape');
  await update(.15);
  assert.equal(await stereo.count(),0);
  const board=async k=>{
    await page.locator('.ms-onboard:visible').click({timeout:4000});
    await page.locator('[data-board='+k+']').click({timeout:4000});
    await update(.25);
  };
  // With automatic walking disabled, the gallery must still be
  // reachable before the driver leaves the cabin for the market.
  const reduced=await page.evaluate(()=>waypoint.journey.settings.reduced);
  await page.evaluate(()=>{waypoint.journey.settings.reduced=true});
  await page.locator('[data-night=rear]:visible').first().click();
  await update(.15);
  await page.locator('.aisle-card .arc-go:visible').click({timeout:4000});
  await update(.15);
  assert.equal(await page.locator('.arc-edge [data-do=market] span').textContent(),'Long Aisle');
  await page.locator('.arc-edge [data-do=market]').click();
  await update(.2);
  assert.equal(await page.locator('.aisle-card .arc-go:visible').count(),1);
  await page.locator('[data-do=back-cab]:visible').first().click();
  await page.evaluate(r=>{waypoint.journey.settings.reduced=r},reduced);
  await update(1);
  await board('arcade');
  const samples=await page.evaluate(async()=>{
    const g=waypoint, a=g.journey.arcade;
    if (!a) throw Error('No arcade');
    const trail=a.trail;
    trail.stop();
    const label=()=>Number(document.querySelector('[data-do=listen-bay]').dataset.track);
    const first=label();
    const seen=new Set(),draw=[];
    for (let i=0;i<205;i++) {
      const bay=i<100?i:i<200?i-200:[1717123,-2321345,-1,1,0][i-200];
      trail.bay=bay;
      g.run(1/30);
      if (i<89)seen.add(label());
      if (a.bays.slots.length!==9 || a.route.cached>3 || a.route.at(bay)!==label()) throw Error('Rebase '+bay);
      if(i%6===0||i>=200) {
        g.draw();
        if(i>48)draw.push({...g.renderer.info.memory});
        await new Promise(requestAnimationFrame);
      }
    }
    return { first, end:label(), count:seen.size, draw };
  });
  assert.equal(samples.first,openingTrack);
  assert.equal(samples.end,openingTrack);
  assert.equal(samples.count,89);
  for(const key of ['textures','geometries']){
    const values=samples.draw.map(d=>d[key]);
    const growth=Math.max(...values)-Math.min(...values);
    assert.ok(growth<40,key+' grew by '+growth);
  }
  await page.evaluate(()=>{ const t=waypoint.journey.arcade.trail; t.bay=573; });
  await update(.15);
  const print=await page.locator('[data-do=listen-bay]').getAttribute('data-track');
  await page.locator('[data-do=arc-seat]:visible').click();
  await update(.5);
  assert.equal(await page.evaluate(()=>waypoint.city.night.saloon.seated),true);
  await board('arcade');
  assert.equal(await page.locator('[data-do=listen-bay]').getAttribute('data-track'),print);
  await page.locator('[data-do=back-cab]:visible').first().click();
  await update(1);
  await board('switch');
  const all=process.argv.includes('--all');
  const order=all?runningOrder:[119,117,68,82,52,109];
  let done=0;
  for (const number of order) {
    const current=await page.evaluate(()=>waypoint.city.night.frame?.number);
    if (number===current)continue;
    await page.keyboard.press('n');
    await stereo.waitFor({timeout:3200});
    const search=stereo.locator('input[type=search]');
    assert.equal(await search.inputValue(),'');
    await search.fill(String(number));
    await stereo.locator('[data-st=tune][data-track="'+number+'"]').click({timeout:3500});
    const r=await ride();
    check(r,number);
    if (++done%10===0)console.log('Switched records',done);
  }
  if(all)assert.equal(urls.size,89);
  console.log(urls.size,'unique recordings · single Play · stereo ray · 205 arcade positions · gallery return · window seat');
}, {viewport:{width:1366,height:810}}, false, false);
