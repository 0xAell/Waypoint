import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { stand } from './front-of-rack.mjs';

await shift(async page=>{
  const {step,touch}=await stand(page,.741);
  await page.keyboard.press('z');
  await step(.85);
  const sense=()=>page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade, r=g.city.night.saloon.cabinets.stereo;
    const p=r.machine.panel,cap=p.caps.find(s=>s.key==='D'), digit=p.caps.find(s=>s.key==='5');
    const toPoint=(cap)=> {
      const v=p.mesh.localToWorld(new g.THREE.Vector3(cap.x,cap.y,cap.top)).project(a.camera);
      return {x:(v.x+1)*innerWidth*.5,y:(1-v.y)*innerHeight*.5};
    };
    const light=v=>p.mesh.geometry.attributes.color.getX(v);
    return {
      travel:cap.top-cap.z,letter:toPoint(cap),card:toPoint(p.sleeves[4]),
      glow:light(cap.index+4),other:light(digit.index+4),paper:light(p.sleeves[4].index-8),
      bank:r.dial.selection[0],turn:g.input.lookX,open:g.city.night.stereo.open,side:g.city.night.frame.number
    };
  });
  const {letter,card,turn,side}=await sense();
  await page.mouse.move(card.x,card.y);
  await step(.16);
  const ticket=await sense();
  assert(ticket.paper>1.08 && ticket.other>1.08 && ticket.glow===1,'A strip lights up its matching ivory key '+JSON.stringify(ticket));
  await page.mouse.move(letter.x,letter.y);
  await step(.38);
  const ready=await sense();
  assert(ready.glow>1.08 && ready.paper===1 && ready.other===1 && ready.travel===0,'Aiming keeps other letters still');
  await page.mouse.down();
  await step(.32);
  const down=await sense();
  assert(down.travel>.018 && down.bank==='A' && !down.open,'Key moves as the hand comes down');
  await page.mouse.move(letter.x+58,letter.y+15,{steps:7});
  await page.mouse.up();
  await step(.58);
  const undone=await sense();
  assert(undone.travel<.001 && undone.turn===turn && undone.bank==='A' && !undone.open,'Pulling away releases without latching or looking away');
  await touch('Start',letter);
  await step(.21);
  assert((await sense()).travel>.018);
  await touch('Cancel');
  await step(.7);
  assert.equal((await sense()).travel,0);
  await touch('Start',letter);
  await touch('End');
  await step(.69);
  const chosen=await sense();
  assert(chosen.travel>.008 && chosen.travel<.011 && chosen.bank==='D' && chosen.side===side && !chosen.open,JSON.stringify(chosen));
  console.log('Point · paired light · depress · slip off · cancel · latch · no stray motion');
},{hasTouch:true},false,false);
