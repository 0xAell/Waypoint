import * as T from 'three';
import { lerp, smooth } from '../core/math';
import { ease, plate } from '../core/joinery';
import { Paint, beam, brass, gold, ink, iron, milk, PI, vec, pool, half, sign, type XYZ } from '../inside/art';
import { Freight, coupling } from './freight';
import { distance, type Flight } from './courier';
import { finish } from './assembly';

const green = '#10656a',
  peacock = '#144252',
  oxblood = '#8b2532';
const axle = vec(3.245, 4.788, -7.113);
export const deck = -0.511;
export const resting = vec(-0.217, 0.386, -6.583);
export const postTime = { hook: 1.387, lift: 2.259, land: 4.313, taps: [4.563, 4.825, 5.224], reply: 7.33 };
const { sin, cos } = Math;

// Telescoping dock jib. All three nested members have fixed lengths.
// The overlap, heading and amount of rope paid out provide the reach.
function derrick() {
  const p = new Paint(),
    { b, l } = p;
  b.lathe(
    [
      [0.53, 0],
      [0.536, 0.14],
      [0.418, 0.193],
      [0.377, 0.34],
      [0.249, 0.476],
      [0.218, 4.22],
      [0.374, 4.412],
      [0.352, 4.72],
      [0.177, 4.75],
      [0.178, 5.37],
    ],
    green,
    undefined,
    undefined,
    20,
  );
  for (const [h, r] of [
    [0.14, 0.545],
    [0.423, 0.321],
    [0.976, 0.267],
    [1.199, 0.284],
    [3.966, 0.244],
    [4.252, 0.28],
    [4.51, 0.412],
    [4.696, 0.394],
    [4.94, 0.216],
  ]) {
    b.cyl(r, r, 0.071, brass, [0, h, 0], undefined, 20);
    b.cyl(r + 0.005, r + 0.005, 0.027, ink, [0, h - 0.041, 0], undefined, 20);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * PI * 2) / 11;
    b.cyl(0.041, 0.041, 0.064, iron, [0.478 * cos(a), 0.211, 0.478 * sin(a)], undefined, 6);
    b.cyl(0.023, 0.023, 2.79, peacock, [0.221 * cos(a), 2.595, 0.221 * sin(a)], undefined, 6);
  }
  // Hand wheel, controller and two contact lights.
  b.cyl(0.065, 0.065, 0.242, brass, [-0.317, 1.11, 0], [0, 0, half]);
  b.torus(0.313, 0.028, oxblood, [-0.471, 1.11, 0], [0, half, 0]);
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * PI) / 3;
    beam(b, [-0.471, 1.11, 0], [-0.471, 1.11 + 0.296 * cos(a), 0.296 * sin(a)], 0.019, iron);
  }
  b.cyl(0.047, 0.047, 0.221, '#6f3123', [-0.579, 1.371, 0.125], [0, 0, half]);
  ease(b, 0.429, 0.618, 0.271, 0.071, peacock, [0, 1.587, 0.293]);
  for (const d of [-1, 1]) {
    b.cyl(0.066, 0.073, 0.062, brass, [0.097 * d, 1.721, 0.444], [half, 0, 0]);
    l.ball(0.051, d < 0 ? '#e44028' : '#93dc74', [0.097 * d, 1.721, 0.479], [1, 1, 0.54], 12, 1.77);
  }
  const m = p.finish();
  m.position.set(axle.x, deck, axle.z);
  return m;
}

