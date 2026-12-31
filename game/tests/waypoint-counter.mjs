// Open one drawer on each side of the curved counter using the screen-space
// position of the brass pull. Check the whole assembly, including its slip.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { arcadeX, entranceZ, depth, tangent } from '../src/arcade/entrance.ts';
import { aisleX } from '../src/inside/layout.ts';

await shift(async page=>{
  const tick=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  await tick(.01);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.45);
  await page.keyboard.down('w');
  await page.evaluate(edge=>{
    const g=waypoint;
    g.run(7,()=>g.journey.arcade?.trail.metres+edge>3.42);
    g.draw();
  },entranceZ);
  await page.keyboard.up('w');
  await tick(.54);
  const state=()=>page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade,r=a.hall.drawers;
    return {
      track:g.city.night.frame.number,selector:!!document.querySelector('.bus-stereo[open]'),
      metres:a.trail.metres,fronts:r?.units.map(u=>u.travel),
      marks:r?.units.map(u=>r.batches.map((batch,i)=>batch.attribute.getX(u.begin[i]))),
    };
  });
  const start=await state();
  assert.equal(start.fronts?.length,30,'Thirty individual pulls in the two desks');
  const pose=async(side,row)=>{
    const z=14.167-3*.806;
    const point={x:arcadeX+aisleX(z)+.778*side,y:.257+row*.227,z:z-depth};
    const theta=tangent(-(await state()).metres);
    return page.evaluate(({point,theta})=>{
      const g=waypoint,c=g.journey.arcade.camera,p=new g.THREE.Vector3().copy(point);
      const v=p.clone().sub(c.position);
      g.input.lookX=Math.atan2(-v.x,-v.z)-theta;
      g.input.lookY=-Math.atan2(v.y,Math.hypot(v.x,v.z));
      g.run(.64);g.draw();
      p.project(c);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    },{point,theta});
  };
  for(const [side,row] of [[1,2],[1,0],[-1,1],[-1,2]]){
    const target=await pose(side,row);
    await page.mouse.click(...target);
    await tick(.085);
    const moving=await state();
    await tick(.52);
    const open=await state();
    const slot=open.fronts.findIndex(x=>x>.10);
    assert(slot>=0,'A tap on the pull should draw the tray '+JSON.stringify({side,row,target,open:open.fronts}));
    assert(moving.fronts[slot]>0 && moving.fronts[slot]<open.fronts[slot],'The runner must accelerate');
    for(let i=0;i<3;i++)assert(Math.abs(start.marks[slot][i]-open.marks[slot][i]-side*open.fronts[slot])<.00001,'Timber, paper and brass travel together');
    assert.equal(open.track,start.track);
    assert(!open.selector && Math.abs(open.metres-start.metres)<.0001,'Pulling a drawer must not start walking or open the player');
    await page.keyboard.press('e');
    await tick(.75);
    assert.deepEqual((await state()).fronts,start.fronts,'Second use pushed the drawer home');
  }
  await page.mouse.click(...await pose(-1,2));
  await tick(.6);
  assert((await state()).fronts.some(x=>x>.10));
  await page.evaluate(()=>{waypoint.input.lookX=0;waypoint.input.lookY=.086});
  await tick(.7);
  await page.keyboard.down('w');
  await tick(2.4);
  await page.keyboard.up('w');
  const end=await state();
  assert.deepEqual(end.fronts,start.fronts,'Drawers ease closed as the player walks away');
  assert.deepEqual(end.marks,start.marks,'No cumulative drift after closing');
  console.log('Both counters · 30 drawers · four hand pulls · E · travel limits · automatic closure');
},{viewport:{width:1100,height:710}},false,false);
