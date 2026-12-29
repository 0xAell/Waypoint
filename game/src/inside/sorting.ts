import * as T from 'three';
import { smooth, lerp } from '../core/math';
import { joint, Sculpt, sides } from '../passengers/sculpt';
import { sign, pool } from './art';
import { Cutaway } from './boom';
import { endBoard } from './dispatch';

export const parcelHeight = 1.063,
  parcelCentre = 0.343;
const high = 1.592,
  gear = 2.196,
  berth = 0.522;
const { PI, cos, sin } = Math;
const iron = '#1d2935',
  bone = '#ffdd99',
  dark = '#302632',
  brass = '#c78b4f',
  lamp = '#ffbf67',
  oak = '#743124';
export type Parcel = { root: T.Group; screen: Cutaway; angle: number };

// Opposed jaws can lift two wraps and trade places above the push rail.
// Both crates have to be clear before the turntable starts to move.
export function exchange(p: number) {
  const open = smooth(0, 0.153, p) * smooth(0.997, 0.844, p);
  const grip = smooth(0.14, 0.209, p) * smooth(0.866, 0.79, p);
  const lift = smooth(0.216, 0.36, p) * smooth(0.788, 0.646, p);
  const swing = smooth(0.363, 0.642, p) * PI;
  const hoist = lerp(parcelHeight, high, lift);
  return { open, grip, hoist, swing, jaw: lerp(1.799, hoist, open) };
}

