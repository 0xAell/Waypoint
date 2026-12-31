import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Two independently captured fingers. The thumb must not turn the eye,
// pick a record on release or become the accelerator on return.
await shift(async page=>{
  const pad=await page.context().newCDPSession(page);
  const touch=async(type,...touchPoints)=>{
    await pad.send('Input.dispatchTouchEvent',{type,touchPoints});
    // Allow the compositor to deliver coalesced multi-touch moves before
    // advancing the deterministic simulation clock.
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  };
  const point=(x,y,id=1)=>({x,y,id});
  const step=n=>page.evaluate(dt=>{
    const g=waypoint,c=g.city,a=g.journey.arcade,f=c.duty.foot;
    g.run(dt);g.draw();
    const hall=g.journey.arcade, t=hall?.trail;
    const p=hall?hall.camera.rotation:c.night.saloon.cabinets.stereo.departure(c.street.camera);
    return {arcade:!!hall,z:hall?-t.metres:f.z,yaw:hall?p.y:p.yaw,tilt:hall?p.x:p.pitch,
      role:c.duty.relief.position,at:c.night.frame.number,buttons:g.input.controls(),auto:!!t?.auto,
      showing:!!document.querySelector('.walk-touch:not([hidden])'),selection:!!c.night.stereo?.open};
  },n);
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  const start=await step(.67);
  console.log('ready',start);
  const base=point(73,629),up=point(72,552),down=point(77,710);
  await touch('touchStart',base);
  await touch('touchMove',up);
  const walked=await step(1.58);
  console.log('forward',walked);
  assert(walked.arcade && !walked.auto && walked.z<13.15 && walked.buttons.throttle>.94,'Swipe up under the left thumb walks from the saloon');
  assert(walked.showing && !start.showing && Math.abs(walked.tilt-start.tilt)<.06,'Touch direction appears only under the moving thumb');
  await touch('touchStart',up,point(332,362,2));
  await touch('touchMove',up,point(268,454,2));
  const looked=await step(.48);
  console.log('also look',looked);
  assert(looked.z<walked.z-.36 && looked.tilt<walked.tilt-.2 && looked.yaw>walked.yaw+.16,'Pan and walk together');
  await touch('touchMove',up,point(332,362,2));
  await touch('touchEnd',point(332,362,2));
  await step(.24);
  await touch('touchMove',down);
  const back=await step(2.49);
  console.log('coach',back);
  assert(!back.arcade && back.role==='aisle' && back.buttons.reverse>.9 && back.showing,'Walk back without lifting the thumb');
  await touch('touchMove',up);
  const again=await step(1.56);
  console.log('back through',again);
  assert(again.arcade && again.buttons.throttle>.9 && again.at===start.at,'Walk through again in the same gesture');
  await touch('touchMove',base);
  await touch('touchEnd');
  const still=await step(.5);
  assert(!still.showing && !still.auto && !still.selection,'Release over the initial point is not a tap');
  const rest=await step(.59);
  assert(Math.abs(rest.z-still.z)<.02,'Stop on release');
  await touch('touchStart',base);
  await touch('touchMove',up);
  await step(.24);
  await touch('touchCancel');
  const cancel=await step(.5);
  assert(!cancel.buttons.throttle && !cancel.showing,'OS interrupt releases thumb');
  await page.keyboard.press('b');
  const driver=await step(18);
  assert(driver.role==='wheel'&&!driver.buttons.throttle&&!driver.showing,'No held pedal after taking the wheel');
},{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1},false,false);
