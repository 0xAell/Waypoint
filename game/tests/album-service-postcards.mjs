// Take real Manhattan pictures for the service selector. No album motion,
// captions, UI, crowd or weather overlays are added after capture.
import { studio } from '../scripts/album/studio.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const target = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (!target) throw Error('Choose an output folder');
await mkdir(target, { recursive: true });
// Use consistent camera placement so time-of-day changes are visible.
// Line, stop, along-route offset and camera in metres, degrees.
const scenes = [
  [0, 4, -11, [10.24, 1.45, 12.01, -1.9, 2.39, -1.63, 44]],
  [1, 0, -15, [9.923, 1.36, 12.44, -1.97, 1.263, -0.19, 36]],
  [2, 16, -16, [8.842, 3.885, -9.42, -2.445, 1.117, 1.13, 40]],
];
const size = 960;
await studio(size, size * 0.5625, async (page) => {
  for (const sky of [0, 1, 2, 3]) {
    for (let line = 0; line < 3; line++) {
      await page.evaluate(
        async ({ line, sky }) => {
          await film.board({ line, sky, at: 12.48, seed: 4 });
        },
        { line, sky },
      );
      for (const [i, [r, stop, distance, lens]] of scenes.entries()) {
        if (r !== line) continue;
        const file = await page.evaluate(
          ({ stop, distance, lens }) => {
            const { city, run } = window.waypoint,
              d = city.duty;
            const pose = () => {
              d.s = d.route.stops[stop] + distance;
              d.lat = 2.96;
              d.bus.place(d.s, d.lat);
              d.bus.v = 0;
              d.model.sync(d.bus, 1 / 60, d.district.sky.night, d.gear);
            };
            pose();
            run(0.22, pose);
            pose();
            const camera = { space: 'fixed', lens, iris: 0.021, focus: 16, vignette: 0.11 };
            film.take(camera, 0, null);
            return film.take(camera, 0, 'image/webp', 0.886);
          },
          { stop, distance, lens },
        );
        const buf = Buffer.from(file, 'base64');
        assert(buf.length > 2800);
        await writeFile(join(target, i + '-' + sky + '.webp'), buf);
      }
      console.log(line, sky);
    }
  }
});
