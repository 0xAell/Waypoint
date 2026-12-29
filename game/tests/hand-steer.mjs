import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    const { run, draw, input, city: c, THREE: T } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    c.steering = false;
    const d = c.duty;
    Object.assign(window, {
      run,
      draw,
      input,
      c,
      d,
      b: d.bus,
      point(x, y) {
        draw();
        const wheel = d.model.controls.wheel.parent;
        const v = new T.Vector3(x, y, 0).applyMatrix4(wheel.matrixWorld).project(c.street.camera);
        return [(v.x + 1) * innerWidth * 0.5, (1 - v.y) * innerHeight * 0.5];
      },
    });
    run(0.5);
    draw();
  });
  const hand = async () =>
    await p.evaluate(() => {
      run(0.97);
      draw();
      return [b.steer, input.lookX, input.lookY];
    });
  for (const [width, height] of [
    [1256, 768],
    [844, 390],
    [394, 844],
  ]) {
    await p.setViewportSize({ width, height });
    const [x, y] = await p.evaluate(() => {
      input.resetLook();
      run(1.1);
      return point(-0.174, 0.147);
    });
    assert(x > 3 && y > 2 && x < width && y < height, 'Grip outside viewport ' + [width, height, x, y]);
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + width * 0.21, y - 6, { steps: 4 });
    const raw = await hand();
    console.log(width, height, { x, y, raw });
    assert(
      raw[0] < -0.21 && Math.abs(raw[1]) + Math.abs(raw[2]) < 0.003,
      'Turning the wheel also turned the camera',
    );
    await p.mouse.up();
    await p.evaluate(() => run(0.85));
    const released = await hand();
    assert(Math.abs(released[0]) < 0.006, 'Unreleased wheel');
    await p.mouse.move(width * 0.44, height * 0.32);
    await p.mouse.down();
    await p.mouse.move(width * 0.23, height * 0.32);
    await p.mouse.up();
    const look = await hand();
    assert(look[1] > 0.06 && Math.abs(look[0]) < 0.01, 'Normal look drag lost');
  }
  await p.setViewportSize({ width: 1075, height: 770 });
  // Pull the side of the wheel down and follow the circle. The same
  // gesture on the other side must turn it in the opposite direction.
  for (const side of [-1, 1]) {
    const arc = await p.evaluate((side) => {
      input.resetLook();
      run(0.9);
      draw();
      return Array.from({ length: 25 }, (_, i) => {
        const a = (i * Math.PI) / 48;
        return point(side * 0.224 * Math.cos(a), -0.224 * Math.sin(a));
      });
    }, side);
    await p.mouse.move(...arc[0]);
    await p.mouse.down();
    for (const xy of arc.slice(1)) await p.mouse.move(...xy);
    const result = await hand();
    await p.mouse.up();
    console.log('Quarter turn', side, result);
    assert(Math.abs(result[0] + side * 0.099) < 0.004, 'The wheel must follow a bent path');
    assert(Math.abs(result[1]) + Math.abs(result[2]) < 0.0001, 'Wheel drag leaked into look');
    await p.evaluate(() => run(0.84));
  }
  const [x, y] = await p.evaluate(() => {
    input.resetLook();
    run(0.6);
    return point(0, 0);
  });
  await p.mouse.click(x, y);
  assert(
    await p.evaluate(() => {
      run(0.12);
      return d.model.controls.horn.lift > 0;
    }),
    'No horn press',
  );
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x - 125, y);
  await p.evaluate(() => {
    run(0.3);
    c.act('pause');
    c.act('pause');
    run(0.9);
  });
  await p.mouse.up();
  assert((await hand())[0] === 0, 'Wheel capture escaped pause');
});
