// A prop can be 'clickable' through a solid post. Test the actual light
// path toward both front corners and the platter through the last row.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  const run=t=>page.evaluate(dt=>{waypoint.run(dt);waypoint.draw()},t);
  await run(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await run(.16);
  for(const [width,height] of [[1420,803],[390,844],[720,952],[1080,420]]){
    await page.setViewportSize({width,height});
    await run(.026);
    for(const t of [0,.5,1]){
      const shot=await page.evaluate(t=>{
        const g=waypoint, T=g.THREE, city=g.city;
        const aisle=city.night.saloon.cabinets.stereo;
        aisle.distance=t;
        g.draw();
        const ray=new T.Raycaster(), solid=[];
        const cam=aisle.eye, machine=aisle.machine.root;
        aisle.hall.coach.traverseVisible(o=>{
          if(o.isMesh&&!o.material?.transparent)solid.push(o);
        });
        const points=[[-.438,.095],[-.438,.987],[-.33,.63],[0,1.45],[.438,.13],[.438,.988]];
        const blocked=[];
        const locations=points.map(([x,y])=>{
          const p=machine.localToWorld(new T.Vector3(x,y,.014));
          const v=p.clone().sub(cam.position);
          ray.set(cam.position,v.clone().normalize());
          ray.far=v.length()-.025;
          if(ray.intersectObjects(solid,false).length)blocked.push([x,y]);
          p.project(cam);
          return [.5+.5*p.x,.5-.5*p.y];
        });
        const [x,y]=locations[2], [right]=locations[5];
        const hit=aisle.hit(city.street.camera,innerWidth*(x+right)*.5,innerHeight*y,[]);
        return {blocked,locations,hit};
      },t);
      assert.deepEqual(shot.blocked,[],`${width}px at ${t} · brass case hidden by coachwork`);
      for(const [x,y] of shot.locations)
        assert(x>.02&&x<.98&&y>.02&&y<.98,`${width}px at ${t} · out of frame ${x} ${y}`);
      assert.equal(shot.hit,'radio',`${width}px at ${t} · title rack remains selectable`);
    }
  }
  await page.setViewportSize({width:1300,height:840});
  await page.keyboard.down('w');
  await run(2.61);
  await page.keyboard.up('w');
  await run(.26);
  const reach=await page.evaluate(()=>{
    const g=waypoint, T=g.THREE, a=g.journey.arcade;
    const rack=g.city.night.saloon.cabinets.stereo.machine;
    const point=rack.root.localToWorld(new T.Vector3(0,.73,-.27));
    const initial=new T.Euler().setFromQuaternion(a.camera.quaternion,'YXZ').y;
    a.camera.lookAt(point);
    a.camera.updateMatrixWorld(true);
    const p=point.project(a.camera);
    const touch=a.hall.hit(a.camera,p.x,p.y);
    let played=false;
    a.player.tune=()=>{played=true};
    a.pan+=new T.Euler().setFromQuaternion(a.camera.quaternion,'YXZ').y-initial;
    a.useCabinet();
    return {touch,played};
  });
  assert.deepEqual(reach,{touch:false,played:false},'The service cover has no selection buttons');
},{},false,false);
console.log('The opening reveals the whole selection cabinet across twelve last-row sightlines.');
