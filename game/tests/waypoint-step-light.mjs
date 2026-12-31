// At the open step, the brass call post itself shows the state. A
// second push withdraws the request without sending a passenger ashore.
import assert from 'node:assert/strict';
import { clearStep, shift } from './through-harness.mjs';

await shift(async page=>{
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const state=()=>page.evaluate(()=>{
    const c=waypoint.city,d=c.duty,f=d.foot,b=c.night.saloon.cabinets.buttons,r=d.relief;
    const visible=what=>[...document.querySelectorAll(what)].filter(el=>el.getBoundingClientRect().width>1);
    const p=b.pads.find(p=>p.root.name==='Step request');
    const pos=p?.head.localToWorld(new waypoint.THREE.Vector3(0,0,.01)).project(c.street.camera);
    const x=(pos?.x+1)*innerWidth/2, y=(1-pos?.y)*innerHeight/2;
    return {x,y,role:r.position,pending:r.exitRequested,moving:f.crossingStep,display:b.post?.display,
      hit:!!p && b.hit(d,c.street.camera,x,y)===p,
      flash:visible('.ms-flash,.ms-note').map(o=>o.textContent),
      buttons:visible('.ms-footbuttons button').map(o=>o.textContent),front:d.model.stepwells.front};
  });
  const tap=async({x,y})=>{await page.touchscreen.tap(x,y);await step(.12)};
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.6);
  await page.keyboard.press('b');await step(9.6);
  await page.keyboard.press('q');await step(1.92);
  const first=await state();
  console.log(first);
  assert(first.hit && first.pending && first.display==='called','Find the lit post from the waiting position');
  assert(first.x>0&&first.x<390&&first.y>0&&first.y<844);
  assert.deepEqual(first.buttons,[]);
  assert.deepEqual(first.flash,[]);
  await tap(first);
  const cancel=await state();
  assert(cancel.hit && !cancel.pending && cancel.display==='ready' && !cancel.front);
  await tap(cancel);
  assert((await state()).pending);
  await page.evaluate(()=>{const g=waypoint;g.run(95,()=>g.city.duty.foot.walk.active);g.draw()});
  await clearStep(page, 'street');
  const off=await state();
  console.log(off);
  assert(off.role==='street'&&off.front>.99&&off.display==='open');
  assert(!off.flash.length && !off.buttons.length,'Leave the windows and pavement clear');
  await page.evaluate(()=>{
    const g=waypoint;
    g.input.lookX+=Math.PI;
    g.run(.41);g.draw();
  });
  await tap({x:195,y:415});
  await clearStep(page, 'aisle');
  const back=await state();
  assert(back.role==='aisle' && !back.moving && !back.flash.length);
  console.log('Find · cancel · call · walk off · tap the open door to board');
},{viewport:{width:390,height:844},isMobile:true,hasTouch:true},false,false);
