import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Hold the eye in one place and change only which side of the last
// visible bay has been rebuilt. Repeat beneath the platforms, where the
// train viaduct and city blocks wrap independently of the winding carpet.
await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.48);waypoint.draw()});
  await page.keyboard.press('y');
  const result=await page.evaluate(async()=>{
    const g=waypoint,T=g.THREE,r=g.renderer;
    const {gallery,origin}=await import('/src/arcade/course.ts');
    const {arcadeX}=await import('/src/arcade/entrance.ts');
    g.run(2.69);g.draw();
    const a=g.journey.arcade,h=a.hall,sky=a.sky,eye=a.camera.clone();
    // Detect a disconnected shaft, including under the lowest roofs.
    const ray=new T.Raycaster();
    let missing=0;
    for(const root of sky.roots){
      root.updateWorldMatrix(true,true);
      const houses=root.children.filter(x=>x.isMesh);
      for(const s of [-1,1])for(const z of [-6,6])for(let i=-60;i<=11;i++){
        ray.set(new T.Vector3(root.position.x+s*11.1,i*.09,z+root.position.z+.014),new T.Vector3(s,0,0));
        if((ray.intersectObjects(houses,false)[0]?.distance??99)>7.8)missing++;
      }
    }
    const out=document.createElement('canvas'),w=out.width=768,y=out.height=432;
    const context=out.getContext('2d',{willReadFrequently:true});
    eye.aspect=w/y;eye.fov=52;eye.updateProjectionMatrix();
    const draw=(m,bay,angle,x,change=0)=>{
      const here=gallery(m).z+origin(bay);
      h.locate(bay);
      a.bays.arrange(a.route,bay);
      sky.move(0,m+change,here-change,true);
      eye.position.set(x,1.72,here);
      eye.rotation.set(-.016,angle,0,'YXZ');
      eye.updateMatrixWorld(true);
      r.setRenderTarget(null);r.clear();r.render(a.scene,eye);
      context.drawImage(r.domElement,0,0,w,y);
      return context.getImageData(0,0,w,y).data;
    };
    let peak=0,flip=0,pairs=0;
    const compare=(one,two)=>{
      let total=0,count=0;
      for(let j=0;j<one.length;j+=4){
        const delta=Math.max(Math.abs(one[j]-two[j]),Math.abs(one[j+1]-two[j+1]),Math.abs(one[j+2]-two[j+2]));
        total+=delta;
        if(delta>=12)count++;
      }
      peak=Math.max(peak,total/(w*y));
      flip=Math.max(flip,count/(w*y));
      pairs++;
    };
    for(let i=0;i<10;i++)for(const d of [0,Math.PI]){
      const m=i*12+6,side=i%2?1:-1,x=arcadeX+gallery(m).x+side*3.32;
      const angle=d+side*.282*(d?1:-1);
      compare(draw(m,i,angle,x),draw(m,i+1,angle,x));
    }
    for(let run=12;run<=108;run+=24){
      let min=0,max=140;
      for(let j=0;j<42;j++){
        if(-gallery((min+max)*.5).z<run)min=(min+max)*.5;
        else max=(min+max)*.5;
      }
      const m=min,bay=Math.round(m/12),x=arcadeX+gallery(m).x+3.14;
      for(const angle of [-.319,Math.PI+.319]){
        compare(draw(m,bay,angle,x,-1e-7),draw(m,bay,angle,x,1e-7));
      }
    }
    return {missing,peak,flip,pairs};
  });
  console.log(result);
  assert.equal(result.missing,0,'Light tower rising off its foundation');
  assert(result.peak<.09&&result.flip<.0016,'The far end of the walk appeared in the frame');
}, {viewport:{width:840,height:474}}, false, false);
