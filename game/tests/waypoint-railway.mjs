import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { gallery, origin, swingWidth, span } from '../src/arcade/course.ts';
import { arcadeX } from '../src/arcade/entrance.ts';

await shift(async page=>{
  await page.evaluate(()=>waypoint.draw());
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.47);waypoint.draw()});
  await page.keyboard.press('y');
  const places=Array.from({length:48},(_,i)=>{
    const bay=i*4,m=bay*span+1.3;
    return [m,gallery(m).z,origin(bay)];
  });
  const result=await page.evaluate(({places,axis})=>{
    const g=waypoint,T=g.THREE;
    g.run(2.5);g.draw();
    const a=g.journey.arcade, sky=a.sky;
    const rail=a.hall.scene.getObjectByName('Night mail');
    if(!rail)return null;
    const b=new T.Box3();
    const engine=rail.getObjectByName('Rolling stock');
    const wheels=rail.getObjectByProperty('isInstancedMesh',true);
    if(!engine||!wheels)return null;
    const wheel=()=>{let v=new T.Matrix4();wheels.getMatrixAt(0,v);return v};
    const platform=a.hall.scene.getObjectsByProperty('name','Up line');
    const pose=()=>{rail.updateWorldMatrix(true,true);return engine.getWorldPosition(new T.Vector3())};
    sky.move(0,0,0,false);
    const first=pose(),spin=wheel();
    sky.move(2,0,0,true);
    const still=pose().distanceTo(first)+Number(!wheel().equals(spin));
    const test=new T.Raycaster();
    let nearest=1000,high=-1000,low=1000,error=0,speed=0,turn=false,visits=0,gaps=0;
    for(let j=0;j<880;j++){
      const before=pose();
      sky.move(.117,0,0,false);
      const at=pose();
      if(Math.abs(at.z)<6){
        if(before.z<0&&at.z>=0)visits++;
        b.setFromObject(engine,true);
        nearest=Math.min(nearest,b.min.x-axis);
        high=Math.max(high,b.max.y);
        low=Math.min(low,b.min.y);
        speed=Math.max(speed,at.distanceTo(before)/.117);
        if(!wheel().equals(spin))turn=true;
      }
    }
    for(const [m,z,off] of places){
      sky.move(0,m,z,true);
      const fixed=pose();
      sky.move(0,m,z+off,true);
      const newZ=pose().z;
      error=Math.max(error,Math.abs(newZ-fixed.z-off));
      for(const p of platform)p.updateWorldMatrix(true,true);
      for(let j=-200;j<=200;j+=5){
        const check=new T.Vector3(first.x,1,z+off+j*.1+.011);
        test.set(check,new T.Vector3(0,-1,0));
        const surface=test.intersectObjects(platform,true)[0];
        if(!surface||Math.abs(surface.point.y-low)>.39)gaps++;
      }
    }
    return {visits, speed,turn,nearest,high,low,error,still,gaps,count:platform.length};
  },{places,axis:arcadeX+swingWidth*.5});
  console.log(result);
  assert(result,'An express is visible from the east rail');
  assert(result.visits>=2 && result.visits<=3,'The line runs every 35–50 seconds');
  assert(result.speed>3&&result.speed<8&&result.turn,'The wheels have to turn with the train');
  assert(result.nearest>6.5 && result.high<1.18 && result.high>-.95,'Leave the terrace and the whales clear');
  assert(result.error<.00001&&result.still===0,'The train and its gear must respect local origin and motion preference');
  assert(result.gaps===0&&result.count<=7,'Continuous track from both ends of every bay');
}, {viewport:{width:840,height:600}}, false, false);
