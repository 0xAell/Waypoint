// A pass on the bench is still part of the walk, including after the
// display bays have recentered. The record selection belongs to the box.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { arcadeX, entranceZ } from '../src/arcade/entrance.ts';
import { span } from '../src/arcade/itinerary.ts';
import { gallery, origin, sweep } from '../src/arcade/course.ts';
import { benchX, benchZ, hasSeat } from '../src/arcade/rest.ts';

await shift(async page=>{
  const tick=t=>page.evaluate(dt=>{waypoint.run(dt);waypoint.draw()},t);
  await tick(.05);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.44);
  await page.keyboard.press('y');
  await tick(2.5);
  const measure=()=>page.evaluate(()=>{
    const c=waypoint.city,j=waypoint.journey,a=j.arcade;
    return {n:c.night.frame?.number,open:c.night.stereo.open,cam:a?.camera.position.toArray(),
      rack:a?.bays.slots.find(s=>s.bay===a.trail.bay)?.print.board.userData.letter,
      at:a?.trail.metres,seat:a?.seated,heading:a?.headingBack};
  });
  const start=await measure();
  assert(start.at>-entranceZ,'Start walking on the same floor');
  // Drive the simulated clock into the clear section of the first bay.
  await page.keyboard.down('w');
  await page.evaluate(()=>{const g=waypoint;g.run(10,()=>g.journey.arcade.trail.metres>-5.18);g.draw()});
  await page.keyboard.up('w');
  await page.evaluate(()=>{waypoint.input.lookX=-.74;waypoint.input.lookY=.23});
  await tick(.32);
  const target=await page.evaluate(x=>{
    const a=waypoint.journey.arcade,c=a.camera;
    const p=new waypoint.THREE.Vector3(x+2.39,.77,3).project(c);
    return [innerWidth*(1+p.x)/2,innerHeight*(1-p.y)/2];
  },arcadeX);
  const [x,y]=target;
  assert(x>0&&y>0&&x<1344&&y<830,JSON.stringify(target));
  await page.mouse.move(x,y);
  await page.mouse.click(x,y);
  await tick(3.7);
  const sat=await measure();
  assert(sat.seat && !sat.open && sat.n===start.n,JSON.stringify(sat));
  assert(Math.abs(sat.at+span/4)<.09 && Math.abs(sat.cam[0]-arcadeX-2.34)<.12 && sat.cam[1]<1.4);
  assert.equal(sat.rack,'A2');
  await page.keyboard.down('w');
  await tick(.12);
  const first=await measure();
  assert(Math.abs(first.cam[0]-sat.cam[0])<.17,'Rising should precede the sidestep');
  await tick(1.43);
  await page.keyboard.up('w');
  assert(!(await measure()).seat);
  // Follow the runner into a turning span and aim at a real cushion.
  const bays=await page.evaluate(()=>waypoint.journey.arcade.bays.slots.map(r=>[r.bay,r.variant]));
  const [bay,variant]=bays.sort(([a],[b])=>a-b).find(([id,v])=>
    id>0 && sweep(id) && (hasSeat(v,1)||hasSeat(v,-1)));
  const side=hasSeat(variant,1)?1:-1;
  const seat=gallery(bay*span-benchZ,benchX*side);
  await page.evaluate(([bay,side])=>{
    const g=waypoint,a=g.journey.arcade;
    g.input.lookX=0;
    g.input.lookY=.13;
    g.run(.82);
    a.trail.auto=true;
    g.run(60,()=>a.trail.metres>=bay*12-5.6);
    a.trail.stop();
    g.input.lookX=-side*.72;g.input.lookY=.266;
    g.run(.63);
    g.draw();
  },[bay,side]);
  const [sx,sy]=await page.evaluate(([x,z])=>{
    const a=waypoint.journey.arcade;
    const p=new waypoint.THREE.Vector3(x,.72,z+a.shift).project(a.camera);
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
  },[seat.x+arcadeX,seat.z]);
  await page.mouse.click(sx,sy);
  await tick(4.1);
  const bend=await measure();
  assert(bend.seat&&!bend.open,JSON.stringify({bay,variant,sx,sy,bend}));
  assert(Math.hypot(bend.cam[0]-arcadeX-seat.x,bend.cam[2]-origin(bay)-seat.z)<.16);
  await page.keyboard.press('b');
  await tick(42);
  assert(await page.evaluate(()=>waypoint.city.duty.relief.position==='wheel'));
  console.log('First-person benches · curved span · genuine A2 label · walk on · return to driver');
}, {viewport:{width:1344,height:830}}, false, false);
