import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// A driver gets short interlock feedback where they already look. Keep
// the complete version for screen readers and the opt-in instruments.
await shift(async page=>{
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const read=()=>page.evaluate(()=>{
    const c=waypoint.city,d=c.duty;
    const note=c.cab.road.querySelector('.ms-note');
    const {first,second,third}=c.street.console.box;
    return {first,second,third,text:note.textContent,w:note.getBoundingClientRect().width,
      front:d.model.stepwells.frontTarget,status:d.status};
  });
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.65);
  await page.keyboard.press('b');
  await step(9.6);
  await page.keyboard.press('e');
  await step(.24);
  const moving=await read();
  console.log(moving);
  assert(!moving.front && moving.first==='BRAKE' && moving.second==='TO OPEN');
  assert(moving.w<=1 && /Stop completely/.test(moving.text));
  await step(3.15);
  const nav=await read();
  assert.match(nav.first,/5 AV/);assert.match(nav.third,/^\d\d:\d\d$/);
  for(const [along,gap,legend] of [[-53,.25,'NO STOP'],[-21,2.8,'ALIGN'],[-19,.31,'AT CURB']]){
    await page.evaluate(([along,gap])=>{
      const d=waypoint.city.duty;
      d.s=d.route.wrap(d.stop.s+along); d.lat=d.route.at(d.s).hw-1.26-gap;
      d.bus.place(d.s,d.lat);
      d.bus.locked=d.setBrake=true;
      waypoint.run(.1);waypoint.draw();
    },[along,gap]);
    await page.keyboard.press('e');
    await step(1.1);
    const result=await read();
    console.log(along,result);
    assert.equal(result.first,legend);
    assert.equal(!!result.front,along===-19);
    assert(result.w<=1);
  }
  await page.evaluate(()=>waypoint.city.act('scenery'));
  await step(.11);
  assert.equal((await read()).first,'CITY');
  await step(1.92);
  assert.equal((await read()).first,'AT CURB');
  await page.keyboard.press('e');await step(1.73);
  const away=await read();
  assert(!away.front && away.status==='approach');
  assert.match(away.first,/5 AV/);
  console.log('Normal instrument, parking, crossing, interlock, scenery and return to navigation');
},{},false,false);
