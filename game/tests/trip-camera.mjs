import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p, url) => {
  const key = async (c) => p.keyboard.press(c);
  const click = (k) =>
    p
      .locator('[data-city="' + k + '"]:visible')
      .first()
      .click({ timeout: 5800 });
  const count = () => p.evaluate(() => waypoint.city.album.frames.length);
  const shot = () => p.evaluate(() => waypoint.draw());
  const ready = () => p.waitForFunction(() => !!window.waypoint, {}, { timeout: 30000 });
  const start = await p.evaluate(() => {
    let c = waypoint.city;
    c.start(0, 0, 72, undefined, false, 'local');
    c.act('bags');
    c.duty.foot.window(1);
    waypoint.run(100, () => c.duty.bus.v > 5);
    waypoint.draw();
    return [c.duty.time, c.duty.s, c.street.camera.fov, c.duty.foot.yaw];
  });
  await key('Slash');
  assert.equal(await p.evaluate(() => waypoint.city.page), 'viewfinder');
  await shot();
  await click('selector');
  await click('selector');
  await click('assist');
  await key('KeyL');
  await click('negative');
  await p.mouse.move(650, 340);
  await p.mouse.down();
  await p.mouse.move(680, 377, { steps: 4 });
  await p.mouse.up();
  const info = await p.evaluate(() => {
    waypoint.run(21);
    waypoint.draw();
    const c = waypoint.city;
    return [c.duty.time, c.duty.s, c.street.camera.fov, c.duty.foot.yaw, waypoint.renderer.domElement.width];
  });
  assert.ok(info[2] < start[2] - 5);
  assert.equal(info[3], start[3]);
  assert.deepEqual(info.slice(0, 2), start.slice(0, 2));
  await click('expose');
  await p.waitForFunction(() => waypoint.city.album.frames.length === 1, {}, { timeout: 18000 });
  const test = await p.evaluate(async () => {
    const c = waypoint.city,
      q = c.album.frames[0],
      photo = new Image();
    photo.src = q.jpeg;
    await photo.decode();
    const k = document.createElement('canvas');
    k.width = 20;
    k.height = 10;
    const g = k.getContext('2d');
    g.drawImage(photo, 0, 0, 20, 10);
    const colors = new Set(g.getImageData(0, 0, 20, 10).data.filter((_, i) => !(i % 4)));
    return [
      q.negative,
      q.subject,
      c.album.saved,
      photo.width,
      photo.height,
      colors.size,
      waypoint.renderer.domElement.width,
    ];
  });
  assert.equal(test[1], 'Reservoir walk', 'label the stop being photographed, not the next call');
  assert.equal(test[2], true);
  assert.ok(test[3] >= 1390 && test[4] > 775 && test[5] > 12 && test[6] === info[4], test);
  await click('roll');
  await click('print-0');
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }), click('postcard')]);
  assert.match(file.suggestedFilename(), /^Waypoint-13M-.+\.jpg$/);
  assert.equal(await file.failure(), null);
  await key('Escape');
  await key('Escape');
  await key('Slash');
  assert.equal(await p.evaluate(() => waypoint.city.live), true);
  await p.evaluate(() => {
    waypoint.run(0.05);
    waypoint.draw();
  });
  const time = await p.evaluate(() => waypoint.city.duty.time);
  assert.ok(time > start[0] && time - start[0] < 0.091);
  await p.goto(url + '#album', { waitUntil: 'domcontentloaded' });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await p.waitForFunction(() => waypoint.city.album.frames.length === 1, {}, { timeout: 18000 });
  await p.setViewportSize({ width: 390, height: 844 });
  await click('print-0');
  await click('forget');
  await click('cancel-print');
  assert.equal(await count(), 1);
  await click('forget');
  await click('confirm-print');
  await p.waitForFunction(() => !waypoint.city.album.frames.length);
  await click('dismiss');
  assert.equal(await p.evaluate(() => waypoint.city.page), 'dispatch');
  await p.evaluate(() => {
    waypoint.city.start(1, 1, 11);
    waypoint.run(2);
    waypoint.draw();
    waypoint.city.pause();
  });
  await click('shutter');
  await click('expose');
  await p.waitForFunction(() => !!waypoint.city.album.frames.length);
  const portrait = await p.evaluate(async () => {
    const frame = waypoint.city.album.frames[0];
    const i = new Image();
    i.src = frame.jpeg;
    await i.decode();
    return [i.width, i.height, frame.route, frame.subject];
  });
  assert.ok(portrait[0] < portrait[1] && portrait[2] === '13P');
  await click('dismiss');
  assert.equal(await p.evaluate(() => waypoint.city.page), 'overview');
  console.log(
    'Trip camera from window seat and cab, tab reload, guarded removal, JPEG, frozen framing and resume',
    JSON.stringify({ start, info, test, portrait }),
  );
});
