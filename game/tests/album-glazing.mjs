// Two exposures through each passenger window on a stationary playback frame.
// Compare the transmitted colour with the same light and the pane lifted out.
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
import assert from 'node:assert/strict';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
const debug = process.env.WAYPOINT_GLASS === 'lens';
const stats = [];
await studio(1000, 568, async (page) => {
  for (const record of [84, 75, 98, 13, 119, 2])
    for (const side of [-1, 1]) {
      const { scores, images } = await page.evaluate(
        async ({ record, side, debug }) => {
          await film.board({
            record,
            at: 15.6,
            seed: 4,
            sky: 2,
            line: 0,
            seek: 0.49,
            actions: side > 0 ? [[0.7, 'night lighter']] : [],
          });
          const { city: c, run } = waypoint,
            d = c.duty,
            n = c.night,
            m = d.model;
          n.command('window');
          run(3.75);
          if (!d.foot.seated || d.foot.seated.x * side < 0) throw Error('wrong side');
          const g = m.glassMat,
            lamps = m.lamps,
            images = {},
            l = lamps.map((p) => p.intensity),
            values = [g.opacity, g.emissiveIntensity];
          const get = async (label, op = values[0], em = values[1], bulbs = true, visible = true) => {
            g.opacity = op;
            g.emissiveIntensity = em;
            g.visible = visible;
            lamps.forEach((p, i) => (p.intensity = bulbs ? l[i] : 0));
            const snap = film.take({}, 0, 'image/png', 1);
            if (debug || label === 'printed') images[label] = snap;
            const img = new Image();
            img.src = 'data:image/png;base64,' + snap;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const pix = ctx.getImageData(178, 106, 644, 356).data;
            const result = new Uint8Array(644 * 356 * 3);
            for (let i = 0, j = 0; i < pix.length; i += 4) {
              result[j++] = pix[i];
              result[j++] = pix[i + 1];
              result[j++] = pix[i + 2];
            }
            return result;
          };
          const ref = await get('bare', 0, 0, true, false);
          const compare = async (...config) => {
            const a = await get(...config);
            let sum = 0,
              bias = 0;
            for (let j = 0; j < a.length; j++) {
              sum += Math.abs(a[j] - ref[j]);
              bias += a[j] - ref[j];
            }
            return [+(sum / a.length).toFixed(2), +(bias / a.length).toFixed(2)];
          };
          const scores = { record, side };
          if (debug) {
            scores.nolights = await compare('dark', values[0], values[1], false);
            scores.noemission = await compare('noemission', values[0], 0);
            scores.light = await compare('light', 0.015, 0.008);
            scores.clear = await compare('clear', 0.003, 0);
          }
          scores.printed = await compare('printed');
          return { scores, images };
        },
        { record, side, debug },
      );
      console.log(scores);
      stats.push(scores);
      if (out)
        for (const [label, v] of Object.entries(images))
          await writeFile(
            out + '/' + record + (side > 0 ? 'R' : 'L') + '-' + label + '.png',
            Buffer.from(v, 'base64'),
          );
      if (debug && record === 75) break;
    }
});
assert(
  stats.every((s) => s.printed[0] < 9),
  'Glass changes the central view by more than 9 code values',
);
assert(
  stats.every((s) => s.printed[0] > 0.05),
  'Keep a real pane over every window',
);
