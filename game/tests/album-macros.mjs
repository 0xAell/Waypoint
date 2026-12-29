// Run the Film command in the passenger's seat. No camera override.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
const marks = JSON.parse(await readFile('scripts/album/visitor-lenses.json', 'utf8'));
const list = JSON.parse(await readFile('src/album/list.json', 'utf8'))
  .map((t) => t.number)
  .filter((n) => marks[n]);
assert.equal(list.length, 29);
if (out) await mkdir(out, { recursive: true });
const w = Number(process.env.WAYPOINT_TEST_WIDTH || 768);
const h = Number(process.env.WAYPOINT_TEST_HEIGHT || 432);
const line = Number(process.env.WAYPOINT_ROUTE || 0);
const late = process.env.WAYPOINT_LATE === '1';
const across = process.env.WAYPOINT_ACROSS === '1';
const seed = Number(process.env.WAYPOINT_SEED || 4);
const at = process.env.WAYPOINT_GESTURES?.split(' ').map(Number) || list;
const pics = [];
const misses = [];
await studio(w, h, async (page) => {
  for (const record of at) {
    const [peak, , , time = 23.15] = marks[record];
    const result = await page.evaluate(
      async ({ record, peak, seed, line, time, across, late, hold }) => {
        const state = await film.board({
          record,
          at: late ? 12.14 : time - 1.75,
          from: late ? hold || peak - 3.24 : 0,
          seed,
          line,
          actions: across ? [[0.7, 'night lighter']] : undefined,
          seek: late ? undefined : peak - 1.75,
          prep: late ? undefined : [[{}, 104 / 60]],
        });
        const { city: c, run } = waypoint,
          n = c.night;
        c.minimal = false;
        const guest = n.travelers.guest;
        if (!guest) return { error: 'no guest', state };
        if (late) {
          const second = n.conductor.editList.filter((s) => s.detail)[1]?.detail;
          if (!second) return { error: 'No second look', state, arrival: n.conductor.seatedAt };
          peak = (second.start + second.end) / 2;
          n.conductor.seek(peak - 1.75);
          run(1.75);
        }
        n.command('film');
        run(1 / 60);
        const shot = n.conductor.currentShot;
        if (!shot?.detail || n.saloon.film.shotName !== 'detail')
          return { error: 'No detail at beat', state, shot, actual: n.saloon.film.shotName };
        const frame = () => {
          const img = film.take({}, 0, 'image/jpeg', 0.932);
          const camera = c.street.camera;
          const look = n.saloon.film;
          const pos = guest.item.getWorldPosition(guest.item.position.clone());
          const ref = pos.clone().project(camera);
          const ray = new waypoint.THREE.Raycaster(
            camera.position,
            pos.clone().sub(camera.position).normalize(),
            camera.near,
            camera.position.distanceTo(pos) - 0.195,
          );
          ray.camera = camera;
          let barrier = 0;
          for (const hit of ray.intersectObject(c.duty.model.cabin, true)) {
            let object = hit.object;
            if (!object.isMesh || object.material?.transparent || !object.material?.visible) continue;
            while (object?.visible) object = object.parent;
            if (object) continue;
            barrier = hit.distance;
            break;
          }
          return {
            t: n.frame.time,
            fov: camera.fov,
            cut: look.shotName,
            offset: Math.abs(camera.position.distanceTo(pos) - look.optics.focus),
            focus: look.optics.focus,
            at: ref.toArray(),
            barrier,
            img,
          };
        };
        const snaps = [frame()];
        const { start, end } = shot.detail;
        for (const t of [start + 0.17, end - 0.18]) {
          n.conductor.seek(t - 0.95);
          run(0.95);
          snaps.push(frame());
        }
        // Measure a continuous take against the vibrating vehicle. A moving
        // wrist should not whip the camera across the passenger's face.
        const a = c.street.camera.clone();
        const q = new waypoint.THREE.Quaternion(),
          last = q.clone();
        const stats = { ticks: 0, rate: 0, pull: 0, jerk: 0 };
        n.conductor.seek(start - 0.86);
        run(0.8);
        let distance = 0,
          velocity = 0;
        for (let i = 0; i < (end - start + 0.28) * 60; i++) {
          run(1 / 60);
          const view = n.saloon.film;
          if (view.shotName !== 'detail') continue;
          if (!view.pose(a)) throw Error('Lost the lens');
          c.duty.model.cabin.getWorldQuaternion(q).invert().multiply(a.quaternion);
          if (stats.ticks) {
            const turn = last.angleTo(q);
            stats.rate = Math.max(stats.rate, turn);
            stats.pull = Math.max(stats.pull, Math.abs(view.optics.focus - distance));
            if (stats.ticks > 1) stats.jerk = Math.max(stats.jerk, Math.abs(turn - velocity));
            velocity = turn;
          }
          last.copy(q);
          distance = view.optics.focus;
          stats.ticks++;
        }
        const wide = shot.start === start ? (end + shot.end) / 2 : (shot.start + start) / 2;
        n.conductor.seek(wide);
        run(0.2);
        const other = frame();
        n.conductor.seek(peak);
        run(1 / 30);
        const back = frame().cut;
        n.command('window');
        run(0.1);
        return {
          person: guest.name,
          stats,
          side: Math.sign(guest.seat.x),
          snaps,
          other: other.cut,
          expected: shot.kind,
          back,
          left: !n.saloon.film.cutaway,
        };
      },
      { record, peak, seed, line, time, across, late, hold: Number(process.env.WAYPOINT_BOARD_AT) },
    );
    if (result.error) {
      misses.push([record, result]);
      continue;
    }
    const { snaps, other, expected, person, side, back, left } = result;
    for (const [i, s] of snaps.entries()) {
      const { img, ...info } = s;
      if (out)
        await writeFile(
          out + '/' + String(record).padStart(3, '0') + '-' + ['crest', 'lead', 'tail'][i] + '.jpg',
          Buffer.from(img, 'base64'),
        );
      pics.push({ record, ...info });
      const [x, y, z] = s.at;
      if (!(
        s.cut === 'detail' &&
        s.barrier === 0 &&
        s.fov > 24 &&
        s.fov < 102 &&
        Math.abs(x) < 0.62 &&
        Math.abs(y) < 0.62 &&
        Math.abs(z) < 1 &&
        s.offset < 0.09 &&
        s.focus > 0.26 &&
        s.focus < 1.1
      ))
        misses.push([record, info]);
    }
    const { ticks, rate, pull, jerk } = result.stats;
    if (!(ticks > 200 && rate < 0.019 && pull < 0.016 && jerk < 0.011)) misses.push([record, result.stats]);
    if (across && side !== 1) misses.push([record, 'not at right window']);
    if (!left || back !== 'detail' || other !== expected) misses.push([record, { left, back, other, expected }]);
    console.log(
      'Framed',
      record,
      person,
      side,
      other,
      distances(snaps),
      'per frame',
      ticks,
      rate.toFixed(5),
      pull.toFixed(5),
      jerk.toFixed(5),
    );
  }
  function distances(snaps) {
    return snaps.map((q) => q.focus.toFixed(2)).join(' ');
  }
});
console.log('Checked', pics.length, 'images, errors', misses.length);
assert.deepEqual(misses, []);
