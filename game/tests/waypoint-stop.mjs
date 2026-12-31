// Exercise the public entrance, not a driving school checkpoint. Route time
// is advanced deterministically, audio is decoded with no output device.
import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';

await shift(async page => {
  const advance = seconds => page.evaluate(seconds => {
    waypoint.run(seconds);
    waypoint.draw();
  }, seconds);
  const read = () => page.evaluate(() => {
    const {city: c}=waypoint;
    const d=c.duty, w=d.foot.walk, r=d.relief;
    return {role:r.position,requested:r.exitRequested,parked:d.parked,locked:d.bus.locked,
      x:d.bus.x,z:d.bus.z,metres:d.s,front:d.model.stepwells.front,walking:w.active,
      distance:w.distance,canBoard:w.canBoard,track:c.night.frame?.number,time:c.night.frame?.time,
      world:d.voyage.landscape.substituted, seated:d.foot.sitting};
  });
  await advance(.02);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await advance(9.5);
  const moving=await read();
  assert(moving.world && moving.track && moving.seated && !moving.parked);
  await page.keyboard.press('q');
  await advance(.4);
  const call=await read();
  assert(call.requested && !call.walking && !call.parked,'A request in motion should wait for a clear step');
  await page.evaluate(()=>{waypoint.run(120,()=>waypoint.city.duty.foot.walk.active);waypoint.draw()});
  await clearStep(page, 'street');
  const curb=await read();
  assert(curb.walking && curb.locked && curb.parked && curb.role==='street',JSON.stringify(curb));
  assert(curb.front>=.99 && curb.canBoard && curb.track===moving.track && curb.world && curb.time>moving.time);
  await page.keyboard.down('d');
  await advance(2.42);
  await page.keyboard.up('d');
  const gone=await read();
  assert(gone.walking && !gone.canBoard && gone.distance>2,JSON.stringify(gone));
  assert.equal(gone.metres,curb.metres,'The bus must stay where we left it');
  await page.keyboard.press('e');
  await advance(.3);
  assert((await read()).walking,'No remote boarding from the sidewalk');
  await page.keyboard.press('r');
  await advance(6);
  assert((await read()).canBoard,'The return walk reaches the actual front step');
  await page.keyboard.press('e');
  await clearStep(page, 'aisle');
  const back=await read();
  assert(!back.walking && back.role==='aisle' && back.track===curb.track && back.time>curb.time,JSON.stringify(back));
  await page.keyboard.press('b');
  await advance(.4);
  assert.equal((await read()).role,'aisle');
  await advance(2.6);
  assert.equal((await read()).role,'wheel');
  console.log('A real stop during a record · leave on foot · parked bus · reboard · take the wheel');
}, {}, false, false);
