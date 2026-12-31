import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Touch the wheel and an accelerator concurrently in the public service.
await shift(async page=>{
  const contacts=await page.context().newCDPSession(page);
  const touch=async(type,...touchPoints)=>{
    await contacts.send('Input.dispatchTouchEvent',{type,touchPoints});
    await page.evaluate(()=>new Promise(a=>requestAnimationFrame(()=>requestAnimationFrame(()=>a()))));
  };
  const step=t=>page.evaluate(t=>{
    const {city:c,input:i,run,draw,THREE:T}=waypoint;
    run(t);draw();
    const d=c.duty;
    const visible=selector=>[...c.cab.road.querySelectorAll(selector)].filter(el=>el.getBoundingClientRect().width>1);
    const controls=visible('button').map(el=>el.dataset.pedal||el.dataset.city);
    const b=d.model.wheel.parent;
    const at=new T.Vector3(-.174,.147,0).applyMatrix4(b.matrixWorld).project(c.street.camera);
    const pedals=visible('.ms-go [data-pedal]').map(el=>{
      const a=el.getBoundingClientRect();
      return {x:a.x+a.width*.5,y:a.y+a.height*.5,width:a.width,height:a.height};
    });
    return {buttons:i.controls(),controls,pedals,role:d.relief.position,v:d.bus.v,look:i.lookX,
      wheel:{x:(1+at.x)*innerWidth/2,y:(1-at.y)*innerHeight/2},grip:c.palm.wheel};
  },t);
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.6);
  await page.keyboard.press('b');
  const aisle=await step(4);
  assert(aisle.role==='aisle'&&!aisle.controls.includes('KeyA'),'A single walking gesture instead of an arrow pad');
  await step(5.7);
  for(const [width,height] of [[390,844],[844,390],[568,320]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(104);
    const v=await step(.18);
    console.log(width,v.controls,v.pedals);
    assert.equal(v.role,'wheel');
    assert.deepEqual(v.controls,['KeyS','KeyW'],'Only brake and drive outside the hardware');
    const [brake,gas]=v.pedals;
    for(const p of v.pedals){
      assert(p.width>=44 && p.height>=44 && p.x+p.width*.5<=width && p.y+p.height*.5<=height);
      assert(p.x>v.wheel.x+38);
    }
    const power={id:1,x:gas.x,y:gas.y},rim={id:2,...v.wheel};
    await touch('touchStart',power,rim);
    const light=await step(.08);
    assert(light.buttons.throttle>.4&&light.buttons.throttle<.81,'Gentle start');
    const pull={...rim,x:rim.x+68};
    await touch('touchMove',{...power,y:gas.y-52},pull);
    const high=await step(.14);
    assert(high.buttons.throttle>.98 && high.grip<-.06 && high.look===0,'Steer and accelerate together '+JSON.stringify(high));
    await touch('touchMove',{...power,y:gas.y+17},pull);
    const less=await step(.09);
    assert(less.buttons.throttle<light.buttons.throttle && !less.buttons.brake);
    await touch('touchCancel');
    const reset=await step(.18);
    assert(!reset.buttons.throttle && !reset.buttons.brake && reset.grip===undefined);
    const stop={id:1,x:brake.x,y:brake.y};
    await touch('touchStart',stop);
    assert((await step(.03)).buttons.brake>.6,'Brake at contact');
    await touch('touchMove',{...stop,y:stop.y-41});
    assert((await step(.07)).buttons.brake>.99);
    await touch('touchEnd');assert(!(await step(.1)).buttons.brake);
  }
  await page.evaluate(()=>document.querySelector('[data-night="hud"]').click());
  const guide=await step(.5);
  assert(guide.controls.includes('KeyA') && guide.controls.includes('doors'),'Full button controls remain optional');
  console.log('Pressure, brake, wheel and cancellation across portrait and landscape');
},{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1},false,false);