function section(i: number) {
  const p = new Paint(),
    { b, l } = p;
  const h = 0.356 - i * 0.084,
    w = 0.282 - i * 0.071,
    z0 = i === 0 ? -1.061 : -0.187,
    z1 = 2.78;
  const y = 0;
  ease(b, w, h, z1 - z0, 0.014, i === 0 ? green : i === 1 ? brass : iron, [0, y, (z1 + z0) * 0.5]);
  for (const v of [-1, 1])
    ease(b, w + 0.061, 0.046, z1 - z0 + 0.014, 0.009, i === 1 ? ink : peacock, [
      0,
      y + v * (h * 0.5 - 0.013),
      (z1 + z0) * 0.5,
    ]);
  if (i === 0) {
    ease(b, 0.714, 0.752, 0.846, 0.097, peacock, [0, -0.081, -0.941]);
    for (const s of [-1, 1]) {
      b.cyl(0.268, 0.268, 0.065, iron, [s * 0.383, -0.091, -0.957], [0, 0, half], 21);
      b.cyl(0.229, 0.229, 0.072, brass, [s * 0.388, -0.091, -0.957], [0, 0, half], 21);
      b.cyl(0.145, 0.145, 0.086, peacock, [s * 0.39, -0.091, -0.957], [0, 0, half], 19);
      b.cyl(0.227, 0.227, 0.061, brass, [s * 0.202, 0.018, 0], [0, 0, half]);
      beam(b, [s * 0.206, 0.027, 0], [s * 0.166, 1.027, 0.591], 0.055, green);
      b.cyl(0.115, 0.115, 0.062, iron, [s * 0.14, 1.037, 0.61], [0, 0, half]);
    }
    b.cyl(0.067, 0.067, 0.42, brass, [0, 1.037, 0.61], [0, 0, half]);
    // Stays support the weight of the fixed section.
    for (const side of [-1, 1])
      for (const end of [-0.986, 2.522]) beam(b, [side * 0.161, 1.037, 0.61], [side * 0.114, 0.187, end], 0.019, ink);
    for (let i = 0; i < 9; i++)
      for (const side of [-1, 1]) {
        b.box(0.017, 0.26, 0.109, i % 2 ? gold : ink, [side * 0.144, 0, 0.637 + i * 0.181], [0.36, 0, 0]);
      }
    l.ball(0.084, '#ff9561', [0, 1.169, 0.608], 1, 9, 1.55);
  }
  if (i === 2) {
    b.cyl(0.184, 0.184, 0.182, iron, [0, -0.065, z1], [0, 0, half], 24);
    for (const d of [-1, 1]) {
      b.cyl(0.152, 0.152, 0.055, brass, [d * 0.094, -0.065, z1], [0, 0, half], 17);
      b.cyl(0.068, 0.068, 0.068, iron, [d * 0.103, -0.065, z1], [0, 0, half], 15);
    }
    b.cyl(0.098, 0.092, 0.122, peacock, [0, -0.224, z1]);
  } else {
    ease(b, w + 0.127, h + 0.093, 0.236, 0.019, iron, [0, 0, z1 - 0.093]);
    for (const v of [-1, 1]) ease(b, w + 0.135, h + 0.101, 0.043, 0.016, brass, [0, 0, z1 - 0.093 + v * 0.08]);
  }
  return p.finish();
}
function coupler() {
  const p = new Paint(),
    { b, l } = p;
  b.lathe(
    [
      [0, 0],
      [0.089, 0],
      [0.121, 0.038],
      [0.121, 0.111],
      [0.071, 0.179],
      [0.047, 0.253],
      [0, 0.254],
    ],
    iron,
  );
  b.cyl(0.132, 0.132, 0.047, brass, [0, 0.058, 0]);
  l.cyl(0.124, 0.124, 0.029, '#ff9549', [0, 0.099, 0], undefined, 14, 1.832);
  b.cyl(0.083, 0.081, 0.064, green, [0, 0.216, 0]);
  return p.finish();
}
function makeTable() {
  const p = new Paint(),
    { b } = p;
  const legs = [-0.456, 0.456];
  const h = resting.y - deck;
  for (const x of legs)
    for (const z of [-0.232, 0.232]) {
      const end: XYZ = [x * 1.1, 0.022, z * 1.21];
      beam(b, end, [x * 0.843, h - 0.056, z], 0.051, green);
      b.cyl(0.088, 0.092, 0.065, ink, end);
      b.cyl(0.067, 0.067, 0.056, brass, [x * 0.89, 0.612, z * 1.019]);
    }
  for (const y of [0.217, 0.751]) {
    ease(b, 1.15, 0.063, 0.636, 0.017, iron, [0, y, 0]);
    for (const d of [-1, 1]) ease(b, 1.164, 0.022, 0.021, 0.009, brass, [0, y, 0.317 * d]);
  }
  ease(b, 1.21, 0.137, 0.742, 0.036, '#63342a', [0, h - 0.086, 0]);
  ease(b, 1.238, 0.043, 0.783, 0.021, '#b86f39', [0, h - 0.022, 0]);
  for (const x of legs) for (const z of [-0.236, 0.236]) b.cyl(0.026, 0.032, 0.019, gold, [x, h + 0.003, z]);
  plate(b, 0.642, 0.203, 0.031, 0.041, brass, [0, h - 0.108, 0.386]);
  sign(p.group, { text: 'INCOMING', bg: '#13454c', fg: milk, pos: [0, h - 0.102, 0.406], w: 0.611,
    h: 0.17, light: 0.91 });
  // Waiting pigeonholes for passenger mail below the parcel shelf.
  b.box(0.812, 0.478, 0.026, '#1e2731', [0, 0.482, -0.256]);
  for (let i = 0; i <= 4; i++) {
    const x = (i - 2) * 0.197;
    ease(b, 0.032, 0.486, 0.51, 0.011, peacock, [x, 0.479, 0]);
    b.box(0.012, 0.449, 0.009, brass, [x, 0.48, 0.257]);
    for (const v of [0.289, 0.658]) b.cyl(0.012, 0.013, 0.012, ink, [x, v, 0.267], [half, 0, 0], 8);
    if (!i) continue;
    let floor = 0.2485;
    for (let k = 0; k < [0, 3, 5, 2, 4][i]; k++) {
      const q = (k + i * 3) % 5, depth = 0.386 + 0.063 * sin(q + 3.07 * i);
      const tint = [milk, '#cf844d', '#9c503b', '#f0d28a', '#d5eaea'][q];
      const thick = q % 2 ? 0.061 : 0.039;
      const u = x - 0.098 + 0.006 * sin(q), y = floor + thick / 2, z = depth / 2 - 0.182;
      const shade = 0.411 - 0.159 * floor;
      ease(b, 0.137, thick, depth, 0.006, tint, [u, y, z], undefined, 1, shade);
      b.box(0.014, thick + 0.003, depth + 0.004, q % 2 ? milk : oxblood, [u - 0.021, y, z], undefined, shade);
      b.box(0.14, thick + 0.002, 0.011, q % 2 ? milk : oxblood, [u, y, z + depth * 0.28], undefined, shade);
      b.box(0.043, 0.019, 0.004, q === 4 ? green : milk, [u + 0.033, y, z + depth * 0.5], undefined, 0.489);
      b.box(0.023, 0.005, 0.005, ink, [u + 0.027, y, z + depth * 0.5 + 0.002]);
      floor += thick + 0.002;
    }
  }
  pool(p.group, 0, 0, 1.9, 1.661, '#3e1627', 0.819);
  const root = p.finish();
  root.position.set(resting.x, deck, resting.z);
  return root;
}

