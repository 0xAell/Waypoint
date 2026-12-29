import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const results = await page.evaluate(async () => {
    const { city: c, draw, run, THREE: T } = waypoint;
    c.start(0, 0, 49, undefined, false, 'local');
    const d = c.duty,
      m = d.model,
      b = d.bus,
      w = m.controls.wheel;
    const axis = new T.Vector3(0, 0, 1),
      at = new T.Vector3(),
      base = new T.Matrix4(),
      frame = new T.Matrix4(),
      pad = new T.Vector3();
    const log = (x) => Math.round(x * 10000) / 10;
    const results = [];
    for (const ghost of [false, true]) {
      if (ghost) c.act('bags');
      m.handover(ghost);
      const p = ghost ? m.alternate : m.attendant;
      const dt = 1 / 60;
      let sink = 0,
        floating = 0,
        travel = 0,
        presses = 0,
        mismatch = 0,
        worst,
        fastest;
      const history = p.arms.map(() => new T.Vector3());
      let span = 0,
        miss = 0,
        loose = 0,
        checks = 0,
        reach = 0,
        left = -20,
        right = 20,
        apex = 0;
      for (let i = 0; i <= 600; i++) {
        b.steer = 0.66 * Math.sin((i / 109) * Math.PI);
        if (i === 202 || i === 296) m.controls.horn.tap();
        m.sync(b, dt, 0, d.gear);
        if (i % 80 === 20) draw();
        m.root.updateMatrixWorld(true);
        base.copy(w.matrixWorld).invert();
        let n = 0;
        left = Math.max(left, w.rotation.z);
        right = Math.min(right, w.rotation.z);
        for (const [index, a] of p.arms.entries()) {
          for (const s of [a.upper, a.lower]) span = Math.max(span, Math.abs(s.scale.y * 0.237 - 0.314));
          at.setFromMatrixPosition(a.tip.matrixWorld).applyMatrix4(base);
          const radius = Math.hypot(at.x, at.y);
          const dist = Math.hypot(radius - 0.23, at.z);
          if (dist < 0.001) n++;
          if (dist > 0.016) loose++;
          if (!m.controls.horn.lift && !m.controls.horn.reach) reach = Math.max(reach, dist);
          // Return to the non-spinning column for speed, otherwise a
          // still glove would be credited with the full wheel velocity.
          at.applyAxisAngle(axis, w.rotation.z);
          const velocity = history[index].distanceTo(at) / dt;
          if (i && velocity > travel) {
            travel = velocity;
            fastest = [i, index, log(dist), log(m.controls.horn.lift), m.controls.horn.reach];
          }
          history[index].copy(at);
          // Test every vertex in wheel space, including the open grip and
          // the sweep over the rim en route to the spring-loaded button.
          const pos = a.tip.children[0].geometry.attributes.position;
          frame.multiplyMatrices(base, a.tip.matrixWorld);
          let minimum = 1,
            near = 1,
            far = 1,
            lowest = 1;
          for (let j = 0; j < pos.count; j++) {
            at.fromBufferAttribute(pos, j).applyMatrix4(frame);
            const gap = Math.hypot(Math.hypot(at.x, at.y) - 0.23, at.z) - 0.018;
            minimum = Math.min(minimum, gap);
            if (at.z > 0.012) near = Math.min(near, gap);
            if (at.z < -0.012) far = Math.min(far, gap);
            if (at.z < lowest) {
              lowest = at.z;
              pad.copy(at);
            }
          }
          if (minimum < sink) {
            sink = minimum;
            worst = [i, index, log(dist), log(m.controls.horn.lift), m.controls.horn.reach];
          }
          if (dist < 0.00001) floating = Math.max(floating, near, far);
          if (index && m.controls.horn.touch === 1) {
            mismatch = Math.max(mismatch, pad.distanceTo(at.set(0, 0, m.controls.horn.height)));
            const touch = m.controls.shade.contact;
            if (
              !touch ||
              at.copy(touch.point).applyMatrix4(m.station.matrixWorld).applyMatrix4(base).distanceTo(pad) > 0.0001
            )
              throw Error('Horn thumb and contact shadow separated');
            presses++;
          }
          checks++;
        }
        if (!n) miss++;
        apex = Math.max(apex, Math.abs(p.face.root.rotation.z));
      }
      const turns = (left - right) / (2 * Math.PI);
      if (turns < 3 || turns > 4.2) throw Error('Insufficient turns ' + turns);
      if (miss || reach > 0.08 || span > 0.0001 || apex > 0.195 || loose < 45)
        throw Error('Grip geometry ' + JSON.stringify({ span, miss, reach, loose, apex, ghost }));
      results.push({
        sink: log(sink),
        floating: log(floating),
        travel,
        fastest,
        presses,
        mismatch: log(mismatch),
        worst,
        turns,
        span,
        miss,
        checks,
        reach,
        loose,
        apex,
        ghost,
      });
    }
    // Now repeat a real assisted turn. The small corrections close to the
    // apex used to trigger four large swings of one hand in under a second.
    const { latitude } = await import('/src/manhattan/line.ts');
    c.training = c.steering = true;
    c.start(0, 0, 7, undefined, false, 'local');
    const trip = c.duty,
      mark = latitude(79) - 34;
    c.act('bags');
    run(800, () => trip.index === 6 && trip.bus.z > mark);
    if (trip.index !== 6 || Math.abs(trip.bus.z - mark) > 0.4) throw Error('No turn at East 79th');
    c.act('bags');
    waypoint.input.stick.forward = 1;
    const arms = trip.model.attendant.hands.grips;
    const stamps = [-60, -60];
    let apex = 0,
      changes = 0;
    for (let i = 0; i < 900; i++) {
      const lifted = arms.map((h) => h.free);
      run(1 / 60);
      apex = Math.max(apex, Math.abs(trip.model.controls.wheel.rotation.z));
      for (const [j, h] of arms.entries()) {
        if (h.free && !lifted[j]) {
          if (i - stamps[j] < 24) throw Error('Unnecessary repeated grip at East 79th');
          stamps[j] = i;
          changes++;
        }
      }
      if (arms.every((h) => h.free)) throw Error('Both hands off at East 79th');
    }
    if (apex < 4 || changes < 6 || arms.some((h) => h.free || Math.abs(h.angle) > 0.09))
      throw Error('Failed to unwind and settle after East 79th');
    return results;
  });
  assert.equal(results.length, 2);
  console.log('Lock to lock', results);
  for (const report of results) {
    assert(report.sink >= -1.5, 'Hand intersects the rim');
    assert(report.floating < 2.5, 'Loose grip');
    assert(report.mismatch < 0.05 && report.presses > 5, 'Horn stroke is missing');
  }
});
