// Walk both avenues in both quality settings. The actor, bounds and stride
// have to agree across the handoff, even when the pedestrian is recycled.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async page => {
  const report = await page.evaluate(() => {
    const c = waypoint.city;
    c.start(2, 0, 7, undefined, false, 'local');
    const d = c.duty,
      n = c.street.neighbors;
    n.pavement = d.foot.walk.promenade;
    const { shoppers, display } = d.foot.walk;
    const company = display.company;
    for (const person of shoppers.slice(0, 6)) {
      company.sync(person, true, 125);
      const { actor, anchor } = company.cast.get(person);
      const skin = anchor.getObjectByProperty('isSkinnedMesh', true);
      if (!skin.skeleton.bones.includes(actor.pupils)) throw Error('Missing eyes at a shop window');
    }
    company.clear();
    const people = [...n.pool, ...n.crossing];
    const skins = new Set();
    let visits = 0,
      missing = 0,
      far = 0,
      cross = 0,
      peak = 0,
      light = 0,
      repeat = 0;
    const detailed = new Set();
    for (let pass = 0; pass < 2; pass++) {
      const first = skins.size;
      for (const small of [true, false])
        for (const s of d.route.stops)
          for (let k = 0; k < 6; k++) {
            const eye = d.route.offset(s + 11 * k, 4.72);
            const t = d.roadTime + 6.13 * k;
            n.render(d.bus, t, false, small, k === 1, false, eye);
            let extra = 0;
            for (const { root, mesh, local } of people) {
              if (!root.visible) continue;
              const active = root.children.filter(m => m.isSkinnedMesh && m.visible);
              if (active.length !== 1) throw Error('Visible walker with ' + active.length + ' coats');
              const [visible] = active;
              skins.add(visible.geometry);
              const p = local.root.position;
              const r = Math.hypot(p.x - eye.x, p.z - eye.z);
              const center = visible.boundingSphere.center;
              if (Math.hypot(center.x - p.x, center.y - p.y - 1, center.z - p.z) > 0.0001)
                throw Error('Culling follows a hidden pedestrian');
              const bones = visible.skeleton.bones;
              const face = [local.eyes, local.pupils, local.lips].every(b => bones.includes(b));
              if (r < (small ? 11 : 17)) {
                visits++;
                if (!face) missing++;
                else detailed.add(local);
                if (n.crossing.some(row => row.local === local)) cross++;
              }
              if (r >= (small ? 16 : 23)) {
                if (face) throw Error('Distant eyes at full resolution');
                far++;
              }
              extra += (visible.geometry.index.count - mesh.geometry.index.count) / 3;
            }
            if (small) light = Math.max(light, extra);
            else peak = Math.max(peak, extra);
          }
      if (pass) repeat = skins.size - first;
    }
    return { visits, missing, far, cross, peak, light, repeat, people: detailed.size };
  });
  console.log(report);
  assert.equal(report.missing, 0, 'A pedestrian has no working eyes at arm’s length');
  assert(report.visits > 300 && report.far > 5000 && report.cross > 30);
  assert(report.people >= 42);
  assert.equal(report.repeat, 0, 'A repeat trip built new pedestrians');
  assert(report.peak < 70000 && report.light < 45000);
});
