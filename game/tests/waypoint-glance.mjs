// Passenger view choices live on the real set, the glass and the visitor.
// Exercise browser clicks, including the synthetic click after a finger lifts.
import assert from 'node:assert/strict';
import {shift} from './through-harness.mjs';

await shift(async page=>{
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const view=()=>page.evaluate(()=>{
    const g=waypoint,c=g.city,{saloon:w,frame:f}=c.night;
    const v=w.current,d=c.duty,s=v?.screen,seat=v?.seat,body=d.model.body;
    const point=(p)=>{
      const q=p.project(c.street.camera);
      return q.z>0&&q.z<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1 ? [
        (1+q.x)*innerWidth/2, (1-q.y)*innerHeight/2
      ] : undefined;
    };
    const project=(x,y,z)=>point(body.localToWorld(new g.THREE.Vector3(x,y,z)));
    const person=w.neighbor;
    const actor=(mesh,h)=>point(mesh.getWorldPosition(new g.THREE.Vector3()).add(new g.THREE.Vector3(0,h,0)));
    const camera=body.worldToLocal(c.street.camera.position.clone());
    return {
      tv:s&&project(s.x,s.y,s.z),
      pane:seat&&project(Math.sign(seat.x)*1.225,camera.y+.015,camera.z-.06),
      face:person&&actor(person.face,.064),item:person&&actor(person.item,.01),
      seat:d.model.seats.indexOf(seat),inPlace:v?.inPlace,
      camera:camera.toArray(),aim:w.looking,number:f?.number,time:f?.time,
    };
  });
  const aim=async(yaw,pitch)=>{
    await page.evaluate(([yaw,pitch])=>{
      const g=waypoint,d=g.city.duty.foot;
      g.input.lookX=yaw-d.yaw;g.input.lookY=d.pitch-pitch;
    },[yaw,pitch]);await step(.6);
  };
  const tap=async(what,mode,mouse=false)=>{
    const a=await view();
    assert(a[what],'Visible '+what+' from '+JSON.stringify(a));
    if(mouse)await page.mouse.click(...a[what]);
    else await page.touchscreen.tap(...a[what]);
    await step(.1);
    const b=await view();
    console.log(what,b.aim,a[what].map(Math.round));
    assert.equal(b.aim,mode,what+' choice');
    assert.equal(a.seat,b.seat);
    assert.equal(a.number,b.number);
    assert(b.time>=a.time && b.inPlace);
    assert(Math.hypot(...a.camera.map((v,i)=>v-b.camera[i]))<.04,'Stay at the same window');
  };
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(7.9);
  await tap('tv','screen',true);
  const reading=()=>page.evaluate(()=>{
    const w=waypoint.city.night.saloon,lights=w.cabinets.lamps;
    const lit=new waypoint.THREE.Color();
    if(!lights.instanceColor)return [];
    return Array.from({length:lights.count},(_,i)=>{
      lights.getColorAt(i,lit);
      return +lit.b.toFixed(3);
    });
  });
  await step(6.9);
  const lit=await reading();
  assert.equal(lit.filter(b=>b>1.05).length,1,'This seat alone has its reading lamp lit');

  assert.equal((await view()).aim,'screen','Ignore an automatic landscape cut until released');
  await tap('tv','auto');
  await aim(1.36,.06);
  assert((await reading()).every(b=>b<1.01),'Soften the lamp when returning to the view');
  await tap('pane','window');await step(1.75);
  await tap('pane','auto');
  await aim(-1.52,-.19);
  await tap('face','guest');
  await step(2.45);
  await aim(-1.36,-.71);
  await tap('item','detail',true);await step(2.3);
  await tap('item','auto');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(130);
  await aim(-.185,.48);
  await tap('tv','screen');await step(1.9);
  const at=(await view()).tv;
  await page.mouse.move(...at);
  await page.mouse.down();
  await page.mouse.move(at[0]+43,at[1]+29,{steps:4});
  await page.mouse.up();await step(.1);
  assert.equal((await view()).aim,'free','Drag still looks around');
  await aim(1.36,0);await tap('pane','window');
  await page.keyboard.down('w');await step(1);await page.keyboard.up('w');
  assert.equal((await view()).seat,-1,'Move to stand');
},{hasTouch:true},false,false);
