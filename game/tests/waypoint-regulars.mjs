// Occupied cushions belong to actual passengers. They still belong to
// those passengers after a long walk has recycled the surrounding arches.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  const run=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  await run(.01);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await run(.71);
  await page.keyboard.down('w');await run(1.4);await page.keyboard.up('w');
  const placed=await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade,t=a.trail;
    t.auto=true;
    g.run(34,()=>t.metres>=9);
    t.stop();
    g.input.lookX=-Math.PI/2;g.input.lookY=.25;
    g.run(.72);g.draw();
    const actor=a.scene.getObjectByName('Odette');
    return actor?.getWorldPosition(new g.THREE.Vector3()).toArray();
  });
  assert(placed,'The first reader should be visible from the lit runner');
  const press=async (offset,height)=>{
    const xy=await page.evaluate(([offset,height])=>{
      const g=waypoint,a=g.journey.arcade;
      const group=a.scene.getObjectByName('Odette');
      const p=group.localToWorld(new g.THREE.Vector3(offset,height,-.12)).project(a.camera);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    },[offset,height]);
    assert(xy.every(Number.isFinite));
    await page.mouse.click(...xy);
  };
  await press(0,1.23);await run(.83);
  const greeting=await page.evaluate(()=>{
    const a=waypoint.journey.arcade;
    const person=a.bays.guests.find(h=>h?.name==='Odette');
    return [person.reply.event,person.reply.gesture,!!a.rest,!!a.viewer,!!a.reading.active];
  });
  assert.deepEqual(greeting,['greet','wave',false,false,false],'Acknowledge the player without grabbing the camera');
  // Try the centre cushion next to her, then greet her again without standing up.
  await press(-.63,.55);await run(2.8);
  assert(await page.evaluate(()=>waypoint.journey.arcade.seated),'Neighbour seat is still available');
  await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade;
    const p=a.scene.getObjectByName('Odette').localToWorld(new g.THREE.Vector3(0,1.23,-.12)).sub(a.camera.position);
    g.input.lookX+=Math.atan2(-p.x,-p.z)-new g.THREE.Euler().setFromQuaternion(a.camera.quaternion,'YXZ').y;
    g.input.lookY=-Math.atan2(p.y,Math.hypot(p.x,p.z));
    g.run(1.7);g.draw();
  });
  await press(0,1.23);await run(.44);
  assert(await page.evaluate(()=>waypoint.journey.arcade.seated),'Greeting a neighbour should not stand the rider up');
  await page.keyboard.press('e');await run(1.4);
  const pool=await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade,b=a.bays;
    const seen=new Set();
    for(let i=1;i<158;i++){
      b.arrange(a.route,i);
      for(const guest of b.guests)if(guest)seen.add(guest);
    }
    b.arrange(a.route,1);g.run(.22);g.draw();
    const person=a.scene.getObjectByName('Odette');
    return [seen.size,person?.getWorldPosition(new g.THREE.Vector3()).toArray(),!!a.rest];
  });
  assert.equal(pool[0],4,'Only four resident rigs should be in the pool');
  assert.deepEqual(pool[1],placed,'Same cushion after the surrounding bays were recycled');
  assert.equal(pool[2],false);
  console.log('Readers · gesture · seat beside a guest · 157 recycled bays');
},{viewport:{width:1160,height:727}},false,false);
