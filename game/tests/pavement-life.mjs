import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const facts = await page.evaluate(async () => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty,
      b = d.bus,
      street = c.street,
      n = street.neighbors,
      col = d.district.col,
      f = d.district.pigeons;
    const { position } = await import('/src/manhattan/pigeons.ts');
    const pose = () => n.pool.map(({ local }) => local.head.rotation.toArray().slice(0, 3));
    draw();
    const places = f.places.length;
    let blocked = 0,
      sites = 0;
    for (let seed = 0; seed < 16; seed++) {
      f.begin(seed, 0, col);
      for (const spot of f.places)
        for (const t of [0, 1])
          for (let i = 0; i < spot.count; i++) {
            const { x, z } = position(spot, i, t);
            sites++;
            if (col.circle(x, z, 0.19)) blocked++;
          }
    }
    f.begin(7, 0, col);
    const first = f.places[0];
    const backup = { x: b.x, z: b.z, v: b.v };
    Object.assign(b, { x: first.a.x + 3.4, z: first.a.z - 22, v: 0 });
    c.act('horn');
    f.step(b, d.roadTime, false, b);
    if (first.start !== d.roadTime) throw Error('Horn did not reach the curb');
    const t = d.roadTime + 0.684;
    const glance = (muted) => {
      if (muted) {
        f.alert = -Infinity;
        f.rise = undefined;
      }
      n.render(b, t, false, false, false, false);
      return pose();
    };
    const a = glance(false),
      j = glance(true);
    const heads = a.filter((v, i) => v.some((e, u) => Math.abs(e - j[i][u]) > 0.015)).length;
    f.draw(b, t, false, false);
    const awake = f.group.children.map((p) => p.count);
    f.draw(b, t + 0.91, false, false);
    const clear = Array.from(f.group.children[0].instanceMatrix.array.slice(0, 16));
    f.draw(b, t + 0.91, false, false);
    if (f.group.children[0].instanceMatrix.array.slice(0, 16).some((x, i) => x !== clear[i]))
      throw Error('Flight changed while paused');
    Object.assign(b, backup);
    run(0.34);
    draw();
    c.start(0, 2, 7, undefined, false, 'local');
    run(0.22);
    draw();
    if (f.group.children.some((m) => m.visible || m.count)) throw Error('Birds awake on the late shift');
    return { places, sites, blocked, heads, awake };
  });
  console.log('Curb activity', facts);
  assert.ok(facts.places >= 8 && facts.sites > 900 && facts.awake[0] >= 3 && facts.heads > 0);
  assert.equal(facts.blocked, 0);
});
