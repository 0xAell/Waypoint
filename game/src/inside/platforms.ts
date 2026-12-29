import * as T from 'three';
import { Paint, brass, ink, gold, milk, half, beam, sign } from './art';
import { clamp, lerp, smooth } from '../core/math';
import { rail, gauge } from './dispatch';
import { type BackStep, floorHeight, footOffset, halts } from './backStep';

const teak = '#a65432',
  trim = '#873337',
  bottle = '#15554f';

// Flush enamel plates mark the inner edge of the western platform. There
// are no freestanding posts across the path between the boats and shutters.
export function platforms(parent: T.Group) {
  const stops = halts.map(({ name, x, z }, i) => {
    const p = new Paint();
    p.group.name = name + ' · West bank';
    p.group.position.set(x, 0, z);
    const { b, l } = p;
    for (const [r, h, c] of [
      [0.839, 0.022, ink],
      [0.817, 0.026, brass],
      [0.78, 0.03, bottle],
      [0.711, 0.033, brass],
      [0.696, 0.035, '#123846'],
    ] as const)
      b.cyl(r, r, h, c, [0, h / 2, 0], undefined, 42);
    for (let k = 0; k < 15; k++) {
      const a = (k * Math.PI * 2) / 15;
      const s = Math.sin(a),
        c = Math.cos(a);
      b.cyl(0.019, 0.019, 0.023, gold, [0.746 * s, 0.03, 0.746 * c], undefined, 6);
      b.box(0.008, 0.012, 0.056, '#daa664', [0.657 * s, 0.033, 0.657 * c], [0, a, 0]);
    }
    for (const x of [-0.091, 0.091])
      for (const d of [-1, 1]) b.box(0.263, 0.013, 0.083, gold, [x - 0.317, 0.039, 0.098 * d], [0, -0.74 * d, 0]);
    // Rotated towards travellers approaching the tracks from the quay.
    sign(p.group, {
      text: 'BACK STEP',
      sub: 'WEST  /  0' + (i + 1),
      pos: [0.211, 0.046, 0],
      rot: [-half, 0, half],
      w: 1.027,
      h: 0.502,
      bg: bottle,
      fg: milk,
      shape: 'ticket',
      light: 1.23,
    });
    for (let k = -2; k <= 2; k++)
      l.add(new T.CylinderGeometry(0.037, 0.037, 0.023, 10), gold, [-0.955, 0.027, k * 0.2], undefined, 1, 1.84);
    parent.add(p.finish());
    return p.group;
  });
  return (stage: number) => stops.forEach((g, i) => (g.visible = stage > 0 && i <= stage));
}

// A three-leaf telescoping footboard on the end away from the crane. Rails
// nest inside one another below the car bed. The low brass safety bow rises
// at the far end only after the final leaf has locked.
export function footboard(car: T.Group) {
  const rig = new T.Group();
  car.add(rig);
  rig.name = 'The back step';
  const leaves = Array.from({ length: 3 }, (_, i) => {
    const p = new Paint();
    const width = 0.84 - 0.054 * i;
    p.b.box(width, 0.04, 0.422, ink, [0, -0.046, 0]);
    p.b.box(width + 0.008, 0.017, 0.413, brass, [0, -0.031, 0]);
    for (let k = -1; k <= 1; k++) {
      p.b.box(width - 0.043, 0.026, 0.132, k ? teak : '#b86b40', [0, -0.013, 0.136 * k]);
      for (const s of [-1, 1])
        p.b.cyl(0.011, 0.011, 0.006, brass, [s * (width * 0.5 - 0.067), -0.001, 0.136 * k], undefined, 6);
    }
    for (const s of [-1, 1]) {
      p.b.box(0.038, 0.054, 0.466, trim, [s * width * 0.5, -0.032, 0.04]);
      p.b.box(0.041, 0.015, 0.47, brass, [s * width * 0.5, -0.003, 0.041]);
      p.b.box(0.14, 0.028, 0.281, ink, [s * (width * 0.5 - 0.14), -0.081, 0.128]);
    }
    const leaf = p.finish();
    rig.add(leaf);
    return leaf;
  });
  const p = new Paint();
  for (const s of [-1, 1]) {
    beam(p.b, [s * 0.343, -0.032, 0], [s * 0.343, 0.328, 0], 0.018, brass);
    beam(p.b, [s * 0.343, 0.31, 0], [s * 0.291, 0.37, 0], 0.018, brass);
    p.b.cyl(0.027, 0.027, 0.218, trim, [s * 0.343, 0.125, 0], undefined, 9);
    p.b.cyl(0.029, 0.029, 0.051, ink, [s * 0.343, 0.022, 0], undefined, 11);
    p.b.cyl(0.019, 0.019, 0.024, brass, [s * 0.343, 0.269, 0], undefined, 10);
    p.l.add(new T.SphereGeometry(0.029, 8, 5), gold, [s * 0.343, 0.322, 0], undefined, 1, 1.254);
  }
  beam(p.b, [-0.315, 0.362, 0], [0.315, 0.362, 0], 0.019, brass);
  beam(p.b, [-0.184, 0.362, 0], [0.184, 0.362, 0], 0.024, trim);
  const bow = p.finish();
  leaves[2].add(bow);
  bow.position.z = -0.19;
  bow.position.y = -0.024;
  // Take Pip's weight directly on the two rails. The sliding axle rolls
  // out to the edge of the running board even before the car moves.
  const leg = new Paint(),
    wheel = new Paint();
  const tread = 0.105;
  beam(wheel.b, [-0.408, 0, 0], [0.408, 0, 0], 0.021, ink);
  for (const s of [-1, 1]) {
    const x = s * gauge;
    for (const [c, r, d, w] of [
      [ink, tread, 0, 0.057],
      [brass, 0.083, 0.028, 0.014],
      [bottle, 0.071, 0.038, 0.012],
      [gold, 0.032, 0.048, 0.025],
    ] as const)
      wheel.b.cyl(r, r, w, c, [x + s * d, 0, 0], [0, 0, half], 20);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      wheel.b.box(0.007, 0.012, 0.055, brass, [x + 0.047 * s, 0.049 * Math.sin(a), 0.049 * Math.cos(a)], [-a, 0, 0]);
    }
    const u = s * 0.259;
    leg.b.box(0.069, 0.126, 0.084, bottle, [u, 0.052, 0]);
    leg.b.cyl(0.057, 0.057, 0.08, brass, [u, 0, 0], [0, 0, half], 10);
    leg.b.box(0.094, 0.042, 0.261, ink, [u, 0.12, 0]);
    for (const d of [-1, 1]) beam(leg.b, [u, 0.004, 0], [u, 0.132, 0.109 * d], 0.012, brass);
  }
  const joint = leg.finish(),
    truck = wheel.finish();
  joint.add(truck);
  rig.add(joint);
  const set = (f: number, distance = 0) => {
    const u = smooth(0, 0.782, f);
    joint.position.set(0, 0.01 + tread, -0.84 - u * 0.741);
    truck.rotation.x = (distance + joint.position.z) / tread;

    rig.visible = f > 0.00001;
    if (!rig.visible) return;
    for (const [i, leaf] of leaves.entries()) {
      const u = smooth(0.013 * i, 0.694 + 0.048 * i, f);
      leaf.scale.z = lerp(0.013, 1, u);
      leaf.position.set(0, floorHeight + 0.004 * (1 - i) - 0.013 * (1 - u) * i, -0.781 - u * (0.19 + 0.379 * i));
    }
    bow.scale.y = smooth(0.636, 0.987, f);
    bow.visible = bow.scale.y > 0.001;
  };
  set(0);
  return set;
}

