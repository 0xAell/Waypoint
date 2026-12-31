// Public shortcuts should use the same first-person walk as a tap on
// the runner. Compare eye transforms in one coach-relative frame.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const tick = t => page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  await tick(.03);
  assert.deepEqual(await page.evaluate(()=>{
    const p=waypoint.game.platform;
    return [p.pip.root.visible,p.pip.shadow.visible,p.trunk.visible];
  }),[false,false,false],'Live title must match the first frame at the station');
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.66);
  await page.evaluate(()=>{
    const g=waypoint, c=g.city, a=c.night.saloon.cabinets.stereo;
    window.sample=()=>{
      const walk=g.journey.arcade;
      if(c.page==='inside'&&!walk)throw Error('Normal play left the first-person aisle');
      const cam=walk?.camera??c.street.camera;
      if(walk){
        const p=cam.position.clone();
        p.z-=walk.shift;
        return {p,q:cam.quaternion.clone(),lens:cam.fov};
      }
      const v=a.departure(cam), t=g.THREE;
      return {p:new t.Vector3(v.x,v.y,v.z),q:new t.Quaternion().setFromEuler(new t.Euler(v.pitch,v.yaw,v.roll,'YXZ')),lens:v.fov};
    };
    window.last=window.sample();
  });
  const observe=async (label,goal,seconds)=>{
    const stats=await page.evaluate(({goal,seconds})=>{
      const g=waypoint,d=g.city.duty,f=d.foot;
      let lift=0,swing=0,zoom=0,i=0,at=0,yawAt=0;
      let stride=Infinity, crossings=0, hold=0, rear=!!g.journey.arcade;
      const complete=()=>goal==='seat'?g.city.live&&f.sitting&&f.seatGuide?.inPlace:
        goal==='rear'?!!g.journey.arcade&&g.journey.arcade.trail.metres>-11.7:
        goal==='handover'?f.aisleGuide?.destination==='wheel' && f.aisleGuide.reach>.55:
        goal==='wheel'?d.relief.position==='wheel':
        goal==='stand'?g.city.live&&d.relief.position==='aisle'&&!f.sitting&&f.z>-3.25:
        goal==='approach'?f.aisleGuide?.eye.z>2.96 && !f.aisleGuide?.atCabinet:
        goal==='cabinet'?!!document.querySelector('.night-rail[data-at-rear]'):
        goal==='door'?d.relief.exitRequested||f.walk.active:false;
      for(;i<seconds*30;i++){
        g.run(1/30);
        g.draw();
        const b=window.sample(),a=window.last;
        const move=a.p.distanceTo(b.p),arc=a.q.angleTo(b.q)*180/Math.PI;
        // In each direction, both simulations must inherit the actual
        // walking velocity. A zero-length frame isn't a large jump but
        // creates a very obvious hitch on the last step.
        if(rear!==!!g.journey.arcade){
          rear=!rear;
          if(Math.abs(b.p.z-13.5)<.21){
            crossings++;
            hold=6;
          }
        }
        if(hold>0){hold--;stride=Math.min(stride,Math.abs(a.p.z-b.p.z)*30);}
        if(move>lift){lift=move;at=i}
        if(arc>swing){swing=arc;yawAt=i}
        zoom=Math.max(zoom,Math.abs(a.lens-b.lens));
        window.last=b;
        if(complete() && i>=42)break;
      }
      const fmt=x=>+x.toFixed(3);
      return {ok:complete(),seconds:fmt(i/30),step:fmt(lift),at,turn:fmt(swing),yawAt,lens:fmt(zoom),
        crossings,stride:crossings?fmt(stride):undefined,
        track:g.city.night.frame?.number,role:d.relief.position,page:g.city.page};
    },{goal,seconds});
    console.log(label,stats);
    return stats;
  };
  const results=[];
  const hit=async(key,goal,seconds=12)=>{
    await page.keyboard.press(key);
    const stats=await observe(key+' → '+goal,goal,seconds);
    results.push(stats);
    assert(stats.ok,'Did not reach '+goal+' after '+key);
  };
  await hit('b','wheel');
  await page.evaluate(()=>{
    document.querySelector('[data-night=menu]').click();
    document.querySelector('[data-night=turn]').click();
  });
  results.push(await observe('wheel → jukebox','cabinet',11));
  assert(results.at(-1).ok,'Did not stop at the record cabinet');
  assert(await page.evaluate(()=>!waypoint.city.duty.foot.sitting),'Rear aisle must walk to the actual jukebox');
  await hit('b','wheel');
  await page.evaluate(()=>{
    document.querySelector('[data-night=menu]').click();
    document.querySelector('[data-night=turn]').click();
  });
  results.push(await observe('extend during the last step','approach',11));
  assert(results.at(-1).ok,'Missed the last step into the rack');
  await page.keyboard.down('w');
  results.push(await observe('forward through jukebox landing','rear',6));
  await page.keyboard.up('w');
  assert(results.at(-1).ok,'A forward step short of the rack should continue to the bend');
  await page.keyboard.press('b');
  results.push(await observe('halfway into the cab seat','handover',17));
  assert(results.at(-1).ok,'Did not begin the driver handover');
  // Pressing the accelerator a fraction early must not leave you parked
  // between the wheel and the fare box, with March still in the seat.
  await page.keyboard.down('w');
  results.push(await observe('early pedal','wheel',2));
  await page.keyboard.up('w');
  assert(results.at(-1).ok,'A forward step during the sit interrupted the handover');
  // A boarding passenger can have us leaning aside when we take
  // the wheel. A quick step back to the aisle must not reapply the
  // entire old sidestep on the first free frame of the new walk.
  await page.evaluate(()=>{waypoint.city.duty.foot.aisleView.lean=-.37;});
  await hit('b','stand',3);
  await hit('y','rear');
  await hit('Escape','seat',17);
  await hit('y','rear');
  await hit('b','wheel',17);
  await hit('q','door',3);
  assert(results.reduce((n,s)=>n+s.crossings,0)>=5,'Guided walks missed the seam');
  assert(results.every(s=>!s.crossings||s.stride>1.12),'Lost momentum following the runner');
  assert(results.every(s=>s.track===results[0].track),'Changed recordings on the walk');
  assert(results.every(s=>s.step<.135 && s.turn<10 && s.lens<3),'A shortcut cut or jumped between cameras');
}, {viewport:{width:820,height:510}}, false, false);
