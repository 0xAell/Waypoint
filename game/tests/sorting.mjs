import { trolley } from '../src/inside/porters.ts';
import { sidings, tread } from '../src/inside/dispatch.ts';
import { parcelHeight, parcelCentre } from '../src/inside/sorting.ts';

// Exercise the animated mesh in isolation, independent of the currently
// loaded save. Compare both hand-offs to the *same* two moving parcels.
export function sorting(w) {
  const g = w.scene,
    empty = new waypoint.THREE.Group();
  const point = g.position.clone();
  let samples = 0,
    pickups = 0,
    drops = 0,
    worst = 0,
    clearance = 1,
    error = 0,
    glide = 0,
    heel = 0;
  let where;
  const update = (value, at) => {
    if (value < clearance) {
      clearance = value;
      where = at;
    }
  };
  for (const d of [-1, 1]) {
    const c = trolley(empty, d),
      s = c.service;
    const { body, mesh } = c;
    const attr = mesh.geometry.attributes;
    const isRider = mesh.skeleton.bones.map((b) => {
      for (let it = b; it; it = it.parent) if (it === body.stool) return true;
      return false;
    });
    const scope = {
      view: 'walk',
      driver: { x: s.x - 4.21 * d, y: 0, z: 1.881, vx: 0, vz: 0 },
      following: [],
      camera: w.camera,
    };
    let clock = 0;
    for (let turn = 0; turn < 6; turn++) {
      const hz = [20, 60, 120][Math.floor(turn / 2)];
      const dt = 1 / hz;
      const side = s.direction > 0 ? 1 : 0;
      const office = c.offices[side];
      const pair = [c.cargo, office.stock];
      const ends = pair.map((b) => b.root.position.clone());
      let taken = false,
        handed = false;
      s.z = s.destination - 3 * s.direction;
      scope.driver.z = s.z + s.direction;
      for (let frame = 0; frame < 15 * hz; frame++) {
        const old = s.distance;
        c.update(clock, scope, turn % 2 === 1 ? 1 : 0, dt, turn >= 4);
        clock += dt;
        const lift = s.dock;
        const v = s.distance - old;
        worst = Math.max(worst, Math.abs(v * hz));
        heel = Math.max(heel, Math.abs(c.wheels[0].rotation.x * tread - s.distance));
        if (lift > 0) {
          error = Math.max(error, Math.abs(s.z - sidings[side]));
          const a = pair[0].root.position,
            b = pair[1].root.position;
          if (Math.abs(a.x - s.x) > 0.003 && Math.abs(b.x - s.x) > 0.003) {
            // Cross the arch over the push rail, clear of the posts and
            // any part of the other load throughout the full turn.
            update(Math.min(a.y, b.y) - 0.111 - 1.395, 'parcel / bar');
            update(a.distanceTo(b) - 0.736, 'parcel / parcel');
            update(
              Math.min(
                a.distanceTo(point.set(s.x + d * 1.54, a.y, s.z + parcelCentre)),
                b.distanceTo(point.set(s.x + d * 1.54, b.y, s.z + parcelCentre)),
              ) - 0.433,
              'parcel / post',
            );
            if (!taken) pickups++;
            taken = true;
          }
          if (lift > 0.892) handed = true;
        }
        if (frame) {
          for (let k = 0; k < 2; k++) glide = Math.max(glide, pair[k].root.position.distanceTo(ends[k]) * hz);
        }
        for (let k = 0; k < 2; k++) ends[k].copy(pair[k].root.position);
        if (frame % Math.max(1, Math.round(hz / 12)) === 0) {
          // Look at the actual vertices of the seat, boots, hat and
          // waving paws. No one should sink into a case on a turn.
          c.root.updateMatrixWorld(true);
          for (let k = 0; k < attr.position.count; k++) {
            const index = attr.skinIndex.getX(k);
            if (!isRider[index]) continue;
            const matrix = mesh.skeleton.bones[index].matrixWorld;
            point.fromBufferAttribute(attr.position, k).applyMatrix4(matrix);
            const z = point.z - s.z;
            const gap = Math.max(
              Math.abs(point.x - s.x) - 0.383,
              Math.max(0.407 - point.y, point.y - 0.966),
              Math.abs(z - parcelCentre) - 0.271,
            );
            if (gap < clearance) update(gap, { d, turn, lift: +lift.toFixed(2), index, k, z, y: point.y });
          }
        }
        samples++;
        if (handed && !lift) {
          if (c.cargo !== pair[1] || office.stock !== pair[0]) throw Error('Wrong package after a stop');
          error = Math.max(error, Math.abs(c.cargo.root.position.y - parcelHeight));
          drops++;
          break;
        }
      }
    }
  }
  return { samples, pickups, drops, worst, clearance, where, error, glide, heel };
}
