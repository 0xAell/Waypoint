// Pull a real window cord. Only a full pull asks March to draw in.
// There is no forced walk, no moved reservation, and no imaginary call.
import assert from 'node:assert/strict';
import {shift} from './through-harness.mjs';
await shift(async page=>{
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  const run=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw();},t);
  await run(8.84);
  const aim=()=>page.evaluate(()=>{
    const g=waypoint,c=g.city,d=c.duty,cam=c.street.camera,s=d.foot.passengerSeat;
    const cords=c.night.saloon.cabinets.buttons.cords;
    if(!s||!cords)return;
    const p=cords.spans.filter(q=>q.x*s.x>0)
      .sort((a,b)=>Math.abs(a.z-s.z+.39)-Math.abs(b.z-s.z+.39))[0];
    const f=d.foot;
    g.input.lookX=Math.atan2(f.x-p.x,f.z-p.z)-f.yaw;
    g.input.lookY=f.pitch-Math.atan2(1.992-f.y,Math.hypot(f.x-p.x,f.z-p.z));
    g.run(.85);g.draw();
    const point=drop=>{
      const pt=new g.THREE.Vector3(p.x,1.992-drop,p.z).applyMatrix4(d.model.body.matrixWorld).project(cam);
      return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2];
    };
    const [x,y]=point(0);
    const [a,b]=point(.165);
    return {x,y,dx:a-x,dy:b-y,bank:cords.spans.length,seat:d.model.seats.indexOf(s),
      same:c.night.saloon.cabinets.buttons.hit(d,cam,x,y)===p,track:c.night.frame.number};
  });
  const view=()=>page.evaluate(()=>{
    const c=waypoint.city, d=c.duty,b=c.night.saloon.cabinets.buttons;
    return {
      seat:d.model.seats.indexOf(d.foot.passengerSeat),track:c.night.frame?.number,
      pressed:Math.max(...b.cords.spans.map(s=>s.depth)), lamp:b.blind.signal,
      held:d.relief.called,leave:d.relief.exitRequested,role:d.relief.position,
      speed:d.bus.v,stop:d.status,door:d.model.stepwells.front,call:d.index,visits:d.calls.length,
      locked:d.bus.locked,screen:d.foot.seatGuide?.looking,
    };
  });
  const start=await aim();
  assert(start,'Cord in reach of occupied window');
  assert.equal(start.bank,11,'Every glazed bay, no cord across folding doors');
  assert(start.same);
  assert(start.x>0&&start.x<1392&&start.y>0&&start.y<815&&start.dy>25);
  const drag=async(pct,cancel=false)=>{
    const p=await aim();
    await page.mouse.move(p.x,p.y);
    await page.mouse.down();
    await page.mouse.move(p.x+p.dx*pct,p.y+p.dy*pct,{steps:6});
    await run(.07);
    const during=await view();
    assert(!during.held);
    assert(during.pressed>.22);
    if(cancel)await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await page.mouse.up();
    if(cancel){
      assert(!await page.evaluate(()=>waypoint.city.live));
      await page.keyboard.press('Escape');
      await run(.25);
      assert(await page.evaluate(()=>waypoint.city.live));
    }
    await run(.94);
    const after=await view();
    assert.equal(after.seat,start.seat);
    assert.equal(after.track,start.track);
    assert(!after.leave&&after.pressed<.015);
    return after;
  };
  assert(!(await drag(.38)).held);
  assert(!(await drag(.96,true)).held);
  const ask=await drag(.94);
  assert(ask.held&&ask.lamp==='called');
  // A second pull on the knitted grip cancels, then call again by touch.
  const p=await aim();
  await page.mouse.click(p.x,p.y);await run(.67);
  assert.equal((await view()).held,false);
  await page.touchscreen.tap(p.x,p.y);await run(.41);
  assert.equal((await view()).held,true);
  await page.evaluate(()=>{const d=waypoint.city.duty;waypoint.run(90,()=>d.relief.atDoor(d));waypoint.draw();});
  const waiting=await view();
  assert(waiting.locked && waiting.door>.99&&waiting.held&&!waiting.leave);
  assert.equal(waiting.lamp,'open');
  assert.equal(waiting.seat,start.seat);
  assert.equal(waiting.role,'aisle');
  await run(5.95);
  const left=await view();
  assert(left.locked&&left.held&&left.door>.99);
  await run(10.3);
  const resumed=await view();
  assert(!resumed.held&&!resumed.leave&&resumed.role==='aisle');
  assert.equal(resumed.seat,start.seat);
  assert.equal(resumed.stop,'approach');
  assert.equal(resumed.door,0);
  if(waiting.stop==='curb')assert.equal(resumed.visits,waiting.visits);
  console.log('Pulled and released',start,waiting,resumed);
  await page.keyboard.down('w');await run(.26);await page.keyboard.up('w');await run(.65);
  const pointAt=i=>page.evaluate(i=>{
    const g=waypoint,c=g.city,d=c.duty,b=c.night.saloon.cabinets.buttons;
    const p=b.cords.spans[i], z=Math.min(4.31,p.z-.11);
    d.foot.atRear(.063,z,Math.atan2(.063-p.x,z-p.z),-.05,2.047,73);
    g.run(.03);g.draw();
    const v=new g.THREE.Vector3(p.x,1.992,p.z).applyMatrix4(d.model.body.matrixWorld).project(c.street.camera);
    const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2;
    return {x,y,proper:b.hit(d,c.street.camera,x,y)===p, bay:p.z};
  },i);
  for(let i=0;i<start.bank;i++){
    const a=await pointAt(i);
    assert(a.proper,'Clear of the nearest handpost and television '+i);
    for(const state of [true,false]){
      await page.touchscreen.tap(a.x,a.y);
      await run(.58);
      const v=await view();
      assert.equal(v.held,state,'Touch bay '+i);
      assert(!v.leave);
    }
  }
  // A positive request to alight supersedes the pause. Holding the
  // step for a passenger has no timer once their feet are outside.
  const q=await pointAt(2);
  await page.mouse.click(q.x,q.y);await run(.16);
  await page.keyboard.press('q');await run(.24);
  assert(!(await view()).held);
  await page.evaluate(()=>waypoint.run(99,()=>waypoint.city.duty.foot.walk.active));
  await run(14);
  const out=await view();
  assert(out.role==='street'&&out.locked&&out.door>.99&&out.speed===0);
  console.log('Every handle, withdrawal, request superseded, curb held');
},{hasTouch:true},false,false);
