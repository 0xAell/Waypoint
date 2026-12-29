// Align four close-ups with real boarding performances at the second stop.
// Seek the music only. The riders follow the ordinary ticket and seat paths.
import assert from 'node:assert/strict';
import { studio } from '../scripts/album/studio.mjs';

await studio(832, 468, async (page) => {
  for (const [record, beat, at, kind] of [
    [9, 17.6, 73.3, 'detail'],
    [52, 28.6, 74.8, 'detail'],
    [119, 195, 72.1, 'lift'],
    [119, 204.5, 72, 'drift'],
  ]) {
    const results = await page.evaluate(async ({ record, beat, at, kind }) => {
      const { city: c, run, THREE: T } = waypoint;
      const across = kind === 'detail';
      await film.board({
        record,
        at: at - 1.65,
        seek: beat - 1.65,
        sky: record === 52 ? 3 : 2,
        seed: across ? 7 : 4,
        line: across ? 2 : 0,
        actions: across ? [[0.7, 'night lighter']] : undefined,
      });
      const { night: n, duty: d } = c;
      const guest = n.travelers.guest;
      if (!guest || Math.sign(guest.seat.x) !== (across ? 1 : -1)) throw Error('Missing guest');
      n.command('film');
      waypoint.draw();
      const cam = c.street.camera.clone(), point = new T.Vector3(), target = new T.Vector3();
      const lens = n.saloon.film, cabin = d.model.cabin;
      const r = { nearest: Infinity, inFront: 0, offset: 0, pass: 0, samples: 0 };
      for (let i = 0; i < 198; i++) {
        run(1 / 60);
        cabin.updateWorldMatrix(true, true);
        if (lens.shotName !== kind || !lens.pose(cam)) throw Error('Unexpected change of shot');
        if (across) guest.item.getWorldPosition(target);
        else n.wish.subject.localToWorld(target.set(0, 0.036, 0));
        const focus = cam.position.distanceTo(target);
        target.project(cam);
        r.offset = Math.max(r.offset, Math.abs(target.x), Math.abs(target.y));
        const z = cabin.worldToLocal(point.copy(cam.position)).z;
        for (const { rider } of d.coach.people) {
          if (rider.state !== 'boarding') continue;
          const root = rider.fig.root;
          if (Math.abs(root.position.z - z) < 0.3) r.pass++;
          const mesh = root.getObjectByProperty('isSkinnedMesh', true);
          if (!root.visible || !mesh.visible) throw Error('Hidden passenger');
          for (let k = i % 11; k < mesh.geometry.attributes.position.count; k += 11) {
            mesh.getVertexPosition(k, point).applyMatrix4(mesh.matrixWorld);
            const distance = cam.position.distanceTo(point);
            r.nearest = Math.min(r.nearest, distance);
            r.samples++;
            // The airborne seed can brush a coat. Keep the foreground
            // between it and the lens clear of faces and fabric.
            if (distance > focus * 0.75) continue;
            point.project(cam);
            if (point.z > -1 && point.z < 1 && Math.hypot(point.x - target.x, point.y - target.y) < 0.21)
              r.inFront++;
          }
        }
      }
      return r;
    }, { record, beat, at, kind });
    console.log(record, kind, results);
    assert.ok(results.pass >= 8 && results.samples > 100000, 'No boarding rider at the lens');
    assert.ok(results.nearest > 0.2, 'Passenger too close to the lens');
    assert.equal(results.inFront, 0, 'A rider blocked the foreground');
    assert.ok(results.offset < 0.48, 'Lost the keepsake');
  }
});
