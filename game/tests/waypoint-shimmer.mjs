// After Play the seat slowly turns from the record counter to the driver.
// In Eco mode the window and the small reflected aisle need different
// colour spaces. Charge linking to the approach, never that turn.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    await page.evaluate(() =>
      localStorage.setItem('waypoint-profile-v1', JSON.stringify({ settings: { eco: true } })),
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.waypoint);
    await page.evaluate(() => {
      waypoint.run(0.03);
      waypoint.draw();
    });
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const results = await page.evaluate(() => {
      const g = waypoint,
        r = g.renderer,
        c = g.city,
        mirror = c.street.visor,
        render = r.render;
      let reflected = 0,
        peak = 0,
        misses = 0,
        front = 0,
        visible = false,
        seen = false;
      const count = () => r.info.programs.length;
      let frame = 0;
      r.render = function (scene, cam) {
        const n = count(),
          target = r.getRenderTarget();
        const result = render.call(this, scene, cam);
        const added = Math.max(0, count() - n);
        if (target && target === mirror.texture) {
          if (!reflected) seen = frame;
          reflected++;
          peak = Math.max(peak, added);
          misses += added;
        } else if (frame > 20 && !target) {
          front = Math.max(front, added);
        }
        return result;
      };
      try {
        for (; frame < 145; frame++) {
          g.run(0.05);
          g.draw();
          if (
            mirror.glass.visible &&
            mirror.texture &&
            mirror.glass.material.map === mirror.texture.texture
          )
            visible = true;
        }
      } finally {
        r.render = render;
      }
      return {
        eco: c.settings.eco,
        parallel: r.extensions.has('KHR_parallel_shader_compile'),
        reflected,
        peak,
        misses,
        front,
        visible,
        seen,
        total: count(),
      };
    });
    console.log('First look at the driver', results);
    assert(
      results.eco && results.reflected > 1 && results.visible,
      'Live reflection still visible on the approach',
    );
    assert(results.seen > 55 && results.seen < 136, 'No invisible reflection renders');
    if (results.parallel) {
      assert(results.peak <= 3, 'Mirror linked ' + results.peak + ' programs at first sight');
      assert(results.front <= 3, 'Coach linked ' + results.front + ' programs in a single passing frame');
    }
  },
  { viewport: { width: 1360, height: 848 } },
  false,
  false,
);
