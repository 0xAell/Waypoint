/** White birds of the reed beds. Built once per marsh, folded from the
 * same warm linen and brass as the lamp. No billboards or wing textures. */
import * as T from 'three';
import type { Builder } from '../core/builder';
import { lerp } from '../core/math';
import { elevation, latitude, FIFTH, MADISON, half } from '../manhattan/line';
import { quayWidth } from '../elsewhere/surface';
import { pin, type World, type V, type Paint } from './worlds/world';
import { ring, stem, surface, twig } from './worlds/forms';
import { dawn } from './reed-flight';

const { sin, cos, PI } = Math;
const cream = 0xffefc2,
  white = 0xfff9e7,
  cloud = 0xede3cb,
  brass = 0xe29228,
  foot = 0x523c3a;
const sides = [-1, 1] as const;
const feather = [0xfff7e7, 0xffe5c0, 0xfffaed, 0xfaf3ec, 0xf7d59a];

// In its local rest pose a bird looks along +Z. The grey rachis of each
// tapered feather separates the rows when the wing folds up against the ribs.
function quill(b: Builder, a: V, c: V, width: number, shade: number, lift: number, edge = false) {
  const dx = c[0] - a[0],
    dz = c[2] - a[2],
    r = Math.hypot(dx, dz);
  const xx = dz / r,
    zz = -dx / r;
  surface(b, shade, 7, 4, (t, v) => {
    const bend = sin(PI * t);
    const u = (v - 0.5) * 2;
    const spread = (u + 0.08) * width * bend ** 0.66 * (0.72 + 0.44 * t);
    return [
      a[0] + t * dx + spread * xx,
      lerp(a[1], c[1], t) + lift * bend - width * 0.27 * Math.abs(u) * bend,
      a[2] + t * dz + spread * zz,
    ];
  });
  if (edge)
    stem(
      b,
      0xe4c397,
      (t) => [a[0] + t * dx + 0.001, lerp(a[1], c[1], t) + lift * sin(PI * t) + 0.00067, a[2] + t * dz],
      (t) => 0.00198 - 0.00167 * t,
      5,
      4,
    );
}

function plumage(b: Builder) {
  b.ball(1, white, [0, 0, 0], [0.122, 0.133, 0.34], 20);
  b.ball(1, cloud, [0, 0.042, -0.11], [0.114, 0.11, 0.264], 18);
  b.ball(1, cream, [0, -0.012, 0.185], [0.113, 0.137, 0.149], 18);
  for (let i = 0; i < 9; i++) {
    const d = i - 4;
    quill(
      b,
      [d * 0.0101, 0.071, -0.055],
      [d * 0.026, 0.081 - 0.0023 * d * d, -0.483 + 0.0061 * d * d],
      0.036,
      feather[i % 5],
      0.034,
      true,
    );
  }
  for (const side of sides) {
    for (let i = 0; i < 8; i++) {
      const a = 0.27 + i * 0.274;
      stem(
        b,
        white,
        (t) => [
          side * (0.054 + 0.045 * sin(t * 2.81 + a)),
          0.029 - 0.171 * t + 0.053 * cos(a),
          0.214 + 0.089 * sin(t * 2.29) + 0.015 * sin(a),
        ],
        (t) => 0.0095 * (1 - t) + 0.00035,
        5,
        4,
      );
    }
  }
}

function mantle(b: Builder, side: number) {
  b.ball(1, white, [side * 0.184, 0.011, 0], [0.285, 0.05, 0.109], 14);
  for (let i = 0; i < 12; i++) {
    const s = i / 11;
    quill(
      b,
      [side * (0.045 + 0.395 * s), 0.012, 0.036],
      [side * (0.111 + 0.361 * s), -0.025 - 0.038 * s, -0.191 - 0.091 * s - 0.036 * sin(s * PI)],
      0.046,
      feather[i % 5],
      0.013,
      true,
    );
  }
  for (let i = 0; i < 11; i++) {
    const s = i / 10;
    quill(
      b,
      [side * (0.027 + 0.395 * s), 0.032, 0.083],
      [side * (0.112 + 0.321 * s), 0.016 - 0.031 * s, -0.141 - 0.025 * s],
      0.043,
      i % 3 ? white : cream,
      0.028,
    );
  }
  twig(b, cream, [side * 0.037, 0.014, 0.079], [side * 0.422, 0.012, 0.064], 0.025, 0.012, 9);
}

