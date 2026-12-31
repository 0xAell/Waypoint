// World-space contact on the curved sidewalk. Measure an entire stance
// from first plant to toe-off; a gliding ankle can look fine frame by frame.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const facts = await page.evaluate(async () => {
    const { city: c, THREE: T } = waypoint;
    c.start(2, 0, 7, undefined, false, 'local');
    const { FIFTH, elevation } = await import('/src/manhattan/line.ts');
    const d = c.duty,
      n = c.street.neighbors,
      pavement = d.foot.walk.promenade;
    const boot = new T.Vector3();
    n.pavement = pavement;
    let slip = 0,
      samples = 0,
      people = 0,
      passing = 0,
      segments = 0;
    for (let i = 0; i < 19; i++) {
      const row = n.pool[i],
        a = row.local;
      const course = pavement.track(75 + (i % 5), FIFTH, i, row);
      if (!course?.length) continue;
      const eye = { active: true };
      course.read(0.5, eye);
      eye.y = elevation(eye.z) + 0.17;
      let passed = false;
      const planted = new Map();
      const t = Math.ceil(a.seed / a.period) * a.period - a.seed + 0.5 * a.traverseTime;
      for (let f = -90; f <= 90; f++) {
        n.render(d.bus, t + f / 24, false, false, false, false, eye);
        if (!row.root.visible) throw Error('Lost the local walker');
        row.root.updateMatrixWorld(true);
        if (course.pass) passed = true;
        for (const leg of a.legs) {
          if (!leg.planted) {
            planted.delete(leg);
            continue;
          }
          leg.boot.getWorldPosition(boot);
          if (!planted.has(leg)) {
            planted.set(leg, boot.clone());
            segments++;
          }
          const point = planted.get(leg);
          slip = Math.max(slip, point.distanceTo(boot));
          samples++;
        }
      }
      if (passed) passing++;
      people++;
    }
    return { slip, samples, people, passing, segments };
  });
  console.log(facts);
  assert(facts.people >= 9 && facts.passing > 2 && facts.samples > 1200 && facts.segments > 120);
  assert(facts.slip < 0.003, 'A planted boot slid more than three millimetres');
});
