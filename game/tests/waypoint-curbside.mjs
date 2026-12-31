// On the public ride, an ordinary stop request should be enough to explore
// between stops. Use the real driver, street traffic, service and front door.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const step = seconds => page.evaluate(seconds => {
    waypoint.run(seconds);
    waypoint.draw();
  }, seconds);
  const snapshot = () => page.evaluate(() => {
    const d=waypoint.city.duty, r=d.relief, b=d.bus;
    return { role:r.position, mode:d.status, s:d.s, index:d.index, next:d.stop.s,
      calls:d.calls.length, on:d.coach.boardings, off:d.coach.exits, requested:r.exitRequested,
      v:b.v, locked:b.locked, doors:d.model.stepwells.front, rear:d.model.stepwells.rear,
      x:d.foot.walk.x,z:d.foot.walk.z, walk:d.foot.walk.active, at:d.foot.walk.canBoard,
      music:waypoint.city.night.frame.number, bad:[d.tows,d.red,d.rough,d.crashes] };
  });
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(10);
  const before=await snapshot();
  assert(before.v>4 && before.next-before.s>140,JSON.stringify(before));
  await page.keyboard.press('q');
  await step(.33);
  const pending=await snapshot();
  assert(pending.requested && !pending.doors && !pending.locked && !pending.walk);
  const log=await page.evaluate(async()=>{
    const {width,latitude}=await import('/src/manhattan/line.ts');
    const {crossStreet}=await import('/src/borough/addresses.ts');
    const {berth}=await import('/src/manhattan/schedule.ts');
    const g=waypoint,d=g.city.duty,b=d.bus;
    let t=0,opened=null,breach=false,worst=0,indicator=false;
    while(t<17&&!d.foot.walk.active) {
      g.run(1/60); t+=1/60;
      if(d.turn===1)indicator=true;
      worst=Math.max(worst,Math.abs(b.gLong));
      if(d.model.stepwells.front>0){
        const n=crossStreet(b.z),space=Math.abs(latitude(n)-b.z)-width(n);
        const g=berth(d.route,b,d.s);
        if(!b.locked||Math.abs(b.v)>.02||space<9||!g.can||!d.foot.walk.landing())breach=true;
        opened??={t,space,v:b.v,gap:g.f};
      }
    }
    g.draw();
    return {t,worst,opened,breach,indicator};
  });
  const out=await snapshot();
  assert(out.mode==='curb' && out.walk && out.locked && out.doors>.99 && !out.rear && out.at,
    'Use the next clear midblock landing '+JSON.stringify({before,out,log}));
  assert(log.indicator && log.opened && !log.breach && log.worst<3.37,JSON.stringify(log));
  assert(out.s>before.s && out.s+80<before.next);
  for(const k of ['index','calls','next','on','off','bad','music'])assert.deepEqual(out[k],before[k],k);
  await step(9.12);
  const waiting=await snapshot();
  assert(waiting.s===out.s && waiting.doors>.99 && waiting.walk);
  await page.keyboard.press('e');
  await step(1.5);
  const returned=await snapshot();
  assert(!returned.walk && returned.role==='aisle');
  await page.evaluate(()=>{
    const g=waypoint,d=g.city.duty;
    g.run(128,()=>d.index>1||d.calls.length>1);g.draw();
  });
  const served=await snapshot();
  assert.equal(served.calls,2,JSON.stringify(served));
  assert(Math.abs(served.s-before.next)<2 && served.index===1);
  assert.deepEqual(served.bad,before.bad);
  console.log('Relief · signal · safe first landing · remain parked · next scheduled call served once',log);
}, {}, false, false);
