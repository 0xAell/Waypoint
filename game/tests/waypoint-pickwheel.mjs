// Turning a side through the enlarged glass must feel like the record on the bus.
// Exercise pointer capture, wrap at the top and cancellation on the actual dial.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  const step=n=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},n);
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(1);
  await page.keyboard.press('e');
  const pane=page.locator('.bus-stereo[open]');
  const dial=pane.locator('.st-face');
  await pane.evaluate(async d=>Promise.all(d.getAnimations().map(a=>a.finished)));
  const read=()=>page.evaluate(()=>{
    const n=waypoint.city.night;
    const {time,duration,number}=n.frame;
    return {time,duration,number,paused:n.conductor.paused,cue:n.saloon.cabinets.stereo.dial.cueAt};
  });
  const turn=async(start,degrees,abort=false)=>{
    const box=await dial.boundingBox();
    const step=async(angle,count=1)=>{
      const a=(angle-90)*Math.PI/180;
      await page.mouse.move(box.x+(330+88*Math.cos(a))*box.width/672,box.y+(290+88*Math.sin(a))*box.width/672,{steps:count});
    };
    await step(start);
    await page.mouse.down();
    for(let i=1;i<=8;i++)await step(start+degrees*i/8);
    const snapshot=await read();
    assert(snapshot.paused && Number.isFinite(snapshot.cue),'Pickup lifts while setting the cue');
    assert(await pane.locator('.st-stylus').isVisible());
    if(abort)await dial.evaluate(d=>d.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1})));
    await page.mouse.up();
    assert(!(await pane.locator('.st-stylus').isVisible()));
    return snapshot;
  };
  const base=await read();
  const forward=await turn(-45,90);
  const quarter=(forward.cue-base.time)/base.duration;
  assert(Math.abs(quarter-.25)<.001,'One quarter turn across the top of the disc should cue one quarter of the record, got '+quarter);
  await step(.12);
  const after=await read();
  assert.equal(after.paused,false);
  assert(Math.abs(after.time-forward.cue)<.25);
  await dial.click();
  await step(.15);
  const hold=await read();
  assert(hold.paused);
  const rev=await turn(-167,-45,true);
  assert(Math.abs((hold.time-rev.cue)/hold.duration-.125)<.001,'Crossing 180 degrees should cue smoothly in reverse');
  await step(.12);
  assert.deepEqual(await read(),hold);
  const backwards=await turn(12,-45);
  await step(.12);
  const at=await read();
  assert(Math.abs(at.time-backwards.cue)<.22&&at.paused);
  assert.equal(at.number,base.number);
  await page.keyboard.press('Escape');
  console.log('Through the glass · turn forward and reverse · cancel a stroke · keep a paused side still');
}, {}, false, false);
