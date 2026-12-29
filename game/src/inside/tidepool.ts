import * as T from 'three';
import { Rng, clamp, smooth } from '../core/math';
import { Sculpt, joint, tau, sides, type Knot, type Side } from '../passengers/sculpt';
import { Pattern } from './soundings';

const { sin, cos } = Math;
const brown = '#3a272b',
  ink = '#112033',
  night = '#08182a',
  linen = '#fff4d8';

function face(b: Sculpt, support: T.Bone, hull: Pattern, d: Side) {
  const p = hull.palette;
  const n = (full: number) => hull.distant ? Math.ceil(full * 0.51) : full;
  const x = 1.794 + hull.id * 0.043,
    latitude = 1.64 - hull.id * 0.047;
  const [u, y, z] = hull.point(x, latitude, d, 0.003);
  const gaze = joint(support, u, y, z);
  const tilt = -0.101 + 0.043 * hull.id;
  gaze.rotation.y = 0.16 * d;
  gaze.rotation.x = tilt * d;
  const scale = [1, 1.021, 1.18][hull.id];
  gaze.scale.setScalar(scale);
  // A ridge of coloured skin catches the sky above the eye. The soft line
  // below picks up the reflected light from the water.
  const dash = (x: number, a: number, r: number, over = 0.012): Knot => [...hull.point(x, a, d, over), r];
  b.stroke(
    p.star,
    [
      dash(x - 0.59, latitude - 0.103, 0.0002),
      dash(x - 0.27, latitude - 0.214, 0.027),
      dash(x - 0.122, latitude - 0.25, 0.041),
      dash(x + 0.14, latitude - 0.267, 0.027),
      dash(x + 0.393, latitude - 0.211, 0.0003),
    ],
    n(19),
    n(7),
    0.68,
  );
  b.stroke(
    p.pale,
    [
      dash(x - 0.342, latitude + 0.148, 0.0005),
      dash(x - 0.19, latitude + 0.178, 0.016),
      dash(x - 0.018, latitude + 0.177, 0.009),
      dash(x + 0.068, latitude + 0.162, 0.0002),
    ],
    n(13),
    n(6),
  );
  const eye = joint(gaze, 0, 0.003, 0);
  const iris = joint(eye);
  b.on(eye, () => {
    b.bead(ink, [0, 0, -0.024 * d], [0.256, 0.201, 0.065], n(24));
    b.bead(night, [0, 0.008, 0.006 * d], [0.209, 0.183, 0.073], n(22));
    b.on(iris, () => b.surface(0.312, 0.036, () => {
      b.bead(p.eye, [0.011, 0.001, 0.037 * d], [0.169, 0.148, 0.066], n(22));
      b.bead(brown, [0.019, 0.014, 0.058 * d], [0.149, 0.132, 0.054], n(22));
      b.bead(night, [0.038, 0.026, 0.076 * d], [0.124, 0.121, 0.048], n(24));
    }));
    b.light(0.851, () => {
      b.bead('#fffae8', [0.091, 0.089, 0.113 * d], [0.038, 0.038, 0.019], n(13));
      b.bead('#b7eee9', [0.135, 0.034, 0.109 * d], 0.014, n(9));
      b.bead(p.pale, [-0.082, -0.055, 0.103 * d], 0.014, n(9));
    });
    b.stroke(
      ink,
      [
        [-0.32, -0.005, -0.008 * d, 0.0003],
        [-0.203, 0.091, 0.016 * d, 0.021],
        [-0.034, 0.173, 0.031 * d, 0.032],
        [0.132, 0.146, 0.033 * d, 0.026],
        [0.22, 0.042, -0.001 * d, 0.004],
      ],
      n(14),
      n(8),
    );
    b.stroke(
      '#ffe49f',
      [
        [-0.089, -0.094, 0.081 * d, 0.002],
        [-0.03, -0.12, 0.069 * d, 0.012],
        [0.051, -0.116, 0.068 * d, 0.006],
        [0.112, -0.089, 0.068 * d, 0.0001],
      ],
      n(11),
      n(7),
    );
  });
  return { eye, iris };
}

// Draw all three lines around the chin in one stroke apiece. Two
// separate half-smiles leave a little opening at the bow of the nose.
function smile(b: Sculpt, body: Pattern) {
  const mouth: Knot[] = [], lip: Knot[] = [], chin: Knot[] = [];
  for (let j = -24; j <= 24; j++) {
    if (!j) {
      mouth.push([3.408, -0.031, 0, 0.028]);
      lip.push([3.389, -0.003, 0, 0.034]);
      chin.push([3.393, -0.065, 0, 0.025]);
      continue;
    }
    const k = 1 - (Math.abs(j) / 24) ** 1.28, d = j < 0 ? -1 : 1;
    const x = 2.121 + k * 1.273;
    const a = 1.792 + 0.113 * sin(k * 3.28) - 0.127 * k * k - 0.046 * cos(k * 8.74) * Math.max(0, 1 - k * 3);
    const w = smooth(0.002, 0.085, k) * smooth(1.092, 0.967, k);
    mouth.push([...body.point(x, a, d, 0.011), 0.007 + 0.024 * w]);
    lip.push([...body.point(x, a - 0.041, d, 0.005), 0.038 * w]);
    chin.push([...body.point(x, a + 0.073, d, 0.009), 0.026 * w]);
  }
  b.stroke(body.palette.star, lip, body.distant ? 34 : 68, body.distant ? 5 : 7, 0.72);
  b.stroke('#271e32', mouth, body.distant ? 38 : 76, body.distant ? 5 : 8);
  b.stroke(body.palette.pale, chin, body.distant ? 34 : 68, body.distant ? 5 : 7, 0.69);
  for (const d of sides) b.bead('#302238', body.point(2.178, 1.764, d, 0.017), [0.048, 0.031, 0.018], 9);
}

