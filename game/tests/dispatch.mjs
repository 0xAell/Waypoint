import assert from 'node:assert/strict';
export async function freight(server, count = 6) {
  const { Dispatch, sidings, gauge, rail, tread, barrowRadius, nose } =
    await server.ssrLoadModule('/src/inside/dispatch.ts');
  const { Walker, dry } = await server.ssrLoadModule('/src/inside/quays.ts');
  const { Rng } = await server.ssrLoadModule('/src/core/math.ts');
  const { cast, chicks, clippings } = await server.ssrLoadModule('/src/story/route.ts');
  let samples = 0,
    drops = 0,
    peak = 0,
    bad = 0,
    closest = 10,
    detail;
  const seed = new Rng(253);
  const p = new Walker(() => {});
  p.stage = 3;
  const boxes = [...cast, ...chicks, ...clippings];
  for (const side of [-1, 1]) {
    for (const q of boxes)
      assert.ok(Math.abs(q.x - side * rail) > gauge + 0.54, 'Route obstructed by ' + JSON.stringify(q));
    for (const hz of [20, 60, 120]) {
      const dt = 1 / hz;
      const cart = new Dispatch(side);
      const tick = (reduced = false) => {
        const z = cart.z,
          from = cart.speed,
          wheel = cart.distance;
        cart.step(dt, p, [], reduced);
        const delta = cart.z - z;
        const rate = Math.abs(delta * hz);
        const lateral = Math.abs(cart.x - p.x),
          longitudinal = Math.abs(cart.z - p.z);
        const k = Math.max(lateral / barrowRadius, longitudinal / nose);
        const fail = k < 0.99999 || rate > 8.17;
        samples++;
        if (rate > peak || (!bad && fail)) {
          detail = {
            hz,
            dt,
            side,
            step: samples,
            k,
            rate,
            from,
            z,
            to: cart.z,
            x: p.x,
            p: p.z,
            vx: p.vx,
            vz: p.vz,
            wait: cart.dwell,
          };
          peak = Math.max(peak, rate);
        }
        closest = Math.min(closest, k);
        if (fail) bad++;
        if (Math.abs(cart.distance - wheel - delta) > 1e-9) assert.fail('Wheel slip');
        if (cart.z > sidings[1] + 1e-4 || cart.z < sidings[0] - 1e-4) assert.fail('Passed a buffer');
      };
      p.reset({ x: 0, z: 4 });
      for (let n = 0; n < 90 * hz; n++) tick();
      assert.ok(cart.duties >= 3, 'Missed loading cycle');
      drops += cart.duties;
      // Walk up the track, cross without waiting and double back. Change
      // direction at both bumpers as well as in the open at full pace.
      p.reset({ x: cart.x, z: 1.631 });
      for (const q of [
        { x: cart.x, z: -56.1 },
        { x: cart.x, z: 3.71 },
        { x: cart.x, z: -38.27 },
      ]) {
        p.go(q, 0.35);
        for (let n = 0; n < 35 * hz && p.route.length; n++) {
          p.update(dt, 0, 0, 0, false);
          tick();
        }
      }
      for (let a = 0; a < count; a++) {
        let x, z;
        do {
          x = side * seed.range(5.8, 12.58);
          z = seed.range(-60.16, 7.35);
        } while (!dry(x, z, 3, 0.09, false, false));
        p.go({ x, z }, 0.32);
        for (let n = 0; n < 29 * hz && p.route.length; n++) {
          p.update(dt, 0, 0, 0, false);
          tick(a % 4 === 1);
        }
        for (let n = 0; n < hz * 0.772; n++) tick();
      }
    }
  }
  assert.ok(tread > 0.14 && samples > 28500);
  const report = { samples, drops, peak: +peak.toFixed(3), bad, closest: +closest.toFixed(4), detail };
  assert.equal(bad, 0, 'Crossing envelope or speed ' + JSON.stringify(report));
  return report;
}
