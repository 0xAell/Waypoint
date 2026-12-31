// A standing person has to be solid whether the curb is rendered at
// 20, 60 or 120 Hz. A crowd arriving late must never jerk the camera.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const samples = await page.evaluate(() => {
    const c = waypoint.city;
    c.start(2, 0, 7, undefined, false, 'local');
    const d = c.duty,
      w = d.foot.walk;
    const { x, z } = d.route.at(d.route.stops[4]);
    w.cars = undefined;
    const here = w.here;
    w.neighbours = () => [{ x, z }];
    const output = [];
    for (const hz of [20, 30, 60, 120])
      for (const speed of [1.98, 4.36]) {
        const dt = 1 / hz;
        here.x = x;
        here.z = z + 1.28;
        for (let i = 0; i < hz; i++) w.move(0, -speed * dt, dt);
        const stop = here.z - z;
        for (let i = 0; i < hz; i++) w.move(0.81 * speed * dt, -0.54 * speed * dt, dt);
        const around = here.x - x;
        here.x = x - 0.201;
        here.z = z;
        const push = w.move(0, 0, dt);
        output.push({ hz, speed, stop, around, push });
      }
    return output;
  });
  console.table(samples);
  for (const { hz, stop, around, push } of samples) {
    assert(stop >= 0.489 && stop < 0.61, 'Crossed a standing person at ' + hz + ' Hz');
    assert(around > 1.32, 'Unable to move tangentially past a pedestrian');
    assert(push > 0 && push * hz <= 1.25, 'A passing crowd shoved the camera');
  }
  assert(Math.max(...samples.map(s => s.stop)) - Math.min(...samples.map(s => s.stop)) < 0.001);
});
