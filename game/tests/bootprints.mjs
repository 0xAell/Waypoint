import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const marks = await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    c.start(0, 3, 7, undefined, false, 'local');
    c.act('bags');
    run(51);
    draw();
    const D = c.duty.district,
      weather = D.weather;
    const road = weather.marks,
      matrix = new T.Matrix4(),
      pos = new T.Vector3();
    let low = 1,
      high = -1;
    for (let i = 0; i < road.count; i++) {
      road.getMatrixAt(i, matrix);
      pos.setFromMatrixPosition(matrix);
      const y = pos.y - c.duty.bus.terrain.ground(pos.x, pos.z);
      high = Math.max(high, y);
      low = Math.min(low, y);
    }
    const winter = { count: road.count, high, low, spray: weather.mist.count };
    const visits = [];
    const origin = c.duty.foot.audio;
    const prior = origin.fx;
    origin.fx = (effect, pitch) => visits.push([effect, pitch]);
    for (const ground of ['water', 'snow', 'stone']) c.duty.foot.walk.cue(ground, 0.56);
    origin.fx = prior;
    c.start(0, 0, 1, undefined, false, 'local');
    run(0.08);
    draw();
    return { winter, visits, dry: weather.tracksLaid };
  });
  console.log('Rear wheel treads and surface foley', marks);
  assert(marks.winter.count > 32 && marks.winter.spray > 0);
  assert(marks.winter.high < -0.071 && marks.winter.low > -0.163, 'New tread starts above the lane');
  assert.equal(marks.dry, 0);
  assert.deepEqual(
    marks.visits.map((r) => r[0]),
    ['slush', 'crunch', 'step'],
  );
});
