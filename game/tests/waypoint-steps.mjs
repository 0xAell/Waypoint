// The open stepwell is a real part of the walk. Exercise it in a narrow
// viewport as the city camera and aisle camera have different wide lenses.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const step = t => page.evaluate(t=>{waypoint.run(t); waypoint.draw()},t);
  const read = () => page.evaluate(()=>{
    const d=waypoint.city.duty, f=d.foot, w=f.walk;
    return { street:w.active, locked:d.bus.locked, at:d.relief.atDoor(d), metre:d.s,
      world:d.voyage.landscape.name, scenic:d.voyage.landscape.substituted,
      weather:d.voyage.performance.worlds.world?.site.u.seconds.value,
      page:d.voyage.performance.worlds.world?.seconds,
      track:waypoint.city.night.frame?.id, path:f.path, yaw:f.yaw, x:f.x,z:f.z, distance:w.distance };
  });
  const motion = async (seconds,label) => {
    const sweep=await page.evaluate(t=>{
      const g=waypoint,cam=g.city.street.camera;
      const eye=cam.position.clone(),angle=cam.quaternion.clone();
      let lift=0,swing=0,lens=cam.fov,zoom=0;
      for(let i=0;i<Math.round(t*30);i++){
        g.run(1/30);g.draw();
        lift=Math.max(lift,cam.position.distanceTo(eye));
        swing=Math.max(swing,cam.quaternion.angleTo(angle));
        zoom=Math.max(zoom,Math.abs(cam.fov-lens));
        lens=cam.fov;eye.copy(cam.position);angle.copy(cam.quaternion);
      }
      return {lift,swing,zoom};
    },seconds);
    console.log(label,sweep);
    return sweep;
  };
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(10);
  await page.keyboard.press('q');
  await page.evaluate(()=>{
    const g=waypoint,d=g.city.duty;
    g.run(120,()=>d.foot.walk.active);
    g.draw();
  });
  const out=await motion(1.6,'Down the steps');
  const before=await read();
  assert(before.locked && before.at && before.street && before.scenic,JSON.stringify(before));
  // Let the actual recording change under the feet of a rider in the street.
  await page.evaluate(()=>{
    const c=waypoint.city.night.conductor;
    c.select(c.current===4?5:4);
    return c.ready;
  });
  await step(8);
  const alongside=await read();
  await step(3);
  const after=await read();
  assert(after.scenic&&after.street&&after.locked);
  assert.notEqual(after.track,before.track);
  assert.equal(after.world,before.world);
  assert.equal(after.metre,before.metre);
  assert(Math.abs(after.weather-alongside.weather-3)<.036,'Snow and steam keep moving while the next record plays');
  assert.equal(after.page,alongside.page,'The old scenery stays on its own final cue');
  await page.evaluate(()=>{waypoint.input.lookX=Math.PI});
  await step(.14);
  await page.keyboard.down('w');
  const back=await motion(1.55,'Up the steps');
  await page.keyboard.up('w');
  const aboard=await read();
  assert(!aboard.street && !aboard.path,'Walking directly at an open step should board '+JSON.stringify(aboard));
  for(const {lift,swing,zoom} of [out,back]){
    assert(lift<.188,'No discontinuity in position');
    assert(swing<.205,'No instant swivel');
    assert(zoom<.9,'No lens cut');
  }
  console.log('First person crossing, valid step, street held during side change');
}, {viewport:{width:705,height:884}}, false, false);
