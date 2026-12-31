import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { arcadeX } from '../src/arcade/entrance.ts';

await shift(async page=>{
  const tick=seconds=>page.evaluate(dt=>{waypoint.run(dt);waypoint.draw()},seconds);
  await tick(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.55);
  await page.keyboard.down('w');
  await page.evaluate(()=>{
    const g=waypoint;g.run(19,()=>g.journey.arcade?.trail.metres>1.67);
  });
  await page.keyboard.up('w');
  await tick(.33);
  const before=await page.evaluate(x=>{
    const g=waypoint,a=g.journey.arcade,T=g.THREE;
    const ray=new T.Raycaster();
    const group=a.bays.slots.find(q=>q.bay===0).root;
    const at=(x,y,z)=>new T.Vector3(x,y,z);
    const floors=[];
    group.traverse(item=>{if(item.isMesh&&!item.material.transparent)floors.push(item)});
    const probe=(point,dir)=>{ray.set(point,dir);return ray.intersectObjects(floors,false)[0]?.distance??100};
    const rail=[],stones=[],sill=[];
    for(const m of [.78,1.82,2.99,4.19,5.17]){
      for(let i=0;i<19;i++)stones.push(probe(at(x+1.4+i*.21,1,-m),at(0,-1,0)));
      for(const y of [.17,.52,.94,1.2,1.67])sill.push(probe(at(x+1.5,y,-m),at(1,0,0)));
      // The stand is inside the railing. Start the ray past its coin box.
      rail.push(.928+probe(at(x+5.928,.94,-m),at(1,0,0)));
    }
    return {at:a.trail.metres,r:rail,solid:stones.filter(v=>v<.971||v>1.01),between:Math.min(...sill)};
  },arcadeX);
  console.log(before);
  assert(before.at>1.52 && before.at<2.24);
  assert(before.between>3.34,'A bar, post or pot is still in the way of the lookout');
  assert.equal(before.solid.length,0,'The floor is missing, uneven or has an obstacle');
  assert(before.r.every(d=>d>.78 && d<1.29),'A proper handrail all around the platform');
  // Square up with the runner before the measured sideways traverse.
  await page.keyboard.press('c');
  await tick(.91);
  await page.keyboard.down('d');
  await tick(4.8);
  await page.keyboard.up('d');
  await tick(.24);
  const wall=await page.evaluate(centre=>{
    const g=waypoint,a=g.journey.arcade,T=g.THREE;
    const samples=[];
    // Read the first opaque colour on the outward face. Covers both the
    // new sight line from the east lookout and the reverse face.
    a.hall.coach.traverse(m=>{if(m.isMesh&&!m.material.transparent&&m.geometry.attributes.color)samples.push(m)});
    const ray=new T.Raycaster(),point=new T.Vector3(),direction=new T.Vector3(),c=new T.Color();
    const out=[];
    for(const s of [1,-1]){
      const shades=new Set(),bodies=new Set();
      let lit=0;
      for(const z of [6.52,7.56,8.62,9.63,10.61,11.58]){
        for(let i=0;i<41;i++){
          ray.set(point.set(centre+s*6,.052+i*.056,z),direction.set(-s,0,0));
          const nearest=ray.intersectObjects(samples,false)[0];
          if(!nearest)continue;
          if(nearest.object.material.isMeshBasicMaterial)lit++;
          const colours=nearest.object.geometry.attributes.color;
          shades.add(c.fromBufferAttribute(colours,nearest.face.a).getHexString());
          bodies.add(z);
        }
      }
      out.push([shades.size,lit,bodies.size]);
    }
    return out;
  },arcadeX);
  console.log('Outer casing',wall);
  assert(wall.every(([colours,lit,total])=>colours>=6&&lit>=16&&total===6),'Exposed service wall behind the clock');
  const pose=()=>page.evaluate(()=>{
    const g=waypoint, a=g.journey.arcade;
    return {m:a.trail.metres,x:a.trail.side,y:a.camera.position.y,eye:a.camera.position.x,now:g.city.night.frame.number};
  });
  const edge=await pose();
  console.log('At rail',edge);
  assert(edge.x>5.56&&edge.x<5.954&&Math.abs(edge.eye-arcadeX-edge.x)<.005,'The first-person eye follows your feet');
  assert(Math.abs(edge.y-1.615)<.05);
  await page.keyboard.press('b');
  await tick(31);
  assert(await page.evaluate(()=>waypoint.city.duty.relief.position==='wheel'));
  console.log('Walk from Play onto the outside terrace and return all the way to the wheel.');
}, {viewport:{width:1088,height:788}},false,false);
