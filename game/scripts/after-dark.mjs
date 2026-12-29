// One simulation tick, one camera, two prints. The upper half of each
// exposure is the game as played. The lower half omits street spill on
// the coach. Traffic, shadows and reflections share the same timestamp.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { inspect } from '../tests/elsewhere-browser.mjs';

const sequence = [
  {
    name: 'avenue',
    frames: 222,
    sky: 2,
    seed: 7,
    at: 52.9,
    from: [1.49, 1.68, 11.64, -0.13, 1.49, -0.37, 42],
    to: [-0.34, 1.19, 10.62, -0.042, 1.51, 0.47, 39],
  },
  {
    name: 'wheel',
    frames: 264,
    sky: 2,
    seed: 1,
    at: 49.5,
    wheel: true,
    from: [0.076, 1.317, -0.058, -0.007, 0.931, -0.738, 59],
    to: [-0.03, 1.285, -0.037, -0.019, 0.851, -0.655, 48],
  },
  {
    name: 'aisle',
    frames: 204,
    sky: 2,
    seed: 1,
    at: 51.25,
    stay: true,
    local: true,
    from: [0.112, 1.855, -3.77, -0.032, 1.607, -0.68, 52],
    to: [-0.028, 1.783, -3.035, 0.021, 1.61, -0.45, 50],
  },
  {
    name: 'turn',
    frames: 282,
    sky: 1,
    seed: 7,
    bend: true,
    wheel: true,
    from: [0.017, 1.339, -0.036, 0.033, 1.019, -0.81, 64],
    to: [-0.045, 1.319, -0.058, -0.013, 0.912, -0.63, 54],
  },
  {
    name: 'tail',
    frames: 228,
    sky: 2,
    seed: 7,
    at: 54,
    from: [5.93, 2.46, -10, -0.36, 1.513, 1.24, 44],
    to: [2.84, 3.26, -12.58, 1.1, 1.65, 0.86, 48],
  },
];

const meter = process.argv.includes('--meter');
const save = !meter && process.argv.includes('--frames');
const width = save ? 1920 : 832,
  height = (width * 9) / 16;