function frame(b: Sculpt, stand: T.Bone, d: number, back: number, finish: string) {
  const bumper = back * (endBoard + 0.117);
  const post = d * 1.54;
  const mid = d * berth;
  b.on(stand, () => {
    // Two rubber buffers on a painted cast-iron stop block.
    b.box(iron, [0, 0.074, bumper], [1.109, 0.125, 0.301], 0.034);
    b.box(finish, [0, 0.189, bumper], [1.063, 0.183, 0.143], 0.023);
    b.box(brass, [0, 0.279, bumper], [1.093, 0.051, 0.161], 0.019);
    for (const s of sides) {
      for (let k = 0; k < 3; k++) b.box(bone, [s * (0.119 + 0.133 * k), 0.184, bumper], [0.062, 0.12, 0.149], 0.004);
      b.bead(iron, [s * 0.249, 0.289, bumper - back * 0.072], [0.087, 0.096, 0.051], 14);
      b.bead(dark, [s * 0.249, 0.289, bumper - back * 0.093], [0.081, 0.085, 0.034], 14);
    }
    // A waist-high sorting cabinet with brass-headed drawer pulls.
    b.place([mid * 2, 0, parcelCentre], [0, 0, 0], () => {
      b.box(iron, [0, 0.085, 0], [0.739, 0.143, 0.638], 0.025);
      b.box(finish, [0, 0.5, 0], [0.689, 0.788, 0.586], 0.036);
      b.box(brass, [0, 0.177, 0], [0.701, 0.04, 0.602], 0.018);
      b.box(brass, [0, 0.846, 0], [0.721, 0.029, 0.609], 0.013);
      b.box(oak, [0, 0.888, 0], [0.743, 0.068, 0.633], 0.013);
      b.box(iron, [0, 0.939, 0], [0.638, 0.038, 0.527], 0.014);
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          const y = 0.318 + i * 0.207;
          b.box(iron, [0, y, s * 0.295], [0.588, 0.193, 0.026], 0.012);
          b.box('#844338', [0, y, s * 0.311], [0.546, 0.175, 0.021], 0.014);
          b.box(brass, [0, y, s * 0.323], [0.21, 0.081, 0.015], 0.006);
          b.box(bone, [0, y, s * 0.334], [0.165, 0.056, 0.007]);
          for (let j = -2; j <= 2; j++) b.box(dark, [0.023 * j, y, s * 0.339], [0.011, 0.025, 0.004]);
          for (const h of sides) b.bead(lamp, [h * 0.195, y, s * 0.343], 0.034, 9);
        }
        b.box(brass, [s * 0.344, 0.502, 0], [0.019, 0.527, 0.223], 0.009);
        b.box(iron, [s * 0.354, 0.502, 0], [0.009, 0.448, 0.175]);
        for (let i = -3; i <= 3; i++) b.box(brass, [s * 0.36, 0.507 + i * 0.056, 0], [0.015, 0.018, 0.131]);
      }
    });
    b.place([post, 0, parcelCentre], [0, 0, 0], () => {
      b.loft(
        iron,
        [
          [0.012, 0.144, 0.144],
          [0.126, 0.157, 0.157],
          [0.165, 0.122, 0.122],
          [0.471, 0.106, 0.106],
          [0.556, 0.077, 0.077],
          [2.406, 0.064, 0.064],
        ],
        12,
      );
      for (const y of [0.133, 0.456, 0.522, 1.711, 1.845, 2.166, 2.321, 2.395]) {
        const r = y < 0.52 ? 0.135 : 0.087;
        b.loft(
          brass,
          [
            [y - 0.028, r * 0.92, r * 0.92],
            [y - 0.021, r, r],
            [y + 0.016, r, r],
            [y + 0.026, r * 0.9, r * 0.9],
          ],
          12,
        );
      }
      b.box(finish, [0, 2.476, 0], [0.223, 0.299, 0.233], 0.025);
      b.loft(
        brass,
        [
          [2.606, 0.128, 0.128],
          [2.694, 0.088, 0.088],
          [2.746, 0.118, 0.118],
          [2.75, 0, 0],
        ],
        12,
      );
      b.light(1.56, () => b.bead(lamp, [0, 2.818, 0], [0.107, 0.142, 0.107], 14));
      b.loft(
        iron,
        [
          [2.919, 0.137, 0.137],
          [2.983, 0.076, 0.076],
          [3.027, 0.011, 0.011],
        ],
        12,
      );
      b.bead(brass, [0, 3.039, 0], 0.035, 10);
      b.stroke(
        brass,
        [
          [0, 1.879, 0, 0.035],
          [-d * 0.038, 2.142, 0, 0.028],
          [-d * 0.153, 2.246, 0, 0.03],
          [-d * 0.349, 2.299, 0, 0.042],
        ],
        15,
      );
    });
    // Channeled bearer and rounded enamel hood.
    b.place([mid, 0, parcelCentre], [0, 0, 0], () => {
      b.box(iron, [d * 0.167, 2.362, 0], [1.768, 0.103, 0.173], 0.017);
      b.box(brass, [d * 0.167, 2.318, 0], [1.793, 0.026, 0.184], 0.006);
      b.box(finish, [0, 2.478, 0], [1.739, 0.239, 0.218], 0.036);
      b.box(brass, [0, 2.624, 0], [1.829, 0.072, 0.375], 0.026);
      b.box(finish, [0, 2.683, 0], [1.755, 0.083, 0.298], 0.032);
      for (const s of sides) {
        b.bead(brass, [s * 0.817, 2.473, 0], [0.053, 0.053, 0.121], 10);
        for (const t of sides) b.box(iron, [t * 0.57, 2.492, s * 0.109], [0.031, 0.191, 0.006]);
      }
      b.loft(
        iron,
        [
          [gear, 0.077, 0.077],
          [2.291, 0.127, 0.127],
          [2.332, 0.131, 0.131],
        ],
        16,
      );
      b.loft(
        brass,
        [
          [gear + 0.046, 0.126, 0.126],
          [gear + 0.074, 0.126, 0.126],
        ],
        16,
      );
      for (const x of sides) b.light(1.64, () => b.bead(lamp, [x * 0.605, 2.289, 0], [0.124, 0.025, 0.085], 9));
    });
  });
}