// Two tracking views and a tighter portrait. The car, cargo, station
// machinery and standing passenger all remain in the same scene.
export function stepCamera(r: BackStep, cam: T.Vector3, aim: T.Vector3, aspect: number, reduced: boolean) {
  const narrow = aspect < 0.912;
  const car = r.car;
  const { x, z } = r.rider;
  const sway = reduced ? 0 : Math.sin(car.distance * 4.614) * Math.min(0.009, Math.abs(car.speed) * 0.002);
  if (r.requesting || r.phase === 'close' || r.phase === 'done') {
    const hook = halts[r.platform];
    const away = clamp(car.z - hook.z - footOffset, -3, 3);
    const station = hook.z + 0.681;
    const glide = reduced ? 0 : smooth(2.5, 10.68, Math.abs(car.z - hook.z - footOffset));
    const dir = away < 0 ? 1 : -1;
    const platformCam = station + (narrow ? -3.121 : -2.672);
    cam.set(
      lerp(-5.762, -8.334, glide),
      lerp(narrow ? 3.588 : 2.692, 2.324, glide),
      lerp(platformCam, station + dir * 2.949, glide),
    );
    aim.set(-9.753, narrow ? 0.047 : 0.727, station + 0.12 + away * (0.435 + glide * 1.299));
    return narrow ? 67 : 47;
  }
  const hop = r.phase === 'hop' || r.phase === 'land';
  const lookAhead = clamp(car.speed / 4, -1, 1);
  const mid = car.z - 0.452;
  if (!hop && r.paper) {
    const d = r.paper.direction;
    const ahead = smooth(0, 1.023, Math.abs(car.speed));
    const low = innerHeight < 456;
    cam.set(narrow ? -4.51 : -6.56, narrow ? 4.425 : 3.604 + sway, z + d * (narrow ? 1.16 : 3.228));
    aim.set(-11.978, low ? 0.712 : 1.196, z + d * (0.396 + 0.265 * ahead));
    return narrow ? 68 : 47;
  }
  if (!hop && r.lens === 1) {
    const uphill = r.next > r.start;
    cam.set(-9.725, 3.196 + sway, mid + (uphill ? 4.436 : -4.436));
    aim.set(-10.839, 1.106, mid + (uphill ? -2.247 : 2.247));
    return narrow ? 71 : 60;
  }
  if (!hop && r.lens === 2) {
    const retreat = aspect < 0.756 ? 0.462 : 0;
    cam.set(-9.141 + retreat, 1.414 + sway, z - 1.479 - retreat);
    aim.set(x, innerHeight < 500 ? 1.164 : 1.05, z + 0.296 + (narrow ? 0.13 : 0));
    return narrow ? 61 : 54;
  }
  const side = hop ? 0.326 : 0.05;
  cam.set(-rail + (narrow ? 4.722 : 3.982), 2.16 + side + sway, mid - 2.06 + 0.36 * lookAhead);
  aim.set(-rail + side, 0.793 + side * 0.59, mid + 0.36 * lookAhead);
  return narrow ? 71 : 51;
}
