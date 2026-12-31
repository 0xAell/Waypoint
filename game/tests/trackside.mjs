import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (p) => {
  const checks = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 245, undefined, false, 'local');
    c.act('bags');
    c.act('exit');
    const d = c.duty;
    run(42, () => d.relief.position === 'street');
    const w = d.foot.walk,
      park = d.district.park;
    const { drive, runLoop } = await import('/src/park/tracks.ts');
    if (!park.people) throw Error('No park users');
    let axes = 0,
      feet = 0,
      grips = 0,
      pets = 0,
      fast = 0,
      worst = 0;
    for (const [course, s] of [
      [drive, 2670],
      [runLoop, 627],
      [drive, 2780],
    ]) {
      const { x, z, y } = course.at(s);
      Object.assign(w.here, { x, z });
      Object.assign(w, { rise: y, heading: 0.3, tilt: -0.084 });
      for (let i = 0; i < 48; i++) {
        run(0.065);
        if (i % 6 === 0) draw();
        else park.people.render(w.x, w.z, d.roadTime, false, false, false, false);
        for (const a of park.people.actors) {
          if (!a.mesh.visible) continue;
          const { person: p, bike } = a;
          if (!a.mesh.skeleton.bones.includes(p.pupils)) throw Error('Missing park visitor eyes');
          if (p.dog) {
            pets++;
            continue;
          }
          if (bike) {
            fast++;
            const angle = bike.crank.rotation.x;
            if (!Number.isFinite(angle)) throw Error('Crank');
            for (const [index, leg] of p.legs.entries()) {
              const shoe = leg.boot.position,
                pedal = bike.pedals[index].position;
              const offset = Math.hypot(shoe.x - pedal.x, shoe.y - pedal.y - 0.097, shoe.z - pedal.z - 0.044);
              if (offset > 0.003) throw Error('Lost pedal by ' + offset + ' m');
            }
            for (const arm of p.arms) {
              const grip = arm.hand.position;
              if (grip.distanceTo(bike.grip[arm.side < 0 ? 0 : 1]) < 0.004) grips++;
            }
          }
          for (const leg of p.legs) {
            const top = leg.thigh.position.distanceTo(leg.shin.position);
            const lower = leg.shin.position.distanceTo(leg.boot.position);
            worst = Math.max(worst, Math.abs(top - 0.42), Math.abs(lower - 0.411));
            axes++;
            if (!bike && leg.planted) feet++;
          }
        }
      }
    }
    draw();
    // Stand in each half of each lane as traffic passes. Measure from
    // the front/rear axle as well as the rider so the wheel can't clip a leg.
    let clearance = Infinity,
      passes = 0,
      maxStep = 0;
    for (const [road, group, n, lap] of [
      [drive, 0, 25, 36],
      [drive, 0, 30, 36],
      [runLoop, 1, 9, 18],
      [runLoop, 1, 12, 18],
    ]) {
      const speed = group ? 2.77 : 5.715;
      const i = (n % 6) + 6 * group;
      const a = park.people.actors[i];
      const lane = group ? (i % 2 ? -0.56 : 0.53) : i % 3 === 1 ? 1.9 : -0.76;
      const t = 33.4;
      const centre = (t * speed + (road.length / lap) * (n + 0.245 + 0.14 * Math.sin(2.57 * n + 1.744))) % road.length;
      for (const stand of [-1.2, -0.76, -0.4, 0, 0.4, 0.76, 1.2]) {
        const q = road.at(centre, lane + stand);
        let last;
        for (let k = -72; k <= 36; k++) {
          park.people.render(q.x, q.z, t + k / 30, false, false, false, false);
          if (!a.mesh.visible) throw Error('Approaching actor disappeared');
          const { x, z, yaw } = a.person.place;
          for (const l of group ? [0] : [-0.72, -0.35, 0, 0.35, 0.72])
            clearance = Math.min(clearance, Math.hypot(x + l * Math.sin(yaw) - q.x, z + l * Math.cos(yaw) - q.z));
          if (last) maxStep = Math.max(maxStep, Math.hypot(x - last.x, z - last.z));
          last = { x, z };
        }
        passes++;
      }
    }
    return { axes, feet, grips, pets, fast, worst, others: w.neighbours().length, clearance, passes, maxStep };
  });
  console.log(checks);
  assert.ok(checks.others > 0);
  assert.ok(checks.fast >= 48 && checks.grips === checks.fast * 2);
  assert.ok(checks.pets && checks.feet > 20);
  assert.ok(checks.worst < 0.004);
  assert.equal(checks.passes, 28);
  assert.ok(checks.clearance > 0.65 && checks.maxStep < 0.32);
});
