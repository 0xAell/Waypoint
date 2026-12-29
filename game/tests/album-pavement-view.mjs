// Photograph the same spot on the same moving street from an actual
// window seat and a close lens on the sidewalk. Both use the live sun.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
const app = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
const load = (path) => app.ssrLoadModule('/src/' + path + '.ts');
const { World } = await load('album/worlds/world');
const { places } = await load('album/worlds/places');
const { pitches, trade } = await load('album/worlds/pavement');
const { latitude } = await load('manhattan/line');
const numbers = process.env.WAYPOINT_PITCHES?.split(' ').map(Number);
const frames = [];
for (const place of places) {
  const record = place.number;
  if (!trade(record) || (numbers && !numbers.includes(record))) continue;
  const w = new World(place, 0);
  const coords = pitches(w, [])
    .map((p) => p.matrix.elements.slice(12, 15))
    .filter(([x, , z]) => x > 3 && x < 60 && z < latitude(79) && z > latitude(96));
  assert(coords.length);
  frames.push({ record, coords });
  w.site.dispose();
}
await app.close();
await studio(1376, 774, async (page) => {
  for (const input of frames) {
    const ride = await page.evaluate(async ({ record, coords }) => {
      await film.board({ record, at: 12.3, seed: 4, sky: 2, line: 0 });
      const { city: c, run } = window.waypoint,
        { duty: d, night: n } = c;
      c.minimal = false;
      n.command('window');
      let zs = 0;
      const drive = () => {
        const q = d.route.project(-4.14, zs + (n.frame.time - 36) * 8);
        d.s = q.s;
        d.lat = q.lat;
        d.bus.place(q.s, q.lat);
        d.bus.v = 8;
        d.bus.locked = false;
        d.model.sync(d.bus, 0.001, d.district.sky.night, d.gear);
      };
      for (const [x, y, z] of coords) {
        zs = z - 3.15;
        n.conductor.seek(34);
        drive();
        run(2, drive);
        const near = d.voyage.performance.worlds.world.site.root.children.find((o) => {
          if (
            !o.isInstancedMesh ||
            !o.visible ||
            ![
              'Striped rain fly',
              'Chestnut cart',
              'Pillar box',
              'Edge of the clearing',
              'Morning auction',
              'Reading room',
              'Line thirteen',
            ].includes(o.name)
          )
            return false;
          for (let i = 0; i < o.count; i++)
            if (Math.hypot(o.instanceMatrix.array[16 * i + 12] - x, o.instanceMatrix.array[16 * i + 14] - z) < 0.59)
              return true;
          return false;
        });
        if (!near) continue;
        const snap = (lens) => film.take(lens ? { lens, space: 'stage', iris: 0 } : {}, 0, 'image/jpeg', 0.958);
        const data = {
          seat: snap(),
          close: snap([x - 4.2, y + 1.43, z - 1.048, x, y + 1.27, z, 37]),
          detail: snap(
            near.name === 'Pillar box'
              ? [x - 1.94, y + 0.835, z - 0.974, x, y + 0.609, z - 0.38, 37]
              : [x - 2.32, y + 1.566, z + 0.32, x, y + 1.383, z, 34],
          ),
        };
        return { x, y, z, source: near.name, view: n.saloon.looking, positions: data };
      }
    }, input);
    assert(ride, 'No active pitch at ' + input.record);
    assert.equal(ride.view, 'window');
    console.log(input.record, ride.source, ride.z.toFixed(2));
    if (out)
      for (const [kind, jpeg] of Object.entries(ride.positions))
        await writeFile(out + '/' + input.record + '-' + kind + '.jpg', Buffer.from(jpeg, 'base64'));
  }
});
