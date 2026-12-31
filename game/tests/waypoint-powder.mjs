import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

// Walk across the actual raised shelf of Calendar Road, including a
// change of song. Snow should leave imprints and sound like snow
// even though the underlying Manhattan run has different weather.
await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const advance = seconds =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, seconds);
    await advance(10);
    await page.keyboard.press('q');
    await page.evaluate(() => {
      waypoint.run(120, () => waypoint.city.duty.foot.walk.active);
      waypoint.draw();
    });
    await clearStep(page, 'street');
    const result = await page.evaluate(async () => {
      const { city: c, THREE: T } = waypoint,
        d = c.duty,
        w = d.foot.walk;
      const { platformLevel } = await import('/src/album/worlds/platform.ts');
      const { elevation } = await import('/src/manhattan/line.ts');
      const studio = d.voyage.performance.worlds;
      const mix = w.cue,
        sounds = [];
      w.cue = (...a) => {
        sounds.push(a[0]);
        mix(...a);
      };
      const step = (n, controls) => {
        for (let i = 0; i < n; i++) w.step(1 / 60, controls, false, false);
      };
      // Face along the avenue after one stride away from the sill.
      step(35, { forward: 1 });
      w.heading = d.bus.yaw;
      step(134, { forward: 1 });
      w.cue = mix;
      waypoint.draw();
      const mesh = studio.world.site.root.getObjectByName('Footprints');
      const results = { name: studio.name, count: mesh?.count ?? 0, sounds, level: 0, gap: 0, sides: [] };
      if (!mesh) return results;
      const m = new T.Matrix4(),
        v = new T.Vector3();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        const a = m.elements;
        results.sides.push(mesh.geometry.attributes.tracks.getX(i));
        results.level = Math.max(results.level, Math.abs(a[13] - elevation(a[14]) - 0.175));
        for (const u of [-1, 1])
          for (const v0 of [-1, 1]) {
            v.set(u, v0, 0).applyMatrix4(m);
            results.gap = Math.max(results.gap, Math.abs(v.y - platformLevel(v.x, v.z)));
          }
      }
      return results;
    });
    console.log(result);
    assert.equal(result.name, 'Calendar Road');
    assert(result.count >= 5, 'Raised snowbank takes both boot prints');
    assert(
      result.sounds.length >= 5 && result.sounds.every(s => s === 'snow'),
      'Snow foley follows the world',
    );
    assert(result.level < 0.003 && result.gap < 0.012, 'No prints floating off the pavement');
    assert.equal(new Set(result.sides).size, 2);
    await page.evaluate(async () => {
      const n = waypoint.city.night.conductor;
      n.select(n.current === 5 ? 4 : 5);
      await n.ready;
    });
    await advance(7);
    const status = () =>
      page.evaluate(() => {
        const mesh =
          waypoint.city.duty.voyage.performance.worlds.world.site.root.getObjectByName('Footprints');
        return [mesh.visible, mesh.count];
      });
    assert.deepEqual(await status(), [true, result.count]);
    await advance(34);
    assert.deepEqual(await status(), [false, 0], 'Walked impressions should fade even after a side change');
  },
  { viewport: { width: 806, height: 640 } },
  false,
  false,
);
