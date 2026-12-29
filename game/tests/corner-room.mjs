// Replay a left at the Plaza with a van occupying any possible part
// of its own lane. The player can still hit anything by steering into it.
import { serveTests } from './album-server.mjs';
import assert from 'node:assert/strict';
await serveTests(async (load) => {
  const { alignment, services, elevation } = await load('../manhattan/line');
  const { lights, preview } = await load('../manhattan/schedule');
  const { drive } = await load('../manhattan/instructor');
  const { Driveline } = await load('../manhattan/driveline');
  const { BusPhysics } = await load('../bus/physics');
  const { Platoon, motor } = await load('../manhattan/flow');
  const { contact, Colliders } = await load('../world/colliders');
  const terrain = { ground: (_, z) => elevation(z) + 0.16 };
  const dt = 1 / 60,
    precision = 4,
    pad = 0.15;
  const col = new Colliders();
  const problems = [];
  let runs = 0,
    checks = 0;
  for (const line of services) {
    const r = alignment(line),
      plan = lights(line, r);
    const lane = new Platoon(r, plan, 4);
    const through = new Platoon(r, plan, 9271, 8.91);
    if (line.code === '13P') {
      // On the eighteenth circuit a stationary van touched the inside
      // corner by 0.88 mm. It blocked the central lane for the next lap.
      const van = motor(13, 'van', 1615.6469901463452, 10.162741332836449);
      lane.cars.splice(0, lane.cars.length, van);
      lane.step(13424.55, 0, 1619.307885424323, 3.6732337142788376, 4.9313915);
      const b = new BusPhysics(r, terrain, col);
      Object.assign(b, { x: 0.516804964962778, z: -4.3132418594185635, yaw: 104.15433933089358 });
      assert.ok(
        contact(b, { x: 0.6956516681588543, z: -9.283102783759386, yaw: -2.791823476450352, hx: 0.91, hz: 2.28 }),
      );
      assert.equal(
        contact(b, { ...van, hx: 0.91 + pad, hz: 2.28 + pad }),
        null,
        'van still clips the coach at the Plaza',
      );
    }
    for (const pole of plan.filter((t) => t.turn)) {
      const centre = pole.s;
      const sweep = (lane) => {
        const n = precision * 110 + 1;
        lane.cars.length = 0;
        for (let i = 0; i < n; i++) lane.cars.push(motor(i, 'van', r.wrap(centre - 40 + i / precision), 10.2));
        lane.step(0, 0, 0, 90, 0);
        return lane.cars.map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, hx: 0.91 + pad, hz: 2.28 + pad, s: c.s }));
      };
      const vans = sweep(lane),
        inner = sweep(through);
      let pending = false;
      for (let i = 0; i < vans.length; i++) {
        for (let j = Math.max(0, i - precision * 7); j < Math.min(inner.length, i + precision * 7); j++) {
          if (contact(vans[i], inner[j])) pending = true;
        }
      }
      let worst,
        depth = -Infinity;
      for (const wet of [0.08, 0.74, 0.84])
        for (const load of [0, 12, 36])
          for (const start of [-45, -9.21]) {
            runs++;
            const b = new BusPhysics(r, terrain, col),
              gear = (b.transit = new Driveline());
            b.wetness = wet;
            b.ice = wet > 0.8 ? 0.53 : 0;
            b.passengers = load;
            let s = r.wrap(centre + start);
            b.place(s, r.at(s).hw - 2.25);
            b.locked = false;
            b.v = start === -45 ? (wet > 0.5 ? 9.75 : 10.67) : 0;
            const target = r.wrap(centre + 134);
            let q;
            for (let it = 0; it < 2400; it++) {
              const safe = Math.min(wet > 0.5 ? 9.75 : 10.7, preview(r, s));
              const inputs = drive(b, r, s, target, { throttle: 1, brake: 0, steer: 0 }, { safe }, true, true);
              inputs.throttle *= gear.ratio;
              b.update(dt, inputs);
              q = r.project(b.x, b.z);
              s = q.s;
              const at = r.delta(centre, s);
              if (at > 58) break;
              if (at < -22 || it % 3) continue;
              const from = Math.floor((at + 40) * precision);
              for (let j = from - 10 * precision; j < from + 10 * precision; j++) {
                const van = vans[j];
                checks++;
                const hit = contact(b, van);
                if (hit && hit.depth > depth) {
                  depth = hit.depth;
                  worst = {
                    at: +at.toFixed(2),
                    van: +r.delta(centre, van.s).toFixed(2),
                    wet,
                    load,
                    start,
                    v: +b.v.toFixed(2),
                  };
                }
              }
            }
            assert(r.delta(centre, s) > 57, 'unfinished approach');
          }
      if (worst || pending)
        problems.push({
          line: line.code,
          corner: Math.round(centre),
          pending,
          overlap: +(depth - pad).toFixed(3),
          ...worst,
        });
    }
  }
  console.table(problems);
  console.log(runs, 'real steering runs,', checks, 'swept contacts tested');
  assert.deepEqual(
    problems,
    [],
    'A left turn must clear ordinary traffic, including the front corner at the Plaza.',
  );
});
