import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const facts = await p.evaluate(async () => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 0, 2334, undefined, false, 'local');
    const d = c.duty,
      b = d.bus,
      f = d.fleet;
    c.act('bags');
    run(35);
    draw();
    if (!f.batches) throw Error('Missing batched traffic');
    const numbers = () => Object.fromEntries(Object.entries(f.batches.shells).map(([k, b]) => [k, b.count]));
    const collection = () => [...Object.values(f.batches.shells), ...Object.values(f.batches.far)];
    const cars = () => collection().reduce((s, b) => s + b.count, 0);
    const far = () => Object.values(f.batches.far).reduce((s, b) => s + b.count, 0);
    const tags = () =>
      JSON.stringify(collection().map((m) => Array.from(m.geometry.attributes.motorTag.array.slice(0, m.count * 4))));
    const before = tags(),
      samples = cars(),
      counts = numbers();
    const grade = b.z;
    f.draw({ x: 330, z: grade + 1430 }, 0.6, false);
    if (before === tags()) throw Error('Frozen list');
    f.draw(b, 0, false);
    if (tags() !== before) throw Error('Paint or plates changed after a round trip');
    let calls = 0;
    f.group.traverseVisible((m) => {
      if (m.isMesh) calls++;
    });
    if (f.wheels.count !== 4 * (cars() - far())) throw Error('Lost wheels');
    const a = f.all.find((a) => a.kind === 'car' && !a.speed && Math.abs(a.z - b.z) < 120);
    if (!a) throw Error('No car nearby');
    const q = {
      x: a.x,
      z: a.z,
      yaw: a.yaw,
      hx: 0.91,
      hz: 2.14,
      mass: 1490,
      inertia: 3000,
      vx: 0,
      vz: 0,
      spin: 0,
      surface: 'car',
    };
    const event = {
      x: a.x + Math.sin(a.yaw) * 2.08,
      z: a.z + Math.cos(a.yaw) * 2.08,
      nx: -Math.sin(a.yaw),
      nz: -Math.cos(a.yaw),
      surface: 'car',
      closing: 10,
      impulse: 14500,
    };
    f.bump(a, q, event);
    if (!f.using.get(a)?.damage) throw Error('Undamaged car after impact');
    const panel = () => f.using.get(a).coachwork.geometry.attributes.position.array;
    const dent = panel().slice();
    f.draw(q, 0, false);
    const serial = tags();
    f.draw({ x: 331, z: grade + 1228 }, 0, false);
    if (f.using.get(a).visible) throw Error('Unbounded view');
    f.draw(q, 0, false);
    if (!f.using.get(a).visible || tags() !== serial || panel().some((k, i) => k !== dent[i]))
      throw Error('Damage lost on revisit');
    const damaged = cars() + 1;
    const tyres = f.wheels.count + 4 * far();
    f.reset(d.route, d.plan, d.seed, d.walks);
    f.draw(b, 0, false);
    if (f.using.size || f.drift.size) throw Error('Damage survives a different run');
    draw();
    return { counts, calls, damaged, tyres, samples };
  });
  console.log('Shared traffic draws, stable paint, plate and damage', facts);
  assert(facts.samples >= 18 && facts.calls <= 38);
  assert.equal(facts.tyres, 4 * facts.damaged);
});
