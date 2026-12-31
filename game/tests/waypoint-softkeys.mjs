// iOS keeps the layout viewport tall and can pan the visual viewport
// above the on-screen keyboard. Exercise both moves at the same time.
import assert from 'node:assert/strict';
import {shift} from './through-harness.mjs';

await shift(async page=>{
  const step=n=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},n);
  const simulate=async (height,top=0)=>{
    await page.evaluate(async ([height,top])=>{
      const vv=window.visualViewport;
      for(const [key,value] of Object.entries({height,offsetTop:top})){
        if(height)Object.defineProperty(vv,key,{value,configurable:true});
        else delete vv[key];
      }
      vv.dispatchEvent(new Event('resize'));
      vv.dispatchEvent(new Event('scroll'));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
    },[height,top]);
  };
  await step(.04);
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.8);
  await page.keyboard.press('e');
  const box=page.locator('.bus-stereo[open]');
  const search=box.locator('input[type=search]');
  const list=box.locator('.st-songs');
  const visible=async()=>{
    const data=await box.evaluate(el=>{
      const vv=window.visualViewport;
      const lo=vv.offsetTop,hi=lo+vv.height;
      const rect=s=>el.querySelector(s).getBoundingClientRect();
      const field=rect('input[type=search]'),leave=rect('[data-st=close]'),strips=rect('.st-songs');
      const rows=Array.from(el.querySelectorAll('.st-songs > div:not([hidden])'));
      const seen=rows.filter(r=>{
        const b=r.getBoundingClientRect();
        return b.top>=Math.max(strips.top,lo)&&b.bottom<=Math.min(strips.bottom,hi);
      });
      return {lo,hi,top:field.top,bottom:field.bottom,edge:[leave.top,leave.bottom],rows:seen.length};
    });
    assert(data.top>=data.lo&&data.bottom<=data.hi&&data.edge[0]>=data.lo&&data.edge[1]<=data.hi&&data.rows>=1,
      'Search, close and one or more strips must stay above the keyboard '+JSON.stringify(data));
    return data.rows;
  };
  await search.tap();
  const seen=[];
  for (const [height,top] of [[444,27],[315,54],[214,163],[186,191]]) {
    await simulate(height,top);
    await search.fill('C');
    seen.push(await visible());
  }
  await simulate(0);
  assert(await visible()>=8);
  assert(await box.locator('.st-keys').isVisible());
  await page.setViewportSize({width:844,height:390});
  await search.tap();
  await simulate(154,34);
  seen.push(await visible());
  await search.fill('C4');
  assert.equal(await list.locator('[data-st=tune]:visible').count(),1);
  await visible();
  await list.locator('[data-st=tune]:visible').tap();
  assert(!(await box.isVisible()));
  await simulate(0);
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(2.2);
  await page.keyboard.press('e');
  assert(await box.locator('.st-keys').isVisible());
  assert(await box.locator('.st-face').isVisible());
  console.log('Lift title rack over a mobile keyboard · pan and rotate · no extra tap to play · controls return',seen);
}, {hasTouch:true,isMobile:true,viewport:{width:390,height:844}}, false, false);
