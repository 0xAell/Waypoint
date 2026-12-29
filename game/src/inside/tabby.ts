import * as T from 'three';
import { clamp01, lerp, smooth } from '../core/math';
import { Sculpt, sides, joint, tau, type Point, type Side } from '../passengers/sculpt';

const { sin, cos, PI, abs, sqrt, pow } = Math;
const ginger = '#df8038',
  toast = '#974121',
  butter = '#fcab52',
  cream = '#ffedcd',
  brown = '#572422',
  nose = '#cc5f56';
const dark = '#180f19',
  fur = '#e69246';

function ear(b: Sculpt, skull: T.Bone, s: Side) {
  const pivot = joint(skull, s * 0.054, 0.046, -0.002);
  b.on(pivot, () => {
    b.loft(
      ginger,
      [
        [-0.016, 0.038, 0.031, 0, 0, 0.81],
        [0.009, 0.039, 0.027, 0, 0.003 * s],
        [0.026, 0.032, 0.021, -0.001, 0.006 * s],
        [0.044, 0.021, 0.014, 0, 0.011 * s],
        [0.058, 0.01, 0.009, 0.003, 0.014 * s],
        [0.063, 0.005, 0.005, 0.004, 0.014 * s],
        [0.065, 0.0006, 0.0006, 0.004, 0.014 * s],
      ],
      20,
      (p, _a, j) => {
        if (j > 3) p[4] = toast;
      },
    );
    // A rolled outer edge surrounding the recessed, warm inner ear.
    b.grid(
      '#bb5950',
      16,
      13,
      (u, v) => {
        const a = 2 * u - 1,
          x = 0.011 * s * v + 0.026 * a * (1 - v * 0.94);
        const q = 0.0285 - 0.0205 * v + 0.0035 * abs(a);
        return [
          x,
          0.006 + 0.046 * v + 0.004 * a * a,
          q,
          0.55 + 0.45 * v + 0.27 * abs(a),
          abs(a) > 0.85 ? '#f6ac76' : '#c8705a',
        ];
      },
      false,
      true,
    );
    for (let j = -1; j < 2; j++) {
      const n = 0.006 * j;
      b.stroke(
        j === 1 ? '#ee9850' : '#ffc58b',
        [
          [-s * 0.007 + n, -0.001, 0.022, 0.004],
          [-0.009 * s + n, 0.009, 0.0285, 0.0043],
          [-s * 0.014 + n, 0.018 + n * 0.55, 0.0289, 0.0002],
        ],
        4,
        5,
      );
    }
  });
  return pivot;
}
function eye(b: Sculpt, skull: T.Bone, s: Side) {
  const socket = joint(skull, s * 0.0365, 0.002, 0.0655);
  socket.rotation.y = 0.32 * s;
  socket.scale.set(0.917, 0.882, 0.91);
  const lens = joint(socket),
    iris = joint(lens),
    lid = joint(socket);
  b.on(lid, () => {
    b.stroke(
      brown,
      [
        [-s * 0.022, 0.0001, 0.009, 0.0007],
        [-s * 0.011, -0.003, 0.011, 0.0017],
        [s * 0.002, -0.004, 0.0112, 0.0021],
        [s * 0.017, -0.001, 0.01, 0.002],
        [s * 0.026, 0.005, 0.002, 0.0003],
      ],
      12,
      6,
    );
  });
  b.on(socket, () => {
    b.stroke(
      '#f7bd7b',
      [
        [-s * 0.019, 0.024, 0.002, 0.001],
        [-s * 0.007, 0.03, 0.004, 0.0042],
        [0.008 * s, 0.031, 0.002, 0.0038],
        [0.021 * s, 0.027, -0.002, 0.0004],
      ],
      8,
      7,
    );
  });
  b.on(lens, () => {
    b.bead('#4b2119', [0, 0.001, 0.002], [0.024, 0.023, 0.01], 24, s * 0.12);
    b.surface(
      0.062,
      0.17,
      () => {
        b.bead('#345643', [0, 0, 0.0045], [0.021, 0.0205, 0.0094], 24);
        b.grid(
          '#a5bd64',
          28,
          8,
          (u, v) => {
            const a = u * tau,
              r = 0.019 * v,
              lx = sin(a),
              ly = cos(a);
            const dim = (1.11 - 0.39 * ly * v + sin(61 * u) * sin(7 * v) * 0.11) * (0.6 + 0.4 * v);
            return [
              lx * r,
              ly * r - 0.0006,
              0.006 + 0.0109 * sqrt(1 - 0.804 * v * v),
              dim,
              v < 0.76 ? '#98b14f' : '#83c889',
            ];
          },
          true,
          true,
        );
      },
      0.075,
    );
    b.stroke(
      dark,
      [
        [-0.021 * s, 0.004, 0.006, 0.0004],
        [-0.013 * s, 0.017, 0.009, 0.0021],
        [0.003 * s, 0.021, 0.009, 0.0025],
        [0.016 * s, 0.017, 0.008, 0.0024],
        [0.026 * s, 0.008, 0.002, 0.0006],
      ],
      12,
      6,
    );
    b.stroke(
      '#fad6a3',
      [
        [-0.019 * s, -0.009, 0.006, 0.001],
        [-0.012 * s, -0.019, 0.006, 0.0026],
        [s * 0.004, -0.021, 0.006, 0.0027],
        [0.016 * s, -0.015, 0.006, 0.0004],
      ],
      10,
      6,
    );
  });
  b.on(iris, () => {
    b.surface(0.29, 0, () => b.bead('#110f17', [0, 0.001, 0.01485], [0.0102, 0.0159, 0.0036], 22));
    b.light(1.26, () => {
      b.bead('#fff5db', [-0.004, 0.008, 0.0184], [0.0035, 0.0039, 0.0017], 10);
      b.bead('#d6f4fa', [0.003, -0.007, 0.0181], 0.00151, 7);
    });
  });
  return { lens, iris, lid, s };
}

