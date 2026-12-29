// One cold departure, then a turn at East 79th. Play the same inputs for
// the proof and the film. Poses, passengers and contact shadows are live.
import { shift } from '../tests/through-harness.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const proof = process.argv.includes('--proof');
const width = proof ? 960 : 1920,
  fps = 60;
fs.mkdirSync('captures', { recursive: true });
const out = fs.mkdtempSync(proof ? 'captures/cab-proof-' : 'captures/cab-roll-');
console.log(out);
const shots = [
  [
    'start',
    144,
    [0.188, 1.215, -0.386, 0.389, 0.775, -0.7, 35],
    [0.157, 1.167, -0.412, 0.364, 0.79, -0.718, 32],
    [[24, 'starter']],
  ],
  [
    'press',
    111,
    [0.398, 0.491, -0.635, 0.003, 0.285, -0.328, 47],
    [0.366, 0.452, -0.648, -0.062, 0.294, -0.349, 46],
    [
      [12, 'apply'],
      [73, 'release'],
    ],
  ],
  [
    'doors',
    93,
    [-0.135, 1.269, -0.39, -0.39, 0.93, -0.8, 40],
    [-0.177, 1.271, -0.427, -0.412, 0.926, -0.83, 39],
    [[12, 'doors']],
  ],
  [
    'platform',
    90,
    [0.099, 1.357, -0.035, 1.54, 0.952, -0.172, 61],
    [0.135, 1.317, -0.079, 1.55, 0.912, -0.136, 56],
  ],
  [
    'drive',
    84,
    [0.448, 1.12, -0.463, 0.402, 0.775, -0.736, 47],
    [0.424, 1.098, -0.493, 0.43, 0.772, -0.739, 42],
    [[9, 'selectD']],
  ],
  [
    'signal',
    84,
    [-0.395, 1.2, -0.451, -0.239, 0.819, -0.71, 32],
    [-0.383, 1.183, -0.479, -0.239, 0.819, -0.71, 29],
    [[10, 'one']],
  ],
  [
    'park',
    90,
    [-0.332, 1.252, -0.508, -0.427, 0.917, -0.832, 39],
    [-0.367, 1.238, -0.524, -0.439, 0.921, -0.841, 37],
    [[14, 'slow']],
  ],
  [
    'horn',
    84,
    [0, 1.312, -0.112, 0, 0.846, -0.62, 49],
    [0.011, 1.29, -0.093, 0, 0.845, -0.614, 49],
    [[18, 'horn']],
  ],
  ['bend', 840, [0.013, 1.316, -0.042, 0, 0.888, -0.647, 55], [-0.029, 1.276, -0.072, 0, 0.856, -0.625, 48]],
];
let cursor = 0;
const sheet = [];
await shift(
  async (page) => {
    await page.evaluate(async () => {
      const { city: c, renderer: m, input: e, THREE: T, run, draw } = waypoint;
      const { latitude } = await import('/src/manhattan/line.ts');
      c.training = c.steering = true;
      function start(detailed) {
        e.clear();
        c.start(0, 0, 7, undefined, detailed, 'local');
        c.act('picture');
        c.view = 0;
        draw();
      }
      start(true);
      run(0.3);
      const check = (ok, message) => {
        if (!ok) throw Error(message);
      };
      window.roll = ({ name, n, length, a, b, events = [], capture }) => {
        if (n === 0) {
          const d = c.duty;
          if (name === 'press') check(d.gear.engine, 'Engine did not catch');
          if (name === 'doors') check(d.operation.checked, 'Incomplete air test');
          if (name === 'drive') {
            run(40, () => d.parked);
            check(d.parked, 'Boarding did not finish');
            c.act('doors');
            run(4);
            check(d.index === 1 && d.setBrake, 'Unexpected station departure');
          }
          if (name === 'signal') check(d.gear.range === 'D', 'Drive unavailable');
          if (name === 'horn') check(!d.setBrake, 'Still secured');
          if (name === 'bend') {
            start(false);
            const trip = c.duty,
              mark = latitude(79) - 34;
            c.act('bags');
            run(800, () => trip.index === 6 && trip.bus.z > mark);
            check(trip.index === 6 && Math.abs(trip.bus.z - mark) < 0.4, 'Missed East 79th');
            c.act('bags');
            e.stick.forward = 1;
            run(0.11);
            run(1.15);
          }
        }
        for (const [at, key] of events) {
          if (n !== at) continue;
          if (key === 'apply' || key === 'release') e.stick.hold = key === 'apply';
          else c.act(key);
        }
        run(1 / 60);
        const { camera, model } = c.street;
        const angle = model.controls.wheel.rotation.z;
        const stroke = model.gesture.active?.key;
        if (!capture) return { angle, stroke };
        draw();
        const u = n / (length - 1),
          k = u * (0.55 + 0.45 * u * (3 - 2 * u));
        // Lift the eye to Madison Avenue after the hands have fed the
        // last spoke round. Keep this an uninterrupted shot, at road speed.
        const road = [0, 1.33, -0.025, 0, 1.172, -0.886, 64];
        const t = name === 'bend' ? Math.min(1, Math.max(0, (n - 618) / 207)) : 0;
        const [x, y, z, i, j, l, fov] = a.map((v, i) => {
          const lens = v + (b[i] - v) * k;
          return lens + (road[i] - lens) * t * t * (3 - 2 * t);
        });
        const cab = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(model.attendant.root.matrixWorld);
        camera.position.copy(cab(x, y, z));
        camera.lookAt(cab(i, j, l));
        camera.fov = fov;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
        camera.layers.set(0);
        model.setDriverView(true);
        m.shadowMap.needsUpdate = true;
        // Use the game's own optics and multisampled depth for close-ups.
        // An ordinary renderer.render here skips the whole finishing pass.
        const focus = Math.hypot(x - i, y - j, z - l);
        const iris = name === 'bend' ? 0 : name === 'horn' ? 1.2 : name === 'platform' ? 1 : 2.25;
        waypoint.composer.passes.at(-1).frame(camera, focus, iris);
        waypoint.composer.render(1 / 60);
        return {
          angle,
          stroke,
          frame: m.domElement.toDataURL('image/jpeg', 0.965).split(',')[1],
          width: m.domElement.width,
        };
      };
    });
    for (const [name, length, a, b, events] of shots) {
      const seen = new Set(),
        angles = [];
      for (let n = 0; n < length; n++) {
        const capture =
          !proof || [0, 24, 34, 39, 50, 57, 67, length - 1].includes(n) || (name === 'bend' && n % 60 === 0);
        const {
          frame,
          angle,
          stroke,
          width: w,
        } = await page.evaluate((opts) => roll(opts), { name, n, length, a, b, events, capture });
        if (stroke) seen.add(stroke);
        angles.push(angle);
        if (!capture) continue;
        assert.equal(w, width);
        const file = proof ? name + '-' + n : String(cursor + n).padStart(5, '0');
        fs.writeFileSync(path.join(out, file + '.jpg'), Buffer.from(frame, 'base64'));
      }
      const peak = +Math.max(...angles.map(Math.abs)).toFixed(3);
      sheet.push({ name, at: cursor, length, strokes: [...seen], peak });
      console.log(name, cursor, [...seen].join(','), peak);
      cursor += length;
    }
  },
  { viewport: { width, height: (width * 9) / 16 } },
);
fs.writeFileSync(path.join(out, 'sheet.json'), JSON.stringify({ fps, width, shots: sheet }, null, 2) + '\n');
assert.equal(cursor, 27 * fps);
for (const s of sheet.slice(0, sheet.findIndex((s) => s.name === 'horn')))
  assert.ok(s.peak < 0.001, 'Assistance turned the parked wheel during ' + s.name);
assert.ok(sheet.at(-1).peak > 2, 'Steering sweep missing');
for (const key of ['starter', 'doors', 'selectD', 'indicator', 'panelPark'])
  assert.ok(
    sheet.some((s) => s.strokes.includes(key)),
    'Missing ' + key,
  );
if (!proof) {
  for (const web of [true, false]) {
    const flags = web ? ['-vf', 'scale=1280:720:flags=lanczos', '-crf', '20'] : ['-crf', '16'];
    const movie = path.join(out, web ? 'cab.mp4' : 'at-the-wheel.mp4');
    const result = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-framerate',
        String(fps),
        '-i',
        path.join(out, '%05d.jpg'),
        '-an',
        ...flags,
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-preset',
        'medium',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-metadata',
        'title=Waypoint · At the Wheel',
        movie,
      ],
      { stdio: 'inherit' },
    );
    assert.equal(result.status, 0);
  }
}
console.log('Ready', out);
