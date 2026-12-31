// The windows remain visible through March. His spectacles must not cast
// a second face through the back of his head as you approach the cab.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const results = await page.evaluate(async () => {
    const { THREE: T, renderer } = waypoint;
    const { Silas, spectral } = await import('/src/manhattan/silas.ts');
    const n = 128;
    const scene = new T.Scene();
    const head = new Silas();
    const figure = new T.Group();
    figure.add(head.root);
    const ghost = spectral(figure);
    scene.add(figure, new T.AmbientLight(0xffffff, .48));
    const eye = new T.OrthographicCamera(-.082, .082, .066, -.098, .005, 10);
    const target = new T.WebGLRenderTarget(n, n);
    const old = renderer.getRenderTarget();
    function paint(front, details, light, showing = true) {
      head.lids.visible = head.glasses.visible = head.brows.visible = details;
      ghost.visible = showing;
      eye.position.set(0, 0, front ? -1 : 1);
      eye.lookAt(0, 0, 0);
      scene.background = new T.Color(light, light, light);
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      const pixels = new Uint8Array(n * n * 4);
      renderer.readRenderTargetPixels(target, 0, 0, n, n, pixels);
      return pixels;
    }
    function compare(a, b) {
      let changed = 0, total = 0;
      for (let i = 0; i < a.length; i += 4) {
        let d = 0;
        for (let j = 0; j < 3; j++) d += Math.abs(a[i + j] - b[i + j]);
        if (d > 9) changed++;
        total += d;
      }
      return { changed, average: total / (3 * n * n) };
    }
    const front = compare(paint(true, false, .16), paint(true, true, .16));
    const back = compare(paint(false, false, .16), paint(false, true, .16));
    const through = compare(paint(false, true, .03), paint(false, true, .66));
    const fade = [];
    for (const alpha of [0, .1, .32, .54, .76]) {
      ghost.opacity = alpha;
      fade.push(compare(paint(true, true, .05), paint(true, true, .05, false)).average);
    }
    target.dispose();
    renderer.setRenderTarget(old);
    return { front, back, through, fade };
  });
  console.log(results);
  const { front, back, through, fade } = results;
  assert(front.changed > 820, 'Spectacles and eyes are present from in front');
  assert(back.changed < 24, 'No glasses or eyes seen through the skull');
  assert(through.average > 5 && through.average < 68, 'Street light still comes through the silhouette');
  assert(fade[0] < .2, 'No lingering outline during the handoff');
  for (let i = 1; i < fade.length; i++) assert(fade[i] > fade[i - 1] + .5, 'Continuous fade');
});