function face(b: Sculpt, parent: T.Object3D) {
  const head = joint(parent);
  b.on(head, () => {
    // Short muzzle, unusually wide cheek pads. The stripes are dyed
    // directly into the surface, down to the taper behind each ear.
    b.surface(0.02, 1.37, () => {
      b.grid(
        fur,
        58,
        37,
        (u, v) => {
          const a = tau * u,
            m = (v - 0.5) * PI,
            k = cos(m),
            y = 0.08 * sin(m);
          const cheek = 0.011 * Math.exp(-(((y + 0.018) * 35) ** 2));
          const x = (0.0905 + cheek) * sin(a) * k,
            z = (0.078 + 0.005 * sin(m)) * -cos(a) * k;
          const tint = 0.955 + 0.122 * sin(m) - 0.117 * abs(sin(a)) + 0.021 * sin(130 * u + 41 * v);
          const h = abs(x) - 0.006 * Math.sin(37 * y);
          const chin = (y < -0.034 + 0.012 * cos(80 * x) && z > 0.01) || y < -0.065;
          const bars =
            (h < 0.0047 && y > 0.043) ||
            (abs(abs(x) - 0.024 - 0.214 * (y - 0.035)) < 0.006 && y > 0.037) ||
            (abs(abs(x) - 0.05) < 0.0055 && y > 0.045);
          const cheeks =
            (abs(y - 0.025 + 0.34 * z) < 0.006 ||
              abs(y - 0.002 + 0.33 * z) < 0.005 ||
              abs(y + 0.023 + 0.23 * z) < 0.004) &&
            abs(x) > 0.068 &&
            z < 0.046;
          const c = chin ? cream : bars || cheeks ? toast : y > 0.012 && z > 0.044 ? butter : ginger;
          return [x, y, z, tint, c];
        },
        true,
      );
      b.bead(cream, [0, -0.049, 0.063], [0.032, 0.021, 0.022], 18);
      for (const s of sides) {
        b.bead(cream, [0.02 * s, -0.031, 0.077], [0.029, 0.022, 0.021], 21, 0.102 * s);
        b.stroke(
          '#6c3430',
          [
            [0, -0.033, 0.096, 0.0012],
            [0.005 * s, -0.042, 0.096, 0.0017],
            [0.014 * s, -0.045, 0.094, 0.00155],
            [0.024 * s, -0.044, 0.093, 0.00033],
          ],
          9,
          6,
        );

        for (let j = -1; j <= 1; j++) {
          const k = j * 0.006;
          b.bead('#bb7552', [s * (0.023 + 0.003 * j), -0.03 + k, 0.098 - abs(k) * 0.16], 0.0014, 6);
          b.stroke(
            '#fff0c8',
            [
              [s * 0.031, -0.031 + k, 0.094, 0.0012],
              [s * 0.056, -0.033 + j * 0.012, 0.099, 0.001],
              [s * 0.099, -0.037 + j * 0.017, 0.101 + j * 0.004, 0.0007],
              [s * (0.135 + 0.01 * j), -0.045 + j * 0.025, 0.096, 0.00009],
            ],
            9,
            4,
          );
        }
        for (let j = 0; j < 2; j++) {
          const x = 0.055 + j * 0.011;
          b.stroke(
            '#ffc076',
            [
              [s * x, 0.029, 0.053, 0.0014],
              [s * (x + 0.008), 0.046, 0.055, 0.00084],
              [s * (x + 0.015), 0.051, 0.056, 0.00009],
            ],
            6,
            4,
          );
          const y = -0.029 + j * 0.018;
          b.stroke(
            j ? ginger : '#fcb274',
            [
              [s * 0.078, y, 0.016, 0.009],
              [s * 0.089, y - 0.003, 0.026, 0.006],
              [s * 0.104, y - 0.01, 0.023, 0.0002],
            ],
            6,
            6,
          );
        }
      }
    });
    b.loft(
      '#ffbe73',
      [
        [-0.022, 0.013, 0.009, 0.083],
        [-0.016, 0.017, 0.012, 0.081],
        [-0.009, 0.015, 0.012, 0.078],
        [0.003, 0.012, 0.009, 0.073],
        [0.012, 0.01, 0.01, 0.069],
        [0.017, 0.008, 0.008, 0.065],
      ],
      17,
    );
    b.loft(
      nose,
      [
        [-0.032, 0.0002, 0.0003, 0.096],
        [-0.03, 0.006, 0.005, 0.095],
        [-0.023, 0.012, 0.007, 0.095],
        [-0.017, 0.014, 0.006, 0.093],
        [-0.015, 0.011, 0.004, 0.093],
        [-0.014, 0.0005, 0.0008, 0.093],
      ],
      16,
    );
    for (const s of sides) b.bead('#792833', [0.009 * s, -0.022, 0.0994], [0.0024, 0.0016, 0.0013], 7, s * 0.34);
    b.bead('#fea784', [-0.003, -0.018, 0.099], [0.005, 0.001, 0.0015], 7);
  });
  const tongue = joint(head, 0, -0.043, 0.091);
  b.on(tongue, () => {
    b.surface(0.18, 0.04, () => {
      b.stroke(
        '#ed807b',
        [
          [0, 0.002, -0.003, 0.005],
          [0, -0.006, 0.006, 0.007],
          [0, -0.018, 0.012, 0.0064],
          [0, -0.023, 0.014, 0.0003],
        ],
        8,
        8,
        0.53,
      );
    });
  });
  const ears = sides.map((s) => ear(b, head, s));
  const eyes = sides.map((s) => eye(b, head, s));
  return { head, ears, eyes, tongue };
}

