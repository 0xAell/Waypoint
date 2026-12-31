import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { pressingFor } from '../src/album/stereo/codes.ts';
import routes from '../src/waypoint/routes.json' with {type:'json'};

await shift(async page=>{
  const step=n=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},n);
  const files=[];
  page.on('request',r=>{if(r.url().includes('/pressings/'))files.push(new URL(r.url()).pathname)});
  await step(.016);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.64);
  const start=await page.evaluate(()=>waypoint.city.night.frame.number);
  await page.keyboard.press('e');
  const box=page.locator('.bus-stereo[open]');
  await box.waitFor({timeout:2200});
  const by=s=>box.locator(s);
  const letter=n=>by('[data-bank="'+n+'"]');
  const more=by('[data-st="more"]'), picture=by('.st-window');
  const expected=new Map(routes.map(route=>[route.number,route.place]));
  const waitImage=async n=>{
    await page.waitForFunction(n=>{
      const el=document.querySelector('.bus-stereo[open] .st-window img');
      return el?.complete && el.naturalWidth>0 && el.src.endsWith('/Views/'+String(n).padStart(3,'0')+'.webp');
    },n,{timeout:2400});
    assert.equal(await picture.locator('figcaption b').textContent(),expected.get(n),'The print always travels with the right place');
  };
  const fit=async(w,h,count)=>{
    await page.setViewportSize({width:w,height:h});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const s=await box.evaluate(e=>{
      const list=e.querySelector('.st-songs'),b=list.getBoundingClientRect();
      const line=Array.from(list.querySelectorAll(':scope > div:not([hidden])'));
      const shown=line.filter(el=>{const k=el.getBoundingClientRect();return k.top>=b.top-.1&&k.bottom<=b.bottom+.01});
      const hidden=[];
      for(const el of e.querySelectorAll('button,input')){
        if(!el.offsetWidth||list.contains(el))continue;
        const r=el.getBoundingClientRect(),p=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
        if(!el.contains(p)||r.left<-.1||r.top<-.1||r.bottom>innerHeight+.1||r.right>innerWidth+.1)hidden.push(el.dataset.st||el.type);
      }
      return {rows:shown.length,hidden,extra:list.scrollWidth-list.clientWidth};
    });
    assert(!s.hidden.length && s.rows>=count && s.extra<=1,w+'×'+h+': controls and at least '+count+' usable titles '+JSON.stringify(s));
    return s.rows;
  };
  await letter('C').click();
  await by('[data-st=tune][data-track="'+pressingFor('C4')+'"]').hover();
  await waitImage(pressingFor('C4'));
  await page.mouse.move(2,8);
  await by('input[type=search]').focus();
  await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');
  await waitImage(pressingFor('C2'));
  await letter('K').click();
  await waitImage(pressingFor('K1'));
  await letter('C').click();
  assert.equal(await page.evaluate(()=>waypoint.city.night.frame.number),start);
  assert.equal(files.length,1,'Looking at the prints must not load other audio');
  const results=[];
  for(const [w,h,rows,mix] of [[1440,900,9,9],[1392,815,9,9],[1024,768,9,9],[1280,670,8,8],
    [834,428,5,5],[720,362,4,4],[568,320,3,3],[390,844,8,5],[360,650,4,2],[320,520,3,1]]){
    const a=await fit(w,h,rows);
    await more.click({timeout:2500});
    const b=await fit(w,h,mix);
    await more.click({timeout:2500});
    results.push(w+'×'+h+' '+a+'/'+b);
  }
  console.log('Real print · hover · focus · leaf · no speculative music · rows available with and without mixer',results.join(', '));
}, {},false,false);
