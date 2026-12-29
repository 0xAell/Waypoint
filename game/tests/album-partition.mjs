// The middle of record 3 is a visitor cut with no guest. It must stay
// with March even as real coats, cards and bags turn past the register.
// Sample the skinned surface, not just the rider's feet or bind pose.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';

const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });

const sizes = [
  [1280, 760, 2, false],
  [393, 852, 3, true],
  [1024, 768, 0, false],
  [1680, 720, 1, true],
  [1920, 540, 3, false],
];
await studio(1280, 760, async (page) => {
  for (const [width, height, sky, eco] of sizes) {
    await page.setViewportSize({ width, height });
    const report = await page.evaluate(async ({ sky, eco, save }) => {
      const { city: c, run, THREE: T } = waypoint;
      c.settings.eco = eco;
      waypoint.buffer();
      await film.board({ record: 3, line: 2, seed: 7, sky, at: 6.35, ride: true });
      const { night: n, duty: d } = c;
      n.command('film');
      const middle = n.frame.duration * 0.51;
      const shot = n.conductor.editList.find((s) => s.start < middle && middle < s.end);
      if (shot?.kind !== 'visitor' || n.travelers.guest) throw Error('Missing unfilled visitor cut');
      const lens = n.saloon.film, probe = new lens.constructor(d);
      const m = d.model, actor = m.alternate;
      waypoint.draw();
      const cam = c.street.camera.clone(), pt = new T.Vector3(), clip = new T.Frustum();
      const vp = new T.Matrix4(), rotation = new T.Quaternion(), last = new T.Quaternion();
      const before = new T.Vector3(), local = new T.Vector3();
      const results = { count: 0, nearest: Infinity, inFrame: 0, angle: 0, step: 0, face: 0, hands: 0 };
      const pictures = [];
      // Keep the same boarding performance. Test the last rider in the
      // doorway against the head, centre and tail of the entire camera move.
      n.conductor.seek(middle - 1.07);
      for (let i = 0; i < 1.6 * 60; i++) {
        run(1 / 60);
        m.body.updateWorldMatrix(true, false);
        if (lens.shotName !== 'march' || !lens.pose(cam)) throw Error('Lost the driver');
        m.cabin.updateWorldMatrix(true, true);
        if (!actor.root.visible || !n.saloon.seated) throw Error('Lost the relief driver or seat');
        const phase = n.frame.time;
        for (const time of [shot.start + 0.01, phase, shot.end - 0.01]) {
          probe.update({ ...n.frame, time }, shot);
          if (!probe.pose(cam)) throw Error('No Film viewpoint');
          vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
          clip.setFromProjectionMatrix(vp);
          for (const { rider } of d.coach.people) {
            if (rider.state !== 'boarding' || rider.fig.root.position.z > -2.8) continue;
            const mesh = rider.fig.root.getObjectByProperty('isSkinnedMesh', true);
            if (!mesh.visible || !rider.fig.root.visible) throw Error('Hidden passenger');
            const geometry = mesh.geometry.attributes.position;
            for (let j = i % 7; j < geometry.count; j += 7) {
              mesh.getVertexPosition(j, pt).applyMatrix4(mesh.matrixWorld);
              results.nearest = Math.min(results.nearest, cam.position.distanceTo(pt));
              if (clip.containsPoint(pt)) results.inFrame++;
              results.count++;
            }
          }
        }
        if (save && i === 52) pictures.push(film.take({}, 0, 'image/webp', 0.94));
      }
      // No edits, synthetic passenger poses or camera changes while the
      // entire shot plays. Measure the dolly relative to the moving bus.
      n.conductor.seek(shot.start + 0.001);
      const ticks = Math.floor((shot.end - shot.start) * 60) - 2;
      for (let i = 0; i < ticks; i++) {
        run(1 / 60);
        m.body.updateWorldMatrix(true, false);
        if (lens.shotName !== 'march' || !lens.pose(cam)) throw Error('Unexpected mid-shot cut');
        m.body.getWorldQuaternion(rotation).invert().multiply(cam.quaternion);
        m.body.worldToLocal(local.copy(cam.position));
        if (i > 0) {
          results.angle = Math.max(results.angle, last.angleTo(rotation));
          results.step = Math.max(results.step, before.distanceTo(local));
        }
        last.copy(rotation);
        before.copy(local);
        for (const y of [-0.14, 0.19]) {
          actor.face.root.localToWorld(pt.set(0, y, 0)).project(cam);
          if (Math.abs(pt.z) >= 1) throw Error('Face clipped');
          results.face = Math.max(results.face, Math.abs(pt.x), Math.abs(pt.y));
        }
        for (const arm of actor.arms) {
          arm.tip.getWorldPosition(pt).project(cam);
          if (Math.abs(pt.z) >= 1) throw Error('Hand clipped');
          results.hands = Math.max(results.hands, Math.abs(pt.x), Math.abs(pt.y));
        }
        if (save && (i === 0 || i === ticks - 1)) pictures.push(film.take({}, 0, 'image/webp', 0.94));
      }
      return { results, pictures, aspect: cam.aspect };
    }, { sky, eco, save: !!out });
    const { results: r, pictures, aspect } = report;
    console.log(width, height, aspect.toFixed(3), r);
    for (const [i, data] of pictures.entries()) {
      await writeFile(out + '/' + width + '-' + ['boarding', 'start', 'end'][i] + '.webp', Buffer.from(data, 'base64'));
    }
    assert.ok(Math.abs(aspect - width / height) < 0.001);
    assert.ok(r.count > 100000, 'Missing real boarding geometry');
    assert.equal(r.inFrame, 0, 'A boarding passenger crossed the camera');
    assert.ok(r.nearest > 0.08, 'Lens touching the rider');
    assert.ok(r.step < 0.003 && r.angle < 0.004, 'Abrupt camera movement');
    assert.ok(r.face < 0.9 && r.hands < 0.98, 'Driver outside frame');
  }
});
