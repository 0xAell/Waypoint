import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const data = await p.evaluate(() => {
    const c = waypoint.city;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty,
      f = d.fleet;
    const node = d.district.scene.getObjectByName('Local service');
    if (!node) throw Error('No feeder stops');
    const signs = node.children.filter((o) => o.name.startsWith('Stand L'));
    const collisions = signs.map((o) => !!d.district.col.circle(o.position.x, o.position.z, 0.2));
    const feed = f.all.find((c) => c.shuttle?.north === 89);
    const link = feed.shuttle;
    c.act('bags');
    c.act('exit');
    const w = d.foot.walk;
    waypoint.run(45, () => w.active);
    waypoint.run(1.9);
    waypoint.run(170, () => link.dwell > 0 && link.elapsed < 0.05);
    if (!link.dwell) throw Error('Missing hold');
    Object.assign(w.here, { x: feed.x - 4.8, z: feed.z - 3.1 });
    w.rise = w.level();
    w.heading = Math.PI;
    const heights = [];
    const aboard = [];
    const counts = [];
    for (let i = 0; i < 37; i++) {
      waypoint.run(0.25);
      f.draw(w, 0, false);
      c.street.platforms.draw(f, w, false, false, false);
      const load = link.people(feed);
      const id = load.find((m) => m.carried)?.id;
      aboard.push(id);
      const poses = c.street.platforms.active;
      counts.push(poses.length);
      for (const m of poses) {
        if (!Number.isFinite(m.x * m.z * m.y)) throw Error('Invalid transfer pose');
        if (m.y > 0) heights.push(m.y);
      }
    }
    const n = d.district.col.all.length;
    c.start(1, 0, 13, undefined, false, 'local');
    return {
      signs: signs.length,
      collisions: collisions.filter(Boolean).length,
      count: Math.min(...counts),
      n,
      after: d.district.col.all.length,
      aboard: Array.from(new Set(aboard)),
      span: Math.max(...heights) - Math.min(...heights),
    };
  });
  console.log(data);
  assert.equal(data.signs, 12);
  assert.equal(data.collisions, 12);
  assert.equal(data.count, 2);
  assert.equal(data.n, data.after);
  assert.equal(data.aboard.length, 3);
  assert(data.span > 0.23);
});
