import { checkPrint } from './prints.mjs';
import assert from 'node:assert/strict';

export async function lendingLibrary(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await page.evaluate(() => {
    j.browse(0);
    r(1.5);
    waypoint.draw();
    window.b = j.world.bus.reader;
    window.pointOn = (target, x = 0, y = 0, z = 0) => {
      const p = target.position.clone().set(x, y, z);
      target.localToWorld(p);
      p.project(j.world.camera);
      return [(p.x + 1) * innerWidth * 0.5, (1 - p.y) * innerHeight * 0.5];
    };
  });
  const copy = '.night-copy';
  const press = (code) => page.locator(copy + ' [data-do="' + code + '"]').tap();
  const state = () => page.evaluate(() => [j.cue, b.leaf.second, b.leaf.zoom, j.pass.reader]);
  await checkButtons(page, copy, layouts);
  await page.evaluate(() => document.documentElement.style.setProperty('--cap-scale', '1.35'));
  await checkButtons(page, copy, layouts);
  await page.setViewportSize({ width: 390, height: 844 });
  await press('find:2');
  const cat = await page.evaluate(() => {
    until('reader');
    r(1.702);
    waypoint.draw();
    return pointOn(b.animal.skin.head);
  });
  await page.touchscreen.tap(...cat);
  const reaction = await page.evaluate(() => {
    const first = b.cheek;
    r(0.31);
    if (!b.purring || b.pet()) throw Error('Expected a single stroke');
    r(0.61);
    const angle = b.animal.skin.head.rotation.z;
    r(1.38);
    const second = b.pet();
    r(0.92);
    const other = b.animal.skin.head.rotation.z;
    return { gap: Math.abs(angle - other), both: second && b.cheek === -first, noDuplicate: j.caption.hidden };
  });
  assert.ok(reaction.gap > 0.18 && reaction.both && reaction.noDuplicate, JSON.stringify(reaction));
  await press('read:0');
  assert.deepEqual(await state(), ['page', false, false, 1]);
  await press('zoom-book');
  const place = await page.evaluate(() => {
    r(1.041);
    waypoint.draw();
    const p = b.atlas.group;
    return [0.2, 0.07, -0.193].map((x) => pointOn(p, x, 0, 0.054));
  });
  await page.mouse.move(...place[0]);
  await page.mouse.down();
  await page.mouse.move(...place[1], { steps: 4 });
  const angle = await page.evaluate(() => {
    r(0.125);
    return b.move;
  });
  assert.ok(angle > 0.2 && angle < 0.6, 'Held halfway ' + angle);
  await page.mouse.move(...place[2], { steps: 5 });
  await page.mouse.up();
  assert.deepEqual(await state(), ['page2', true, true, 1]);
  await page.evaluate(() => r(1));
  await page.touchscreen.tap(...place[2]);
  assert.deepEqual(await state(), ['page', false, true, 1]);
  await page.evaluate(() => r(1));
  await page.mouse.move(...place[0]);
  await page.mouse.down();
  await page.mouse.move(...place[1]);
  await page.keyboard.press('p');
  await page.mouse.up();
  await page.keyboard.press('p');
  await page.evaluate(() => r(1));
  assert.equal(await page.evaluate(() => b.move), 0, 'Pausing should let go of the page');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('z');
  assert.deepEqual(await state(), ['page2', true, false, 1]);
  await checkButtons(page, copy, layouts);
  await page.keyboard.press('ArrowLeft');
  assert.deepEqual(await state(), ['page', false, false, 1]);
  await page.keyboard.press('Enter');
  await page.evaluate(() => r(1));
  await page.keyboard.press('Enter');
  assert.deepEqual(await state(), ['cat', false, false, 2]);
  await checkButtons(page, copy, layouts);
  await press('find:0');
  await page.evaluate(() => until('reader'));
  await press('find:1');
  await page.evaluate(() => {
    until('reader');
    r(2);
  });
  assert.equal(await page.locator(copy + ' [data-do="scratch"]').isVisible(), false);
  await page.evaluate(() => r(8));
  assert.equal(await page.locator(copy + ' [data-do="scratch"]').isVisible(), true);
  assert.deepEqual(await state(), ['curled', false, false, 4]);
  const wait = page.waitForEvent('download');
  await press('copy-book');
  const copyOf = await wait;
  assert.match(copyOf.suggestedFilename(), /The Night Reader - Foldout\.jpg/);
  assert.equal(await copyOf.failure(), null);
  await checkPrint(copyOf, [3204, 2448]);
  await copyOf.delete();
  await page.keyboard.press('f');
  assert.ok(await page.evaluate(() => b.purring));
  await page.evaluate(() => document.documentElement.style.removeProperty('--cap-scale'));
  console.log(
    'Lending desk · visit to tea · touch both cheeks · two-way page drag and pause · ' + layouts.length + ' layouts',
  );
}
