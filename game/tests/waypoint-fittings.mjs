// Touch actual projected fittings. Moving the camera during a gesture must
// never trigger a switch on release. No shortcuts through the duty model.
import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';

await shift(async page => {
  const advance = seconds => page.evaluate(seconds => {
    waypoint.run(seconds);
    waypoint.draw();
  }, seconds);
  const state = () => page.evaluate(() => {
    const { city: c }=waypoint;
    const d=c.duty, r=d.relief;
    return {role:r.position,requested:r.exitRequested,doors:d.model.stepwells.front,
      locked:d.bus.locked,parked:d.parked,queued:d.queued,city:d.voyage.sceneryChoice.cityOnly,
      v:d.bus.v,stage:d.status,walk:d.foot.walk.active,track:c.night.frame?.number};
  });
  const point = name => page.evaluate(name => {
    const {city:c, THREE:T}=waypoint;
    const pads=c.night.saloon.cabinets.buttons?.pads;
    const pad=pads?.find(p=>p.root.name===name);
    if(!pad) throw new Error('Missing physical '+name);
    const a=pad.head.getWorldPosition(new T.Vector3()).project(c.street.camera);
    if(Math.max(Math.abs(a.x),Math.abs(a.y),Math.abs(a.z)) >= 1)
      throw new Error(name+' outside the field of view at '+a.toArray());
    return [(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2];
  },name);
  const press = async name => {
    await page.mouse.click(...await point(name));
    await advance(.12);
  };
  await advance(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await advance(.55);
  await press('Rear stop');
  const start=await state();
  assert(start.requested || start.walk,JSON.stringify(start));
  await page.evaluate(()=>{waypoint.run(105,()=>waypoint.city.duty.foot.walk.active);waypoint.draw()});
  await clearStep(page, 'street');
  const stop=await state();
  assert(stop.walk && stop.parked && stop.locked && stop.doors>.99, JSON.stringify(stop));
  await page.keyboard.press('e');
  await clearStep(page, 'aisle');
  await page.keyboard.press('b');
  await advance(.75);
  assert.equal((await state()).role,'aisle','Walk behind the register');
  await advance(2.25);
  const back=await state();
  assert.equal(back.role,'wheel');
  await press('Scenery');
  assert((await state()).city);
  await advance(3.2);
  await press('Door control');
  const change=await state();
  assert(change.queued || change.stage==='closing' || change.doors<.99,JSON.stringify(change));
  await advance(6);
  await page.keyboard.down('w');
  await advance(2.5);
  await page.keyboard.up('w');
  const driving=await state();
  assert(driving.v>0 && driving.doors<.01 && !driving.locked,JSON.stringify(driving));
  await press('Door control');
  await advance(1);
  assert((await state()).doors<.01,'Door interlock');
  console.log('Physical stop, handoff, city switch, powered doors, driving and safety interlock');
}, {}, false, false);