/** Lay watercolour markings tangent to the living surface, rather than
 * hovering dots in front of it. The large constellations double as IDs. */
function freckles(b: Sculpt, body: Pattern, d: Side) {
  const rng = new Rng(21 + body.id * 863);
  const p = body.palette;
  const mark = (x: number, a: number, r: number, tint: string, aspect: number) => {
    if (body.distant && r < 0.018) return;
    // Sample each pigment patch on the curve itself. A raised bead
    // catches an extra highlight along the silhouette of a swimming back.
    const centre = body.point(x, a, d, 0.0031);
    const lo = body.point(x, a - 0.01, d), hi = body.point(x, a + 0.01, d);
    const arc = r * 0.02 / Math.max(0.002, Math.hypot(hi[1] - lo[1], hi[2] - lo[2]));
    b.grid(tint, body.distant ? 6 : r > 0.034 ? 11 : 7, 1, (u, v) => {
      if (v) return [...centre, 1.031];
      const ring = u * tau;
      const x1 = x + r * aspect * cos(ring);
      return [...body.point(x1, a + arc * sin(ring), d, 0.0017), 0.858];
    }, true, d < 0);
  };
  for (let j = 0; j < 84; j++) {
    const x = rng.range(-2.945, 2.824),
      hi = smooth(-2.9, -1.4, x) * smooth(2.8, 2.1, x);
    const a = rng.range(0.151, 1.37);
    const r = (0.005 + 0.031 * rng.next() ** 2) * (0.56 + 0.58 * hi);
    mark(x, a, r, j % 4 === 1 ? p.pale : p.star, rng.range(1.19, 2.15));
  }
  b.light(0.51, () => {
    for (let j = 0; j < 13; j++) {
      const x = -2.57 + j * 0.335;
      const a = 0.89 + 0.197 * sin(j * 0.848 + body.id) + 0.178 * cos(j * 2.17);
      const r = (j % 3 ? 0.026 : 0.054) * (0.666 + 0.36 * smooth(-2.7, -1.53, x));
      mark(x, a, r, p.star, 1.091);
      if (j % 3 === 0) {
        mark(x + 0.081, a - 0.088, 0.014, p.pale, 1.053);
        mark(x - 0.043, a + 0.127, 0.009, p.star, 1.553);
      }
    }
  });
  // Small warm specks are only visible on the near cheek.
  for (let j = 0; j < 23; j++)
    mark(
      rng.range(2.147, 2.896),
      rng.range(1.262, 1.684),
      rng.range(0.005, 0.023),
      j % 3 ? linen : '#d39c58',
      rng.range(0.871, 1.454),
    );
}
function blowhole(b: Sculpt, support: T.Bone, body: Pattern) {
  const x = 1.086;
  const vents = sides.map((d) => {
    const nostril = joint(support, x, body.crest(x) - 0.002, 0.065 * d);
    nostril.rotation.x = 0.044 * d;
    nostril.rotation.y = 0.161 * d;
    b.on(nostril, () => {
      if (body.distant) {
        b.bead(night, [0, 0.005, 0], [0.136, 0.018, 0.054], 9);
        return;
      }
      b.bead('#103445', [0, -0.006, 0], [0.137, 0.024, 0.054], 20);
      b.grid(
        '#142e42',
        17,
        6,
        (u, v) => {
          const a = u * tau,
            t = v * tau;
          return [
            (0.132 + 0.018 * cos(t)) * cos(a),
            0.006 - 0.016 * sin(t),
            (0.043 + 0.014 * cos(t)) * sin(a),
            0.672 + 0.142 * cos(a),
          ];
        },
        true,
        true,
      );
      b.bead(night, [0, 0.013, 0], [0.107, 0.006, 0.038], 16);
    });
    return nostril;
  });
  return vents;
}

export function portrait(b: Sculpt, core: T.Bone, hull: Pattern) {
  smile(b, hull);
  const eyes = sides.map((d) => {
    freckles(b, hull, d);
    return face(b, core, hull, d);
  });
  const nostrils = blowhole(b, core, hull);
  return (time: number, pulse: number, delivery: number) => {
    const t = time + hull.id * 3.231, period = 6.032 + hull.id * 0.91;
    const blink = Math.max(
      smooth(0.147, 0.024, Math.abs(t % period - 2.72)),
      smooth(0.112, 0.027, Math.abs(t % (3 * period) - period - 3.154)),
    );
    // A small change of gaze carries Marigold's attention up to the
    // parcel. The catchlight stays on the eye while the iris moves.
    const scan = 0.011 * sin(t * 1.392) + 0.007 * sin(t * 2.867);
    for (const { eye, iris } of eyes) {
      eye.scale.y = 1 - 0.943 * clamp(blink, 0, 1);
      iris.position.x = scan * (1 - delivery) - delivery * 0.019;
      iris.position.y = 0.007 * cos(t * 1.716) + delivery * 0.015;
    }
    for (const n of nostrils) n.scale.set(1, 0.677 + 0.654 * pulse, 0.567 + 0.632 * pulse);
  };
}
