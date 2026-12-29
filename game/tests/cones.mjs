import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const counts = await p.evaluate(() => {
    const { city: c, draw, run } = waypoint,
      act = (k) => c.act(k),
      out = [];
    c.link('#school');
    act('learn');
    const d = c.duty,
      scene = d.district.scene;
    const count = () => scene.children.filter((g) => g.name === 'Operator school • curb lane').length;
    const q = d.school;
    for (const reduced of [false, true]) {
      q.begin();
      run(0.22);
      if (q.sequence.cones) throw Error('Post in starting bay');
      const s = d.route.wrap(d.stop.s - 14.8);
      d.bus.place(s, d.lat - 1.6);
      for (let n = 0; n < 45; n++) q.step(1 / 60, reduced);
      draw();
      const fallen = q.bay.posts.filter((k) => k.fallen);
      if (!fallen.every((k) => k.lean >= 1.39 && k.lean < 1.55)) throw Error('Posts never came to rest');
      out.push([count(), q.sequence.cones, fallen.length]);
    }
    q.begin();
    draw();
    if (q.bay.posts.some((k) => k.mesh.quaternion.w !== 1 || k.fallen)) throw Error('Post stayed down');
    c.start(0, 0, 91, undefined, false, 'local');
    draw();
    if (count()) throw Error('Left cones on a fresh run');
    return out;
  });
  assert.deepEqual(counts, [
    [1, 1, 1],
    [1, 1, 1],
  ]);
  console.log('Both motion modes, single impact, restart and disposal', counts);
});
