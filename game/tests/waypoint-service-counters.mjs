// Use the actual projected positions. A tap on a cup or the press should
// never advance the walk, open the record selector or change the soundtrack.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { bearing, depth } from '../src/arcade/entrance.ts';

await shift(async page=>{
  const tick=seconds=>page.evaluate(seconds=>{waypoint.run(seconds);waypoint.draw()},seconds);
  await tick(.01);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.62);
  await page.keyboard.down('w');
  await page.evaluate(()=>{
    const g=waypoint;
    g.run(6,()=>g.journey.arcade?.trail.metres>-10.56);
    g.draw();
  });
  await page.keyboard.up('w');
  await tick(.435);

  const state=()=>page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade,s=a?.hall?.service;
    if(!s)return;
    return {
      track:g.city.night.frame.number,metres:a.trail.metres,auto:a.trail.auto,
      player:!!document.querySelector('.bus-stereo[open]'),tilt:s.tea.kettle.rotation.z,
      liquid:s.tea.cups.map(c=>c.surface.visible?c.surface.position.y:0),
      rotary:s.tea.tray.rotation.y,
      stream:s.tea.stream.visible,
      arm:s.desk.arm.rotation.z,card:s.desk.card.position.z,issue:s.desk.issue,
      reference:a.route.at(s.desk.issue),stamp:s.desk.number,
    };
  });
  const before=await state();
  assert(before,'The counter pads need tangible service, within reach of the bend');
  const point=async(name,x,y,z)=>{
    const theta=bearing((await state()).metres);
    return page.evaluate(({name,x,y,z,theta})=>{
      const g=waypoint,a=g.journey.arcade,s=a.hall.service[name];
      const p=new g.THREE.Vector3(x,y,z).applyMatrix4(s.root.matrixWorld);
      const v=p.clone().sub(a.camera.position);
      g.input.lookX=Math.atan2(-v.x,-v.z)-theta;
      g.input.lookY=-Math.atan2(v.y,Math.hypot(v.x,v.z));
      g.run(.73);g.draw();
      p.project(a.camera);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    },{name,x,y,z,theta});
  };
  assert.deepEqual(before.liquid,[0,0]);
  await page.mouse.click(...await point('tea',-.119,.204,0));
  await tick(.69);
  const pouring=await state();
  console.log('tip',pouring);
  assert(pouring.stream&&pouring.tilt<-.3);
  assert(pouring.liquid[0]>0&&pouring.liquid[1]===0);
  await page.keyboard.press('e');
  await tick(2.11);
  const hot=await state();
  assert.equal(hot.stream,false);
  assert(hot.liquid[0]>pouring.liquid[0]+.01&&hot.liquid[1]===0,'One fill per stroke');
  assert(Math.abs(hot.tilt)<.002&&Math.abs(hot.metres-before.metres)<.001);
  await point('tea',.14,.085,0);
  await page.keyboard.press('e');
  await tick(3.34);
  const two=await state();
  assert(two.liquid.every(h=>h>.05)&&Math.abs(Math.abs(two.rotary)-Math.PI)<.001,'Both cups served');
  assert(!two.player && !two.auto && two.track===before.track);
  // Move to the second writing mat, keeping the same world-space eyes.
  await page.evaluate(depth=>{
    const g=waypoint,a=g.journey.arcade;
    a.trail.offset=depth-10.905;
    a.trail.side=.13;
    g.run(.26);g.draw();
  },depth);
  const resting=await state();
  await page.mouse.click(...await point('desk',-.135,.18,0));
  await tick(.24);
  const down=await state();
  assert(Math.abs(down.arm-resting.arm)>.19,'The lever must pivot');
  await tick(.52);
  const feed=await state();
  await tick(.78);
  const out=await state();
  console.log('press',down.arm,'feed',resting.card,feed.card,out.card,'print',out.stamp);
  assert(feed.card>resting.card+.02&&feed.card<out.card-.01,'Ticket passes through the rollers');
  assert.equal(out.issue,0);
  assert.equal(out.stamp,out.reference);
  await page.keyboard.press('e');
  await tick(1.92);
  const next=await state();
  assert.equal(next.issue,1);
  assert.equal(next.stamp,next.reference);
  assert.notEqual(next.stamp,out.stamp);
  assert(!next.auto&&!next.player&&next.track===before.track&&Math.abs(next.metres-resting.metres)<.001);
},{viewport:{width:970,height:706}},false,false);
