import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { arcadeX } from '../src/arcade/entrance.ts';
import { finderX, finderM } from '../src/arcade/floorplan.ts';

for(const touch of [false,true])await shift(async page=>{
  const tick=seconds=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},seconds);
  await tick(.05);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.67);
  await page.keyboard.down('w');
  await page.evaluate(()=>{
    waypoint.run(22,()=>waypoint.journey.arcade?.trail.metres>2.738);
  });
  await page.keyboard.up('w');
  await tick(.44);
  await page.keyboard.press('c');
  await tick(.64);
  await page.keyboard.down('o');
  await tick(.7);
  await page.keyboard.up('o');
  await tick(.17);
  const pose=()=>page.evaluate(({x,m})=>{
    const g=waypoint,T=g.THREE,a=g.journey.arcade,c=a.camera;
    const target=new T.Vector3(x,1.54,-m).project(c);
    const u=(target.x+1)*innerWidth/2,v=(1-target.y)*innerHeight/2;
    return {at:a.trail.metres,x:a.trail.side,eye:c.position.toArray(),axis:c.getWorldDirection(new T.Vector3()).toArray(),
      fov:c.fov,here:!!a.viewer,signal:g.city.night.frame.number,open:!!g.city.night.stereo.open,
      active:a.interactive(u,v),tap:[u,v]};
  },{x:arcadeX+finderX,m:finderM});
  const start=await pose();
  console.log({touch,start});
  assert(start.active,'Lookout has a real, reachable viewer, '+start.tap);
  const act=async([x,y])=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  await act(start.tap);
  const motion=await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade,c=a.camera;
    let peak=0,spin=0,lens=0;
    for(let i=0;i<495;i++){
      const position=c.position.clone(),f=c.fov,q=c.quaternion.clone();
      g.run(1/60);
      peak=Math.max(peak,c.position.distanceTo(position)*60);
      spin=Math.max(spin,c.quaternion.angleTo(q)*60);
      lens=Math.max(lens,Math.abs(f-c.fov));
    }
    g.draw();
    return {peak,spin,lens};
  });
  const watching=await pose();
  console.log({motion,watching});
  assert(watching.here&&watching.fov<=35&&watching.fov>15);
  assert(watching.x>4.87&&watching.x<5.15&&Math.abs(watching.at-3)<.085);
  assert(motion.peak<3.55&&motion.spin<3.5&&motion.lens<3.6,'Walk into the eyepiece with no cut');
  assert(!watching.open&&watching.signal===start.signal);
  // The eye must see real sky, not the back face of a metallic cap.
  const through=await page.evaluate(()=>{
    const g=waypoint;
    g.draw();
    const surface=document.createElement('canvas');surface.width=surface.height=72;
    const ctx=surface.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(g.renderer.domElement,0,0,72,72);
    const pix=ctx.getImageData(0,0,72,72).data;
    let bright=0,light=0,high=0,dark=0;
    for(let x=0;x<72;x++) for(let y=0;y<72;y++){
      const k=(72*y+x)*4,l=(pix[k]+pix[k+1]+pix[k+2])/3;
      if(Math.hypot((x-35.5)*innerWidth/innerHeight,y-35.5)<9){
        bright+=l;light++;if(l>150)high++;
      }else if(l<40)dark++;
    }
    return {centre:bright/light,high,dark};
  });
  console.log(through);
  assert(through.high>53&&through.dark>557,'The open eye frames the moon');
  if(!touch){
    const x=page.viewportSize().width/2,y=page.viewportSize().height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+261,y+101,{steps:11});
    await page.mouse.up();
    await tick(.76);
    const looking=await pose();
    assert(looking.here&&Math.abs(looking.axis[2]-watching.axis[2])>.14,'Swing the brass tube');
    await page.mouse.wheel(0,-271);
    await page.waitForTimeout(82);
    await tick(.88);
    assert((await pose()).fov<watching.fov-3.4,'Rack the zoom');
    await page.keyboard.press('Escape');
  }else{
    const pad=await page.context().newCDPSession(page);
    const touchAt=async(type,...touchPoints)=>{
      await pad.send('Input.dispatchTouchEvent',{type,touchPoints});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    };
    const a={x:143,y:499,id:1},b={x:239,y:475,id:2};
    await touchAt('touchStart',a);
    await touchAt('touchStart',a,b);
    await touchAt('touchMove',{x:41,y:542,id:1},{x:344,y:445,id:2});
    await touchAt('touchEnd');
    await tick(1.09);
    const close=await pose();
    assert(close.here&&close.fov<watching.fov-6&&!close.open,'Use two fingers to magnify the view');
    assert(Math.abs(close.x-watching.x)<.01&&Math.abs(close.axis[2]-watching.axis[2])<.03,'A pinch never walks or turns');
    await touchAt('touchStart',a);
    await touchAt('touchStart',a,b);
    await touchAt('touchCancel');
    await tick(.31);
    assert((await pose()).here);
    await act([169,411]);
  }
  await tick(1.24);
  const free=await pose();
  assert(!free.here&&Math.abs(free.fov-start.fov)<.045&&Math.abs(free.x-watching.x)<.05);
  assert(free.active,'The visitor can use it again');
  await page.keyboard.press('e');
  await tick(2.6);
  assert((await pose()).here);
  await page.keyboard.down('s');
  await tick(2.4);
  await page.keyboard.up('s');
  await tick(.36);
  const left=await pose();
  assert(!left.here&&left.x<2.151,'Back away on foot without walking through the glass');
  await page.keyboard.press('b');
  await tick(35);
  assert(await page.evaluate(()=>waypoint.city.duty.relief.position==='wheel'));
  console.log('Turn, aim, put the glass down, use it from close by and return');
},{viewport:touch?{width:393,height:831}:{width:1358,height:788},hasTouch:touch},false,false);
