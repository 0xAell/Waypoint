// Shoot real-time 60 Hz simulation in two-tick exposures. Each take resets
// from a published dispatch choice. A camera rig can move independently
// of the vehicle, but does not move the bus, passengers, sky or traffic.
import { quietPage } from '../tests/quiet.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const frames = process.argv.includes('--frames');
const press = process.argv.includes('--press');
const proof = !(frames || press);
const directory = process.argv.find((s) => s.startsWith('--out='))?.slice(6);
const include = process.argv
  .find((s) => s.startsWith('--only='))
  ?.slice(7)
  .split(',');
const width = proof ? 1024 : 1920;
fs.mkdirSync('captures', { recursive: true });
const out = directory ? path.join('captures', directory) : fs.mkdtempSync('captures/lens-');
if (directory && !/^[a-zA-Z0-9-]+$/.test(directory)) throw Error('Invalid roll');
fs.mkdirSync(out, { recursive: true });
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, watch: null, open: false, hmr: false },
});
console.log(out);
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const page = await browser.newPage({ viewport: { width, height: (width * 9) / 16 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.error(m.text().slice(0, 200));
    }
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() =>
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, touch: false, announce: false } }),
    ),
  );
  await page.goto(server.resolvedUrls.local[0] + '?manual', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.waypoint);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const { city: c, input: e, run: r, THREE: T, renderer: m } = waypoint;
    c.training = c.steering = true;
    const { lots } = await import('/src/borough/addresses.ts');
    const { latitude } = await import('/src/manhattan/line.ts');
    const step = (k) => c.act(k);
    Object.assign(window, { c, e, r, step });
    // A physical camera tied to coach space, a tracking car, a driver or
    // a passenger. No UI elements or captions are baked into the film.
    window.setup = (s) => {
      let { ticket, sky, line, seed, at, age, view, ready, shift, action } = s;
      e.stick.forward = e.stick.back = e.stick.right = 0;
      e.lookX = e.lookY = 0;
      c.start(line ?? 0, sky ?? 0, seed ?? 7, undefined, false, ticket ?? 'local');
      const d = c.duty;
      Object.assign(window, { d });
      if (ready === 'board') {
        step('doors');
      } else if (ready === 'walk') {
        step('exit');
        r(70, () => d.foot.walk.active);
        r(1.1);
      } else {
        step('bags');
        if (ready === 'window') d.foot.window(1);
        if (age !== undefined) r(140, () => d.voyage.age > age);
        else if (s.site !== undefined) r(1500, () => Math.abs(d.works.progress(d.s) - s.site) < 0.16);
        else if (s.bend) {
          const approach = latitude(79) - 34;
          r(800, () => d.index === 6 && d.bus.z > approach);
          if (d.index !== 6 || Math.abs(approach - d.bus.z) > 0.4) throw Error('Missed the East 79th turn');
        } else if (s.z) r(560, () => d.bus.z > s.z);
        else r(at || 0.3);
        if (ready !== 'march' && ready !== 'window') {
          step('bags');
          e.stick.forward = 1;
          r(0.11);
        }
      }
      if (action === 'handover') {
        e.stick.forward = 0;
        step('bags');
      }
      if (action === 'request') {
        step('exit');
        r(80, () => d.foot.path > 0);
      }
      if (shift) r(shift);
      if (s.sand) {
        const w = d.foot.walk;
        const hotel = lots.find((x) => x.id === 55).entry;
        const face = (at, aim = -0.036) => {
          w.heading = Math.atan2(w.x - at.x, w.z - at.z);
          w.tilt = aim;
        };
        const go = (p) => {
          e.stick.forward = 1;
          for (let n = 0; n < 1500 && Math.hypot(w.x - p.x, w.z - p.z) > 0.049; n++) {
            face(p);
            r(1 / 60);
          }
          e.stick.forward = 0;
          if (Math.hypot(w.x - p.x, w.z - p.z) > 0.07) throw Error('Missed hotel path');
        };
        const itinerary = d.book.preview(hotel);
        for (const point of itinerary.steps) go(point);
        face(hotel);
        r(0.18);
        if (s.sand === 'door') step('doors');
        if (s.sand === 'checkin') {
          step('doors');
          r(2.27);
          const { desk } = w.room;
          face(desk, -0.086);
        }
      }
      if (s.direction !== undefined) {
        d.foot.walk.heading = s.direction;
        d.foot.walk.tilt = -0.085;
      }
      if (s.stride) e.stick[s.stride < 0 ? 'back' : 'forward'] = Math.abs(s.stride);
      if (c.minimal !== (s.view !== 0)) step('picture');
      c.view = view ?? 0;
      c.lastView = -1;
      waypoint.draw();
      return [
        d.line.code,
        d.index,
        d.status,
        d.relief.position,
        Math.round(d.bus.z),
        d.voyage.kind,
        Math.round(d.voyage.age),
        Math.round(d.bus.v * 2.237),
        m.domElement.width,
      ];
    };
    window.expose = (s, n, u, quality) => {
      const { camera: cam, model } = c.street;
      r(n / 30);
      const k = u * 0.64 + 0.36 * u * u * (3 - 2 * u);
      const blend = (a, b) => a.map((v, i) => v + ((b ?? a)[i] - v) * k);
      const [x, y] = blend(s.look || [0, 0], s.endLook);
      e.lookX = x;
      e.lookY = y;
      if (s.view !== undefined) c.view = s.view;
      waypoint.draw();
      if (s.lens) {
        const [x0, y0, z0, x1, y1, z1, fov] = blend(s.lens, s.end);
        const cameraSpace = (x, y, z) => {
          const spot = new T.Vector3(x, y, z);
          if (s.bend) return spot.applyMatrix4(model.attendant.root.matrixWorld);
          if (s.local) return spot.applyMatrix4(model.body.matrixWorld);
          if (!s.fixed) spot.add(new T.Vector3(d.bus.x, d.bus.y, d.bus.z));
          return spot;
        };
        cam.position.copy(cameraSpace(x0, y0, z0));
        cam.lookAt(cameraSpace(x1, y1, z1));
        cam.fov = fov;
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
        cam.layers.set(0);
        model.setDriverView(!!s.bend);
        m.shadowMap.needsUpdate = true;
        // Match the live cab's finishing pass after moving the lens.
        waypoint.composer.passes.at(-1).frame(cam);
        waypoint.composer.render(1 / 30);
      }
      return m.domElement.toDataURL('image/jpeg', quality).split(',')[1];
    };
  });
  const takes = [
    [
      'curb',
      94,
      {
        ready: 'board',
        view: 2,
        seed: 4,
        lens: [-0.48, 1.26, 9.32, -0.39, 1.63, -0.37, 51],
        end: [1.3, 1.63, 10.3, -0.21, 1.61, 0.38, 46],
      },
    ],
    [
      'fare',
      88,
      {
        ready: 'board',
        shift: 2.9,
        view: 2,
        lens: [-3.41, 1.59, 6.86, -0.73, 1.53, 3.2, 39],
        end: [-3.28, 1.7, 6.05, -0.69, 1.42, 3.66, 38],
      },
    ],
    ['dash', 119, { at: 49, view: 0, look: [-0.11, 0.037], endLook: [0, -0.014] }],
    [
      'rotunda',
      111,
      {
        z: -2425,
        view: 1,
        lens: [-6.1, 2.36, -10.1, 9.6, 4.27, 8.34, 48],
        end: [-5.42, 1.91, -9.89, 10, 4.45, 11, 48],
      },
    ],
    // One continuous corner. The input, steering box, hands, indicator
    // lights and bus suspension all advance at ordinary simulation speed.
    [
      'bend',
      330,
      {
        bend: true,
        view: 0,
        shift: 1.15,
        lens: [0.013, 1.316, -0.042, 0, 0.888, -0.647, 55],
        end: [-0.029, 1.276, -0.072, 0, 0.856, -0.625, 48],
      },
    ],
    ['works', 104, { ticket: 'works', site: -41, view: 0, look: [0.2, -0.03], endLook: [0, -0.05] }],
    ['tap', 123, { ticket: 'works', site: -27, view: 1, look: [-0.08, 0.11], endLook: [-0.49, 0.23] }],
    [
      'west',
      105,
      {
        at: 52,
        view: 1,
        sky: 1,
        lens: [0.8, 1.1, 11.76, -0.51, 1.52, -0.33, 39],
        end: [-1.7, 1.25, 11.91, -0.11, 1.7, 0.31, 42],
      },
    ],
    ['rain', 117, { at: 48, sky: 1, view: 0, look: [0, -0.045], endLook: [0.09, 0.03] }],
    ['handover', 112, { at: 48, view: 3, action: 'handover' }],
    [
      'regulars',
      100,
      {
        ready: 'march',
        at: 51,
        seed: 13,
        view: 3,
        local: true,
        lens: [0, 2.01, -4.07, 0, 1.62, -0.14, 57],
        end: [0, 1.93, -3.46, 0, 1.72, 0.4, 56],
      },
    ],
    ['stop', 89, { ready: 'walk', direction: -1.47, view: 3, stride: -0.7 }],
    ['enter', 109, { ready: 'walk', seed: 91, sand: 'door', stride: 0.96, view: 3 }],
    ['lamps', 75, { at: 54, view: 2, sky: 3, look: [0.22, 0.24], endLook: [-0.17, 0.01] }],
    ['calf', 109, { ticket: 'whales', age: 4.87, view: 3, look: [0, -0.225], endLook: [0, -0.246] }],
    [
      'spray',
      139,
      {
        ticket: 'whales',
        age: 13.1,
        view: 1,
        lens: [7.32, 5.43, 10, 1.24, 10.6, 31, 38],
        end: [5.19, 8.27, 10.14, 1.14, 10.04, 31.2, 39],
      },
    ],
    [
      'pod',
      140,
      {
        ticket: 'whales',
        age: 30,
        view: 1,
        lens: [5.31, 4.37, 18, -0.1, 5.77, -1.61, 43],
        end: [8.08, 4.18, 18.1, -0.21, 5.96, -2.78, 43],
      },
    ],
    [
      'case',
      96,
      {
        ticket: 'break',
        age: 9.47,
        view: 2,
        local: true,
        lens: [1.97, 1.1, -10.37, 0.24, 1.89, -5.65, 55],
        end: [0.56, 1.54, -10.7, 0.13, 1.78, -5.8, 52],
      },
    ],
    [
      'tools',
      121,
      {
        ticket: 'break',
        age: 14.13,
        view: 2,
        local: true,
        lens: [2.81, 1.75, -9.27, 0.71, 1.54, -6, 46],
        end: [2.44, 1.09, -9.32, 0.72, 1.55, -6.35, 42],
      },
    ],
    ['1936', 143, { ticket: 'past', at: 51, view: 1, look: [-0.15, 0.23], endLook: [0.13, 0.32] }],
    ['vesper', 111, { ticket: 'alpine', at: 51, view: 1, look: [-0.24, 0.04], endLook: [-0.62, 0.26] }],
    ['lake', 102, { ticket: 'alpine', at: 50, ready: 'window', view: 3 }],
    ['orison', 117, { ticket: 'ember', at: 49, view: 1, look: [0.13, -0.05], endLook: [-0.19, -0.13] }],
    ['leak', 84, { ticket: 'tide', age: 4.8, view: 3, look: [0, 0.33], endLook: [0.02, 0.46] }],
    ['deck', 108, { ticket: 'tide', at: 48, view: 0, look: [-0.02, 0.1], endLook: [-0.18, -0.007] }],
    ['afloat', 130, { ticket: 'tide', at: 53, view: 1, look: [0.19, 0.31], endLook: [-0.12, 0.02] }],
    ['canopy', 118, { ticket: 'future', at: 52, view: 1, look: [0.31, 0.1], endLook: [0, -0.44] }],
    [
      'farewell',
      107,
      {
        z: -2421,
        view: 2,
        lens: [-0.12, 1.24, 11.28, 3.38, 2.99, 0.39, 41],
        end: [1.21, 1.43, 11.41, 2.74, 3.01, -0.53, 44],
      },
    ],
    ['night', 100, { at: 54, sky: 2, view: 1, look: [0.19, 0.2], endLook: [-0.05, -0.04] }],
    [
      'noir',
      106,
      {
        z: -2411,
        view: 1,
        sky: 2,
        lens: [-1.24, 1.19, 10.6, 0.04, 1.84, 0.02, 43],
        end: [-1.41, 1.59, 12.6, 1, 2.1, 0.05, 47],
      },
    ],
  ];
  if (!frames)
    takes.push(
      [
        'plaza',
        124,
        {
          z: -1914,
          view: 1,
          lens: [1.72, 7.95, -17.9, -8.41, 5.16, 10, 51],
          end: [0.31, 10.72, -20.1, -9.45, 4.96, 11.7, 51],
        },
      ],
      [
        'shadow',
        94,
        {
          at: 52,
          view: 3,
          action: 'handover',
          local: true,
          lens: [0.26, 1.78, -3.32, -0.71, 1.62, -4.47, 45],
          end: [-0.04, 1.82, -3.43, -0.81, 1.62, -4.42, 46],
        },
      ],
      ['stand', 106, { ready: 'walk', direction: -0.61, view: 3, stride: -0.58 }],
      [
        'sail',
        111,
        {
          ticket: 'whales',
          age: 31.4,
          view: 2,
          lens: [-1.21, 3.63, 18.1, -0.51, 5.02, -1, 41],
          end: [0.15, 3.03, 16.69, -0.2, 5.01, -3, 42],
        },
      ],
      [
        'inside',
        97,
        {
          at: 48,
          view: 3,
          seed: 4,
          action: 'handover',
          local: true,
          lens: [0, 1.9, -3.4, -0.29, 1.7, -0.45, 54],
          end: [0.07, 1.72, -2.19, -0.46, 1.66, -0.11, 48],
        },
      ],
      ['water', 105, { ticket: 'tide', at: 51, view: 2, look: [0.185, -0.15], endLook: [0.32, 0.04] }],
      [
        'flood',
        98,
        {
          ticket: 'tide',
          age: 9.19,
          view: 3,
          local: true,
          lens: [0, 1.14, -4.04, 0, 1.03, 0.34, 66],
          end: [0.02, 1.16, -3.71, 0, 1.21, -0.21, 60],
        },
      ],
    );
  const plan = [];
  for (const [name, count, s] of takes) {
    if (include && !include.includes(name)) continue;
    const meta = await page.evaluate((s) => setup(s), s);
    console.log(name, meta.join(' · '), new Date().toISOString());
    assert.equal(meta.at(-1), width);
    if (s.ticket && s.ticket !== 'works') assert.equal(meta[5], s.ticket);
    const indices = frames ? Array.from({ length: count }, (_, i) => i) : [0, Math.floor(count / 2), count - 1];
    let last = -1;
    for (const i of indices) {
      const pic = await page.evaluate(({ s, n, u, q }) => expose(s, n, u, q), {
        s,
        n: i - last,
        u: i / (count - 1),
        q: frames ? 0.955 : 0.972,
      });
      last = i;
      const file = path.join(out, name + '-' + String(i).padStart(4, '0') + '.jpg');
      fs.writeFileSync(file, Buffer.from(pic, 'base64'));
      if (press && i === indices[1] && !s.lens) {
        await page.evaluate(() => {
          if (c.minimal) step('picture');
          waypoint.draw();
        });
        await page.screenshot({ path: path.join(out, 'hud-' + name + '.jpg'), type: 'jpeg', quality: 94 });
        await page.evaluate((s) => {
          if (c.minimal !== (s.view !== 0)) step('picture');
        }, s);
      }
    }
    plan.push({ name, count, s, meta });
    fs.writeFileSync(path.join(out, 'itinerary.json'), JSON.stringify(plan, null, 2) + '\n');
    assert.deepEqual(errors, []);
  }
} finally {
  await browser?.close();
  await server.close();
}
