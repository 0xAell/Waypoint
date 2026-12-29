import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Clearing the first boarding at different instants used to produce a
// sudden stop on amber that disappeared if the camera was changed first.
await shift(async (p) => {
  const logs = await p.evaluate(() => {
    const { city: c, run, input } = waypoint;
    c.training = c.steering = true;
    const out = [];
    for (const [delay, weather] of [
      [0, 0],
      [0.18, 0],
      [0.8, 0],
      [0, 1],
      [0.4, 1],
      [0, 3],
      [2.9, 3],
      [5, 0],
      [8, 0],
      [22, 0],
    ]) {
      c.start(0, weather, 7, undefined, false, 'local');
      const d = c.duty,
        b = d.bus;
      run(delay);
      c.act('doors');
      run(0.3);
      c.act('doors');
      run(60, () => d.status === 'approach');
      input.stick.forward = 1;
      let lon = 0,
        lat = 0,
        safety = 0;
      run(137, () => {
        lon = Math.min(lon, b.gLong);
        lat = Math.max(lat, Math.abs(b.gLat));
        if (d.safety !== undefined) safety++;
        return d.gap.exact && Math.abs(b.v) < 0.02;
      });
      input.stick.forward = 0;
      out.push({
        delay,
        weather,
        exact: d.gap.exact,
        time: d.time,
        lon,
        lat,
        safety,
        rough: d.rough,
        red: d.red,
        missed: d.missed,
        contacts: d.crashes,
      });
    }
    return out;
  });
  for (const v of logs) {
    assert.ok(v.exact && v.time < 125, JSON.stringify(v));
    assert.equal(v.safety + v.red + v.missed + v.contacts + v.rough, 0, JSON.stringify(v));
  }
  console.log(
    logs.length,
    'timed departures and accurate calls, minimum longitudinal acceleration',
    Math.min(...logs.map((r) => r.lon)),
  );
});
