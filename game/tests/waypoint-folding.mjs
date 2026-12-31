// Changing service while the coach is occupied must preserve the
// passengers. Folding a bench is a mechanical state, never a reservation.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  // Walk away from the automatically reserved place at Play.
  await page.keyboard.down('s');
  await page.evaluate(()=>{waypoint.run(1);waypoint.draw()});
  await page.keyboard.up('s');
  const report=await page.evaluate(()=>{
    const g=waypoint,c=g.city;
    g.run(.73);g.draw();
    const d=c.duty,m=d.model, seats=m.seats;
    const frames=m.body.getObjectByName('Pressed timber chair frames');
    const cloth=m.body.getObjectByName('Moquette · standard');
    const actual=()=>({
      folded:seats.filter(s=>s.stowed).length,
      held:seats.filter(s=>s.visitor).length,
      places:frames.count,
      fabric:cloth.count+seats.filter(s=>s.vip).length,
      ghost:seats.some(s=>s.stowed&&(s.taken||s.visitor))
    });
    const snapshots=[];
    const mark=()=>{
      const a=actual();
      snapshots.push([a.folded,a.held,a.places,a.fabric,a.ghost]);
    };
    mark();
    const rear=seats.slice(-7), restored=rear[1];
    if(!rear.every(s=>!s.taken))throw Error('First service needs its long aisle');
    const unavailable=c.night.saloon.sit(restored);
    m.rearLounge(false);
    mark();
    restored.taken=true;
    m.rearLounge(true);
    mark();
    restored.taken=false;
    g.run(.09);g.draw();mark();
    rear[2].taken=true;g.run(.08);g.draw();mark();
    rear[2].taken=false;g.run(.06);g.draw();mark();
    m.rearLounge(false);
    const seated=c.night.saloon.sit(rear[1]);
    m.rearLounge(true);mark();
    d.foot.releaseWindow(d.foot.seatGuide,true);
    g.run(.08);g.draw();mark();
    return {snapshots,unavailable,seated};
  });
  console.table(report.snapshots);
  assert.equal(report.unavailable,false,'Never place the player on an invisible seat');
  assert.equal(report.seated,true,'A fitted place can be booked');
  const folded=[7,0,26,26,false];
  assert.deepEqual(report.snapshots,[folded,[0,0,33,33,false],[5,0,28,28,false],folded,
    [4,0,29,29,false],folded,[5,1,28,28,false],folded]);
},{},false,false);
