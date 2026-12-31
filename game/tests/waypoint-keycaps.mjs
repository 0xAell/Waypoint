// Direct access at the physical cabinet. No pop-up and no direct call to
// the song transport. Project the moving caps through the walking lens.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { pressingFor } from '../src/album/stereo/codes.ts';

await shift(async page=>{
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const state=()=>page.evaluate(()=>{
    const n=waypoint.city.night, rear=n.saloon.cabinets.stereo;
    return {selection:rear.dial.selection,open:n.stereo.open, number:n.frame?.number, aisle:!!waypoint.journey.arcade};
  });
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.57);
  await page.keyboard.down('w');
  await step(1.37);
  await page.keyboard.up('w');
  await step(.36);
  await page.evaluate(()=>{
    const {journey:j,city:c,THREE:t}=waypoint, a=j.arcade;
    const rack=c.night.saloon.cabinets.stereo.machine;
    a.trail.stop();
    const look=rack.root.localToWorld(new t.Vector3(0,.58,.03));
    const d=look.sub(a.camera.position);
    waypoint.input.lookX=Math.atan2(-d.x,-d.z);
    waypoint.input.lookY=-Math.atan2(d.y,Math.hypot(d.x,d.z));
  });
  await step(.82);
  const initial=await state();
  const click=async key=>{
    const point=await page.evaluate(key=>{
      const {journey:j,city:c,THREE:t}=waypoint;
      const rack=c.night.saloon.cabinets.stereo.machine;
      const cap=rack.panel.caps.find(k=>k.key===key);
      const p=rack.root.localToWorld(new t.Vector3(cap.x,cap.y,cap.z)).project(j.arcade.camera);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    },key);
    assert(point[0]>0 && point[0]<1392 && point[1]>0 && point[1]<815,JSON.stringify({key,point}));
    await page.mouse.click(...point);
    await step(.18);
    assert(!(await state()).open,'A direct key must not open the full selector');
  };
  const edge=async()=>page.evaluate(()=>{
    const panel=waypoint.city.night.saloon.cabinets.stereo.machine.panel;
    const a=panel.mesh.geometry.getAttribute('position');
    const i=panel.sleeves?.[4]?.index;
    return i===undefined ? 0 : a.getZ(i);
  });
  const start=await edge();
  await click('K');
  assert((await edge())>start+.002,'Changing the letter should lift the three title racks');
  await step(.49);
  assert(Math.abs((await edge())-start)<.0001,'Paper holders must settle flat again');
  assert.equal((await state()).selection,'K');
  await click('9');
  assert.equal((await state()).number,initial.number,'K9 is the empty space');
  await click('>');
  assert.equal((await state()).selection,'A');
  await click('<');
  assert.equal((await state()).selection,'K');
  await click('C');
  await page.keyboard.press('e');
  const rack=page.locator('.bus-stereo[open]');
  await rack.waitFor({timeout:2500});
  assert.equal(await rack.locator('input[type=search]').inputValue(),'C','The lifted reader must inherit the bank pressed on foot');
  const cut=await rack.locator('.st-songs').evaluate(e=>e.scrollHeight-e.clientHeight);
  assert(cut<2,'All nine paper strips should fit above the keys on desktop, clipped by '+cut);
  await rack.locator('[data-st=close]').click();
  await step(.18);
  await click('C');
  await click('4');
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(2);
  const played=await state();
  assert(played.aisle && played.number===pressingFor('C4') && played.selection==='C4',JSON.stringify(played));
  await step(.52);
  const [x,y]=await page.evaluate(()=>{
    const g=waypoint, panel=g.city.night.saloon.cabinets.stereo.machine.panel;
    const card=panel.sleeves[5];
    const p=panel.mesh.localToWorld(new g.THREE.Vector3(card.x,card.y,card.top)).project(g.journey.arcade.camera);
    return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
  });
  await page.mouse.click(x,y);
  assert.equal(await page.evaluate(()=>waypoint.city.night.conductor.current),pressingFor('C6'));
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  // The old street fades for 1.65 seconds before the next record starts.
  await step(2);
  const side=await state();
  assert(side.aisle && !side.open && side.number===pressingFor('C6') && side.selection==='C6',JSON.stringify(side));
  console.log('Ivory caps · moving title racks · spare K9 · C4 by code · C6 by touching the in-world strip');
}, {}, false, false);
