import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

// Walk to the porch, turn on the spot and click the real coach. No
// shortcuts through the railings, no snap to the step, no second click.
await winter(async (page, go) => {
  const move = async (key, s) => {
    await page.keyboard.down(key);
    await go(s);
    await page.keyboard.up(key);
    await go(0.21);
  };
  const status = () =>
    page.evaluate(() => {
      const d = waypoint.city.duty,
        w = d.foot.walk;
      return {
        x: w.x,
        z: w.z,
        active: w.active,
        s: w.distance,
        auto: w.returning,
        board: d.foot.returnToStep,
        cross: d.foot.crossingStep,
        place: w.place,
        bus: [d.bus.x, d.bus.z],
      };
    });
  const faceCoach = async (lane = 0) => {
    const result = await page.evaluate(lane => {
      const g = waypoint,
        c = g.city,
        d = c.duty,
        w = d.foot.walk,
        cam = c.street.camera;
      const end = new g.THREE.Vector3(1.216, 1.522, lane).applyMatrix4(d.model.body.matrixWorld);
      w.heading = Math.atan2(w.x - end.x, w.z - end.z);
      w.tilt = -0.055;
      g.run(0.21);
      g.draw();
      const hitAt = p => {
        const q = p.clone().project(cam),
          x = ((1 + q.x) * innerWidth) / 2,
          y = ((1 - q.y) * innerHeight) / 2;
        const tag = c.night.saloon.cabinets.buttons.hit(d, cam, x, y);
        return [x, y, typeof tag === 'string' ? tag : ''];
      };
      const row = [];
      for (let j = -5; j <= 5; j += 0.25) {
        const loc = new g.THREE.Vector3(1.224, 1.521, j).applyMatrix4(d.model.body.matrixWorld);
        row.push(hitAt(loc));
      }
      return {
        center: hitAt(end),
        row,
        sky: hitAt(new g.THREE.Vector3(1.216, 5, lane).applyMatrix4(d.model.body.matrixWorld)),
      };
    }, lane);
    const { width, height } = page.viewportSize();
    const inFrame = ([x, y]) => x > 6 && x < width - 6 && y > 6 && y < height - 6;
    assert.ok(inFrame(result.center));
    assert.equal(result.sky[2], '');
    return { ...result, row: result.row.filter(inFrame) };
  };
  const origin = await status();
  await move('w', 12.71);
  assert.equal((await status()).place, 'Night Office');
  const inside = await faceCoach(-3.51);
  assert.ok(
    inside.row.every(r => r[2] === ''),
    'No boarding through the wall of the office',
  );
  // Aim the return walk down the front path.
  await page.evaluate(() => {
    const w = waypoint.city.duty.foot.walk;
    w.heading = -Math.PI / 2;
    w.tilt = -0.06;
    waypoint.draw();
  });
  await move('w', 3.24);
  const start = await status();
  assert.notEqual(start.place, 'Night Office');
  assert.ok(start.s > 16 && start.s < 19, JSON.stringify(start));
  const tapPoint = async () => {
    const { row } = await faceCoach();
    const windows = row.filter(r => r[2] === 'approach');
    console.log('Coach profile', windows.length, 'of', row.length);
    assert.ok(windows.length > 20, 'Tap the profile of the coach from the porch');
    const [x, y] = windows[Math.floor(0.5 * windows.length)];
    return [x, y];
  };
  const [x, y] = await tapPoint();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 39, y - 4, { steps: 4 });
  await page.mouse.up();
  await go(0.24);
  assert.equal((await status()).auto, false, 'A drag only changes the view');
  await page.mouse.click(...(await tapPoint()));
  await go(0.56);
  const returning = await status();
  assert.ok(returning.active && returning.auto && returning.board && returning.s > 14);
  await move('a', 0.18);
  assert.ok(!(await status()).auto && !(await status()).board, 'Movement takes over immediately');
  await page.mouse.click(...(await tapPoint()));
  const result = await page.evaluate(() => {
    const g = waypoint,
      c = g.city,
      f = c.duty.foot,
      w = f.walk,
      cam = c.street.camera;
    const pos = cam.position.clone(),
      aim = cam.quaternion.clone();
    let peak = 0,
      spin = 0,
      step = false,
      sec = 0;
    for (let i = 0; i < 435; i++) {
      g.run(1 / 30);
      g.draw();
      sec = (i + 1) / 30;
      peak = Math.max(peak, cam.position.distanceTo(pos) * 30);
      spin = Math.max(spin, cam.quaternion.angleTo(aim) * 30);
      pos.copy(cam.position);
      aim.copy(cam.quaternion);
      step ||= f.crossingStep;
      if (!w.active && !f.crossingStep) break;
    }
    return { peak, spin, step, sec };
  });
  const end = await status();
  console.log({ origin, start, returning, result, end });
  assert.deepEqual(end.bus, origin.bus);
  assert.ok(result.step && !end.active && !end.cross);
  assert.ok(result.peak < 4.2 && result.spin < 3.97, JSON.stringify(result));
  assert.ok(result.sec > 5 && result.sec < 12);
});
