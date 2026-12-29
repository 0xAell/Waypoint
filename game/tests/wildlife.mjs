import { printSize } from './prints.mjs';
import assert from 'node:assert/strict';

export async function wildlife(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) j.pass.complete(i);
    j.arrive(3);
    act('walk');
    act('go:5');
    until('talk');
    act('try');
    until('game');
    r(1);
    waypoint.draw();
  });
  const open = [
    ...layouts,
    [720, 720],
    [540, 600],
    [674, 680],
    [520, 460],
    [640, 468],
    [480, 612],
    [550, 768],
    [960, 540],
  ];
  await checkButtons(page, '.sky-camera', open);
  const initial = page.viewportSize();
  let poses = 0;
  for (const [width, height] of open) {
    await page.setViewportSize({ width, height });
    const check = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      r(0.11);
      const w = j.world,
        cam = j.workshop;
      const controls = Array.from(document.querySelectorAll('.sky-camera :is(button,.sky-brand,.lens-counter)')).map(
        (e) => e.getBoundingClientRect(),
      );
      const results = [];
      const hit = (f, b) => f.left < b.right && f.right > b.left && f.bottom > b.top && f.top < b.bottom;
      for (let n = 0; n < 28; n++) {
        w.whales.forEach((b) => b.circle((n * Math.PI * 2) / (28 * 0.346), w.camera.aspect));
        const pod = w.whales.map((_, i) => w.sight(i));
        for (const [i, shape] of pod.entries()) {
          if (!shape.visible || controls.some((b) => hit(shape, b))) results.push([n, i, 'behind controls']);
          cam.tracking = i;
          cam.lens();
          const label = document.querySelector('.range-name');
          if (label.style.visibility !== 'hidden') {
            const b = label.getBoundingClientRect();
            if (controls.some((e) => hit(b, e)) || pod.some((s, id) => id !== i && hit(s, b)))
              results.push([n, i, 'misplaced label']);
          }
        }
      }
      return results.slice(0, 4);
    });
    assert.deepEqual(check, [], width + 'x' + height + ' ' + JSON.stringify(check));
    poses += 28 * 3;
  }
  await page.setViewportSize(initial);
  await page.evaluate(() => {
    r(0.419);
    j.key('KeyR');
    r(0.118);
  });
  const take = async (id) => {
    const a = page.locator('[data-whale="' + id + '"]');
    await a.tap();
    // Mouse travel from the contact print to the shutter preserves tracking.
    await page.mouse.move(324, 308, { steps: 3 });
    assert.equal(await a.getAttribute('aria-pressed'), 'true');
    await page.locator('.shutter').click();
    await page.evaluate(() => {
      waypoint.draw();
      r(0.07);
    });
    await a.locator('img').evaluate(async (im) => {
      await im.decode();
      if (im.naturalWidth < 640) throw Error('Small contact print');
    });
  };
  await take(0);
  await page.evaluate(() => {
    window.earlier = j.world.album.contact(0);
    r(1.33);
  });
  await take(0);
  assert.ok(await page.evaluate(() => j.world.album.contact(0) !== earlier && j.workshop.entered.length === 1));
  await page.locator('.sky-camera .tip').tap();
  assert.equal(await page.evaluate(() => j.workshop.marked), 1);
  await page.keyboard.press('e');
  await page.evaluate(() => {
    waypoint.draw();
    r(0.12);
  });
  assert.equal(await page.locator('.printed img').count(), 2);
  const point = await page.evaluate(() => {
    const s = j.world.sight(2);
    return [(s.left + s.right) * 0.5, (s.top + s.bottom) * 0.5];
  });
  await page.touchscreen.tap(...point);
  await page.evaluate(() => {
    waypoint.draw();
    r(1.324);
  });
  assert.ok(
    await page.evaluate(
      () =>
        j.pass.served.has(5) &&
        j.phase === 'talk' &&
        document.querySelector('.dave-proof')?.src === j.world.album.contact(2),
    ),
  );
  await page.evaluate(() => {
    act('walk');
    act('book');
    act('tab:1');
    act('plate:2');
  });
  await checkButtons(page, '.lightbox', open);
  const saving = page.waitForEvent('download');
  await page.locator('.save-whale').tap();
  const file = await saving;
  assert.equal(file.suggestedFilename(), 'Waypoint - Minnow.jpg');
  const read = await file.createReadStream(),
    bytes = [];
  for await (const chunk of read) bytes.push(chunk);
  printSize(Buffer.concat(bytes));
  assert.equal(
    Buffer.concat(bytes).toString('base64'),
    await page.evaluate(() => j.world.album.prints[2].split(',')[1]),
  );
  await file.delete();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('.field-notes b').innerText(), 'Velvet');
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    act('walk');
    window.developed = j.world.album.prints.slice();
    j.talk(5);
    j.play();
    r(0.639);
  });
  await take(2);
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => j.phase === 'walk' && j.world.album.prints.every((s, i) => s === developed[i])));
  console.log(
    'Whale photographs · ' +
      poses +
      ' projected poses, ' +
      open.length +
      ' layouts, tap, follow, individual retake, handover, JPEG export and interrupted roll passed.',
  );
}
