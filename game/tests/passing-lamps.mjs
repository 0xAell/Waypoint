import assert from 'node:assert/strict';
import { inspect } from './elsewhere-browser.mjs';

// Direct colour reads isolate the lamp pass from the exposure and grain.
await inspect(896, 504, async (page) => {
  const link = await page.evaluate(() => {
    const { city } = waypoint;
    const driver = 'waypoint-driver-v1',
      relief = 'waypoint-relief-v1';
    const original = [localStorage.getItem(driver), localStorage.getItem(relief)];
    const cards = [];
    for (const id of ['#13M/late', '#ride/13M/late', '#13P/dusk', '#ride/13L/dusk']) {
      city.link(id);
      cards.push([city.selected, city.sky, city.choice, city.pattern, city.choosingSeat]);
    }
    return { cards, original, after: [localStorage.getItem(driver), localStorage.getItem(relief)] };
  });
  assert.deepEqual(link.original, link.after);
  assert.deepEqual(link.cards, [
    [0, 2, 'local', 'local', false],
    [0, 2, 'local', 'local', true],
    [1, 1, 'local', 'local', false],
    [2, 1, 'local', 'local', true],
  ]);
  const result = await page.evaluate(async () => {
    const { city, run, draw, renderer, THREE: T } = waypoint;
    const { roofEye } = await import('/src/bus/cockpit.ts');
    city.start(0, 2, 1, undefined, false, 'local');
    run(0.8);
    city.act('doors');
    run(45, () => city.duty.parked);
    run(2);
    city.act('doors');
    run(4);
    draw();
    const { bus, model, district, route } = city.duty,
      { scene, passing } = district;
    const poles = passing.poles;
    // Both curb rows on each avenue must fit at bends as well as on a straight.
    for (const centre of poles) {
      const neighbours = poles.filter(
        (p) => Math.abs(p.x - centre.x) < 40 && p.z >= centre.z && p.z - centre.z < 40,
      );
      if (neighbours.length > passing.local.length) throw Error('Fixture limit exceeded along the avenue');
    }
    const lamp = poles.filter((p) => p.x < 0).sort((a, b) => Math.abs(a.z + 2659) - Math.abs(b.z + 2659))[0];
    const at = route.project(0.9, lamp.z - 9).s;
    city.duty.s = at;
    bus.place(at, 4.62);
    district.update(bus, 1 / 60, 36, false, false);
    model.sync(bus, 1 / 60, district.sky.night, city.duty.gear);
    city.prepare(0, renderer, true, false);
    const economy = passing.count;
    city.prepare(0, renderer, false, false);
    const full = passing.count;
    const matrix = model.body.matrixWorld;
    const nearest = passing.local.slice(0, passing.count).map((p) => p.clone().applyMatrix4(matrix));
    const error = Math.min(...nearest.map((p) => p.distanceTo(lamp)));
    const w = 480,
      h = 270,
      target = new T.WebGLRenderTarget(w, h, { colorSpace: T.SRGBColorSpace });
    const cam = new T.PerspectiveCamera(66, w / h, 0.036, 1600);
    const eye = city.sight.eye(roofEye);
    const point = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(matrix);
    const sample = (level, quiet = false) => {
      passing.follow(matrix, level, quiet);
      // Frame counters normally reset once for the whole mirror and street composite.
      renderer.info.reset();
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
      const pixels = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
      renderer.setRenderTarget(null);
      return pixels;
    };
    const diff = (a, b) => {
      let count = 0,
        r = 0,
        g = 0,
        blue = 0;
      for (let i = 0; i < a.length; i += 4) {
        r += b[i] - a[i];
        g += b[i + 1] - a[i + 1];
        blue += b[i + 2] - a[i + 2];
        count += b[i] - a[i] > 3;
      }
      return { count, r, g, blue };
    };
    const shots = [];
    for (const view of ['wheel', 'aisle', 'outside']) {
      model.setDriverView(view === 'wheel');
      if (view === 'wheel') {
        cam.position.copy(point(eye.x, eye.y, eye.z));
        cam.lookAt(model.controls.wheel.parent.getWorldPosition(new T.Vector3()));
      } else if (view === 'aisle') {
        cam.position.copy(point(0.143, 2.072, -3.81));
        cam.lookAt(point(-0.412, 1.52, 0.83));
      } else {
        cam.position.copy(point(-4.103, 2.03, -9.31));
        cam.lookAt(point(0.35, 1.415, -1.91));
      }
      cam.updateMatrixWorld(true);
      sample(0);
      const plain = sample(0),
        programs = renderer.info.programs.length;
      const calls = renderer.info.render.calls;
      const lit = sample(1),
        quiet = sample(1, true),
        again = sample(1);
      const extra = renderer.info.programs.length - programs;
      const draws = renderer.info.render.calls - calls;
      const unchanged = lit.every((a, i) => a === again[i]);
      const daylight = sample(0.22).every((a, i) => a === plain[i]);
      shots.push({ view, full: diff(plain, lit), reduced: diff(plain, quiet), extra, draws, unchanged, daylight });
    }
    target.dispose();
    return { full, economy, error, lamps: poles.length, shots };
  });
  console.log(JSON.stringify(result));
  assert.equal(result.lamps, 480);
  assert(result.full > 0 && result.full <= 4);
  assert.equal(result.economy, 0);
  assert(result.error < 1e-5, 'The spill and the physical luminaire diverged');
  for (const { view, full, reduced, extra, draws, unchanged, daylight } of result.shots) {
    assert(full.count > 100, view + ' did not catch the lamp');
    assert(full.r > full.g && full.g > full.blue && full.blue > 0, view + ' lost its amber colour');
    assert(reduced.r > 0 && reduced.r < full.r * 0.65, view + ' did not respect reduced motion');
    assert(unchanged && daylight, view + ' changed at rest or in daylight');
    assert.equal(extra, 0, view + ' linked an extra shader');
    assert.equal(draws, 0, view + ' issued extra draws');
  }
});
