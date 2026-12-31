import assert from 'node:assert/strict';

// Approach the cabinet on foot. Exercise the same lens and same input
// capture as a passenger. Points are measured in cabinet space in metres.
export async function stand(page, height=.642) {
  const step=dt=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},dt);
  const look=async height=>{
    await page.evaluate(height=>{
      const g=waypoint,a=g.journey.arcade, m=g.city.night.saloon.cabinets.stereo.machine;
      const near=m.root.localToWorld(new g.THREE.Vector3(0,height,.04)).sub(a.camera.position);
      g.input.lookX+=Math.atan2(-near.x,-near.z)-new g.THREE.Euler().setFromQuaternion(a.camera.quaternion,'YXZ').y;
      g.input.lookY=-Math.atan2(near.y,Math.hypot(near.x,near.z));
    },height);
    await step(.87);
  };
  const point=async(x,y,z)=> {
    const p=await page.evaluate(({x,y,z})=>{
      const g=waypoint,a=g.journey.arcade,m=g.city.night.saloon.cabinets.stereo.machine;
      const p=m.root.localToWorld(new g.THREE.Vector3(x,y,z)).project(a.camera);
      return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1};
    },{x,y,z});
    assert(p.visible,JSON.stringify(p));
    return {x:p.x,y:p.y};
  };
  const touchSession=await page.context().newCDPSession(page);
  const touch=async(type,...touchPoints)=>{
    await touchSession.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.57);
  await page.keyboard.down('w');
  await step(1.55);
  await page.keyboard.up('w');
  await step(.64);
  await look(height);
  return {point,step,look,touch};
}
