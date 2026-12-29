import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, run, input, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    run(0.3);
    draw();
    Object.assign(window, { c, m: c.street.model, d: c.duty, input, run, draw });
  });
  const result = await p.evaluate(() => {
    if (!m.finish.curb) throw Error('Curbside mirror has no live image');
    const { renderer, THREE: T } = waypoint;
    const out = [];
    for (const side of [-1, 1]) {
      const mirror = side === 1 ? m.finish.curb : m.finish.wing;
      input.lookX = -side * 0.99;
      draw();
      const { glass, camera, target } = mirror;
      if (
        !glass.visible ||
        !target ||
        glass.material.map !== target.texture ||
        !m.root.visible ||
        renderer.getRenderTarget()
      )
        throw Error('Missing mirror or stale capture');
      const project = (x, y, z) =>
        m.body
          .localToWorld(new T.Vector3(side * x, y, z))
          .project(camera)
          .multiplyScalar(0.5)
          .addScalar(0.5);
      const upper = project(4.1, 0.7, 9),
        lower = project(2.9, 0.11, -1.11),
        body = project(1.26, 1.15, 4);
      if (side > 0) for (const p of [upper, lower, body]) p.x = 1 - p.x;
      for (const pt of [body, upper])
        if (pt.x < 0.024 || pt.x > 0.594 || pt.y < 0.418 || pt.y > 0.968)
          throw Error('Upper sight line ' + side + JSON.stringify(pt));
      if (lower.x < 0.024 || lower.x > 0.962 || lower.y < 0.027 || lower.y > 0.496)
        throw Error('Lower sight line ' + side + JSON.stringify(lower));
      if (body.x >= upper.x || body.x >= 0.2) throw Error('Missing edge of the bus or wrong side');
      const origin = c.street.camera.position;
      const uv = glass.geometry.attributes.position;
      const ray = new T.Raycaster();
      let clear = 0,
        shots = 0,
        obstacles = [];
      for (let k = 0; k < uv.count; k += 3) {
        const p = new T.Vector3().fromBufferAttribute(uv, k).applyMatrix4(glass.matrixWorld);
        const length = origin.distanceTo(p);
        ray.set(origin, p.sub(origin).normalize());
        ray.far = length - 0.001;
        const hit = ray.intersectObject(m.root, true).find((h) => {
          let v = h.object;
          if (!v.layers.isEnabled(0) || v.userData.glass || (v.material.transparent && v.material.opacity < 0.8))
            return false;
          while (v) {
            if (!v.visible) return false;
            v = v.parent;
          }
          return true;
        });
        shots++;
        if (!hit) clear++;
        else obstacles.push([hit.object.name, hit.distance]);
      }
      if (clear < shots * 0.91)
        throw Error(
          'A pillar cuts across a mirror ' + JSON.stringify({ side, clear, shots, blocked: obstacles.slice(0, 3) }),
        );
      const pixels = new Uint8Array(target.width * target.height * 4);
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
      let dark = 255,
        bright = 0;
      for (let j = 1; j < pixels.length; j += 4) {
        if (pixels[j] > bright) bright = pixels[j];
        if (pixels[j] < dark) dark = pixels[j];
      }
      if (bright - dark < 60) throw Error('Empty mirror reflection');
      out.push([side, clear, shots, dark, bright]);
    }
    return out;
  });
  assert.equal(result.length, 2);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    const s = waypoint.game.profile.settings;
    s.touch = s.eco = true;
    input.lookX = 0;
    draw();
  });
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'BracketLeft' : 'BracketRight';
    await p.keyboard.down(key);
    const v = await p.evaluate((s) => {
      run(0.5);
      draw();
      const glass = (s < 0 ? m.finish.wing : m.finish.curb).glass;
      const cam = c.street.camera;
      const pos = glass.geometry.attributes.position;
      let mx = 0,
        my = 0;
      for (let i = 0; i < pos.count; i++) {
        const pt = new waypoint.THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(glass.matrixWorld).project(cam);
        mx = Math.max(mx, Math.abs(pt.x));
        my = Math.max(my, Math.abs(pt.y));
      }
      return [glass.visible, mx, my];
    }, side);
    assert.ok(v[0] && v[1] < 0.97 && v[2] < 0.92, [side, v].join(','));
    await p.keyboard.up(key);
    await p.evaluate(() => {
      run(0.42);
      draw();
    });
  }
  console.log('Road and curb mirror, eye rays and day dynamic range', result);
});
