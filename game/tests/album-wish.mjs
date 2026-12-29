// A single ride past the long instrumental from the unmodified dispatch
// clock. No artificial motions on the passenger, lamp, driver or seed.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(976, 549, async (page) => {
  const info = await page.evaluate(() => film.board({ record: 119, seed: 4, sky: 2, at: 197.91 }));
  assert.ok(info.live && info.carried && info.t > 191.6 && info.t < 191.72, JSON.stringify(info));
  const report = await page.evaluate(() => {
    const { city: c, THREE: T, run } = waypoint,
      n = c.night,
      d = c.duty;
    n.command('film');
    if (!n.saloon.seated || n.saloon.looking !== 'film') throw Error('Unseated');
    const m = d.model;
    if (n.wish.subject) throw Error('Seed arrived before cue');
    const book = [],
      rounds = [];
    const ray = new T.Raycaster();
    let cached;
    const cast = new T.Vector3(),
      axis = new T.Vector3(),
      pos = new T.Vector3(),
      end = new T.Vector3();
    const sample = (tick) => {
      const w = n.wish.subject;
      if (!w) return;
      if (!cached) cached = w;
      if (w !== cached) throw Error('New model per tick');
      if (tick % 15 === 0) {
        // Project to the clipboard plane, and check the geometry is never below the paper.
        const q = w.geometry.attributes.position;
        const transform = w.matrix;
        w.updateMatrix();
        let floor = Infinity;
        for (let i = 0; i < q.count; i += 2) {
          pos.fromBufferAttribute(q, i).applyMatrix4(transform);
          floor = Math.min(floor, pos.y);
        }
        if (floor < 1.29) throw Error('Clipped the sheet at ' + floor);
        book.push([n.frame.time, ...w.position.toArray(), floor]);
      }
      if (!n.saloon.film.shotName || !['lift', 'drift', 'land'].includes(n.saloon.film.shotName)) return;
      const cam = c.street.camera;
      const previous = cam.quaternion.clone();
      const old = n.saloon.film.shotName;
      waypoint.draw();
      w.localToWorld(end.set(0, 0.036, 0));
      const distance = end.distanceTo(cam.position);
      const aim = cast.copy(end).project(cam);
      if (aim.z >= 1 || aim.z < -1 || Math.abs(aim.x) > 0.78 || Math.abs(aim.y) > 0.78)
        throw Error('Out of frame ' + aim.toArray());
      let blocked;
      if (tick % 8 === 0) {
        ray.set(cam.position, axis.subVectors(end, cam.position).normalize());
        ray.camera = cam;
        ray.near = cam.near;
        ray.far = distance - 0.04;
        const hits = ray.intersectObject(m.body, true);
        for (const hit of hits) {
          const obj = hit.object;
          if (!obj.isMesh || obj === w || obj.material?.transparent || !obj.material?.visible) continue;
          let node = obj;
          while (node && node.visible) node = node.parent;
          if (node) continue;
          blocked = [obj.name || obj.parent.name || obj.type, +hit.distance.toFixed(3)];
          break;
        }
      }
      rounds.push([
        old,
        +n.frame.time.toFixed(3),
        +distance.toFixed(3),
        +previous.angleTo(cam.quaternion).toFixed(6),
        blocked,
      ]);
    };
    for (let i = 0; i < 1800; i += 4) {
      run(4 / 60);
      sample(i);
    }
    if (!cached) throw Error('No subject');
    for (const at of [220, 20, 194, 239, 252.3, 182, 202, 190]) {
      n.conductor.seek(at);
      run(0.1);
      if (!!n.wish.subject !== (at > 191.72 && at < 252)) throw Error('Seek failed at ' + at);
    }
    n.conductor.seek(193.1);
    run(0.13);
    n.wish.update(n.frame, n.travelers.guest, true);
    if (n.wish.subject) throw Error('Reduced motion shows flight');
    const root = cached.parent;
    let freed = 0;
    cached.geometry.addEventListener('dispose', () => freed++);
    c.quit();
    if (freed !== 1 || root.parent || n.wish) throw Error('Disposal error');
    return { rounds, book };
  });
  const shots = new Set(report.rounds.map((q) => q[0]));
  assert.deepEqual([...shots], ['lift', 'drift', 'land']);
  const blocks = report.rounds.filter((x) => x[4]);
  const turn = Math.max(
    ...report.rounds
      .slice(1)
      .filter((x, i) => x[0] === report.rounds[i][0])
      .map((q) => q[3]),
  );
  console.log(
    report.rounds.length,
    'framing checks, peak turn in four frames',
    turn,
    'occlusions',
    blocks.length,
    JSON.stringify(blocks.slice(0, 3)),
  );
  if (out) await writeFile(out + '/flight.json', JSON.stringify(report));
  assert.equal(blocks.length, 0);
  assert.ok(turn < 0.162);
});
