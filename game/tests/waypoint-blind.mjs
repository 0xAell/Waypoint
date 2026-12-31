// The route, clock and request lamp live over the actual windshield.
// A curb is not a timetable stop. A rolling service skips uncalled stops.
import assert from 'node:assert/strict';
import {shift} from './through-harness.mjs';
await shift(async page=>{
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  const tick=t=>page.evaluate(t=>{
    const g=waypoint,c=g.city,d=c.duty;
    g.run(t);g.draw();
    const b=c.night.saloon.cabinets.buttons.blind;
    if(!b)return;
    const model=d.model.body,relative=model.matrixWorld.clone().invert().multiply(b.root.matrixWorld);
    let low=Infinity,high=-Infinity;
    b.root.traverse(item=>{
      if(!item.isMesh)return;
      const local=model.matrixWorld.clone().invert().multiply(item.matrixWorld);
      // Rotate the actual vertices. A shared bounding box would put the
      // top of the face plate on the tips of the rear brackets.
      const p=item.geometry.getAttribute('position');
      const point=new g.THREE.Vector3();
      for(let i=0;i<p.count;i++){
        const y=point.fromBufferAttribute(p,i).applyMatrix4(local).y;
        low=Math.min(low,y);high=Math.max(high,y);
      }
    });
    const stop=d.runningTo.stop.name, clock=Math.floor(d.clock/60);
    return {low,high,call:d.relief.exitRequested,signal:b.signal,minute:b.minute,clock,
      opened:d.model.stepwells.front,stop,text:b.name,t:b.roll,s:d.status,
      code:b.service,line:d.line.code,screenZ:relative.elements[14],
      installed:!!model.getObjectByName('Stop blind and driver clock')};
  },t);
  const first=await tick(.74);
  assert(first?.installed,'Mounted in the coach');
  console.log('Mount',first.low,first.high);
  assert(first.low>=2.39&&first.high<=2.685,'Clear the windscreen and stay below the headliner');
  assert(first.screenZ< -5&&first.screenZ> -5.46);
  assert.equal(first.code,first.line);
  assert.equal(first.minute,first.clock);
  assert.equal(first.text,first.stop);
  const poses=[];
  let a;
  for(let i=0;i<27;i++){
    a=await tick(.14);
    if(a.text!==first.text)poses.push(a.t);
    if(poses.length && a.t===1)break;
  }
  assert.notEqual(first.text,a.text);
  assert.equal(a.text,a.stop);
  assert(poses.filter(t=>t>0&&t<1).length>=2&&poses.at(-1)===1,'Printed names travel visibly with the roller');
  await tick(4.8);
  await page.keyboard.press('q');
  a=await tick(.56);
  assert(a.call);
  assert.equal(a.signal,'called');
  await page.evaluate(()=>{waypoint.run(115,()=>waypoint.city.duty.foot.walk.active);});
  a=await tick(1.08);
  assert(a.opened>.99);
  assert.equal(a.signal,'open');
  if(a.s==='curb')assert.equal(a.text,'Curb stop');
  const b=await tick(62);
  assert.equal(b.minute,b.clock);
  assert.equal(b.signal,'open');
  // Service time pauses while the driver is waiting on the curb.
  assert.equal(b.minute,a.minute);
  await page.keyboard.press('e');
  await tick(1.5);
  const back=await tick(68);
  assert(back.minute>b.minute&&back.minute===back.clock,'Clock advances once back on service');
  console.log('Overhead',first.code,first.stop,poses,a.s,b.text,b.signal,b.minute);
},{},false,false);
