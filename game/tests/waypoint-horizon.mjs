import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// An eye on the outer rail and one in the middle of the runner share
// the very same stars. Only near objects should move with the viewpoint.
await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.47);waypoint.draw()});
  await page.keyboard.press('y');
  const result=await page.evaluate(()=>{
    const g=waypoint, T=g.THREE, r=g.renderer;
    g.run(2.52);g.draw();
    const a=g.journey.arcade, sky=a.sky, dome=sky.dome.clone();
    const s=new T.Scene(), c=new T.PerspectiveCamera(23,1,.045,280);
    dome.position.set(0,0,0); s.add(dome);
    const out=document.createElement('canvas'), size=out.width=out.height=512;
    const ctx=out.getContext('2d',{willReadFrequently:true});
    const aim=new T.Vector3(.738,.318,-1).normalize();
    const capture=(x,y,z)=>{
      c.position.set(x,y,z); c.lookAt(aim.clone().add(c.position));
      r.clear();r.render(s,c);
      ctx.drawImage(r.domElement,0,0,size,size);
      const d=ctx.getImageData(0,0,size,size).data;
      const pixels=new Float32Array(size*size);
      for(let i=0,j=0;i<d.length;i+=4,j++)pixels[j]=.213*d[i]+.715*d[i+1]+.072*d[i+2];
      return pixels;
    };
    const first=capture(-1.36,1.61,0);
    const last=capture(1.36,1.32,-.74);
    const face=[], annulus=[];
    let error=0,outliers=0;
    for(let j=0;j<first.length;j++){
      const d=Math.abs(first[j]-last[j]);
      error+=d; if(d>2)outliers++;
      const radius=Math.hypot((j%512)-255.5,Math.floor(j/512)-255.5);
      if(radius<81)face.push(last[j]);
      if(radius>135&&radius<185)annulus.push(last[j]);
    }
    const pct=(xs,p)=>xs.sort((a,b)=>a-b)[Math.floor(p*xs.length)];
    sky.move(2.8,0,0,true);
    const frozen=sky.time;
    sky.move(9,0,0,true);
    const still=sky.time===frozen;
    g.draw();
    return {error:error/first.length,outliers,low:pct(face,.08),
      high:pct(face,.93),glow:pct(annulus,.5),still};
  });
  console.log(result);
  assert(result.still,'Reduced motion holds the sky still');
  assert(result.error<.06 && result.outliers<180,'Walking displaced the moon or the stars');
  assert(result.low>result.glow+23,'The moon blends into its halo');
  assert(result.high-result.low>11,'The lunar surface is blown out');
}, {viewport:{width:576,height:576}}, false, false);
