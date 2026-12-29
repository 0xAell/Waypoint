import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const air = await p.evaluate(() => {
    const { city: c, renderer, run, draw } = waypoint;
    const samples = [];
    for (const sky of [0, 1, 2]) {
      c.start(0, sky, 7, undefined, false, 'local');
      const d = c.duty,
        D = d.district;
      c.act('bags');
      run(51);
      c.act('bags');
      run(0.09);
      c.view = 1;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.needsUpdate = true;
      draw();
      const pass = D.scenery.getObjectByName('Sun shafts · Fifth Avenue');
      const S = D.sky,
        dir = S.sun.position.clone().sub(S.sun.target.position).normalize();
      const err = dir.distanceTo(S.uniforms[sky === 2 ? 'moonDir' : 'sunDir'].value);
      if (!pass) return { missing: true, err };
      const gl = renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      function pixels() {
        const pic = new Uint8Array(w * h * 4);
        renderer.render(D.scene, c.street.camera);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pic);
        return pic;
      }
      const a = pixels();
      pass.visible = false;
      const b = pixels();
      let bright = 0,
        dim = 0,
        peak = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] > b[i]) bright++;
        if (a[i] < b[i]) dim++;
        peak = Math.max(peak, a[i] - b[i]);
      }
      c.prepare(0, renderer, true, false);
      if (pass.visible) throw new Error('Shafts lit in Eco mode');
      c.prepare(0, renderer, false, false);
      samples.push({ sky, bright, dim, peak, err, on: pass.visible });
    }
    return samples;
  });
  console.log('Light shafts on Fifth', air);
  assert(!air.missing, 'No shadow-driven shafts in Manhattan');
  for (const s of air) assert(s.err < 1e-5 && s.on, 'Light direction or pass disabled');
  assert(air[0].bright > 1300 && air[0].dim === 0 && air[0].peak >= 3, 'Shafts missing on GPU');
  assert(air[2].peak < air[0].peak, 'Moonlight as bright as sun');
});
