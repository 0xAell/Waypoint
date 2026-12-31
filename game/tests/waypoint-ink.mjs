import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Look through both pieces of glass at a fresh pressing. Compare physical
// ink, independent of rotation and the small printed type on the centre.
await shift(async page=>{
  const step=n=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},n);
  const lift=async()=>{
    await page.keyboard.press('e');
    await page.locator('.bus-stereo[open]').waitFor({timeout:2200});
    await step(.16);
  };
  const sample=()=>page.evaluate(()=>{
    const rack=waypoint.city.night.saloon.cabinets.stereo;
    const read=(c,cx,cy,r)=>{
      const {data}=c.getContext('2d').getImageData(cx-r,cy-r,2*r,2*r);
      const colors=new Map();
      for(let x=0;x<2*r;x++)for(let y=0;y<2*r;y++){
        const d=Math.hypot(x-r,y-r)/r;
        if(d<.42||d>.87) continue;
        const idx=4*(x+y*r*2),ink=Array.from(data.slice(idx,idx+3)).join(' ');
        colors.set(ink,(colors.get(ink)||0)+1);
      }
      return [...colors].sort((a,b)=>b[1]-a[1])[0][0];
    };
    const deck=rack.machine.deck,label=deck.label.material.map.image;
    const close=rack.dial.canvas;
    return {onFoot:read(label,192,192,192),through:read(close,330,290,41),docked:deck.state.docked};
  });
  await step(.03);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.76);
  await lift();
  const a=await sample();
  assert(a.docked);
  assert.equal(a.onFoot,a.through,'The W pressing has the same ink in both views');
  const box=page.locator('.bus-stereo[open]');
  await box.locator('[data-bank=B]').click();
  await box.locator('[data-slot="3"]').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(2.7);
  await lift();
  const b=await sample();
  assert(b.docked);
  assert.equal(b.onFoot,b.through,'The second pressing shows its own art behind both pieces of glass');
  assert.notEqual(a.onFoot,b.onFoot);
  console.log('One set of printed labels for the mechanism and the close-up',a.through,b.through);
}, {}, false, false);
