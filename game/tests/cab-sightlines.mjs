import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { speech } from '../src/company/script.ts';
import { mkdirSync } from 'node:fs';

// Exercise a passenger speaking while a driver needs both steering and
// guidance. Project real points from the articulated rig after each resize.
const line = speech.reduce((a, b) => (a.text.length > b.text.length ? a : b)).text;
const sizes = [
  [1440, 900],
  [1536, 864],
  [1920, 1080],
  [1280, 720],
  [1152, 768],
  [1024, 768],
  [900, 640],
  [812, 520],
  [820, 1180],
  [768, 1024],
  [844, 390],
  [740, 360],
  [667, 375],
  [430, 932],
  [390, 844],
  [393, 852],
  [375, 812],
  [360, 800],
  [320, 660],
  [1366, 768],
  [1280, 800],
  [600, 960],
  [605, 832],
  [768, 768],
  [741, 420],
  [640, 360],
  [568, 320],
  [604, 334],
  [375, 667],
  [360, 640],
  [320, 568],
  [412, 730],
  [393, 660],
  [800, 600],
  [640, 480],
  [704, 390],
  [480, 320],
  [504, 350],
  [615, 335],
  [832, 375],
  [606, 628],
  [680, 530],
  [1024, 480],
  [1080, 1920],
  [3440, 1440],
  [1280, 600],
  [620, 990],
  [668, 1068],
  [712, 952],
  [720, 1280],
  [735, 1125],
  [753, 1333],
  [800, 1280],
  [810, 1080],
  [820, 1220],
  [854, 480],
  [1360, 768],
  [1024, 1366],
  [2224, 1668],
  [640, 1024],
  [854, 393],
  [412, 915],
  [412, 690],
  [428, 744],
  [428, 926],
  [375, 660],
  [360, 570],
  [344, 642],
  [540, 720],
  [485, 640],
  [335, 600],
  [384, 720],
  [432, 800],
  [400, 710],
  [600, 800],
  [904, 1440],
  [912, 1368],
  [601, 962],
  [640, 820],
  [859, 1492],
  [744, 1133],
  [320, 552],
  [540, 868],
  [480, 800],
  [960, 1280],
];
const folder = process.env.WAYPOINT_STILLS;
if (folder) mkdirSync(folder, { recursive: true });
await shift(async (page) => {
  await page.evaluate(() => {
    const { city, run, draw } = waypoint;
    city.start(0, 0, 7, undefined, false, 'local');
    run(1);
    draw();
  });
  const misses = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const results = await page.evaluate(
      ({ line, width, height }) => {
        const { city: c, run, draw, THREE: T } = waypoint;
        run(0.66);
        draw();
        const model = c.duty.model;
        const project = (root, x = 0, y = 0, z = 0) => {
          const q = new T.Vector3(x, y, z).applyMatrix4(root.matrixWorld).project(c.street.camera);
          return [Math.round((q.x + 1) * width * 0.5), Math.round((1 - q.y) * height * 0.5)];
        };
        const points = [project(model.wheel, 0, 0, 0.053), ...model.attendant.arms.map((a) => project(a.tip))];
        // Sample the swept rim, so the entire grasp stays operable as a hand feeds
        // the wheel between the start of a bend and its apex.
        for (let i = 0; i < 24; i++) {
          const angle = (i * Math.PI) / 12;
          points.push(project(model.controls.wheel.parent, 0.248 * Math.cos(angle), 0.248 * Math.sin(angle), 0.01));
        }
        const road = c.cab.road;
        const get = (q) => road.querySelector(q);
        get('.ms-conversation').hidden = false;
        get('[data-display=speaker]').textContent = 'June';
        get('[data-display=words]').textContent = line;
        const flags = [];
        const note = get('.ms-note'),
          button = get('[data-city=remind]');
        const notice = get('[data-display=reminder]');
        notice.textContent = 'Remind rider';
        note.textContent = 'Please wait for the last rider.';
        const targets = [
          '.ms-center',
          '.ms-conversation',
          '.ms-stop',
          '.ms-utility',
          '.ms-instruments',
          '.ms-commands',
          '.ms-touch.ms-go',
          '.ms-touch.ms-steer',
        ];
        const rect = (q) => get(q).getBoundingClientRect();
        const both = (a, b) =>
          a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        for (const help of ['remind', 'flash', 'drive']) {
          note.hidden = help !== 'flash';
          button.hidden = help !== 'remind';
          for (const size of ['normal', 'extra']) {
            document.documentElement.dataset.textSize = size;
            for (const touch of width <= 1024 ? [false, true] : [false]) {
              road.classList.toggle('touch-road', touch);
              for (const [i, name] of targets.entries()) {
                const a = rect(name);
                if (!a.width || !a.height) continue;
                const fail = (what) =>
                  flags.push(
                    [
                      help,
                      size,
                      touch ? 'tap' : 'keys',
                      name,
                      what,
                      [a.left, a.top, a.right, a.bottom].map(Math.round),
                    ].join(' '),
                  );
                if (a.top < -0.5 || a.left < -0.5 || a.right > width + 0.5 || a.bottom > height + 0.5)
                  fail('cropped');
                for (const next of targets.slice(i + 1)) {
                  const b = rect(next);
                  if (b.width && b.height && both(a, b)) fail('overlaps ' + next);
                }
                for (const [j, [x, y]] of points.entries()) {
                  if (x >= a.left - 4 && x <= a.right + 4 && y >= a.top - 4 && y <= a.bottom + 4)
                    fail(['horn', 'left', 'right'][j] ?? 'rim ' + (j - 3));
                }
              }
            }
          }
        }
        return {
          flags,
          extent: [
            points[9][1],
            points[21][1],
            ...['.ms-conversation', '.ms-instruments', '.ms-commands'].map((name, i) =>
              Math.round(rect(name)[i === 0 ? 'bottom' : 'top']),
            ),
          ],
        };
      },
      { line, width, height },
    );
    if (results.flags.length) misses.push({ width, height, ...results });
    if (folder) await page.screenshot({ path: folder + '/' + width + '-' + height + '.jpg', quality: 92 });
  }
  for (const { width, height, flags, extent } of misses)
    console.log(
      width,
      height,
      JSON.stringify(extent),
      flags.length,
      [...new Set(flags.map((s) => s.split(' ')[3] + ':' + s.split(' ')[4] + ':' + s.split(' ')[5]))].join(' '),
    );
  assert.equal(misses.length, 0, 'Cab controls or hands obscured while a passenger speaks');
  console.log(
    sizes.length,
    'driving views with both gloves, horn, text sizes, guidance and passenger captions in view',
  );
});
