// A passing glance should be brief, ease in and out and leave both
// footwear and a held drink alone. Exercise the same real pavement pool.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async page => {
  const report = await page.evaluate(() => {
    const { city: c } = waypoint;
    c.start(2, 0, 7, undefined, false, 'local');
    const d = c.duty,
      n = c.street.neighbors;
    const bus = d.bus;
    n.birds = undefined;
    n.pavement = undefined;
    let still = 0,
      seen = 0,
      looks = 0,
      off = 0,
      watched = 0,
      wrong = 0,
      drinks = 0,
      pupil = 0,
      drift = 0,
      arc = 0;
    for (const s of d.route.stops) {
      const p = d.route.at(s);
      n.render(bus, 1, false, false, false, false, p);
      const found = n.pool.filter(
        ({ local, root, walking }) => root.visible && !walking && Math.abs(local.place.z - p.z) < 40,
      );
      for (const { local: a, root } of found) {
        const { x, y, z, yaw } = a.place;
        const face = yaw + 0.483;
        const pose = (t, front, active, inside = false, reduced = false) => {
          const eye = { x: x - front * Math.sin(face), z: z - front * Math.cos(face), y, active, inside };
          n.render(bus, t, false, false, reduced, false, eye);
          if (!root.visible || Math.hypot(x - a.place.x, z - a.place.z) > 0.001)
            throw Error('Place changed during a close-up');
          pupil = Math.max(pupil, Math.abs(a.pupils.rotation.y));
          const contact = a.task === 'tea' && Math.sin((a.seed + t) * 0.74) > 0.88;
          if (contact) {
            const lip = a.onHead(0, -0.065, -0.115);
            const rim = new waypoint.THREE.Vector3(0, 0.083, 0.049)
              .applyQuaternion(a.prop.quaternion)
              .add(a.prop.position);
            drinks++;
            drift = Math.max(drift, lip.distanceTo(rim));
          }
          return a.head.rotation.y;
        };
        let previous;
        for (let k = 0; k < 241; k++) {
          const t = k / 20;
          const plain = pose(t, 1.6, false);
          const delta = pose(t, 1.6, true) - plain;
          if (
            Math.abs(pose(t, -1.6, true) - plain) > 0.00001 ||
            Math.abs(pose(t, 1.6, true, true) - plain) > 0.00001 ||
            Math.abs(pose(t, 6, true) - plain) > 0.00001
          )
            wrong++;
          if (previous !== undefined) arc = Math.max(arc, Math.abs(delta - previous));
          previous = delta;
          if (delta > 0.03) looks++;
          if (delta < -0.001) wrong++;
          if (Math.abs(delta) < 0.0001) off++;
          watched++;
        }
        if (Math.abs(pose(9, 1.6, true, false, true) - pose(9, 1.6, false, false, true)) < 0.00001) still++;
        seen++;
      }
      if (seen >= 7 && drinks) break;
    }
    return { seen, looks, off, wrong, drinks, pupil, drift, arc, watched, still };
  });
  console.log(report);
  assert(report.seen >= 4 && report.drinks > 50);
  assert(report.looks > 0.12 * report.watched && report.off > 0.38 * report.watched);
  assert.equal(report.still, report.seen);
  assert.equal(report.wrong, 0);
  assert(report.arc < 0.085 && report.pupil < 0.04);
  assert(report.drift < 0.001);
});
