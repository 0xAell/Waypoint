import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const marks = await p.evaluate(() => {
    const { city: c, run, draw, renderer, THREE: T } = waypoint;
    c.start(0, 3, 7, undefined, false, 'local');
    run(0.33);
    draw();
    const { bus: b, district: D, model } = c.duty;
    const w = 112,
      h = 336;
    const rt = new T.WebGLRenderTarget(w, h);
    const cam = new T.OrthographicCamera(-2, 2, 6, -6, 0.1, 9);
    cam.position.set(b.x, b.y + 8, b.z);
    cam.up.set(0, 0, -1);
    cam.lookAt(b.x, b.y, b.z);
    const paint = (active) => {
      D.packing.load(active);
      const data = new Uint8Array(w * h * 4);
      renderer.setRenderTarget(rt);
      renderer.render(D.scene, cam);
      renderer.setRenderTarget(null);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, data);
      return data;
    };
    const winter = paint(true),
      summer = paint(false);
    let n = 0,
      blue = 0;
    for (let y = 51; y < 270; y++)
      for (let x = 31; x < 80; x++) {
        const k = (y * w + x) * 4 + 2;
        blue += winter[k] - summer[k];
        if (winter[k] > summer[k] + 4) n++;
      }
    rt.dispose();
    const active = [];
    c.street.fleet.group.traverse((o) => {
      if (o.material?.customProgramCacheKey().includes('snowpack')) active.push(o.name);
    });
    const layers = new Set();
    model.root.traverse(o => {
      const key = o.material?.customProgramCacheKey?.();
      if (key?.includes('coach-skin')) layers.add(key);
    });
    return { n, blue, active, layers: [...layers] };
  });
  console.log('Roof accretion and snow-covered traffic', marks);
  assert(marks.n > 1000 && marks.blue > 35000);
  assert(marks.active.includes('taxi · body'));
  assert(marks.layers.some(key=>key.includes('snowpack') && key.includes('/avenue/coach')),
    'The bus should pick up both snow and the light from passing lamps');
});
