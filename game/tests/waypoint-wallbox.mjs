import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { banks, pressingFor } from '../src/album/stereo/codes.ts';

await shift(async page => {
  const step = dt => page.evaluate(dt=>{waypoint.run(dt);waypoint.draw()},dt);
  const record=()=>page.evaluate(()=>waypoint.city.night.frame?.number);
  await step(.05);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(.46);
  const box=page.locator('.bus-stereo[open]');
  const rows=box.locator('[data-st=tune]:visible');
  const letter=key=>box.locator('[data-bank="'+key+'"]');
  const key=n=>box.locator('[data-slot="'+n+'"]');
  const pull=async(control,dy)=>{
    const b=await control.boundingBox();
    assert(b,'A usable, visible handle');
    const x=b.x+b.width*.5, y=b.y+b.height*.54;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+dy,{steps:5});
    await page.mouse.up();
  };
  const initial=await record();
  await page.keyboard.press('e');
  await box.waitFor({timeout:3000});
  assert.equal(await box.locator('[data-bank]').count(),10);
  assert.equal(await box.locator('[data-slot]').count(),9);
  for (const bank of banks) {
    await letter(bank).click({timeout:2000});
    assert.equal(await letter(bank).getAttribute('aria-pressed'),'true');
    assert.deepEqual(await rows.locator(':scope > span').allTextContents(),
      [...'123456789'].map(n=>bank+n).filter(pressingFor));
    assert.equal(await key(9).isDisabled(), bank==='K');
    assert.equal(await record(),initial,'Leafing through the rack must not interrupt a side');
  }
  const next=box.locator('[data-st=page-next]');
  const prev=box.locator('[data-st=page-prev]');
  await pull(next,29);
  assert.equal(await letter('A').getAttribute('aria-pressed'),'true','One pull from K wraps to A exactly once');
  await prev.click();
  assert.equal(await letter('K').getAttribute('aria-pressed'),'true');
  await pull(next,4);
  assert.equal(await letter('A').getAttribute('aria-pressed'),'true');
  await box.locator('[data-st=clear]').click();
  assert.equal(await rows.count(),89);
  await box.locator('input[type=search]').fill('Lantern Marsh');
  assert.equal(await rows.count(),1);
  await letter('B').click();
  await key(3).click();
  await box.waitFor({state:'detached',timeout:2000});
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  // Changing sides retires the previous scenery over the 1.65 s runout.
  await step(2.2);
  assert.equal(await record(),pressingFor('B3'));
  await page.keyboard.press('e');
  await box.waitFor({timeout:3000});
  const play=box.locator('[data-st=play]');
  const clock=()=>page.evaluate(()=>{const n=waypoint.city.night;return [n.frame.time,n.conductor.paused]});
  const before=await clock();
  await pull(play,-33);
  await step(.15);
  const seek=await clock();
  assert(seek[0]>before[0]+4 && !seek[1],JSON.stringify({before,seek}));
  await play.click();
  await step(.15);
  assert((await clock())[1],'Tap toggles playback');
  await pull(play,-23);
  await step(.15);
  assert((await clock())[1],'Seeking on a held record must keep it held');
  await box.locator('input[type=search]').fill('A2');
  await page.keyboard.press('Enter');
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await step(2.2);
  assert.equal(await record(),pressingFor('A2'));
  console.log('Cabinet · 89 strips · lever travel · letter and number · platter scrub · search and keyboard');
}, {}, false, false);
