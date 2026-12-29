import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// The cameras share one set of animated riders and one world transform
// update. Each render can still alter its own layers and visibility.
await shift(async (p) => {
  const report = await p.evaluate(() => {
    const { renderer: q, city: c, run, draw } = waypoint;
    const report = [];
    for (const kind of ['local', 'tide', 'whales', 'future']) {
      c.start(0, kind === 'local' ? 1 : 0, 7, undefined, false, kind);
      c.act('bags');
      run(kind === 'local' ? 20 : 42);
      const d = c.duty,
        { scene } = d.district;
      const update = scene.updateMatrixWorld.bind(scene),
        paint = q.render.bind(q);
      let updates = 0,
        renders = 0;
      scene.updateMatrixWorld = (force) => {
        updates++;
        update(force);
      };
      q.render = (s, cam) => {
        if (s === scene) renders++;
        return paint(s, cam);
      };
      for (const view of [0, 1, 3]) {
        updates = renders = 0;
        c.view = view;
        run(1 / 60);
        draw();
        if (updates !== 1) throw Error('Updated world matrices ' + updates + ' times in ' + kind + ' view ' + view);
        if (!scene.matrixWorldAutoUpdate) throw Error('Skipped release');
        const { body, root } = d.model;
        const pose = body.matrixWorld.clone();
        update(true);
        if (body.matrixWorld.elements.some((v, i) => Math.abs(v - pose.elements[i]) > 1e-7)) throw Error('Body lag');
        if (Math.abs(root.matrixWorld.elements[12] - d.bus.x) > 0.01) throw Error('Wheel lag');
        report.push({ view, kind, renders });
      }
      q.render = paint;
      scene.updateMatrixWorld = update;
    }
    return report;
  });
  assert.equal(report.length, 12);
  assert.ok(report.some((row) => row.renders >= 3));
  console.table(report);
});
