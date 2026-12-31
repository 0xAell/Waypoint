// Walk across the last row in both directions, without releasing the
// pointer, or turning with a shortcut. Sample in the frame of the bus.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  const frames = n => page.evaluate(n=>{
    const g=waypoint, c=g.city, a=c.night.saloon.cabinets.stereo, t=g.THREE;
    const snapshots=[];
    for(let i=0;i<n;i++) {
      g.run(1/60);
      g.draw();
      const rear=g.journey.arcade;
      const pos=rear?.camera.position;
      const e=new t.Euler();
      if(rear)e.setFromQuaternion(rear.camera.quaternion,'YXZ');
      const p=rear ? {x:pos.x,y:pos.y,z:pos.z-rear.shift,yaw:e.y,pitch:e.x,roll:e.z,fov:rear.camera.fov}
        : a.departure(c.street.camera);
      snapshots.push({...p,rear:!!rear,role:c.duty.relief.position});
    }
    return snapshots;
  },n);
  await frames(38);
  await page.keyboard.down('w');
  await frames(109);
  await page.keyboard.up('w');
  await frames(23);
  await page.mouse.move(340,280);
  await page.mouse.down();
  await page.mouse.move(356,294,{steps:4});
  await frames(24);
  const across=async(key,into)=>{
    await page.keyboard.down(key);
    const trace=await frames(92);
    await page.keyboard.up(key);
    const threshold=trace.findIndex(s=>s.rear===into);
    assert(threshold>12 && threshold<trace.length-10,'Held movement must cross the last row');
    const steps=trace.slice(threshold-5,threshold+8).map((v,i)=>{
      const a=trace[threshold-6+i];
      assert(Math.abs(v.fov-a.fov)<.28,'Lens jump');
      return {speed:(v.z-a.z)*60*(into?-1:1),rise:v.y-a.y,slip:v.x-a.x};
    });
    const lo=Math.min(...steps.map(v=>v.speed));
    const hi=Math.max(...steps.map(v=>v.speed));
    console.log(into?'outbound':'inbound',lo.toFixed(3),hi.toFixed(3),'m/s',steps.map(v=>+v.speed.toFixed(3)));
    assert(lo>1.44 && hi<1.75,'Keep the walking speed across the last row');
    assert(steps.every(v=>Math.abs(v.rise)<.004 && Math.abs(v.slip)<.006),'An eye jump mid-step');
    return trace.at(-1);
  };
  const aboard=await across('s',false);
  await page.mouse.move(356,344,{steps:5});
  const lower=(await frames(26)).at(-1);
  assert(lower.pitch<aboard.pitch-.14,'A held look must follow the pointer back onto the bus');
  const out=await across('w',true);
  await page.mouse.move(356,248,{steps:6});
  const upper=(await frames(26)).at(-1);
  assert(upper.pitch>out.pitch+.26,'A held look must follow the pointer onto the landing');
  await page.mouse.up();
  assert.equal(upper.role,aboard.role);
  // Cross at speed and hard against both edges, including backing up.
  // Using the ordinary walk alone masks a hard endpoint on the spring.
  const crossAt = async (keys,want,rear) => {
    for(const key of keys)await page.keyboard.down(key);
    const tr=await frames(Math.ceil(75/want)+44);
    for(const key of keys)await page.keyboard.up(key);
    const j=tr.findIndex(e=>e.rear===rear);
    assert(j>=6&&j<tr.length-5,'No handover for '+keys.join('+')+' at frame '+j);
    const steps=tr.slice(j-4,j+6).map((p,i)=>{
      const a=tr[j-5+i];
      return {v:(p.z-a.z)*60*(rear?-1:1), x:Math.abs(p.x-a.x)*60};
    });
    console.log(keys.join('+'),steps.map(s=>+s.v.toFixed(2)),Math.max(...steps.map(s=>s.x)));
    assert(steps.every(s=>s.v>want*.87&&s.v<want*1.13),'Velocity step at '+keys.join('+'));
    assert(steps.every(s=>s.x<1.25),'Sideways kick at '+keys.join('+'));
    await frames(19);
  };
  await crossAt(['s'],1.61,false);
  await crossAt(['Shift','w'],2.52,true);
  await crossAt(['Shift','s'],2.52,false);
  await crossAt(['w','a'],1.14,true);
  await crossAt(['s','d'],1.14,false);
  await crossAt(['w','d'],1.14,true);
  await page.keyboard.down('w');
  const bend=await frames(227);
  await page.keyboard.up('w');
  const lenses=bend.map(s=>s.fov);
  assert(bend.at(-1).rear&&bend.at(-1).z<7.8,'Walked through the full elbow');
  assert(Math.max(...lenses)-Math.min(...lenses)<.15,'Standing riders keep a single lens as the room opens');
  const arc=bend.map(s=>s.yaw);
  const rates=arc.slice(1).map((yaw,i)=>yaw-arc[i]);
  const kick=Math.max(...rates.slice(1).map((v,i)=>Math.abs(v-rates[i])))*180/Math.PI;
  console.log('angular change per frame',kick.toFixed(3),'degrees');
  assert(Math.max(...arc)-Math.min(...arc)>.34,'Keep a distinct turn before the first print');
  assert(kick<.21,'The gaze should ease into and out of the bend');
}, {viewport:{width:714,height:1032}}, false, false);
