// Check the actual skinned keepsakes against the window-seat lens. No
// soundtrack needed. The physical boarding sequence is part of the test.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { shift } from './through-harness.mjs';
import { install } from './album-traveler-fixture.mjs';

const portraits = process.env.WAYPOINT_PORTRAITS_ONLY === '1';
const frames = {
  1: [33, 116.3],
  5: [51],
  9: [59],
  14: [128],
  36: [61],
  39: [160],
  43: [45],
  47: [125],
  52: [99],
  63: [137],
  68: [51],
  71: [166],
  75: [183],
  78: [134],
  82: [53],
  85: [19.03],
  90: [132],
  93: [105],
  98: [54.2, 105.14, 160, 222, 228.74],
  101: [194],
  105: [17.5, 93.61, 169.7],
  109: [95.61],
  114: [112.1],
  117: [111],
  119: [23],
  120: [43.25, 135, 162.47],
};
const keys = process.argv.length > 2 ? process.argv.slice(2).map(Number) : Object.keys(frames).map(Number);
const path = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (path) await mkdir(path, { recursive: true });
const results = [];
await shift(
  async (page) => {
    await page.locator('.city-start').click();
    await install(page);
    await page.evaluate(async () => {
      const { AlbumSaloon } = await import('/src/album/saloon/index.ts');
      const { AlbumWorlds, places } = await import('/src/album/worlds/index.ts');
      const { skinProbe } = await import('/tests/album-traveler-depth.mjs');
      const { city, input, THREE: T } = waypoint;
      let previous;
      window.previewDetail = (n, side) => {
        previous?.dispose();
        const t = trip(n, 4);
        const { d, album, frame } = t;
        frame.id = places.find((p) => p.number === n).id;
        d.voyage.performance = {
          worlds: new AlbumWorlds(d.district),
          get frame() {
            return t.frame;
          },
        };
        frame.duration = 350;
        frame.cue = { text: 'Pass the post office', start: 0, end: 330 };
        frame.timing = 'timed';
        frame.preview = false;
        frame.destination = 'Grand Central';
        const saloon = (previous = new AlbumSaloon(d, city.street.camera));
        if (!saloon.seat(side, album.companion)) throw Error('Unavailable seat ' + n);
        city.minimal = true;
        input.handOff();
        input.onFoot = true;
        city.glance = city.read = 0;
        city.view = 3;
        const step = (seconds, until) =>
          t.advance(seconds, until, () => {
            saloon.update(t.frame, 1 / 60, t.reduced, undefined, album.guest);
          });
        t.frame = null;
        step(6.2);
        t.frame = frame;
        step(25, (r) => r?.state === 'seated');
        step(0.55);
        if (Math.sign(album.companion?.x) !== side || !album.guest?.name) throw Error('Missing guest on ' + n);
        const actor = d.coach.extra.rider.fig;
        const mesh = actor.root.getObjectByProperty('isSkinnedMesh', true);
        const pt = new T.Vector3();
        const { affected, tip } = skinProbe(mesh, pt);
        window.studyDetail = (time, photos, portrait) => {
          saloon.look(portrait ? 'guest' : 'detail');
          frame.time = time - (portrait ? 2.85 : 2);
          step(portrait ? 2.85 : 2);
          waypoint.draw();
          const bones = new Set();
          if (portrait) {
            actor.head.traverse((b) => {
              if (b.isBone && b.matrixWorld.determinant() > 0.0001) bones.add(b);
            });
          } else
            for (const name of ['item', 'red', 'blue', 'carrier', 'correspondence', 'coin', 'sea', 'rose']) {
              actor.extras[name]?.traverse((b) => {
                if (b.isBone && b.matrixWorld.determinant() > 0.0001) bones.add(b);
              });
            }
          const px = [],
            py = [];
          for (const b of bones)
            for (const i of affected(b)) {
              const q = tip(i);
              if (!Number.isFinite(q.x + q.y + q.z))
                throw Error(
                  JSON.stringify({
                    n,
                    side,
                    src: mesh.geometry.attributes.position.array.slice(i * 3, i * 3 + 3),
                    i,
                    bone: b.name,
                    index: mesh.skeleton.bones.indexOf(b),
                    pos: q.toArray(),
                    matrix: b.matrixWorld.elements,
                  }),
                );
              q.project(city.street.camera);
              if (!Number.isFinite(pt.x + pt.y + pt.z))
                throw Error(
                  'Camera lost ' +
                    JSON.stringify([
                      n,
                      side,
                      time,
                      city.street.camera.position.toArray(),
                      city.street.camera.quaternion.toArray(),
                      city.street.camera.fov,
                    ]),
                );
              px.push(pt.x);
              py.push(pt.y);
            }
          function edge(v) {
            if (!v.length) throw Error('No prop for ' + n);
            if (portrait) return v.reduce((m, t) => Math.max(m, Math.abs(t)), 0);
            v.sort((a, b) => a - b);
            return Math.max(-v[Math.round((v.length - 1) * 0.005)], v[Math.round((v.length - 1) * 0.995)]);
          }
          return {
            mode: saloon.looking,
            offset: d.foot.x,
            x: edge(px),
            y: edge(py),
            image: photos ? waypoint.renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1] : null,
          };
        };
      };
    });
    for (const n of keys)
      for (const side of [-1, 1]) {
        await page.evaluate((x) => previewDetail(...x), [n, side]);
        for (const time of portraits ? [frames[n][0]] : frames[n]) {
          const { image, ...r } = await page.evaluate((x) => studyDetail(...x), [time, !!path, portraits]);
          assert.equal(r.mode, portraits ? 'guest' : 'detail');
          assert.equal(r.offset, side * 0.944);
          const key = [n, side === 1 ? 'right' : 'left', time].join('-');
          if (path) await writeFile(resolve(path, key + '.jpg'), Buffer.from(image, 'base64'));
          results.push({ key, x: +r.x.toFixed(4), y: +r.y.toFixed(4) });
        }
      }
  },
  { viewport: { width: Number(process.env.WAYPOINT_PORTRAIT_WIDTH) || 1120, height: 630 } },
);
if (path) await writeFile(resolve(path, 'bounds.json'), JSON.stringify(results, null, 1));
const clipped = results.filter((r) => Math.max(r.x, r.y) > 0.905);
console.log(results.length, portraits ? 'guest portraits' : 'keepsake views across the aisle', clipped);
assert.equal(clipped.length, 0);
