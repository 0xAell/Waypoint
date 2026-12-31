// Inspect the final screen at the opening stop. A painted course light
// used to cut across undisturbed snow regardless of weather or depth.
import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async page => {
  const values = await page.evaluate(async () => {
    const { elevation, FIFTH, half } = await import('/src/manhattan/line.ts');
    const g = waypoint,
      d = g.city.duty,
      w = d.foot.walk;
    w.heading = Math.PI / 2;
    w.tilt = -0.491;
    g.run(0.08);
    g.draw();
    const lens = g.city.street.camera;
    const canvas = document.createElement('canvas'),
      frame = g.renderer.domElement;
    const width = (canvas.width = frame.width),
      height = (canvas.height = frame.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(frame, 0, 0);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const point = new g.THREE.Vector3();
    const light = (depth, z) => {
      point.set(FIFTH - half(FIFTH) - depth, elevation(z) + 0.17, z).project(lens);
      if (Math.max(Math.abs(point.x), Math.abs(point.y), point.z) > 1) throw Error('Missing the curb');
      const i =
        (Math.floor((width * (point.x + 1)) / 2) + width * Math.floor((height * (1 - point.y)) / 2)) * 4;
      return [rgba[i], rgba[i + 1], rgba[i + 2]];
    };
    let stripe = 0,
      mean = 0,
      relief = 0;
    for (let k = 0; k < 180; k++) {
      const z = w.z + (k - 90) * 0.019;
      const a = light(4.38, z),
        b = light(4.57, z),
        c = light(4.76, z);
      stripe += b[0] - 0.5 * (a[0] + c[0]);
      mean += b[2];
      relief += Math.abs(c[2] - a[2]);
    }
    return { stripe: stripe / 180, mean: mean / 180, relief: relief / 180 };
  });
  console.log(values);
  assert(Math.abs(values.stripe) < 14, 'Red stripe crossing the snow');
  assert(values.mean > 27 && values.mean < 198 && values.relief > 1.25, 'Lost the snow texture');
});
