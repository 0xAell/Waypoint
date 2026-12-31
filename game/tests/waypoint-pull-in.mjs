import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';

// Probe actual Fifth Avenue curbs with the regular passenger manifest. A
// walk between stops must never serve, skip or duplicate a timetable call.
await shift(async page=>{
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const read=()=>page.evaluate(()=>{
    const d=waypoint.city.duty,m=d.model.stepwells,f=d.foot;
    return {role:d.relief.position,street:f.walk.active,step:f.crossingStep,
      calls:d.calls.length,stage:d.index,board:d.coach.boardings,alight:d.coach.exits,
      status:d.status,open:m.front,back:m.rear,locked:d.bus.locked,s:d.s,v:d.bus.v,notice:d.flash};
  });
  await step(.02);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(9.5);
  await page.keyboard.press('b');
  await page.evaluate(()=>{const g=waypoint,d=g.city.duty;g.run(14,()=>d.relief.position==='wheel');g.draw()});
  await step(.6);
  assert.equal((await read()).role,'wheel');
  const probe=async (offset,gap)=>{
    await page.evaluate(([offset,gap])=>{
      const d=waypoint.city.duty;
      d.s=d.route.wrap(d.stop.s+offset);
      d.lat=d.route.at(d.s).hw-1.26-gap;
      d.bus.place(d.s,d.lat);
      d.bus.locked=d.setBrake=true;
      waypoint.run(.09);
      waypoint.draw();
    },[offset,gap]);
    await page.keyboard.press('e');
    await step(1.36);
    return read();
  };
  const initial=await read();
  assert.equal(initial.status,'approach',JSON.stringify(initial));
  for(const [along,gap] of [[-53,.25],[-21,2.8]]){
    const bad=await probe(along,gap);
    assert(bad.open===0 && bad.back===0 && bad.status==='approach',JSON.stringify(bad));
  }
  const layover=await probe(-19,.31);
  assert(layover.open>.99 && !layover.back && layover.locked && layover.status==='curb',JSON.stringify(layover));
  await page.keyboard.down('w');
  await step(.56);
  await page.keyboard.up('w');
  assert.equal((await read()).s,layover.s,'Power is locked out with an open step');
  await page.keyboard.press('b');
  await step(1.25);
  await page.evaluate(()=>{
    const d=waypoint.city.duty;
    waypoint.input.lookX=-1.015-d.foot.yaw;
  });
  await page.keyboard.down('w');
  await step(2.5);
  await page.keyboard.up('w');
  const away=await read();
  assert(away.street && away.locked && away.open>.99,JSON.stringify(away));
  await step(26);
  assert.equal((await read()).s,layover.s);
  await page.keyboard.press('e');
  await clearStep(page, 'aisle');
  await page.keyboard.press('b');
  await step(.45);
  assert.equal((await read()).role,'aisle','Leave the relief driver at the wheel during the walk');
  await step(2.7);
  assert.equal((await read()).role,'wheel');
  await page.keyboard.press('e');
  await step(1.9);
  const back=await read();
  for(const k of ['stage','calls','board','alight']) assert.equal(back[k],initial[k],k);
  assert(back.status==='approach' && !back.open && !back.back && !back.locked,JSON.stringify(back));
  await page.keyboard.down('w');
  await step(1.2);
  await page.keyboard.up('w');
  assert((await read()).v>.05,'Pull away from the same curb');
  console.log('Unscheduled curb · reject crossings and traffic lanes · walk out · return · no timetable side effects');
}, {}, false, false);