function body(b: Sculpt, root: T.Group) {
  const back = joint(root);
  b.on(back, () => {
    b.surface(0.011, 1.31, () => {
      b.grid(
        ginger,
        26,
        54,
        (u, v) => {
          const a = tau * u,
            z = (v - 0.5) * 0.343,
            h = sin(PI * v) ** 0.401;
          const w = (0.073 + 0.019 * cos(v * PI * 2) - 0.009 * v) * h;
          const y = (0.099 + 0.009 * cos(v * PI * 2)) * cos(a) * h + 0.004 * cos(tau * v);
          const x = w * sin(a);
          const stripe = cos(z * 119 + 1.8 * sin(a - 0.44) * sin(a - 0.44) + sin(z * 18));
          const c =
            y < -0.045 || (z > 0.14 && y < 0.036)
              ? cream
              : (stripe > 0.52 && y > -0.022 + sin(z * 49) * 0.02) || y > 0.082
                ? toast
                : y < -0.021
                  ? butter
                  : ginger;
          return [x, y, z, 0.93 + 0.21 * cos(a) + 0.035 * sin(u * 67 + v * 42), c];
        },
        true,
      );
      // The white bib reaches behind the jaw. A tuft just above each
      // shoulder overlaps the leg roots even on the longest stride.
      b.bead(cream, [0, 0.017, 0.117], [0.071, 0.082, 0.067], 19);
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          b.stroke(
            i % 2 ? '#ffd49d' : cream,
            [
              [0.033 * s, 0.025 - i * 0.013, 0.137, 0.021],
              [0.044 * s, 0.011 - i * 0.012, 0.143, 0.016],
              [0.062 * s, -0.007 - i * 0.013, 0.155, 0.0001],
            ],
            6,
            6,
          );
        }
    });
  });
  return back;
}

