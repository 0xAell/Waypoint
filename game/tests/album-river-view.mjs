// Visit two actual Fifth Avenue stops during a single Film movement.
// Stage the bus before a cut. Do not touch the lens, light or framing.
import { writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1440, 810, async (page) => {
  for (const [tag, position] of [
    ['control', null],
    ['bank', -2713.4],
  ]) {
    const parts = await page.evaluate(async (position) => {
      await film.board({ record: 75, at: 13.2, line: 0, seed: 4, sky: 2 });
      const { city: c, run } = waypoint;
      const { duty: d, night: n } = c;
      c.minimal = false;
      if (position) {
        const q = d.route.project(-4.55, position);
        d.s = q.s;
        d.lat = q.lat;
        d.bus.place(d.s, d.lat);
        d.model.sync(d.bus, 0.001, 0, d.gear);
      }
      n.command('film');
      const start = n.conductor.editList.find((s) => s.kind === 'portrait').start;
      n.conductor.seek(start - 0.4);
      let last = n.frame.time;
      return [65.52, 65.95, 67.09].map((t) => {
        run(t - last);
        last = n.frame.time;
        const shot = film.take({}, 0, 'image/jpeg', 0.966);
        return {
          shot,
          t: last,
          x: d.bus.x,
          z: d.bus.z,
          look: n.saloon.film.shotName,
          width: n.saloon.film.subject?.width,
        };
      });
    }, position);
    for (const { shot, ...meta } of parts) {
      console.log(tag, meta);
      if (out)
        await writeFile(out + '/' + tag + '-' + Math.round(100 * meta.t) + '.jpg', Buffer.from(shot, 'base64'));
      assert.equal(meta.look, 'portrait');
      assert.ok(position ? meta.width < 10 : meta.width > 60);
    }
  }
});
