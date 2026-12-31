import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { pressingFor } from '../src/album/stereo/codes.ts';

await shift(async page => {
  const step=seconds=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},seconds);
  await step(.03);
  await page.locator('.wp-play').click();
  const ready=()=>page.evaluate(()=>waypoint.city.night.conductor.ready);
  await ready();
  await step(2);
  const snapshot=()=>page.evaluate(()=>{
    const g=waypoint, n=g.city.night, rear=n.saloon.cabinets.stereo, m=rear.machine;
    const d=m.deck;
    if(!d)throw Error('No working record deck under the arch');
    const T=g.THREE;
    const tip=d.arm.localToWorld(new T.Vector3(.124,0,-.026));
    const groove=d.vinyl.worldToLocal(tip);
    const centre=m.root.worldToLocal(d.vinyl.getWorldPosition(new T.Vector3()));
    const ray=new T.Raycaster();
    const front=m.root.localToWorld(new T.Vector3(centre.x,centre.y,.3));
    const axis=new T.Vector3(0,0,-1).transformDirection(m.root.matrixWorld);
    ray.set(front,axis);
    const blocks=ray.intersectObject(m.root,true).filter(h=>h.distance<.34&&!h.object.material.transparent);
    ray.ray.origin.copy(m.root.localToWorld(new T.Vector3(.047,1.129,.22)));
    const hub=ray.intersectObject(d.root,true)
      .filter(h=>!h.object.material.transparent && h.distance>.282);
    return {
      depths:hub.map(h=>+(h.distance).toFixed(5)),
      behind:centre.z,raised:d.state.lift,ride:n.frame.number,disc:d.state.number,
      angle:d.label.rotation.z,pickup:groove.z,r:Math.hypot(groove.x,groove.y),height:centre.y,
      mounted:d.state.docked,tex:rear.texture.version,blocked:blocks.map(h=>h.object.name),
      time:n.frame.time,ratio:n.frame.progress,
    };
  });
  const a=await snapshot();
  assert(a.mounted && a.behind<-.03 && a.ride===a.disc && a.blocked.every(n=>n==='Centre catch'),JSON.stringify(a));
  assert(Math.abs(a.pickup)<.0001&&Math.abs(a.r-(.141-.075*a.ratio))<.0001,JSON.stringify(a));
  await step(.21);
  const b=await snapshot();
  assert.equal(a.tex,b.tex,'Spinning vinyl must not re-upload the entire glass artwork');
  assert(Math.abs((b.angle-a.angle)/(b.time-a.time)+Math.PI*1.5)<.0001,JSON.stringify([a,b]));
  await page.keyboard.press('e');
  await page.locator('[data-bank=C]').click();
  await page.locator('[data-slot="4"]').click();
  await ready();
  await step(.16);
  const arm=await snapshot();
  assert(arm.raised===1 && arm.disc===a.disc && arm.pickup>.005,'The pickup lifts before the spindle retracts');
  await step(.49);
  const low=await snapshot();
  assert.equal(new Set(low.depths).size,low.depths.length,'Do not lay multiple opaque full discs on the exact same plane');
  assert(low.height<a.height-.28 && !low.mounted,'Old vinyl drops behind the magazine');
  await step(.54);
  const rising=await snapshot();
  assert(rising.height>low.height+.08 && rising.disc===pressingFor('C4') && rising.raised===1,JSON.stringify(rising));
  await step(1.12);
  const c=await snapshot();
  assert(c.mounted && c.ride===pressingFor('C4') && c.disc===c.ride && c.raised===0,JSON.stringify(c));
  assert(Math.abs(c.height-a.height)<.00001,'The new side seats on the same spindle');
  console.log('Physical pickup and carriage',a.disc,'→',c.disc,'label follows the recording');
}, {}, false, false);
