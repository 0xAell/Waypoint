// The old error was only visible with the eye between the two last posts,
// particularly while looking sideways. Measure the rendered image as well
// as the lens. A stable lens alone cannot detect a swapped half of a room.
import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';
import { entranceZ } from '../src/arcade/entrance.ts';

await shift(async page=>{
  const step=seconds=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},seconds);
  await step(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  // Count new programs started *inside* the draw calls, when the driver
  // has to wait on them. Driver-specific wall times don't belong in CI.
  const opening=await page.evaluate(()=>{
    const g=waypoint,r=g.renderer,draw=r.render;
    g.run(.6);
    const count=()=>r.info.programs.length;
    let first,misses=0;
    const before=count();
    const street=g.city.street.district.scene;
    try{
      r.render=function(scene,camera){
        const initial=count();
        if(scene.isScene) first??=initial;
        const result=draw.call(r,scene,camera);
        if(scene===street||scene===g.city.night.saloon.cabinets.stereo.promenade.scene)misses+=count()-initial;
        return result;
      };
      g.draw();
    }finally{r.render=draw;}
    return {parallel:r.extensions.has('KHR_parallel_shader_compile'),before,first,misses,after:count()};
  });
  console.log('Opening program budget',opening);
  if(opening.parallel)assert(opening.misses<=18,JSON.stringify(opening));
  await page.keyboard.down('w');
  await step(1.74);
  await page.keyboard.up('w');
  await step(.2);
  for(const [width,height] of [[1024,640],[474,711]]){
    await page.setViewportSize({width,height});
    await step(.05);
    const probes=await page.evaluate(edge=>{
      const g=waypoint, a=g.journey.arcade;
      if(!a)throw new Error('Walk did not start at last row');
      const sheet=document.createElement('canvas');
      sheet.width=128;sheet.height=96;
      const ctx=sheet.getContext('2d',{willReadFrequently:true});
      const firstPerson=a.camera;
      a.trail.stop();
      a.trail.speed=a.trail.lateral=0;
      a.start=undefined;
      const image=(offset,yaw,pitch,side)=>{
        a.trail.offset=offset-edge;
        a.trail.side=side;
        g.input.lookX=a.pan=yaw;g.input.lookY=-pitch;a.pitch=pitch;
        g.run(.023);g.draw();
        ctx.drawImage(g.renderer.domElement,0,0,128,96);
        if(a.camera!==firstPerson || Math.abs(a.camera.position.y-1.615)>.018 ||
           Math.abs(a.camera.position.z+a.trail.offset)>.001)throw new Error('Eye left the walking line');
        return ctx.getImageData(0,0,128,96).data;
      };
      // One eye looking down the carpet from both sides of the final row
      // must not force every material in the district to recompile.
      const paints=()=>g.renderer.info.programs.length;
      const cam=g.city.street.camera;
      image(-.157,0,0,0);
      image(-.01,Math.PI,0,0);
      image(-.02,0,0,0);
      const before=paints();
      const projection=cam.projectionMatrix.clone();
      image(.001,0,0,0);
      const copies=paints()-before;
      if(copies>5)throw Error(copies+' extra shader variants while facing away from the bus');
      image(.008,Math.PI,0,0);
      if(!cam.projectionMatrix.equals(projection))throw Error('Street lens was left clipped');
      const probes=[];
      for(const deg of [0,45,90,135,180,-135,-90,-45]){
        for(const pitch of Math.abs(deg)===90?[-.67,0,.65]:[0]){
          const yaw=deg*Math.PI/180, side=pitch?-.086:.067;
          const frames=[-.006,-.00001,0,.00001,.006].map(d=>image(d,yaw,pitch,side));
          let peak=0,flips=0,seam=0;
          for(let j=1;j<frames.length;j++){
            const prev=frames[j-1],cur=frames[j];
            let sum=0,jumps=0;
            for(let i=0;i<cur.length;i+=4){
              const change=(Math.abs(cur[i]-prev[i])+Math.abs(cur[i+1]-prev[i+1])+Math.abs(cur[i+2]-prev[i+2]))/3;
              sum+=change; if(change>58)jumps++;
            }
            if(j===3)seam=sum*4/cur.length;
            peak=Math.max(peak,sum*4/cur.length);flips=Math.max(flips,jumps*4/cur.length);
          }
          probes.push({deg,pitch,peak,flips,seam});
        }
      }
      return probes;
    },entranceZ);
    const worst=probes.sort((a,b)=>b.peak-a.peak)[0];
    console.log(width,height,probes.length,'crossings',worst);
    assert(probes.every(p=>p.seam<1.8 && p.peak<9.4 && p.flips<.07),JSON.stringify(probes));
  }
  // Start midway round the bend. Both requests should bring us through
  // the same aisle and off the actual front step, with the record intact.
  const returning=await page.evaluate(edge=>{
    const g=waypoint,a=g.journey.arcade;
    a.trail.offset=4.7-edge;a.trail.side=0;
    g.input.lookX=a.pan=0;g.input.lookY=a.pitch=0;
    g.run(.02);g.draw();
    return g.city.night.frame.number;
  },entranceZ);
  await page.keyboard.press('q');
  await page.evaluate(()=>{const g=waypoint;g.run(130,()=>g.city.duty.foot.walk.active);g.draw()});
  await clearStep(page, 'street');
  const stop=await page.evaluate(()=>{
    const {city:c}=waypoint,d=c.duty;
    return {street:d.foot.walk.active,door:d.model.stepwells.front,parked:d.bus.locked,track:c.night.frame?.number};
  });
  assert(stop.street && stop.door>.99 && stop.parked && stop.track===returning,JSON.stringify(stop));
  console.log('Step off from the curved counter, no cut or new track');
}, {},false,false);
