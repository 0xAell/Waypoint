import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const winter = await p.evaluate(() => {
    const { city: c, draw, run, renderer, THREE: T } = waypoint;
    c.start(0, 3, 7, undefined, false, 'local');
    run(0.5);
    draw();
    const D = c.duty.district;
    if (!D.packing) return {};
    const stop = c.duty.bus;
    const cam = new T.OrthographicCamera(-15, 15, 18, -18, 0.1, 20);
    cam.position.set(0, stop.y + 6, stop.z);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, stop.y, stop.z);
    const w = 480,
      h = 360;
    const rt = new T.WebGLRenderTarget(w, h);
    const map = (on) => {
      D.packing.load(on);
      const data = new Uint8Array(w * h * 4);
      renderer.setRenderTarget(rt);
      renderer.render(D.scene, cam);
      renderer.setRenderTarget(null);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, data);
      return data;
    };
    const winter = map(true),
      summer = map(false),
      again = map(true);
    const sample = (p, q) => {
      let value = 0,
        n = 0;
      for (let y = 0; y < h; y++) {
        for (let x = Math.round(w * (p / 30 + 0.5)); x < w * (q / 30 + 0.5); x++) {
          const at = (x + w * y) * 4 + 2;
          value += winter[at] - summer[at];
          n++;
        }
      }
      return value / n;
    };
    rt.dispose();
    const changed = winter.reduce((n, q, i) => n + (q !== again[i]), 0);
    return {
      walk: sample(-14, -7),
      near: sample(-6.02, -5.69),
      track: sample(-5.24, -4.99),
      packing: D.packing.layer.value,
      changed,
    };
  });
  console.log('Dusted paving, salted tracks, repeatable render', winter);
  assert(winter.walk > 18 && winter.near > winter.track * 1.36 && winter.near > 9 && winter.packing === 1);
  assert.equal(winter.changed, 0, 'Winter material leaked between shifts');
});