const down = new T.Vector3(0, -1, 0);
function leg(b: Sculpt, root: T.Group, s: Side, fore: boolean) {
  const upper = joint(root),
    lower = joint(root),
    foot = joint(root);
  const r = fore ? 0.031 : 0.04;
  b.on(upper, () => {
    b.loft(
      ginger,
      [
        [-0.112, 0.0003, 0.0003],
        [-0.106, 0.015, 0.017],
        [-0.093, 0.023, 0.025],
        [-0.075, r * 0.89, r, 0],
        [-0.046, r * 1.04, r * 1.32, 0.003],
        [-0.02, r * 1.1, r * 1.27],
        [0, r, r * 1.231],
        [0.02, r * 0.81, r * 1.04],
        [0.032, r * 0.4, r * 0.56],
        [0.034, 0.0003, 0.0005],
      ],
      14,
      (p, a, j) => {
        if ((j === 3 || j === 6) && s * sin(a) > 0.07) p[4] = toast;
      },
    );
  });
  b.on(lower, () => {
    b.loft(
      fur,
      [
        [-0.108, 0.001, 0.001],
        [-0.1, 0.015, 0.018],
        [-0.079, 0.017, 0.019],
        [-0.066, 0.017, 0.018],
        [-0.055, 0.018, 0.019],
        [-0.042, 0.018, 0.019],
        [-0.035, 0.019, 0.02],
        [-0.01, 0.021, 0.022],
        [0, 0.02, 0.019],
        [0.012, 0.011, 0.011],
        [0.014, 0.001, 0.001],
      ],
      12,
      (p, _a, j) => {
        if (j < 4) p[4] = cream;
        else if (j === 5) p[4] = toast;
      },
    );
  });
  b.on(foot, () => {
    b.bead(cream, [0, 0.022, 0.003], [0.022, 0.021, 0.028], 12);
    for (let i = -1; i <= 1; i++) {
      const dx = i * 0.013;
      b.bead('#ffe7c5', [dx, 0.014, 0.023 - 0.002 * abs(i)], [0.0105, 0.014, 0.0173], 10);
      if (i !== 0) b.bead('#b46b5f', [dx, 0.005, 0.026], [0.006, 0.005, 0.008], 7);
    }
    b.bead('#b46152', [0, 0.005, 0.002], [0.014, 0.005, 0.013], 9);
  });
  const line = new T.Vector3(),
    knee = new T.Vector3(),
    wrist = new T.Vector3();
  function reach(part: T.Bone, to: T.Vector3) {
    line.subVectors(to, part.position);
    part.scale.y = line.length() * 10;
    part.quaternion.setFromUnitVectors(down, line.normalize());
  }
  // The elbow points backwards and the stifle forwards. Solve between
  // independent paws and shoulder sockets, including a tucked-up rest pose.
  function step(
    lift: number,
    swing: number,
    stand: number,
    air: number,
    originY: number,
    stretch: number,
    pitch: number,
  ) {
    const d = fore ? 1 : -1;
    const h = originY + pitch * (fore ? -0.126 : 0.1);
    upper.position.set(s * (fore ? 0.04 : 0.048), h, (fore ? 0.094 : -0.092) * stretch);
    const t = stand;
    const tucked = fore ? 0.111 - s * 0.007 : -0.056;
    const z = lerp(tucked, (fore ? 0.101 : -0.093) + swing, t) + air * (fore ? 0.051 : -0.034);
    const y = lift + air * (fore ? 0.048 : 0.058);
    foot.position.set(s * (fore ? lerp(0.046, 0.034, t) : 0.049), y, z);
    foot.rotation.x = air * (fore ? 0.454 : 0.81) + lift * 2.6;
    foot.rotation.y = (fore ? 0.038 : 0.183) * s;
    wrist.set(foot.position.x, y + 0.028, z - 0.006 + air * 0.014);
    line.subVectors(wrist, upper.position);
    const reach2 = line.lengthSq();
    const elbow = sqrt(Math.max(0.00024, 0.0092 - reach2 * 0.25)) / sqrt(reach2 + 0.0002);
    knee.copy(upper.position).lerp(wrist, 0.51);
    knee.z += line.y * d * elbow;
    knee.y -= line.z * d * elbow;
    knee.x += s * (1 - t) * (fore ? 0.006 : 0.017);
    knee.y = Math.max(y + (fore ? 0.025 : 0.033), knee.y);
    lower.position.copy(knee);
    reach(upper, knee);
    reach(lower, wrist);
    upper.scale.x = lerp(0.9, 1, t);
    upper.scale.z = lerp(0.77, 1, t);
  }
  return { foot, step, fore, s };
}

