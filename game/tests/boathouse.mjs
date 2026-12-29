import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const report = await p.evaluate(async () => {
    const { bodies, waterAt, bank, openSpace } = await import('/src/park/chart.ts');
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty;
    const { scene, scenery, col, park } = d.district;
    if (!park) throw Error('No park');
    const count = (c) => {
      let n = 0;
      scenery.traverseVisible((o) => {
        if (c(o)) n++;
      });
      return n;
    };
    let checked = 0;
    for (const b of bodies) {
      for (let j = 0; j < b.points.length; j++) {
        const [x, z] = b.points[j],
          [u, v] = b.points[(j + 1) % b.points.length];
        if (x < -225) continue;
        for (const t of [0.001, 0.48, 0.998]) {
          if (!col.circle(x + t * (u - x), z + t * (v - z), 0.22)) throw Error('Hole in shoreline at ' + [x, z]);
          checked++;
        }
      }
      if (!scene.getObjectByName(b.name + ' · water')) throw Error('Missing ' + b.name);
    }
    const blocked = col.all.filter(
      (p) =>
        p.surface === 'timber' &&
        p.x < -16 &&
        p.hz === p.hx &&
        p.hx <= 0.55 &&
        (waterAt(p.x, p.z) || bank(p.x, p.z).distance < 0.5),
    );
    c.act('bags');
    c.act('exit');
    run(16, () => d.relief.position === 'street');
    const walk = d.foot.walk;
    if (!walk.active) throw Error('Could not take a walk');
    const here = (x, z, yaw, pitch) => {
      Object.assign(walk.here, { x, z });
      walk.rise = walk.level();
      Object.assign(walk, { heading: yaw, tilt: pitch });
      run(0.6);
      draw();
    };
    here(-60, -1204, Math.PI * 0.5, -0.13);
    const shape = scene.getObjectByName('Midtown · silhouettes');
    const windows = scene.getObjectByName('West Side · silhouettes');
    if (!windows || !shape || !windows.layers.isEnabled(27)) throw Error('No city across the water');
    if (shape.geometry.boundingBox.max.y < 475 || windows.geometry.boundingBox.max.y < 139)
      throw Error('Missing vertical extent');
    const canopy = [];
    scenery.traverse((o) => {
      if (o.name.startsWith('Woodland ·')) canopy.push(o);
    });
    if (!canopy.length || !canopy.every((q) => q.layers.isEnabled(27))) throw Error('Absence of a reflected tree line');
    const vessel = scene.getObjectByName('Skiff 1');
    const from = vessel.position.clone();
    const sails = count((o) => o.name.match(/^Skiff [0-9]$/));
    run(2);
    draw();
    const move = from.distanceTo(vessel.position);
    const water = scene.getObjectByName('Conservatory Water · water');
    const reflected = water.material.uniforms.hasImage.value;
    const east = bank(walk.x, walk.z).distance;
    const v = [d.bus.x, d.bus.z, d.index];
    here(-64, -2527, Math.PI * 0.5, -0.12);
    const sectors = count((o) => o.name.startsWith('Parkland '));
    const reservoir = count((o) => o.name === 'Reservoir · water');
    const leaves = count((o) => o.name === 'Mapleleaf viburnum');
    const hold = [d.bus.x, d.bus.z, d.index];
    const clear = openSpace(-23, -2520, 0.4);
    return { checked, empty: blocked.length, sails, move, east, reflected, sectors, reservoir, leaves, clear, v, hold };
  });
  assert.ok(report.checked > 800);
  assert.equal(report.empty, 0);
  assert.ok(report.sails >= 3 && report.move > 0.5);
  assert.ok(report.east > 3);
  assert.ok(report.sectors > 0 && report.sectors < 15);
  assert.equal(report.reservoir, 1);
  assert.ok(report.leaves);
  assert.equal(report.clear, false);
  assert.deepEqual(report.v, report.hold);
  assert.equal(report.reflected, 1);
  console.log('Waterside', report);
});
