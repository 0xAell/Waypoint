import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// At either railing and on either side of an origin change, noon is
// straight up. Three fifteen points right, with the hour a little low.
await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.47);waypoint.draw()});
  await page.keyboard.press('y');
  const result=await page.evaluate(()=>{
    const g=waypoint,T=g.THREE;
    g.run(2.55);g.draw();
    const a=g.journey.arcade, sky=a.sky;
    const hour=a.scene.getObjectByName('City · hours');
    const minute=a.scene.getObjectByName('City · minutes');
    if(!hour||!minute)return null;
    const cache=new T.Matrix4();
    const axis=sky.dust.position.x-.62*Math.cos(sky.time*.3);
    const angle=(mesh,i)=>{
      mesh.getMatrixAt(i,cache);
      const centre=new T.Vector3().setFromMatrixPosition(cache);
      const front=-Math.sign(centre.x-axis);
      const len=new T.Vector3(0,1,0).transformDirection(cache);
      return [Math.atan2(-front*len.z,len.y),centre];
    };
    const bearings=(seconds,metres,z)=>{
      a.hall.setTime(seconds);
      sky.move(0,metres,z,true);
      const bearings=[];
      for(let i=0;i<hour.count;i++){
        const [h,centre]=angle(hour,i),[m,other]=angle(minute,i);
        bearings.push([h,m,centre.x,centre.z,centre.distanceTo(other)]);
      }
      return bearings;
    };
    return {t:g.city.duty.clock,initial:angle(minute,0)[0],
      noon:bearings(0,0,0),later:bearings(11700,0,0),walk:bearings(11700,2,10)};
  });
  assert(result,'Every tower in the telescope shares the coach clock');
  let drift=0;
  assert(result.noon.length>=6);
  assert(Math.abs(Math.sin(result.t*Math.PI/1800)-Math.sin(result.initial))<.001,'The driver clock advances the city');
  for(let i=0;i<result.noon.length;i++){
    const [h,m,x,z]=result.noon[i], [p,q,u,v,w]=result.later[i];
    assert(Math.abs(h)<1e-6&&Math.abs(m)<1e-6);
    assert(Math.abs(p-3.25*Math.PI/6)<1e-5&&Math.abs(q-Math.PI*.5)<1e-5);
    assert(x===u&&z===v&&w<.12,'Hands stay on one spindle');
    const delta=result.walk[i][3]-z;
    drift=Math.max(drift,Math.min(...[12,132,-108].map(t=>Math.abs(delta-t))));
  }
  assert(drift<.0001,'A recycled street left its hands behind');
  console.log('Synchronized clocks',result.noon.length,'drift',drift);
}, {viewport:{width:770,height:523}}, false, false);