function primaries(b: Builder, side: number) {
  b.ball(1, white, [side * 0.112, 0.003, 0], [0.213, 0.035, 0.088], 11);
  for (let i = 0; i < 13; i++) {
    const s = i / 12;
    const tip = 0.127 + 0.442 * s - 0.101 * s ** 6;
    quill(
      b,
      [side * (0.012 + 0.124 * s), 0.009, 0.009 + 0.045 * s],
      [side * tip, 0.026 - 0.082 * sin(s * PI) - 0.089 * s, -0.251 + 0.302 * s ** 2 - 0.067 * sin(s * PI)],
      0.041 - 0.015 * s,
      i > 10 ? 0xffe6aa : feather[i % 5],
      0.041,
      true,
    );
  }
  for (let i = 0; i < 10; i++) {
    const s = i / 9;
    quill(
      b,
      [side * (0.004 + 0.153 * s), 0.014, 0.065],
      [side * (0.079 + 0.243 * s), 0.023 - 0.039 * s, -0.143 + 0.157 * s ** 2],
      0.034,
      i % 2 ? white : cream,
      0.023,
    );
  }
}

const lengthA = 0.281,
  lengthB = 0.29;
function upper(b: Builder) {
  stem(
    b,
    white,
    (t) => [0, lengthB * t, -0.043 * sin(PI * t)],
    (t) => 0.0405 + 0.008 * (1 - t) + 0.009 * t ** 5,
    14,
    12,
  );
  stem(b, cream, (t) => [0, lengthB * t, 0.037 - 0.039 * sin(t * PI)], 0.0064, 13, 6);
}
function lower(b: Builder) {
  stem(
    b,
    white,
    (t) => [0, lengthA * t, 0.048 * sin(PI * t)],
    (t) => 0.043 + 0.054 * (1 - t) ** 3,
    15,
    14,
  );
  b.ball(0.0455, white, [0, lengthA, 0], 1, 14);
  for (const d of sides)
    for (let i = 0; i < 5; i++) {
      const s = i / 5;
      stem(
        b,
        i % 2 ? white : cloud,
        (t) => [d * (0.027 + 0.033 * s), 0.127 - 0.228 * t, 0.044 + 0.05 * sin(PI * t * 0.77) - 0.034 * s],
        (t) => 0.014 * (1 - t) + 0.0006,
        6,
        5,
      );
    }
}

function face(b: Builder, l: Builder) {
  b.ball(1, white, [0, 0, 0.023], [0.062, 0.063, 0.104], 16);
  b.ball(1, cream, [0, -0.017, 0.068], [0.043, 0.043, 0.074], 14);
  twig(b, brass, [0, -0.009, 0.071], [0, -0.021, 0.264], 0.031, 0.0019, 10);
  twig(b, 0xffc553, [0, 0.001, 0.08], [0, -0.014, 0.268], 0.022, 0.00072, 10);
  twig(b, 0x72432c, [0, -0.009, 0.089], [0, -0.018, 0.264], 0.003, 0.00055, 6);
  for (const side of sides) {
    const s = side;
    b.ball(1, 0x405444, [0.046 * s, 0.012, 0.067], [0.011, 0.019, 0.048], 11);
    b.ball(0.0157, 0xffc43d, [0.054 * s, 0.013, 0.052], 1, 14);
    b.ball(0.0092, 0x201931, [0.0613 * s, 0.014, 0.054], 1, 11);
    l.ball(0.00344, white, [0.0687 * s, 0.018, 0.057], 1, 7, 1.56);
    twig(b, 0x2b334a, [s * 0.04, 0.051, 0.018], [s * 0.052, 0.027, 0.084], 0.006, 0.001, 6);
    for (let i = 0; i < 3; i++)
      stem(
        b,
        i === 0 ? cream : white,
        (t) => [
          s * (0.01 + 0.016 * i + 0.014 * sin(t * 2.8)),
          0.048 + 0.027 * sin(PI * t) - t * 0.055 * i,
          -t * (0.218 - 0.032 * i),
        ],
        (t) => 0.006 * (1 - t) + 0.001,
        8,
        5,
      );
  }
}

