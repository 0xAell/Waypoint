// Reach the real brassware, move only part of the stroke, change your
// mind, and release. A camera drag or a tap must not leak through.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { depth, bearing } from '../src/arcade/entrance.ts';

await shift(async page=>{
  const tick=seconds=>page.evaluate(seconds=>{
    const g=waypoint;g.run(seconds);g.draw();
    const a=g.journey.arcade;
    if(!a)return;
    const {desk,tea}=a.hall.service;
    return {pan:a.pan,pitch:a.pitch,metres:a.trail.metres,arm:desk.arm.rotation.z,
      ticket:desk.issue,angle:tea.kettle.rotation.z,
      full:tea.cups[0].surface.visible,auto:a.trail.auto,track:g.city.night.frame.number,
      travel:a.hall.drawers.units.map(s=>s.travel)};
  },seconds);
  await tick(.019);await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.keyboard.down('w');await tick(2.41);await page.keyboard.up('w');await tick(.45);

  const setup=async(what,z)=>{
    const theta=bearing(depth-z);
    return page.evaluate(({what,theta,depth,z})=>{
      const g=waypoint,a=g.journey.arcade,c=a.camera,t=a.trail;
      t.stop();t.side=t.speed=t.lateral=0;t.bay=0;t.offset=depth-z;
      g.run(.6);g.draw();
      const d=a.hall.drawers;
      const target=d.units.find(u=>u.side>0&&Math.abs(u.z-z)<.02&&u.y<.5&&u.y>.4);
      const pt=(x,y,v)=>new g.THREE.Vector3(x,y,v);
      let p,q;
      if(what==='unit') {
        p=pt(target.x-.043,target.y-.048,target.z+.021).applyMatrix4(d.root.matrixWorld);
        q=p.clone();q.x-=.308;
      } else {
        const desk=what==='desk';
        const base=a.hall.service[what].root.matrixWorld;
        p=(desk?pt(-.326,.357,.077):pt(-.34,.242,0)).applyMatrix4(base);
        q=(desk?pt(-.392,.209,.077):pt(-.307,.341,0)).applyMatrix4(base);
      }
      const v=p.clone().sub(c.position);
      a.pan=g.input.lookX=Math.atan2(-v.x,-v.z)-theta;
      a.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));g.input.lookY=-a.pitch;
      g.run(.42);g.draw();
      return [p,q].map(p=>{
        p.project(c);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
      });
    },{what,z,depth,theta});
  };
  const steady=(a,b)=>{
    assert(Math.abs(a.pan-b.pan)+Math.abs(a.pitch-b.pitch)<.001,'The hand moves without pitching the camera');
    assert.equal(a.track,b.track);
    assert(!b.auto&&Math.abs(a.metres-b.metres)<.001);
  };
  const drag=async(from,to,t)=>{
    const pt=(x,y)=>x+(y-x)*t;
    await page.mouse.move(pt(from[0],to[0]),pt(from[1],to[1]),{steps:4});
    return tick(.23);
  };
  const grip=async p=>{await page.mouse.move(...p);await page.mouse.down()};
  const runner=await setup('unit',11.749);
  const start=await tick(.05);
  await grip(runner[0]);
  const partial=await drag(...runner,.43);
  const amount=s=>Math.max(...s.travel);
  console.log('drawer',runner,amount(partial));
  assert(amount(partial)>.085&&amount(partial)<.172,'A partial, held extension');
  steady(start,partial);
  await drag(...runner,.88);
  await page.mouse.up();
  const extended=await tick(.54);
  assert(amount(extended)>.30);
  await grip(runner[1]);
  await drag(runner[1],runner[0],.84);await page.mouse.up();
  const closed=await tick(.65);
  assert.equal(amount(closed),0);
  steady(start,closed);

  for(const [part,z] of [['desk',10.943],['tea',12.555]]){
    const points=await setup(part,z);
    const before=await tick(.09);
    await grip(points[0]);
    const hold=await drag(...points,.43);
    console.log(part,points,hold.angle,hold.arm);
    steady(before,hold);
    if(part==='tea')assert(hold.angle<-.066&&!hold.full);
    else assert(hold.arm>.225&&hold.ticket===-1);
    // Drag back to the start. Pointerup here must not become a tap.
    await drag(points[1],points[0],1);
    await page.mouse.up();
    const cancelled=await tick(1.4);
    assert(!cancelled.full&&cancelled.ticket===before.ticket&&Math.abs(cancelled.angle)+Math.abs(cancelled.arm)<.002);
    steady(before,cancelled);
    await grip(points[0]);
    await drag(...points,.927);
    await page.mouse.up();
    const success=await tick(2.52);
    steady(before,success);
    if(part==='desk')assert.equal(success.ticket,0);
    else assert(success.full);
  }
},{viewport:{width:1250,height:880}},false,false);
