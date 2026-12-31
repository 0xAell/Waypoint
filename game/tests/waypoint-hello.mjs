// A look can pass over someone's face. Only a deliberate tap greets the
// person in that seat, with no camera cut or nameplate over the record.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const step = t => page.evaluate(t => { waypoint.run(t); waypoint.draw(); }, t);
  await page.locator('.wp-play').click();
  await page.evaluate(() => waypoint.city.night.conductor.ready);
  await step(.66);
  await page.keyboard.down('s');
  await step(1.89);
  await page.keyboard.up('s');
  await step(.38);
  const names = await page.evaluate(() => waypoint.city.duty.coach.people
    .filter(p=>p.rider.state==='seated'&&!p.guest).map(p=>p.part.name));
  assert(names.length>=2);
  const face = (name, z) => page.evaluate(([name, z]) => {
    const g=waypoint, c=g.city, d=c.duty, k=d.coach.company;
    const p=d.coach.people.find(p=>p.part.name===name);
    const s=p.rider.seat;
    if(z!==null) {
      d.foot.atRear(0,s.z-z,Math.atan2(-s.x,-z),-.28,2.02,62);
      g.run(.48);g.draw();
    }
    const head=p.rider.fig.head;
    const a=head.localToWorld(new g.THREE.Vector3(0,.044,-.082)).project(c.street.camera);
    const q=k.responses.find(r=>r.id===p.part.id);
    return {
      xy:[(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2],
      event:q.event, hand:q.gesture, time:q.time,
      front:a.z>0&&a.z<1&&Math.abs(a.x)<1&&Math.abs(a.y)<1,
      at:d.foot.z, yaw:head.rotation.y, seat:d.foot.sitting,
      singing:k.context.quiet&&c.night.playing, line:k.line?.topic, track:c.night.frame?.number,
      replies:k.responses.filter(r=>r.event==='greet').map(r=>r.name),
    };
  },[name,z??null]);
  for(const [i, name] of names.slice(0,2).entries()) {
    const start=await face(name,.56);
    assert(start.front);
    await page.mouse.move(...start.xy);
    await page.mouse.down();
    await page.mouse.move(start.xy[0]+42,start.xy[1]+22,{steps:4});
    await page.mouse.up();
    await step(.21);
    const aim=await face(name,.51);
    assert.notEqual(aim.event,'greet','Panning does not start a conversation');
    assert(aim.singing && aim.front && !aim.seat);
    if(i) await page.touchscreen.tap(...aim.xy);
    else await page.mouse.click(...aim.xy);
    await step(.92);
    const hello=await face(name);
    console.log(name,hello.event,hello.hand,aim.yaw,hello.yaw);
    assert.equal(hello.event,'greet', 'Greet the person under the finger');
    assert.deepEqual(hello.replies.sort(),names.slice(0,i+1).sort());
    assert(hello.singing && !hello.line && !hello.seat);
    assert.equal(aim.track,hello.track);
    assert(Math.abs(hello.at-aim.at)<.05);
    await page.mouse.click(...hello.xy);
    await step(.24);
    assert((await face(name)).time>hello.time,'Allow the gesture to finish');
  }
}, {hasTouch:true}, false, false);