function legs(b: Builder) {
  twig(b, 0xd6c69f, [0, 0.025, 0], [0, -0.117, -0.02], 0.039, 0.014, 10);
  twig(b, foot, [0, -0.101, -0.02], [0, -0.236, -0.049], 0.0092, 0.0074, 9);
  b.ball(0.0128, 0x7b6133, [0, -0.236, -0.049], 1, 10);
  twig(b, 0x443b37, [0, -0.233, -0.049], [0, -0.518, 0.006], 0.0075, 0.006, 8);
  twig(b, 0x9e7432, [0, -0.512, 0.006], [0, -0.526, 0.012], 0.007, 0.009, 8);
  for (const k of [-1, 0, 1])
    twig(b, brass, [0, -0.525, 0.012], [0.057 * k, -0.532, 0.126 - 0.04 * Math.abs(k)], 0.0057, 0.0023, 6);
  twig(b, foot, [0, -0.525, 0.012], [0.001, -0.535, -0.047], 0.005, 0.002, 6);
}

const joint = (parent: T.Object3D | undefined, ...at: V) => {
  const v = new T.Object3D();
  if (parent) parent.add(v);
  v.position.set(...at);
  return v;
};
function fit() {
  const body = joint(undefined, 0, 0, 0),
    a = joint(body, 0, 0.033, 0.204),
    b = joint(a, 0, lengthA, 0),
    head = joint(b, 0, lengthB, 0);
  const arms = sides.map((s) => joint(body, 0.082 * s, 0.06, 0.067));
  const ends = sides.map((s, i) => joint(arms[i], 0.421 * s, 0, 0));
  const feet = sides.map((s) => joint(body, 0.044 * s, -0.039, -0.092));
  return { body, a, b, head, arms, ends, feet };
}

type Frame = ReturnType<typeof fit>;
type Flight = ReturnType<typeof dawn>;
function pose(f: Frame, p: Flight, s: number) {
  const { fly, stroke, stretch, swim } = p;
  const dip = 0.243 * swim;
  f.body.rotation.set(p.tilt + dip, p.lean, p.roll, 'YXZ');
  const keel = -0.117 + p.watch * 0.32 - 0.461 * fly + 1.739 * swim + 0.088 * p.reachUp;
  const headAngle = 0.33 + 1.484 * fly + 2.29 * swim - 0.129 * p.reachUp;
  // Draw the lower bend into the breast in flight. Let the upper neck
  // carry the full-size head forward, just above the leading edge.
  const tuck = 1 - 0.472 * fly;
  f.a.scale.setScalar(tuck);
  f.b.scale.setScalar(1 / tuck);
  f.a.rotation.set(keel, 0, 0);
  f.b.rotation.set(headAngle - keel, 0, 0);
  f.head.rotation.set(
    0.077 - headAngle - p.tilt + 0.621 * swim,
    p.watch * s * (1 - 0.84 * fly),
    0.084 * s * p.reachUp,
    'YXZ',
  );
  for (let i = 0; i < 2; i++) {
    const d = sides[i];
    f.arms[i].rotation.set(lerp(-1.427, -0.111, stretch), d * lerp(1.589, 0.091, stretch), d * stroke, 'ZYX');
    f.arms[i].scale.set(lerp(0.73, 1, stretch), lerp(0.59, 1, stretch), lerp(0.555, 1, stretch));
    f.ends[i].rotation.set(0.021, d * lerp(-0.045, 0.18, stretch), d * lerp(0.037, p.wrist, stretch), 'ZYX');
    f.ends[i].scale.set(lerp(0.324, 1, stretch), 1, lerp(0.61, 1, stretch));
    f.feet[i].rotation.set(
      0.027 + d * (0.124 + p.kick) * (1 - p.feet) + 1.514 * p.feet - p.tilt - dip,
      0,
      d * 0.034,
    );
  }
  f.body.updateMatrixWorld(true);
}

const routes = [
  // The lead flock lifts by the museum stop and lands by the next green.
  [93, 90, 1, 0],
  [86, 83, 0, 2],
  [79, 76, 1, 1],
  [72, 69, 0, 3],
  [65, 62, 1, 0],
  [60, 63, 3, 0],
  [68, 71, 2, 2],
  [75, 78, 3, 1],
  [82, 85, 2, 3],
  [89, 92, 3, 1],
] as const;

/** Move each flock as ten instanced assemblies. Positions and angles
 * are sampled once per visible bird, then shared across the flight feathers,
 * feet and head, including a wet reflection in the marsh. */
