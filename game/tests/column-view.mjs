import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { shift } from './through-harness.mjs';
const folder = process.env.WAYPOINT_STILLS;
if (folder) mkdirSync(folder, { recursive: true });
await shift(async (page) => {
  const tick = (seconds = 0.5) =>
    page.evaluate((s) => {
      waypoint.run(s);
      waypoint.draw();
    }, seconds);
  const snap = async (name) => {
    if (folder) await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 95 });
  };
  const key = (k) =>
    page
      .locator('[data-city="' + k + '"]:visible')
      .first()
      .click({ timeout: 8500 });
  await page.evaluate(() => {
    waypoint.city.link('#wheel');
    if (!document.querySelector('.cl-wheel')) throw Error('Missing wheel drill');
  });
  await snap('card');
  await page.setViewportSize({ width: 360, height: 670 });
  await snap('card-phone');
  await page.setViewportSize({ width: 1366, height: 768 });
  await key('learn-wheel');
  await tick();
  const state = () =>
    page.evaluate(() => {
      const { city: c } = waypoint,
        d = c.duty,
        box = c.street.console;
      return {
        active: box.wheelView,
        stage: c.cab.road.querySelector('.ln-title').dataset.step,
        steer: d.bus.steer,
        speed: d.bus.v,
        brake: d.setBrake,
        actual: Math.round((d.model.wheel.rotation.z * 180) / Math.PI),
        label: c.cab.road.querySelector('.ln-title span').textContent,
      };
    });
  assert((await state()).active, 'Column view never opened');
  const point = (x, y, z = 0) =>
    page.evaluate(
      ([x, y, z]) => {
        const { city: c, THREE: T } = waypoint;
        const v = new T.Vector3(x, y, z)
          .applyMatrix4(c.duty.model.wheel.parent.matrixWorld)
          .project(c.street.camera);
        return [((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
      },
      [x, y, z],
    );
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [812, 375],
    [640, 360],
    [568, 320],
    [600, 600],
    [800, 640],
    [768, 1024],
    [390, 844],
    [320, 568],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    // Wait for the drawing buffer resize. In the deterministic harness, time
    // and rendering only advance when the test explicitly draws a frame.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await tick(0.05);
    const failures = await page.evaluate(() => {
      const { city: c, THREE: T } = waypoint,
        bad = [];
      const check = document.createElement('canvas');
      check.width = 48;
      check.height = 36;
      const context = check.getContext('2d');
      waypoint.draw();
      context.drawImage(waypoint.renderer.domElement, 0, 0, 48, 36);
      const rgb = context.getImageData(0, 0, 48, 36).data;
      let count = 0;
      for (let i = 0; i < rgb.length; i += 4) if (rgb[i] + rgb[i + 1] + rgb[i + 2] > 110) count++;
      if (count < 80) bad.push(['dark', count]);
      for (let n = 0; n < 48; n++) {
        const a = (n * Math.PI) / 24;
        const v = new T.Vector3(0.25 * Math.cos(a), 0.25 * Math.sin(a), 0.01)
          .applyMatrix4(c.duty.model.wheel.parent.matrixWorld)
          .project(c.street.camera);
        const x = ((1 + v.x) * innerWidth) / 2,
          y = ((1 - v.y) * innerHeight) / 2;
        const node = document.elementFromPoint(x, y);
        if (node?.tagName !== 'CANVAS') bad.push([n, node?.className]);
        for (const el of document.querySelectorAll('.ln-title,.ln-keys')) {
          const r = el.getBoundingClientRect();
          if (x > r.left - 4 && x < r.right + 4 && y > r.top - 4 && y < r.bottom + 4) bad.push([n, el.className]);
          if (r.left < -0.1 || r.right > innerWidth + 0.1 || r.bottom > innerHeight + 0.1)
            bad.push([el.className, 'outside']);
        }
      }
      return bad;
    });
    await snap(width + '-' + height);
    assert.deepEqual(failures.slice(0, 3), [], width + ' × ' + height + ' rim occlusion');
  }
  // On a phone the obvious handle is the cream stripe. Its first movement
  // is nearly horizontal. The parked close-up should still follow the arc.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await tick();
  const fingers = await page.context().newCDPSession(page);
  await fingers.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  const touch = async (type, angle = 0) => {
    const [x, y] = await point(0.228 * Math.sin(angle), 0.228 * Math.cos(angle));
    await fingers.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }],
    });
  };
  await touch('touchStart');
  for (let i = 1; i <= 12; i++) {
    await touch('touchMove', (i * Math.PI) / 24);
    await tick(0.08);
  }
  // Chromium coalesces touchmove events until the next compositor frame.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await tick(0.36);
  const band = await state();
  console.log('Touch from twelve to three', band.actual);
  assert(
    Math.abs(band.actual + 90) <= 2,
    'The stripe should track a fingertip through a quarter turn, got ' + band.actual,
  );
  assert.equal(band.stage, '0', 'Turning right first should not complete the left turn');
  assert.match(await page.locator('.looking-wheel .ln-title strong').textContent(), /Centre first/);
  await snap('three');
  for (let i = 13; i <= 48; i++) {
    await touch('touchMove', (i * Math.PI) / 24);
    await tick(0.08);
  }
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await tick(0.4);
  const lap = await state();
  assert(Math.abs(lap.actual + 360) <= 2, 'A whole turn must stay wound on, got ' + lap.actual);
  assert.match(lap.label, /Right/);
  assert.equal(lap.stage, '0');
  await touch('touchEnd');
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  // A cold steering rack unwinds at 0.133 × 1.34 radians/s at the road
  // wheels. A full 360° at the column takes a little over two seconds.
  await tick(1.65);
  const partial = await state();
  assert(partial.actual < 0 && partial.actual > lap.actual, 'Unpowered rack must unwind progressively');
  await tick(0.8);
  assert.equal((await state()).actual, 0, 'Wheel should be straight before the next input');
  console.log('One turn held, returning, straight', lap.actual, partial.actual, 0);
  await fingers.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await fingers.detach();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await tick();
  const arc = async (side) => {
    const [x, y] = await point(side * 0.228, 0);
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let j = 1; j <= 16; j++) {
      const a = (j * Math.PI) / 32;
      await page.mouse.move(...(await point(side * 0.228 * Math.cos(a), -0.228 * Math.sin(a))));
      await tick(0.061);
    }
    await tick(0.35);
    const held = await state();
    await snap(side < 0 ? 'left' : 'right');
    console.log('Driver', held);
    assert(Math.abs(held.actual + side * 90) <= 2, 'Quarter turn must match the pointer');
    assert(held.label.includes(Math.abs(held.actual) + '°'));
    assert.equal(held.speed, 0);
    assert(held.brake);
    await page.mouse.up();
    await tick(1.65);
    return await state();
  };
  assert.equal((await arc(-1)).stage, '2');
  assert.equal((await arc(1)).stage, '4');
  await snap('done');
  await page.mouse.click(...(await point(0, 0, 0.05)));
  await tick(0.16);
  assert(await page.evaluate(() => waypoint.city.duty.model.controls.horn.lift > 0), 'Horn remains physical');
  await key('selector');
  await tick();
  assert.equal(await page.evaluate(() => waypoint.city.street.console.side), 1);
  await key('column');
  await tick();
  assert((await state()).active);
  await key('forward');
  await tick();
  assert(!(await state()).active);
  await key('desk');
  await tick(0.12);
  await key('column');
  await tick();
  await page.keyboard.down('w');
  await tick(0.32);
  await page.keyboard.up('w');
  assert(!(await state()).active, 'Driver looks up under power');
  assert(
    await page.evaluate(() => !waypoint.city.duty.gear.engine && waypoint.city.duty.setBrake && waypoint.city.duty.school.live),
    'Practice must preserve the cold start and brake',
  );
  console.log('12 cab sizes, horn, both arcs, return under power and practice interlocks');
});
