import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { stand } from './front-of-rack.mjs';
import { banks,pressingFor } from '../src/album/stereo/codes.ts';
import routes from '../src/waypoint/routes.json' with {type:'json'};

await shift(async page=>{
  const {step,point}=await stand(page,.82);
  await page.keyboard.press('z');
  await step(.89);
  const ready=await page.evaluate(()=>{
    const m=waypoint.city.night.saloon.cabinets.stereo.machine;
    const map=m.panel.mesh.material.map;
    const start=m.panel.sleeves[1];
    const uv=m.panel.mesh.geometry.getAttribute('uv');
    const dot=uv.getX(start.index+2)-uv.getX(start.index);
    return {separate:m.front.material.map!==map,pixels:Math.abs(dot)*map.image.width};
  });
  assert(ready.separate&&ready.pixels>=335,'Each title needs its own legible typesetting under magnification '+JSON.stringify(ready));
  await page.evaluate(()=>{
    const map=waypoint.city.night.saloon.cabinets.stereo.machine.panel.mesh.material.map;
    const trace=window.titles=[];
    const c=map.image.getContext('2d'),draw=c.fillText.bind(c);
    c.fillText=(value,x,y,limit)=>{
      const width=c.measureText(value).width;
      trace.push({value,ratio:limit?Math.min(1,limit/Math.max(1,width)):1});
      if(limit===undefined)draw(value,x,y);
      else draw(value,x,y,limit);
    };
  });
  const pose=()=>page.evaluate(()=>{
    const m=waypoint.city.night.saloon.cabinets.stereo.machine.panel;
    const pos=m.mesh.geometry.getAttribute('position');
    const s=m.sleeves[4],i=s.index;
    return {z:pos.getZ(i)-s.top,y:pos.getY(i)-s.y,r:s.half,
      bank:waypoint.city.night.saloon.cabinets.stereo.dial.selection[0],
      prints:m.mesh.material.map.version};
  });
  let checked=0,minimum=1;
  for(const bank of banks.slice(1)+'A'){
    const p=await point((124+23.5*banks.indexOf(bank)-336)*.935/672,.563,.031);
    await page.mouse.click(p.x,p.y);
    const heights=[];
    for(const delay of [.12,.09,.098,.29]){
      await step(delay);
      heights.push(await pose());
    }
    const [up,mid,down,at]=heights;
    assert(up.y>.008&&down.y<-.008&&mid.z>.024 && at.z<.0001,
      'A real leaf passes through vertical into its stop '+JSON.stringify(heights));
    for(const h of [up,mid,down])
      assert(Math.abs(Math.hypot(h.y,h.z)-h.r)<.0016,'The rigid leaf keeps its length');
    assert.equal(at.bank,bank);
    assert.equal(at.prints,up.prints,'Do not rasterise again during a turn');
    const text=await page.evaluate(()=>window.titles.splice(0));
    const normalized=s=>s.replace(/\s/g,'');
    const values=normalized(text.map(v=>v.value).join(' '));
    for(let i=1;i<=9;i++){
      const n=pressingFor(bank+i);
      if(!n)continue;
      const title=routes.find(r=>r.number===n).titleEn;
      assert(values.includes(normalized(title)),bank+i+' must have its entire title on the strip');
      checked++;
    }
    for(const t of text)minimum=Math.min(t.ratio,minimum);
  }
  assert(minimum>.67,'No illegible horizontal compression · minimum '+minimum);
  assert.equal(checked,routes.length);
  console.log('Paper, full titles, rigid half-turn and stable atlas',checked,'minimum width ratio',minimum.toFixed(3));
}, {},false,false);