export function* fittings() {
  const freight = new Freight();
  yield;
  const pedestal = derrick(), table = makeTable();
  yield;
  return { freight, pedestal, table };
}

export class Hoist {
  readonly group = new T.Group();
  readonly freight;
  private slew = new T.Group();
  private tubes = [0, 1, 2].map(section);
  private rope = new T.Mesh(
    new T.CylinderGeometry(0.018, 0.018, 1, 9),
    new T.MeshLambertMaterial({ color: '#573d34' }),
  );
  readonly latch = coupler();
  private silhouette;
  private direction = vec(0, 0, 0);
  private below = vec(0, 0, 0);
  private point = vec(0, 0, 0);
  private attitude = new T.Quaternion();
  private flat = new T.Quaternion().setFromAxisAngle(vec(0, 1, 0), half);
  private start = new T.Quaternion();
  private carried = vec(0, 0, 0);
  constructor({ freight, pedestal, table } = finish(fittings())) {
    this.freight = freight;
    const g = this.group;
    this.slew.position.copy(axle);
    this.slew.add(...this.tubes);
    g.add(pedestal, table, this.slew, this.rope, this.latch);
    this.silhouette = pool(g, resting.x, resting.z, 1.48, 1.097, '#3d1d28', 0.744, resting.y + 0.005);
    g.position.z = -distance;
  }
  reset(course: number) {
    this.freight.select(course);
  }
  update(t: number, f: Flight, cradle: T.Object3D, reduced = false) {
    // Work in the local coordinate system of the pier. Lock all three
    // axes while in transit, then let the load hang as the latch rises.
    const { root: item } = this.freight;
    const { point, carried, attitude, start, below, latch, direction: v } = this;
    const time = f.end;
    cradle.getWorldPosition(carried);
    carried.z += distance;
    cradle.getWorldQuaternion(start);
    const release = smooth(postTime.hook, 1.964, time);
    const lift = smooth(postTime.hook, postTime.lift, time);
    const travel = smooth(2.12, 3.836, time);
    const lower = smooth(3.49, postTime.land, time);
    const height = 2.136;
    const sway = sin(PI * travel);
    point.copy(carried).lerp(resting, travel);
    point.x -= sway * 0.443;
    point.y = lerp(lerp(carried.y, height, lift), resting.y, lower);
    attitude.copy(start).slerp(this.flat, release);
    if (sway > 0) {
      const swing = 0.058 * sway * cos(PI * travel);
      attitude.setFromEuler(free.set(swing * 0.375, half - 0.031 * sway, swing));
    }
    item.position.copy(point);
    item.position.z -= distance;
    item.quaternion.copy(attitude);
    this.freight.update(t, time, reduced);
    // Meet the head of the coupling in its actual moving pose. The
    // line never passes through the package, even on reduced motion.
    below.set(0, coupling, 0).applyQuaternion(attitude).add(point);
    const reach = smooth(16.8, 0.29, distance - f.s);
    const follow = smooth(0.019, 0.621, time);
    const take = smooth(0.513, postTime.hook, time);
    const retract = smooth(postTime.land + 0.068, postTime.land + 1.08, time);
    const up = 3.987;
    const tip = latch.position;
    tip.set(lerp(resting.x, 0.443, reach), up, lerp(resting.z, -1.272, reach));
    tip.x = lerp(tip.x, below.x, follow);
    tip.z = lerp(tip.z, below.z, follow);
    tip.y = lerp(up, below.y, take * (1 - retract));
    // Once clear of the hoop, swing back over the open berth. Keeping
    // the line above the parcel would mask the station clock on phones.
    const stow = smooth(postTime.land + 0.429, postTime.land + 1.557, time);
    tip.x += 1.09 * stow;
    tip.z += 1.721 * stow;
    latch.quaternion.copy(unit).slerp(attitude, take * (1 - retract));
    v.subVectors(tip, axle);
    this.slew.rotation.y = Math.atan2(v.x, v.z);
    const span = Math.hypot(v.x, v.z) - 2.78;
    this.tubes[1].position.z = span * 0.5;
    this.tubes[2].position.z = span;
    const top = axle.y - 0.274;
    const cordBase = tip.y + 0.214;
    this.rope.scale.y = top - cordBase;
    this.rope.position.set(tip.x, (cordBase + top) * 0.5, tip.z);
    this.silhouette.material.opacity = 0.79 * smooth(1.673, 0.412, point.y) * travel;
  }
}

const unit = new T.Quaternion();
const free = new T.Euler();
