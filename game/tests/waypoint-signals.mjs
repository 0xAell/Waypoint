// With the floating arrows stowed, either turn can be requested directly
// at the dash on a phone. Steering and signalling share a moving chassis.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  const step=t=>page.evaluate(t=>{
    const g=waypoint;g.run(t);g.draw();
    const {duty:d,street:s}=g.city;
    const cluster=d.model.station.getObjectByName('Instrument cluster');
    const lights=[-.184,.184].map(x=>{
      const p=cluster.localToWorld(new g.THREE.Vector3(x,.119,.023)).project(s.camera);
      return [(p.x+1)*innerWidth*.5,(1-p.y)*innerHeight*.5];
    });
    return {turn:d.turn,grip:g.city.palm.wheel,stroke:d.model.gesture.active?.key,lights,
      lit:s.flashers.lit,role:d.relief.position,horn:d.model.controls.horn.phase};
  },t);
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.6);
  await page.keyboard.press('b');
  await step(9.62);
  for(const [width,height] of [[390,844],[568,320],[1392,815]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(120);
    let v=await step(.27);
    assert.equal(v.role,'wheel');
    for(const i of [0,1,1]){
      const [x,y]=v.lights[i];
      assert(x>0&&y>0&&x<width&&y<height);
      const expected=v.turn===i*2-1?0:i*2-1;
      await page.touchscreen.tap(x,y);
      v=await step(.17);
      console.log(width,i,v);
      assert.equal(v.turn,expected);
      assert.equal(v.stroke,'indicator');
      assert(!v.horn && v.grip===undefined);
      v=await step(.77);
    }
    const [x,y]=v.lights[0];
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+59,y+29,{steps:4});
    await page.mouse.move(x,y);await page.mouse.up();
    assert.equal((await step(.11)).turn,0,'A sweep across the panel never signals');
  }
},{viewport:{width:390,height:844},isMobile:true,hasTouch:true},false,false);
