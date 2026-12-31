import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { entranceZ } from '../src/arcade/entrance.ts';

// Check the image a rider gets looking down. Matching two texture maps
// isn't sufficient when the cloth is lit by two different rooms.
await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.65); waypoint.draw();});
  await page.keyboard.down('w');
  await page.evaluate(()=>{waypoint.run(1.66);waypoint.draw();});
  await page.keyboard.up('w');
  const reports=await page.evaluate(edge=>{
    const g=waypoint, a=g.journey.arcade,t=a.trail;
    const eye=new g.THREE.Vector3();
    a.start=undefined;
    t.stop();
    t.lateral=t.speed=t.side=0;
    t.offset=-edge;
    const out=document.createElement('canvas'), frame=g.renderer.domElement;
    out.width=frame.width;out.height=frame.height;
    const ctx=out.getContext('2d',{willReadFrequently:true});
    // Check the hardware from below as a hand would feel it. The warm
    // pole has to meet the socket under the last pair of number plates.
    a.hall.coach.updateWorldMatrix(true,true);
    const fittings=[];
    a.hall.coach.traverse(m=>{if(m.isMesh)fittings.push(m);});
    for (const sign of [-1,1]) {
      for (const depth of [.01,.06,.11,.21]) {
        const ray=new g.THREE.Raycaster(new g.THREE.Vector3(.574*sign,1.9,edge-depth),new g.THREE.Vector3(0,1,0));
        const grip=ray.intersectObjects(fittings,false)[0];
        if(!grip||Math.abs(grip.point.y-2.056)>.021)
          throw Error('Mismatched overhead rail at '+depth+'m, socket bottom '+grip?.point.y);
      }
    }
    const probes=[];
    for (const yaw of [0,Math.PI,.61,-.61]) {
      g.input.lookX=a.pan=yaw;
      a.pitch=-1.19;g.input.lookY=1.19;
      g.run(.12);g.draw();
      ctx.drawImage(frame,0,0);
      const rgba=ctx.getImageData(0,0,out.width,out.height).data;
      const band=(z0,z1)=>{
        let count=0,r=0,l=0;
        for(let cm=z0;cm<z1;cm+=.26) {
          for(let x=-.174;x<.174;x+=.003){
            eye.set(x,.004,edge-.01*cm).project(a.camera);
            if(Math.abs(eye.y)>=1||Math.abs(eye.x)>=1||eye.z>1)continue;
            const pos=(Math.floor((1-eye.y)*out.height*.5)*out.width+Math.floor((eye.x+1)*out.width*.5))*4;
            l+=rgba[pos]*.213+rgba[pos+1]*.715+rgba[pos+2]*.072;
            r+=rgba[pos]; count++;
          }
        }
        if(count<155)throw Error('Loom sample outside the frame');
        return {r:r/count,l:l/count};
      };
      const aisle=band(-20,-4),cross=band(-4,4),bend=band(4,20);
      probes.push({aisle,cross,bend});
    }
    return probes;
  },entranceZ);
  for(const probe of reports){
    const light=Object.values(probe).map(s=>s.l);
    console.log(light.map(l=>l.toFixed(1)));
    assert(Math.min(...light)>20,'Unlit tread');
    assert(Math.max(...light)/Math.min(...light)<1.32,'A bright stripe cuts the weave in half');
    assert(Object.values(probe).every(s=>s.r>s.l*1.35),'Rug missing from the middle of the join');
  }
}, {viewport:{width:1184,height:736}}, false, false);
