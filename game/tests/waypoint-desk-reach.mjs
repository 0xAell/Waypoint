// Watch the leather, post and live cap in the driver's own frame, on
// moving chassis and under the fixed clock. No mocked arm or switch.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await page.evaluate(()=>{waypoint.run(.71);waypoint.draw()});
  await page.keyboard.press('b');
  await page.evaluate(()=>{waypoint.run(9.62);waypoint.draw()});
  for(const [i,name] of ['Scenery','Door control','Scenery','Door control','Door control'].entries()){
    if(i===3)await page.evaluate(()=>{
      // The same clear bay as the service pull-in test, this time with
      // both the right cap and the individual valves in the simulation.
      const d=waypoint.city.duty;
      d.s=d.route.wrap(d.stop.s-19);
      d.lat=d.route.at(d.s).hw-1.26-.31;
      d.bus.place(d.s,d.lat); d.bus.locked=d.setBrake=true;
      waypoint.run(.3);waypoint.draw();
    });
    const [x,y]=await page.evaluate(name=>{
      const c=waypoint.city,T=waypoint.THREE;
      const pad=c.night.saloon.cabinets.buttons.pads.find(p=>p.root.name===name);
      const p=pad.head.localToWorld(new T.Vector3(0,0,pad.kind==='scenery'?.048:.01)).project(c.street.camera);
      return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
    },name);
    await page.mouse.click(x,y);
    const result=await page.evaluate(name=>{
      const {city:c,run,THREE:T}=waypoint;
      const coach=c.duty.model, h=coach.gesture;
      const [left,right]=coach.attendant.arms;
      const button=c.night.saloon.cabinets.buttons.pads.find(p=>p.root.name===name);
      const hub=new T.Matrix4().makeRotationX(-.914).setPosition(0,.849,-.611).invert();
      let seconds=0, ticks=0, lost=0, travel=0, contact=0, drift=0, wheel=1, cap=1, shift=0, speed=0;
      const actions=new Set(), p=new T.Vector3(), q=p.clone(), last=right.tip.position.clone(), local=hub.clone();
      const d=coach.controls.root;
      const inDesk=new T.Matrix4();
      const turn=button.kind==='scenery';
      const before=button.head.rotation.x;
      while(seconds<2.06){
        run(1/60);seconds+=1/60;
        speed=Math.max(speed,right.tip.position.distanceTo(last)*60); last.copy(right.tip.position);
        if(!h.active)continue;
        actions.add(h.active.key);
        if(h.side!==1)continue;
        ticks++;
        const hand=right.tip;
        hand.updateMatrix();
        const at=p.copy(left.tip.position).applyMatrix4(hub);
        drift=Math.max(drift,Math.hypot(Math.hypot(at.x,at.y)-.23,at.z));
        const pos=hand.children[0].geometry.attributes.position;
        local.multiplyMatrices(hub,hand.matrix);
        button.head.updateWorldMatrix(true,false);
        d.updateWorldMatrix(true,false);
        inDesk.copy(button.head.matrixWorld).invert().multiply(d.matrixWorld);
        for(let j=0;j<pos.count;j++){
          p.fromBufferAttribute(pos,j).applyMatrix4(local);
          wheel=Math.min(wheel,Math.hypot(Math.hypot(p.x,p.y)-.23,p.z)-.018);
          if(h.weight>.65){
            q.fromBufferAttribute(pos,j).applyMatrix4(hand.matrix).applyMatrix4(inDesk);
            const inside=turn?Math.max(Math.abs(q.x)-.025,Math.abs(q.y)-.008,q.z-.054):
              Math.max(Math.hypot(q.x,q.y)-.026,q.z-.011);
            cap=Math.min(cap,inside);
          }
        }
        shift=Math.max(shift,turn?Math.abs(button.head.rotation.x-before):.051-button.head.position.z);
        if(h.touch<.9999)continue;
        contact++;
        q.copy(h.pad).applyMatrix4(hand.matrix);
        lost=Math.max(lost,q.distanceTo(h.goal));
        q.applyMatrix4(inDesk);
        travel=Math.max(travel,q.distanceTo(p.set(0,0,turn?.054:.011)));
      }
      waypoint.draw();
      return {ticks,lost,contact,travel,drift,wheel,cap,shift,speed,actions:[...actions],released:!h.active};
    },name);
    console.log(name,JSON.stringify(result));
    if(name==='Door control'){
      const {mode,front}=await page.evaluate(()=>{
        const d=waypoint.city.duty;
        return {mode:d.status,front:d.model.stepwells.front};
      });
      assert(i===3?mode==='curb' && front>.99:!front,'The door mechanism respects the interlock');
    }
    assert(result.ticks>30 && result.contact>=5,'Right hand must actively work the '+name);
    const expected=i===3?['panelPark','door-cap']:[name==='Scenery'?'tour-lever':'door-cap'];
    assert.deepEqual(result.actions,expected,'One stroke, even if the other hand was operating the parking brake');
    assert(result.released,'Return to driving after the stroke');
    assert(result.lost<.0005 && result.travel<.001,'Contact should follow the moving face');
    assert(result.wheel>-.001 && result.cap>-.0015,'Avoid pushing through the cap or steering rim');
    assert(result.drift<.001 && result.speed<4.2,'Keep the other hand planted and bound the sweep');
    assert(result.shift>(name==='Scenery'?.55:.008),'A full stroke of the switch');
  }
}, {},false,false);