/** Each adjacent pair of tail bones shares an entire ring. In repose
 * the tip folds round the front of the case. At speed it counterbalances
 * the turn with a wave that travels from the spine towards the tip. */
function tail(b: Sculpt, root: T.Group) {
  const count = 12,
    knots = Array.from({ length: count + 1 }, () => joint(root));
  const p = knots.map(() => new T.Vector3()),
    up = new T.Vector3(0, 1, 0);
  const axis = new T.Vector3(),
    offset = new T.Vector3();
  const length = 0.029;
  for (let j = 0; j < count; j++) {
    b.on(knots[j], () =>
      b.flex(knots[j + 1], j * length, (j + 1) * length, () => {
        b.grid(
          j >= 10 ? cream : j % 2 ? ginger : toast,
          12,
          2,
          (u, v) => {
            const a = tau * u,
              k = j + v,
              l = k / count;
            const w = (0.025 - 0.0065 * l) * sqrt(Math.max(0.0001, 1 - l ** 22));
            return [sin(a) * w, k * length, -cos(a) * w, 0.91 + 0.117 * cos(a)];
          },
          true,
        );
      }),
    );
  }
  const floats = (v: Point) => new T.Vector3(...v);
  const arc = (points: Point[]) => new T.CatmullRomCurve3(points.map(floats));
  const folded = arc([
    [0, 0.089, -0.092],
    [-0.074, 0.087, -0.155],
    [-0.123, 0.045, -0.143],
    [-0.157, 0.024, -0.09],
    [-0.168, 0.024, -0.014],
    [-0.161, 0.024, 0.069],
  ]);
  const reach = arc([
    [0, 0.149, -0.127],
    [-0.018, 0.165, -0.211],
    [-0.044, 0.207, -0.274],
    [-0.083, 0.279, -0.316],
    [-0.102, 0.327, -0.356],
    [-0.104, 0.339, -0.409],
  ]);
  const rest = p.map((_, j) => folded.getPointAt(j / count));
  const alert = p.map((_, j) => reach.getPointAt(j / count));
  return (t: number, stand: number, air: number, rootY: number, pet: number) => {
    const wave = sin(t * 6.3) * (0.5 + cos(0.763 * t) * 0.5);
    for (let j = 0; j <= count; j++) {
      const u = j / count,
        v = u * u,
        pt = p[j];
      pt.copy(rest[j]).lerp(alert[j], stand);
      pt.x += stand * v * 0.07 * sin(t * 5.33 - 5 * u);
      const tip = smooth(0.44, 0.99, u) * pet;
      pt.y += 0.061 * tip;
      pt.x -= 0.013 * tip;
      pt.z -= 0.027 * tip;
      pt.z += stand * 0.051 * v * sin(t * 3.68 - 4 * u) + 0.138 * air * v;
      pt.y +=
        (rootY - lerp(0.081, 0.153, stand)) * (1 - u) -
        air * u * 0.16 +
        v * (stand * 0.054 * sin(t * 4.14 - u * 6) + (1 - stand) * 0.004 * wave);
    }
    for (let j = 0; j <= count; j++) {
      axis.subVectors(p[Math.min(count, j + 1)], p[Math.max(0, j - 1)]).normalize();
      const bone = knots[j];
      bone.quaternion.setFromUnitVectors(up, axis);
      bone.position.copy(p[j]).sub(offset.copy(axis).multiplyScalar(j * length));
    }
  };
}

