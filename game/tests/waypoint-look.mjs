import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.72);waypoint.draw()});
  const walk=async(keys,n)=>{
    for(const key of keys)await page.keyboard.down(key);
    const result=await page.evaluate(n=>{
      const g=waypoint,c=g.city,r=c.night.saloon.cabinets.stereo,angles=new g.THREE.Euler();
      const out=[];
      for(let i=0;i<n;i++){
        g.run(1/60);g.draw();
        const a=g.journey.arcade;
        if(a){
          angles.setFromQuaternion(a.camera.quaternion,'YXZ');
          out.push({yaw:angles.y,pitch:angles.x,roll:angles.z,rear:true});
        }else out.push({...r.departure(c.street.camera),rear:false});
      }
      return out;
    },n);
    for(const key of keys)await page.keyboard.up(key);
    return result;
  };
  await walk('w',130);await walk('',23);
  const inbound=await walk('s',97);
  const h=inbound.findIndex(p=>!p.rear);
  assert(h>0,'Expected to rejoin the cabin');
  const tilt=Math.abs(inbound[h].roll-inbound[h-1].roll);
  console.log('roll at return',tilt);
  await walk('',12);await walk('w',26);
  const turning=await walk('wui',22);
  const idx=turning.findIndex(p=>p.rear);
  assert(idx>0&&idx<turning.length-9,'Hold both look axes across the handover');
  const velocity=field=>turning.slice(idx,idx+7).map((pose,i)=>+(60*(pose[field]-turning[idx+i-1][field])).toFixed(3));
  console.log('yaw',velocity('yaw'),'tilt',velocity('pitch'));
  assert(velocity('yaw').every(speed=>Math.abs(speed-2.23)<.066),'Steady yaw while passing the final row');
  assert(velocity('pitch').every(speed=>Math.abs(speed-1.34)<.035),'Steady tilt while passing the final row');
  const returning=await walk('sok',46);
  const r=returning.findIndex(p=>!p.rear);
  assert(r>0&&r<returning.length-5,'Hold both axes when heading back');
  for(let i=r;i<r+5;i++){
    assert(Math.abs((returning[i].yaw-returning[i-1].yaw)*60+2.23)<.066,'Smooth yaw on return');
    assert(Math.abs((returning[i].pitch-returning[i-1].pitch)*60+1.34)<.035,'Smooth tilt on return');
  }
  assert(tilt<.0016,'Suspension roll stepped on return');
},{viewport:{width:840,height:570}},false,false);
