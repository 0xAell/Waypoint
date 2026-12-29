// Drive past a specific lot at a measured 8 m/s to inspect the work
// through an unmodified, seated window view, glass and all.
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
import assert from 'node:assert/strict';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
import list from '../src/album/list.json' with { type: 'json' };
const browse = process.env.WAYPOINT_SURVEY;
const fixtures = [
  { record: 10, middle: 34, marks: [32.7, 34, 34.65] },
  { record: 64, middle: 34, marks: [32.3, 34, 35] },
  { record: 83, middle: 34, marks: [34] },
  { record: 83, middle: 58.98, marks: [58.24, 58.98, 59.35] },
  { record: 91, middle: 34, marks: [33.45, 34, 35.25] },
  { record: 94, middle: 34, marks: [32.44, 34, 34.86] },
  { record: 94, middle: 63, marks: [62, 63, 64.9] },
  { record: 110, middle: 34, marks: [34] },
  { record: 110, middle: 69.9, marks: [69.9] },
  { record: 110, middle: 114.55, marks: [114, 115.41] },
];
const calls =
  browse === 'street'
    ? fixtures.map((f) => ({ ...f, z: -2874.7 }))
    : browse
      ? list
          .filter((t) => browse === 'all' || browse.split(',').includes(String(t.number)))
          .map(({ number }) => ({
            record: number,
            middle: 34,
            z: -2874.7,
            marks: [34, 42.1],
          }))
      : [
          { record: 84, middle: 145, z: -2874.7, marks: [142.82, 145.3, 146.85] },
          { record: 98, middle: 228, z: -2874.7, marks: [226.2, 227.75, 228.68, 230] },
        ];
await studio(browse ? 912 : 1920, browse ? 513 : 1080, async (page) => {
  for (const call of calls) {
    const snaps = await page.evaluate(async ({ record, middle, z, marks }) => {
      const a = marks[0] - 3;
      await film.board({ record, at: 11.6, seed: 4, sky: 2, line: 0 });
      const { city: c, run } = window.waypoint,
        n = c.night,
        d = c.duty;
      c.minimal = false;
      n.command('window');
      n.conductor.seek(a);
      const drive = () => {
        const q = d.route.project(-4.14, z + (n.frame.time - middle) * 8);
        d.s = q.s;
        d.lat = q.lat;
        d.bus.place(q.s, q.lat);
        d.bus.v = 8;
        d.bus.locked = false;
        d.model.sync(d.bus, 0.001, d.district.sky.night, d.gear);
      };
      drive();
      return marks.map((t) => {
        run(t - n.frame.time, drive);
        const jpg = film.take({}, 0, 'image/jpeg', 0.958);
        return { t: n.frame.time, z: d.bus.z, x: d.bus.x, seat: d.foot.seated?.x, window: n.saloon.looking, jpg };
      });
    }, call);
    for (const { jpg, ...s } of snaps) {
      console.log(call.record, s);
      if (out)
        await writeFile(out + '/' + call.record + '-' + Math.round(s.t * 100) + '.jpg', Buffer.from(jpg, 'base64'));
      assert.equal(s.window, 'window');
      assert.ok(s.seat < -0.72);
    }
  }
});
