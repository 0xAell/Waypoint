import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (p) => {
  const { depth, crashes, points, hidden } = await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    c.start(0, 0, 7, undefined, true, 'local');
    const m = c.duty.model,
      P = m.attendant;
    const desk = c.street.console;
    const at = new T.Vector3(),
      mat = new T.Matrix4(),
      view = c.street.camera;
    const ray = new T.Raycaster();
    const hidden = {};
    run(0.24);
    c.act('switches');
    run(0.65);
    draw();
    const see = (target, name, own) => {
      const projection = target.clone().project(view);
      ray.setFromCamera(projection, view);
      const length = view.position.distanceTo(target);
      const first = ray.intersectObject(m.body, true).find((t) => {
        if (t.distance >= length - 0.003) return false;
        for (let o = t.object; o; o = o.parent) if (!o.visible || o === own) return false;
        return true;
      });
      if (first)
        hidden[name] = [
          first.object.name || first.object.parent.name,
          first.point
            .applyMatrix4(m.body.matrixWorld.clone().invert())
            .toArray()
            .map((n) => +n.toFixed(3)),
        ];
    };
    const rack = desk.rack.group;
    for (const key of desk.rack.keys) see(desk.point(key.key), key.key, rack);
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 9; x++)
        see(at.set((x - 4) * 0.023, (y - 6) * 0.029, 0.0005).applyMatrix4(rack.matrixWorld), x + '-' + y, rack);
    c.act('selector');
    run(0.65);
    draw();
    for (const id of ['starter', 'selectD', 'selectN', 'selectR', 'timetable']) see(desk.point(id), id, m.station);
    const inv = rack.matrixWorld.clone().invert();
    const points = 277;
    let depth = 1,
      crashes = 0;
    // Conservative rectangular envelope surrounds the case and all actuators.
    for (let i = 0; i < points; i++) {
      P.update(i / 60, 1 / 60, Math.sin((i / 60) * 3.36) * 10.47, 0, 0, 0);
      m.driver.updateWorldMatrix(true, true);
      const parts = P.arms[0];
      let margin = Infinity;
      for (const node of [parts.lower, parts.tip]) {
        node.traverse((child) => {
          if (!child.isMesh) return;
          const p = child.geometry.attributes.position;
          mat.multiplyMatrices(inv, child.matrixWorld);
          for (let k = 0; k < p.count; k++) {
            at.fromBufferAttribute(p, k).applyMatrix4(mat);
            if (at.x > 0.35) continue;
            const { x, y, z } = at;
            margin = Math.min(margin, Math.max(Math.abs(x) - 0.112, Math.abs(y) - 0.196, z - 0.041, -z - 0.07));
          }
        });
      }
      depth = Math.min(depth, margin);
      if (margin < 0) crashes++;
    }
    return { depth, crashes, points, hidden };
  });
  console.log('Sweep', { depth, crashes, points, hidden });
  assert.equal(crashes, 0);
  assert(depth > 0.005);
  assert.deepEqual(hidden, {});
});
