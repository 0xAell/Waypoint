// Physical travel, detents and releases in the driver's actual view.
import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';

await shift(async page => {
  const step = t => page.evaluate(t => { waypoint.run(t);waypoint.draw() },t);
  const read = () => page.evaluate(() => {
    const {city:c, THREE:T}=waypoint;
    const b=c.night.saloon.cabinets.buttons;
    const pads=b.pads.map(p=>{
      const pos=p.head.localToWorld(new T.Vector3(0,0,p.kind==='scenery'?.046:.01)).project(c.street.camera);
      const x=(1+pos.x)*innerWidth*.5,y=(1-pos.y)*innerHeight*.5;
      const at=b.hit(c.duty,c.street.camera,x,y);
      return [p.root.name,{x,y,angle:p.head.rotation.x,depth:p.head.position.z,
        hit:(at?.kind||at)===p.kind,inSight:Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z))<1}];
    });
    return {pads:Object.fromEntries(pads), city:c.duty.voyage.sceneryChoice.cityOnly,
      view:waypoint.input.lookY,role:c.duty.relief.position,request:c.duty.relief.exitRequested,
      door:c.duty.model.stepwells.frontTarget,number:c.night.frame?.number};
  });
  await step(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.65);
  await page.keyboard.press('b');
  await step(9.6);
  const start=await read();
  assert.equal(start.role,'wheel');
  assert(!start.city);
  const handle=async dy=>{
    const {x,y}=(await read()).pads.Scenery;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x,y+dy,{steps:6});await step(.11);
    return await read();
  };
  const release=async()=>{
    await page.mouse.up();await step(.28); return await read();
  };
  const part=await handle(10);
  assert(!part.city && part.pads.Scenery.angle>-.22&&part.pads.Scenery.angle<.18,'Lever follows the hand');
  assert(!(await release()).city,'Spring takes up a shallow pull');
  const full=await handle(45);
  assert(!full.city && full.pads.Scenery.angle>.25,'Do not change the landscape until the detent is released');
  const after=await release();
  assert(after.city && Math.abs(after.view-start.view)<.01,'No look drift or double fire');
  await handle(-43);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert((await release()).city,'Interrupted drag is not a selection');
  // Losing the page pauses the service as well as releasing the switch.
  assert(!await page.evaluate(()=>waypoint.city.live));
  await page.keyboard.press('Escape');await step(.4);
  assert(await page.evaluate(()=>waypoint.city.live));
  await handle(-43);
  assert(!(await release()).city,'Return to the record in one stroke');
  for(const [width,height] of [[390,844],[844,390],[1392,815]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(100);await step(.3);
    const v=await read();
    for(const name of ['Door control','Scenery','Relief','Driver exit']){
      const pad=v.pads[name];
      assert(pad?.hit && pad.inSight,name+' in reach at '+width+' × '+height+' · '+JSON.stringify(pad));
    }
    if(width===390){
      const contact=await page.context().newCDPSession(page);
      const drag=async(type,x,y)=>{
        await contact.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
        await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
      };
      const {x,y}=v.pads.Scenery;
      await drag('touchStart',x,y);await drag('touchMove',x,y+51);
      await step(.1);
      assert((await read()).pads.Scenery.angle>.22);
      await drag('touchEnd');await step(.26);
      assert((await read()).city,'A single finger can move the switch');
      const at=(await read()).pads.Scenery;
      await page.touchscreen.tap(at.x,at.y);await step(.3);
      assert(!(await read()).city,'A single tap still works');
      await contact.detach();
    }
  }
  const {x,y}=(await read()).pads['Driver exit'];
  await page.mouse.move(x,y);await page.mouse.down();
  await step(.15);
  const down=await read();
  assert(down.pads['Driver exit'].depth<.043 && down.pads['Rear stop'].depth>.049);
  assert(!down.request && !down.door,'Pressing one cap never arms other switches');
  const exit=await release();
  assert(exit.request&&!exit.door,'Give March time to stop before opening');
  await page.evaluate(()=>{waypoint.run(100,()=>waypoint.city.duty.foot.walk.active);waypoint.draw()});
  await clearStep(page, 'street');
  const curb=await read();
  assert.equal(curb.role,'street');
  assert.equal(curb.number,start.number);
  console.log('Driver exit, physical detents, cancelled gesture and projected targets at three sizes');
},{hasTouch:true},false,false);
