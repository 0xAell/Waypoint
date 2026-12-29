import { distance } from '../src/air/courier.ts';
import { deck, postTime, resting } from '../src/air/hoist.ts';
import { coupling } from '../src/air/freight.ts';

// Drive the last descent with the game clock. Track contact in world
// coordinates, across both the moving saddle and the fixed dock.
export function delivery(air) {
  const { flight: f, camera: cam, tack, rider, hoist, reception } = air;
  const item = hoist.freight.root;
  const saves = [f.course, f.assist, air.firstPerson, cam.aspect];
  const out = {
    frames: 0,
    capY: 100,
    camera: 100,
    edge: -1,
    nearest: 100,
    after: 0,
    afloat: 0,
    liftOff: 0,
    dropped: 0,
    rope: 100,
    span: 0,
    mismatch: 0,
    pads: 0,
    heel: 100,
    focus: 0,
    flags: [],
  };
  const u = cam.position.clone(),
    v = u.clone(),
    q = cam.quaternion.clone(),
    m = item.matrix.clone();
  const firstFrame = new Set();
  for (const [aspect, seat, reduce, i] of [
    [16 / 9, true, false, 0],
    [390 / 844, true, false, 1],
    [4 / 3, false, false, 2],
    [32 / 9, true, true, 1],
    [360 / 860, true, true, 2],
  ]) {
    air.reset(i, true);
    cam.aspect = aspect;
    air.firstPerson = seat;
    f.s = distance - 57;
    f.speed = 23;
    f.marks = Array(13).fill('centre');
    f.t = 48.5 + i * 4.04;
    const person = reception.people[i];
    let visible = false;
    const warn = (key, value) => {
      if (!firstFrame.has(key)) {
        out.flags.push([key, aspect, i, +f.s.toFixed(2), +f.end.toFixed(2), value]);
        firstFrame.add(key);
      }
    };
    for (let k = 0; k < 960 && f.end < postTime.reply; k++) {
      f.step(1 / 60, { right: 0, up: 0, boost: i === 2 });
      air.update(f.t, reduce);
      const gap = distance - f.s,
        t = f.end;
      out.frames++;
      if (seat && rider.head.visible && !visible) {
        visible = true;
        rider.head.updateWorldMatrix(true, true);
        let y = -1e3;
        rider.head.traverseVisible((o) => {
          if (!o.isMesh) return;
          m.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld);
          const a = o.geometry.attributes.position;
          for (let n = 0; n < a.count; n++) {
            u.fromBufferAttribute(a, n).applyMatrix4(m);
            if (u.z < -cam.near) y = Math.max(y, u.applyMatrix4(cam.projectionMatrix).y);
          }
        });
        out.capY = Math.min(out.capY, -y);
        if (y > -0.99) warn('cap pops in', y);
      }
      if (seat && rider.head.visible && gap > 15) {
        rider.head.getWorldPosition(u);
        out.camera = Math.min(out.camera, u.distanceTo(cam.position));
      }
      const tip = hoist.latch.position;
      out.rope = Math.min(out.rope, hoist.rope.scale.y);
      out.span = Math.max(out.span, hoist.tubes[1].position.z);
      u.set(0, 0, 2.78);
      hoist.tubes[2].localToWorld(u);
      out.mismatch = Math.max(out.mismatch, Math.hypot(u.x - tip.x, u.z + distance - tip.z));
      if (t < postTime.hook) {
        tack.cradle.getWorldPosition(u);
        tack.cradle.getWorldQuaternion(q);
        out.afloat = Math.max(out.afloat, item.position.distanceTo(u), item.quaternion.angleTo(q));
      }
      if (t >= postTime.hook && t < postTime.land) {
        u.set(0, coupling, 0).applyQuaternion(item.quaternion).add(item.position);
        u.z += distance;
        out.liftOff = Math.max(out.liftOff, u.distanceTo(tip));
      }
      if (t >= postTime.land) {
        u.copy(item.position);
        u.z += distance;
        out.dropped = Math.max(out.dropped, u.distanceTo(resting));
        for (const { shoe } of person.legs) {
          shoe.updateWorldMatrix(true, false);
          u.set(0, -0.095, 0.073).applyMatrix4(shoe.matrixWorld);
          v.set(0, -0.095, -0.182).applyMatrix4(shoe.matrixWorld);
          out.heel = Math.min(out.heel, u.y - deck, v.y - deck);
          if (i === 0) out.pads = Math.max(out.pads, v.y - deck);
        }
      }
      if (t > 1.06 && (!reduce || t >= 3.83)) {
        for (const h of [0.135, 0.76]) {
          u.copy(item.position);
          u.y += h;
          u.applyMatrix4(cam.matrixWorldInverse);
          out.nearest = Math.min(out.nearest, -u.z);
          u.applyMatrix4(cam.projectionMatrix);
          out.edge = Math.max(out.edge, Math.abs(u.x), Math.abs(u.y));
          if (Math.abs(u.x) > 0.98 || Math.abs(u.y) > 0.98) warn('parcel leaves picture', [u.x, u.y]);
        }
      }
      if (t > 4.21) {
        person.head.getWorldPosition(v);
        v.project(cam);
        out.focus = Math.max(out.focus, Math.abs(v.x), Math.abs(v.y));
        if (Math.abs(v.x) > 0.913 || Math.abs(v.y) > 0.913) warn('face leaves picture', [v.x, v.y]);
      }
    }
    if (seat && !visible) warn('head missing', true);
    out.after += Number(f.end >= postTime.reply);
  }
  air.reset(saves[0], saves[1]);
  air.firstPerson = saves[2];
  cam.aspect = saves[3];
  air.update(0, false);
  return out;
}