export function whiteFlight(w: World) {
  const places = routes.flatMap(([src, dst, lane, reach]) => {
    const plot = (i: number) => (latitude(i) + latitude(i - 1)) * 0.5;
    const direction = src > dst ? 1 : -1;
    const shore = lane % 2 ? 1 : -1;
    const av = lane > 1 ? MADISON : FIFTH;
    return [0, 1, 2].map((bird) => {
      const across = bird === 1 ? 1.67 : bird === 2 ? -0.931 : 0;
      const x = av + shore * (half(av) + quayWidth + 6.53 + across);
      const z = plot(src) + (13.42 - 3.1 * bird) * direction;
      const to = plot(dst) + (6.16 - 2.7 * bird) * direction;
      return { x, z, to, reach, direction, shore, bird };
    });
  });
  const pins = places.map((p) => pin(p.x, elevation(p.z), p.z));
  const nodes = places.map(() => fit());
  const ripples = places.map(() => new T.Object3D());
  const wakes = places.map(() => new T.Object3D());
  const focus = w.site.focus;
  w.site.move.push(() => {
    const reach = (w.site.small ? 71 : 103) ** 2;
    for (let i = 0; i < places.length; i++) {
      const g = places[i],
        f = nodes[i],
        body = f.body;
      const { z, x, to, shore, bird, direction } = g;
      if (Math.abs(x - focus.x) > 130 || Math.abs(focus.z - z) > 426) {
        body.visible = false;
        continue;
      }
      const motion = dawn(w.seconds, bird, g.reach, w.reduced);
      const nz = lerp(z, to, motion.trip),
        nx = x - shore * motion.sweep;
      if ((nx - focus.x) ** 2 + (nz - focus.z) ** 2 > reach) {
        body.visible = false;
        continue;
      }
      body.visible = true;
      const nzY = elevation(nz) - elevation(z) - 0.07;
      body.position.set(nx - x, nzY + motion.height * motion.scale, nz - z);
      body.scale.setScalar(motion.scale);
      pose(f, motion, shore);
      if (direction < 0) {
        body.rotation.y += PI;
        body.updateMatrixWorld(true);
      }
      const r = ripples[i],
        d = wakes[i];
      const early = motion.trip < 0.5;
      const ringZ = early ? z + 0.971 * direction : to - 0.542 * direction;
      const y = elevation(ringZ) - elevation(z) - 0.066;
      r.position.set(0, y, ringZ - z);
      r.scale.setScalar(motion.splash * 1.46);
      d.position.set(0, y + 0.002, ringZ - z - 0.331 * direction);
      d.scale.setScalar(motion.wake * 0.546);
    }
  });
  // No extra positions are allocated as a bus crosses the city. A sleeping
  // flock is out of view and culled before we do the per-joint decomposition.
  const model = (label: string, draw: Paint, part: (f: Frame, i: number) => T.Object3D, surface = false) => {
    w.piece(label, pins, draw, {
      margin: 310,
      far: 106,
      cast: false,
      receive: false,
      reflect: !surface,
      motion(_, o, _ph, i) {
        const f = nodes[i];
        if (!f.body.visible) {
          o.scale.setScalar(0);
          return;
        }
        const bone = part(f, i);
        if (surface) {
          o.position.copy(bone.position);
          o.scale.copy(bone.scale);
        } else bone.matrixWorld.decompose(o.position, o.quaternion, o.scale);
      },
    });
  };
  model('White flight', plumage, (f) => f.body);
  model('Curve of the breast', lower, (f) => f.a);
  model('Linen collar', upper, (f) => f.b);
  model('Sun on the bill', face, (f) => f.head);
  for (let i = 0; i < 2; i++) {
    const s = sides[i],
      side = i ? 'Right' : 'Left';
    model(
      side + ' mantle',
      (b) => mantle(b, s),
      (f) => f.arms[i],
    );
    model(
      side + ' primaries',
      (b) => primaries(b, s),
      (f) => f.ends[i],
    );
    model(side + ' tarsus', legs, (f) => f.feet[i]);
  }
  model(
    'Push from the reeds',
    (_, l) => {
      ring(l, white, 0, 0.001, 0, 0.459, 0.492, 0.005, 0.8, 32);
      ring(l, cream, 0, 0, 0, 0.767, 0.815, 0.004, 0.53, 37);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996,
          r = 0.094 + 0.24 * (i % 4) * 0.25;
        l.ball(
          i % 3 ? 0.012 : 0.009,
          white,
          [r * cos(a), 0.04 + 0.195 * sin(a * 3) ** 2, r * sin(a)],
          [0.73, 1.84, 0.73],
          6,
          1.53,
        );
      }
    },
    (_, i) => ripples[i],
    true,
  );
  model(
    'A ring on the pool',
    (_, l) => ring(l, cream, 0, 0, 0, 0.998, 1, 0.009, 0.61, 36),
    (_, i) => wakes[i],
    true,
  );
}