function spreader(b: Sculpt, arm: T.Bone, s: number) {
  const neck = joint(arm, s * berth, 0, 0);
  b.on(arm, () => {
    b.box(brass, [s * 0.29, 0, 0], [0.571, 0.068, 0.116], 0.012);
    b.box(iron, [s * 0.29, 0.003, 0], [0.458, 0.04, 0.122]);
    b.place([s * berth, 0, 0], [0, 0, 0], () => {
      b.loft(
        iron,
        [
          [-0.216, 0.057, 0.057],
          [-0.181, 0.064, 0.064],
          [0, 0.08, 0.08],
          [0.046, 0.061, 0.061],
          [0.051, 0, 0],
        ],
        12,
      );
      b.loft(
        brass,
        [
          [-0.193, 0.069, 0.069],
          [-0.16, 0.069, 0.069],
        ],
        12,
      );
    });
  });
  b.on(neck, () => {
    for (const f of sides) b.box(brass, [f * 0.015, -0.5, 0], [0.014, 1, 0.029]);
  });
  const claw = joint(arm, s * berth, 0, 0);
  b.on(claw, () => {
    b.box(iron, [0, 0.219, 0], [0.581, 0.047, 0.071], 0.009);
    b.box(brass, [0, 0.243, 0], [0.577, 0.014, 0.081]);
    b.bead(brass, [0, 0.224, 0], [0.071, 0.059, 0.059], 10);
    b.bead(iron, [0, 0.224, 0], [0.048, 0.044, 0.067], 10);
  });
  const tips = sides.map((k) => {
    const tip = joint(claw, k * 0.269, 0.213, 0);
    b.on(tip, () => {
      b.stroke(
        brass,
        [
          [0, 0, 0, 0.026],
          [k * 0.015, -0.053, 0, 0.023],
          [k * 0.004, -0.147, 0, 0.023],
          [0, -0.194, 0, 0.022],
        ],
        8,
        8,
      );
      b.box(iron, [-k * 0.004, -0.19, 0], [0.037, 0.067, 0.098], 0.009);
    });
    return tip;
  });
  return (jaw: number, grip: number) => {
    neck.scale.y = gear - jaw - 0.212;
    claw.position.y = jaw - gear;
    tips.forEach((m, i) => (m.rotation.z = sides[i] * (1 - grip) * 0.316));
  };
}

export function sortingOffice(scene: T.Object3D, d: number, x: number, z: number, first: Parcel) {
  const back = Math.sign(z),
    root = new T.Group();
  root.position.set(x, 0, z);
  scene.add(root);
  const finish = d > 0 ? '#165950' : '#752a2c';
  const b = new Sculpt(),
    stand = joint(root);
  frame(b, stand, d, back, finish);
  const arm = joint(stand, d * berth, gear, parcelCentre);
  const claws = sides.map((s) => spreader(b, arm, s));
  b.bind(root, { centre: new T.Vector3(d * berth, 1.435, 0.095), radius: 2.51 });
  const office = back < 0 ? 'North Quay' : 'South Quay';
  const title = d > 0 ? 'Lint' : 'Button';
  for (const side of sides)
    sign(root, {
      text: office.toUpperCase(),
      sub: 'PARCELS   •   ' + title.toUpperCase(),
      pos: [d * berth, 2.487, parcelCentre + 0.111 * side],
      rot: [0, side > 0 ? 0 : PI, 0],
      w: 1.083,
      h: 0.22,
      bg: finish,
      fg: '#fff1c3',
      light: 0.53,
    });
  pool(root, 2 * d * berth, parcelCentre, 1.415, 1.279, iron, 0.78, 0.023);
  pool(root, 0, back * endBoard, 1.918, 0.842, iron, 0.82, 0.026);
  pool(root, d * berth, parcelCentre, 2.67, 2.984, lamp, 0.136, 0.041, true);
  const screen = new Cutaway(root);
  let stock = first,
    prev = 0;
  function park() {
    stock.root.position.set(x + 2 * d * berth, parcelHeight, z + parcelCentre);
    stock.root.rotation.set(0, stock.angle, 0);
  }
  park();
  function update(p: number, incoming: Parcel, coverage: number) {
    if (!prev && !p) {
      stock.screen.set(coverage);
      return incoming;
    }
    if (prev && !p) {
      // Keep the same wrapping all the way through the hand-off.
      const old = stock;
      stock = incoming;
      incoming = old;
      stock.angle = (stock.angle + PI) % (PI * 2);
      incoming.angle = (incoming.angle + PI) % (PI * 2);
      park();
    }
    const { grip, swing, hoist, jaw } = exchange(p);
    arm.rotation.y = swing;
    claws.forEach((set) => set(jaw, grip));
    if (p) {
      const left = d * berth * (1 - cos(swing));
      const forward = d * berth * sin(swing);
      incoming.root.position.set(x + left, hoist, z + parcelCentre + forward);
      incoming.root.rotation.set(0, incoming.angle + swing, 0);
      stock.root.position.set(x + 2 * d * berth - left, hoist, z + parcelCentre - forward);
      stock.root.rotation.set(0, stock.angle + swing, 0);
    }
    stock.screen.set(coverage);
    prev = p;
    return incoming;
  }
  // Clear the cables before the first play frame.
  claws.forEach((set) => set(exchange(0).jaw, 0));
  return {
    root,
    screen,
    arm,
    update,
    get stock() {
      return stock;
    },
  };
}