export interface Pose {
  stand: number;
  air: number;
  reach: number;
  distance: number;
  pace: number;
  pitch: number;
  spring: number;
  attend: number;
  book: number;
  tea: number;
  sip: number;
  tongueOut: number;
  stroke?: number;
  cheek?: number;
  reduced: boolean;
}
/** Root faces +Z. Origin is the plane of the supporting surface. */
export function marmalade() {
  const root = new T.Group();
  root.name = 'Marmalade';
  const b = new Sculpt(),
    back = body(b, root),
    poseTail = tail(b, root);
  const { head, ears, eyes, tongue } = face(b, root);
  const paws = sides.flatMap((s) => [leg(b, root, s, true), leg(b, root, s, false)]);
  const mesh = b.bind(root, { centre: new T.Vector3(0, 0.172, 0), radius: 0.582 });
  mesh.name = 'Marmalade • winter coat';
  function animate(
    t: number,
    {
      stand,
      air,
      reach,
      distance,
      pace,
      pitch,
      spring,
      attend,
      book,
      tea,
      sip,
      tongueOut,
      stroke = 3,
      cheek = 1,
      reduced,
    }: Pose,
  ) {
    if (reduced) t = 0;
    // Fore and hind steps are separated by a quarter of a gait cycle.
    // During stance the foot's longitudinal velocity cancels root travel.
    const stride = 0.442,
      clock = distance / stride,
      beat = tau * clock;
    const rest = 1 - stand,
      wave = sin(t * 2.059),
      breath = reduced ? 0 : wave * 0.0036;
    // A stroke begins with a long blink, then a slow push into the
    // hand and two kneads. Keep paws off the saucer during a drink.
    const warm = (1 - sip) * rest * smooth(0, 0.289, stroke) * smooth(2.36, 1.347, stroke);
    const pet = (reduced ? 0.42 : 1) * warm;
    const want = Math.sin(stroke * 7.67);
    const knead = reduced ? 0 : warm;
    const yaw = rest * 0.684 * sin(t * 0.86) * tea;
    const h =
      0.081 + pet * (0.0052 + 0.0027 * want) + stand * 0.075 + 0.005 * cos(beat * 2) * pace + breath * rest + spring;
    const stretch = 0.779 + 0.221 * stand + 0.127 * reach;
    back.position.set(0.0034 * sin(beat) * pace, h + 0.0045 * rest, 0);
    back.scale.set(1 + 0.14 * rest, 0.875 + 0.06 * stand + breath * 1.7, stretch);
    back.rotation.set(pitch, 0, pace * sin(beat) * 0.045 + rest * 0.032);
    for (const paw of paws) {
      const phase = clock + Number(paw.s === 1) * 0.5 + (paw.fore ? 0.236 : 0);
      const u = phase - Math.floor(phase);
      const k = clamp01((u - 0.5) * 2);
      const lift = 0.047 * pace * sin(PI * k) ** 2 + (paw.fore ? 0.012 * knead * Math.max(0, want * paw.s) ** 2 : 0);
      const swing = (0.25 - u + k - sin(tau * k) / tau) * stride * pace;
      paw.step(lift, swing, stand, air, h, stretch, pitch);
    }
    const attention = clamp01(attend + stand);
    const drowse = 1 - attention;
    const noseTurn = book * 0.237 + tea * (0.23 + 0.31 * clamp01(2 * sin(t * 0.7) - 0.66));
    const look = stand * 0.106 * sin(beat) + rest * (0.09 * sin(1.626 * t) + noseTurn);
    head.position.set(
      0,
      h + 0.043 + 0.026 * attention - 0.021 * drowse - 0.005 * rest - 0.119 * pitch + 0.0032 * cos(beat * 2) * pace,
      0.142 * stretch + 0.014,
    );
    head.rotation.set(
      0.107 - 0.19 * attention + 0.29 * book + tea * (0.066 + 0.081 * sin(t * 0.71)) + 0.41 * pitch + 0.041 * wave,
      -0.539 * rest + look + yaw * 0.18,
      rest * (-0.113 * drowse + 0.114 * attention * cos(2.032 * t)) - 0.027 * sin(beat),
      'YXZ',
    );
    // Raise the near cheek clear of the lip. The chin stays dry and
    // the pink tip can just touch the water at the bottom of a lap.
    head.position.y += tea * rest * (0.011 + 0.021 * drowse);
    head.position.x += 0.012 * cheek * pet;
    head.position.y += pet * (0.012 + 0.004 * want);
    head.rotation.x -= 0.159 * pet;
    head.rotation.y += cheek * 0.105 * pet;
    head.rotation.z += cheek * pet * (0.198 + 0.055 * want);
    if (sip > 0) {
      head.position.y = lerp(head.position.y, 0.118 - 0.005 * tongueOut, sip);
      head.position.z += 0.021 * sip;
      head.rotation.x = lerp(head.rotation.x, 0.259 + 0.053 * tongueOut, sip);
      head.rotation.y = lerp(head.rotation.y, -0.051, sip);
      head.rotation.z *= 1 - sip;
    }
    tongue.scale.setScalar(Math.max(0.004, tongueOut));
    const blink = 1 - smooth(0.957, 0.9999, cos(t * 1.837 + 0.52));
    const aperture = 0.01 + 0.99 * attention * (reduced ? 1 : blink) * (1 - sip) * (1 - warm);
    const glance = Math.tanh(4 * sin(t * 1.67)) * attention;
    for (let i = 0; i < 2; i++) {
      const eye = eyes[i];
      eye.lens.scale.y = aperture;
      eye.lens.scale.z = 0.11 + 0.89 * aperture;
      eye.lens.visible = aperture > 0.29;
      eye.lid.visible = aperture <= 0.29;
      eye.iris.position.set(
        -eye.s * 0.00482 + 0.0019 * glance + book * 0.002,
        -0.0031 * book + 0.001 * sin(0.912 * t),
        0,
      );
      eye.iris.scale.x = 0.96 + 0.071 * (1 - pace);
      const twitch = reduced ? 0 : pow(Math.max(0, cos(t * 1.74 + i * 2.98)), 18);
      ears[i].rotation.set(
        -0.102 - 0.162 * air - 0.157 * twitch - (eye.s === cheek ? 0.26 : 0.121) * pet,
        eye.s * (0.307 - 0.218 * twitch),
        -eye.s * (0.103 + 0.229 * drowse + 0.166 * twitch),
      );
    }
    poseTail(t, stand, air, h, knead * (0.81 + 0.17 * want));
  }
  return { root, animate, head, paws, tongue, mesh };
}
