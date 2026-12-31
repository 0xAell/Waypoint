import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

// A folded door projects beyond the side panel. Sweep a passenger across
// the actual openings, including the close pass from beside a front tyre.
await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(10);
      waypoint.draw();
    });
    await page.keyboard.press('q');
    await page.evaluate(() => {
      waypoint.run(110, () => waypoint.city.duty.foot.walk.active);
      waypoint.draw();
    });
    await clearStep(page, 'street');
    const figures = await page.evaluate(async () => {
      const { FrontSteps } = await import('/src/manhattan/frontSteps.ts');
      const { StepSupport } = await import('/src/manhattan/stepSupport.ts');
      const g = waypoint,
        { city: c, THREE: T } = g,
        d = c.duty,
        w = d.foot.walk,
        m = d.model;
      const inv = m.body.matrixWorld.clone().invert(),
        frame = new T.Matrix4(),
        v = new T.Vector3();
      const leaves = m.leaves.slice(0, 2).map(leaf => {
        const box = new T.Box3();
        leaf.carrier.traverse(o => {
          if (!o.isMesh) return;
          const a = o.geometry.attributes.position;
          frame.multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(frame));
        });
        return box;
      });
      const mat = { x: 0.131, y: 2.047, z: -3.14, yaw: 0.62, pitch: -0.317 };
      const cam = c.street.camera.clone(),
        q = cam.quaternion.clone();
      const phase = new FrontSteps(),
        arms = new StepSupport(),
        body = m.body;
      const gaze = new T.Vector3(),
        eye = new T.Vector3(),
        prev = new T.Vector3();
      const out = { count: 0, turn: 0, pace: 0, room: Infinity, walk: Infinity, body: 0 };
      function clearAt(point) {
        return Math.min(...leaves.map(box => box.distanceToPoint(v.copy(point).applyMatrix4(inv).setY(1.63))));
      }
      for (const z of [-0.58, 0.49]) {
        const p = d.bus.toWorld(1.53, 0, -4.38 + z);
        w.here.x = p.x;
        w.here.z = p.z;
        w.resolve();
        out.walk = Math.min(out.walk, clearAt(new T.Vector3(w.x, p.y, w.z)));
      }
      for (const side of [0.27, 0.45, 0.73, 0.95, 1.26, 1.61])
        for (const z of [0, -0.16, 0.18, -0.5, 0.5, -0.75, 0.75, -1.014, 1.014, -1.36, 1.36]) {
          const p = d.bus.toWorld(d.bus.hx + side, 0, -4.38 + z);
          w.here.x = p.x;
          w.here.z = p.z;
          w.rise = w.level();
          if (!w.canBoard) continue;
          w.heading = d.bus.yaw + Math.PI / 2;
          w.tilt = -0.07;
          out.count++;
          phase.begin(mat, w, body.matrixWorld, false);
          for (let i = 0, n = Math.ceil(60 * phase.duration); i <= n; i++) {
            const path = i / n - 1;
            eye.set(mat.x, mat.y, mat.z).applyMatrix4(body.matrixWorld);
            gaze
              .set(
                mat.x - Math.sin(mat.yaw) * Math.cos(mat.pitch),
                mat.y + Math.sin(mat.pitch),
                mat.z - Math.cos(mat.yaw) * Math.cos(mat.pitch),
              )
              .applyMatrix4(body.matrixWorld);
            phase.view(path, body.matrixWorld, w, mat, eye, gaze);
            cam.position.copy(eye);
            cam.lookAt(gaze);
            if (i) {
              out.pace = Math.max(out.pace, eye.distanceTo(prev) * 60);
              out.turn = Math.max(out.turn, cam.quaternion.angleTo(q));
            }
            out.room = Math.min(out.room, clearAt(eye));
            arms.hold(body, eye, false, d.clock);
            if (arms.acting)
              out.body = Math.max(
                out.body,
                arms.acting.upper.position.distanceTo(v.copy(eye).applyMatrix4(inv)),
              );
            q.copy(cam.quaternion);
            prev.copy(eye);
          }
        }
      arms.dispose();
      return out;
    });
    console.log(figures);
    assert(figures.walk > 0.24, 'No clipping through the folded panels on the sidewalk');
    assert(figures.count >= 28, 'Still accept side approaches from both directions');
    assert(figures.room > 0.238, 'Clear both doors at shoulder height');
    assert(figures.body < 0.42, 'Keep the sleeves attached on diagonal approaches');
    assert(figures.pace < 2.62 && figures.turn < 0.078, 'Steady pace at the hinge');
  },
  { viewport: { width: 762, height: 495 } },
  false,
  false,
);