if (!meter) await mkdir('captures', { recursive: true });
const out = meter ? null : await mkdtemp('captures/after-dark-');
if (out) console.log(out);
const frameCount = sequence.reduce((a, b) => a + b.frames, 0);
assert.equal(frameCount, 1200);
await inspect(width, height, async (page) => {
  await page.evaluate(
    async ({ width, height, meter }) => {
      await document.fonts.ready;
      const { city: c, run, draw, negative, input: e, renderer, composer, THREE: T } = waypoint;
      const { latitude } = await import('/src/manhattan/line.ts');
      negative(width, height);
      c.training = c.steering = true;
      const sheet = document.createElement('canvas');
      sheet.width = width;
      sheet.height = height * 2;
      const g = sheet.getContext('2d', { alpha: false });
      window.slate = (s) => {
        e.stick.forward = e.stick.back = e.stick.right = e.lookX = e.lookY = 0;
        c.start(0, s.sky, s.seed, undefined, false, 'local');
        const d = c.duty;
        c.act('bags');
        if (s.bend) {
          const mark = latitude(79) - 34;
          run(800, () => d.index === 6 && d.bus.z > mark);
          if (d.index !== 6 || Math.abs(d.bus.z - mark) > 0.4) throw Error('Missed the turn');
        } else run(s.at);
        if (!s.stay) {
          c.act('bags');
          e.stick.forward = 1;
          run(0.11);
        }
        if (s.bend) run(1.25);
        c.view = s.wheel ? 0 : s.stay ? 3 : 1;
        c.lastView = -1;
        draw();
        if (renderer.domElement.width !== width || renderer.domElement.height !== height)
          throw Error('Film size changed');
        return [d.bus.z, d.bus.v, d.index, d.relief.position, d.coach.seated];
      };
      window.plate = (s, n, steps) => {
        const { camera, model, district } = c.street,
          { bus } = c.duty;
        const lamps = district.passing;
        if (steps) run(steps / 60);
        draw();
        const u = n / (s.frames - 1),
          ease = u * (0.71 + 0.29 * u * (3 - 2 * u));
        const [x, y, z, a, b, d, fov] = s.from.map((v, i) => v + (s.to[i] - v) * ease);
        const place = (x, y, z) => {
          const p = new T.Vector3(x, y, z);
          if (s.wheel) return p.applyMatrix4(model.attendant.root.matrixWorld);
          if (s.local) return p.applyMatrix4(model.body.matrixWorld);
          return p.add(new T.Vector3(bus.x, bus.y, bus.z));
        };
        camera.position.copy(place(x, y, z));
        camera.lookAt(place(a, b, d));
        camera.fov = fov;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
        model.setDriverView(!!s.wheel);
        const count = lamps.count;
        const start = performance.now();
        renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(null);
        renderer.setViewport(0, 0, width, height);
        composer.passes.at(-1).frame(camera);
        composer.render(1 / 60);
        g.drawImage(renderer.domElement, 0, 0);
        const second = performance.now();
        if (meter) {
          const values = g.getImageData(0, 0, width, height).data;
          let sum = 0,
            hot = 0;
          for (let i = 0; i < values.length; i += 4) {
            const y = 0.2126 * values[i] + 0.7152 * values[i + 1] + 0.0722 * values[i + 2];
            sum += y;
            if (i >= 0.74 * values.length && y > 232) hot++;
          }
          return { at: [sum / (width * height), hot / (width * height)] };
        }
        lamps.count = 0;
        composer.render(0);
        g.drawImage(renderer.domElement, 0, height);
        const stop = performance.now();
        lamps.count = count;
        return {
          frame: sheet.toDataURL('image/jpeg', 0.977).split(',')[1],
          at: [
            bus.x,
            bus.z,
            bus.yaw,
            bus.v,
            bus.steer,
            c.duty.index,
            lamps.power,
            count,
            second - start,
            stop - second,
          ],
        };
      };
    },
    { width, height, meter },
  );
  if (meter) {
    // A plate passes between the eye and the lamps for twelve frames.
    // Measure the finished picture, including bloom, while it crosses.
    const s = sequence[0];
    await page.evaluate((s) => window.slate(s), s);
    const band = await page.evaluate((s) => {
      const readings = [];
      for (let i = 54; i <= 83; i++) readings.push(window.plate(s, i, i === 54 ? 54 : 1).at);
      return readings;
    }, s);
    const light = band.map(([y]) => y);
    const change = Math.max(...light.map((y, i) => Math.abs(y - (light[i - 1] ?? y))));
    const area = Math.max(...band.map((el) => el[1]));
    const peak = Math.max(...light) - Math.min(...light);
    console.log('Passing a steel plate', { change, area, peak });
    assert(Math.min(...light) > 24 && change < 3 && peak < 8 && area < 0.01);
    return;
  }
  const log = [];
  let offset = 0;
  for (const shot of sequence) {
    const slate = await page.evaluate((s) => window.slate(s), shot);
    console.log(shot.name, slate);
    const times = save
      ? Array.from({ length: shot.frames }, (_, i) => i)
      : [0, 0.18, 0.37, 0.58, 0.81, 1].map((f) => Math.round((shot.frames - 1) * f));
    let last = 0;
    for (const i of times) {
      const { frame, at } = await page.evaluate(([s, n, steps]) => window.plate(s, n, steps), [shot, i, i - last]);
      last = i;
      assert(at.every(Number.isFinite));
      await writeFile(join(out, String(offset + i).padStart(4, '0') + '.jpg'), Buffer.from(frame, 'base64'));
      log.push([offset + i, ...at]);
      if (!save || i % 60 === 0) console.log(shot.name, i, at.map((x) => +x.toFixed(2)).join(' '));
    }
    offset += shot.frames;
    await writeFile(join(out, 'take.json'), JSON.stringify({ sequence, width, height, log }));
  }
});
