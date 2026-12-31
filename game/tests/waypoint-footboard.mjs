// Compare the actual landing with and without the door lamp, with
// the bus, camera and record held on the very same frame.
import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(10);
      waypoint.draw();
    });
    await page.keyboard.press('q');
    await page.evaluate(() => {
      waypoint.run(110, () => waypoint.city.duty.foot.walk.active);
      waypoint.draw();
    });
    await clearStep(page, 'street');
    const result = await page.evaluate(() => {
      const g = waypoint,
        { city: c, THREE: T } = g,
        d = c.duty,
        w = d.foot.walk,
        m = d.model;
      const p = d.bus.toWorld(3.72, 0, -4.48);
      w.here.x = p.x;
      w.here.z = p.z;
      w.rise = w.level();
      w.heading = d.bus.yaw + Math.PI / 2;
      w.tilt = -0.566;
      g.run(0.067);
      g.draw();
      const canvas = document.createElement('canvas'),
        frame = g.renderer.domElement;
      canvas.width = frame.width;
      canvas.height = frame.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const light = m.doorLamp;
      function measure() {
        g.draw();
        ctx.drawImage(frame, 0, 0);
        function color(x, y, z) {
          const pos = new T.Vector3(x, y, z).applyMatrix4(m.body.matrixWorld).project(c.street.camera);
          const u = Math.round((1 + pos.x) * canvas.width * 0.5),
            v = Math.round((1 - pos.y) * canvas.height * 0.5);
          if (u < 12 || v < 12 || u > canvas.width - 12 || v > canvas.height - 12)
            throw Error('Landing outside frame');
          const patch = ctx.getImageData(u - 10, v - 10, 20, 20).data;
          const sum = [0, 0, 0];
          for (let i = 0; i < patch.length; i += 4) for (let ch = 0; ch < 3; ch++) sum[ch] += patch[i + ch] / 400;
          return sum.map(x => Math.round(x * 10) / 10);
        }
        return { edge: color(2.016, 0.17, -4.45), far: color(2.016, 0.17, -3.052), rib: color(1.02, 0.445, -4.45) };
      }
      const lit = measure(),
        power = light.intensity;
      light.intensity = 0;
      const off = measure();
      light.intensity = power;
      const difference = k => lit[k].map((x, i) => +(x - off[k][i]).toFixed(2));
      const rug = m.body.getObjectByName('Boarding mat');
      const box = rug ? new T.Box3().setFromObject(rug.clone()) : null;
      return { lit, off, edge: difference('edge'), far: difference('far'), rib: difference('rib'), box };
    });
    console.log(JSON.stringify(result));
    const { edge, far, rib, box } = result;
    assert(edge[0] >= 16 && edge[0] > edge[2] * 1.6, 'Warm light reaches the pavement');
    assert(far[0] < edge[0] * 0.5 && rib[0] >= 6, 'Lead onto the treads without washing the whole street');
    assert(
      box && box.min.y > 0.419 && box.max.y < 0.442 && box.max.x < 0.898,
      'The footboard clears the gliding panels',
    );
  },
  { viewport: { width: 864, height: 560 } },
  false,
  false,
);
