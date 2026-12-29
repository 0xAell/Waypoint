import * as T from 'three';
import { clamp, damp, lerp, smooth, wrapAngle } from '../core/math';
import { joint, Sculpt, sides, tau, type Side } from '../passengers/sculpt';

const { cos, sin, abs, PI } = Math;
const raw = '#e58224',
  cream = '#fff2c2',
  soot = '#331f25',
  ivory = '#fff4dd';
// At a distance identify the brood by their down. The eldest has a
// cinnamon saddle, the middle bird dark eye stripes, the youngest a curl.
const colours = ['#f9c559', '#f7cf79', '#ffde8b'];
const crowns = ['#b76431', '#70412e', '#ffe59e'];

function downTufts(b: Sculpt, i: number) {
  for (let k = 0; k < 4; k++) {
    const lift = i === 2 ? 0.048 - k * 0.007 : 0.009 * sin(k * 0.93);
    b.stroke(
      i === 2 && k % 2 === 0 ? cream : crowns[i],
      [
        [(k - 1.5) * 0.017, 0.114, -0.017, 0.02],
        [(k - 1.5) * 0.024, 0.14, 0.017, 0.02],
        [(k - 1.5) * 0.029 + i * 0.007, 0.156 + lift, 0.061, 0.011],
        [(k - 1.5) * 0.033 + i * 0.012, 0.132 + lift, 0.103, 0.0005],
      ],
      9,
      7,
      0.66,
    );
  }
  if (i > 1) return;
  for (const d of sides) {
    b.stroke(
      crowns[i],
      [
        [d * 0.092, 0.021, -0.089, 0.016],
        [d * 0.14, 0.027, -0.051, 0.015],
        [d * 0.151, 0.021, 0.007, 0.014],
        [d * 0.132, 0.015, 0.072, 0.007],
        [d * 0.101, 0.011, 0.098, 0.0003],
      ], 12, 7,
    );
  }
}

function bill(b: Sculpt, head: T.Bone) {
  b.surface(0.084, 0.242, () => {
    b.loft(
      '#f38b22',
      [
        [-0.05, 0.047, 0.058, -0.162, 0, 0.61],
        [-0.044, 0.065, 0.063, -0.165, 0, 0.81],
        [-0.038, 0.071, 0.067, -0.163],
        [-0.03, 0.069, 0.065, -0.162],
        [-0.022, 0.056, 0.05, -0.148],
        [-0.005, 0.04, 0.029, -0.133],
        [0.004, 0.022, 0.026, -0.129],
        [0.007, 0, 0, -0.126],
      ],
      21,
      (v, a, k) => {
        v[1] += 0.012 * sin(a) ** 2 - 0.004 * cos(a);
        if (k > 3) v[1] -= 0.017 * cos(a);
      },
    );
    b.bead('#ce5c1a', [0, -0.045, -0.226], [0.012, 0.005, 0.007], 10);
    for (const d of sides) {
      b.bead('#be5217', [0.021 * d, -0.017, -0.175], [0.009, 0.004, 0.012], 10);
      b.bead('#562628', [0.021 * d, -0.015, -0.178], [0.005, 0.003, 0.006], 9);
    }
  });
  const jaw = joint(head, 0, -0.044, -0.128);
  b.on(jaw, () => {
    b.loft(
      '#dc6221',
      [
        [-0.021, 0, 0, -0.029],
        [-0.015, 0.044, 0.056, -0.028],
        [-0.007, 0.059, 0.063, -0.03],
        [0.001, 0.064, 0.063, -0.034],
        [0.002, 0, 0, -0.032],
      ],
      20,
      (v, a, k) => {
        v[1] += k === 4 ? 0 : 0.009 * sin(a) ** 2 - 0.004 * cos(a);
      },
    );
    b.bead('#782727', [0, 0.001, -0.028], [0.061, 0.005, 0.067], 19);
    b.bead('#f48762', [0, 0.004, -0.04], [0.038, 0.007, 0.041], 13);
  });
  return jaw;
}

function down(b: Sculpt, i: number, head: T.Bone) {
  const base = colours[i];
  b.loft(
    base,
    [
      [-0.132, 0, 0, 0.005],
      [-0.128, 0.072, 0.084, -0.002, 0, 0.79],
      [-0.106, 0.116, 0.119, -0.011, 0, 0.9],
      [-0.076, 0.142, 0.14, -0.009],
      [-0.041, 0.157, 0.151, -0.003],
      [-0.006, 0.154, 0.149],
      [0.034, 0.151, 0.145, 0.006],
      [0.079, 0.132, 0.131, 0.011],
      [0.117, 0.098, 0.103, 0.023],
      [0.14, 0.065, 0.069, 0.028],
      [0.15, 0, 0, 0.025],
    ],
    32,
    (v, a, j) => {
      v[3] = (v[3] ?? 1) * (1 - 0.045 * cos(4 * a + j * 0.6));
      if (j >= 8 || (j === 7 && cos(a) < -0.23)) v[4] = crowns[i];
      if (j < 3 || (j === 3 && cos(a) > 0.22)) v[4] = '#ffe5a1';
    },
  );
  for (const d of sides) {
    b.bead(base, [0.113 * d, -0.052, -0.035], [0.043, 0.044, 0.081], 14);
    b.stroke(
      base,
      [
        [0.115 * d, -0.057, 0.042, 0.033],
        [0.158 * d, -0.064, 0.067, 0.016],
        [0.173 * d, -0.05, 0.085, 0.001],
      ],
      7,
      7,
    );
    b.stroke(
      base,
      [
        [0.11 * d, -0.073, 0.045, 0.028],
        [0.142 * d, -0.085, 0.06, 0.015],
        [0.16 * d, -0.078, 0.078, 0.0005],
      ],
      7,
      7,
    );
    for (let k = 0; k < 3; k++)
      b.bead(
        '#ef9b34',
        [(0.11 + 0.01 * k) * d, -0.041 + 0.006 * (k % 2), -0.119 + 0.011 * k],
        [0.005, 0.006, 0.005],
        7,
      );
  }
  const eyes = sides.map((d) => {
    const node = joint(head, 0.087 * d, 0.013, -0.097);
    b.on(node, () => {
      b.bead('#9d4e22', [0, 0, 0], [0.041, 0.046, 0.018], 16);
      b.bead(soot, [0, 0.002, -0.008], [0.036, 0.04, 0.021], 18);
      b.surface(0.25, 0.037, () => b.bead('#3e2322', [0, 0, -0.016], [0.032, 0.034, 0.019], 17));
      b.bead('#111821', [-0.003 * d, 0.006, -0.024], [0.027, 0.028, 0.013], 17);
      b.light(1.2, () => {
        b.bead(ivory, [-0.011, 0.016, -0.035], 0.0083, 9);
        b.bead(cream, [0.013, -0.005, -0.035], 0.0035, 7);
      });
      b.stroke(
        '#f39d48',
        [
          [0.002 * d, -0.026, -0.03, 0.001],
          [0.014 * d, -0.02, -0.03, 0.0025],
          [0.022 * d, -0.013, -0.028, 0.001],
        ],
        5,
        4,
      );
    });
    node.rotation.y = -0.56 * d;
    b.stroke(
      i === 2 ? raw : '#b77029',
      [
        [0.055 * d, 0.065, -0.115, 0.001],
        [0.076 * d, 0.068 + (i === 2 ? 0.008 : 0), -0.112, 0.005],
        [0.101 * d, 0.06, -0.091, 0.004],
        [0.112 * d, 0.053, -0.085, 0.001],
      ],
      8,
      6,
    );
    return node;
  });
  const jaw = bill(b, head);
  downTufts(b, i);
  return { eyes, jaw };
}

function paddle(b: Sculpt, d: Side) {
  b.surface(0.051, 0.26, () => {
    b.bead('#d96024', [0, 0.012, -0.006], [0.037, 0.011, 0.04], 13);
    // Web between the three digits, scalloped at the edge. Local Y=0 at sole.
    for (const s of sides)
      b.grid(
        '#ee7621',
        14,
        5,
        (u, v) => {
          const a = (u - 0.5) * 1.21;
          const l = (0.012 + 0.101 * v) * (0.88 + 0.099 * cos(4 * PI * u) + 0.043 * sin(PI * u));
          return [
            l * sin(a),
            0.011 + 0.011 * (1 - v) + s * 0.004,
            0.012 - l * cos(a),
            s === 1 ? 0.93 + 0.07 * v : 0.75,
          ];
        },
        false,
        s === 1,
      );
    for (let k = -1; k <= 1; k++) {
      const a = k * 0.61,
        x = sin(a),
        z = -cos(a);
      b.stroke(
        '#f88b2a',
        [
          [0.007 * x, 0.018, -0.008, 0.009],
          [0.066 * x, 0.012, 0.066 * z, 0.011],
          [0.105 * x, 0.009, 0.104 * z, 0.007],
          [0.111 * x, 0.008, 0.11 * z, 0.002],
        ],
        7,
        6,
        0.8,
      );
    }
    b.bead(raw, [d * 0.009, 0.014, 0.034], [0.011, 0.011, 0.018], 8);
  });
}

/** The wings open from the shoulder, with soft primaries enclosing the tail when folded. */
function paddleWing(b: Sculpt, d: Side, i: number) {
  b.place([0, -0.046, 0.063], [-0.71, 0, 0], () => {
    b.bead(colours[i], [0, 0, 0], [0.048, 0.117, 0.089], 17);
    b.bead(crowns[i], [d * 0.021, 0.033, 0.016], [0.031, 0.071, 0.062], 13);
    for (let j = 0; j < 4; j++) {
      const z = 0.064 - 0.033 * j;
      b.stroke(
        j % 2 ? '#ffe997' : '#ffdb73',
        [
          [d * 0.016, 0.036, z, 0.024],
          [d * 0.034, -0.033, z, 0.024],
          [d * 0.022, -0.119 + j * 0.015, z + 0.014, 0.015],
          [-d * 0.002, -0.151 + j * 0.019, z + 0.035, 0.0001],
        ],
        10,
        8,
        0.56,
      );
    }
    for (let j = 0; j < 3; j++)
      b.bead(cream, [d * 0.045, -0.013 - 0.016 * j, -0.027 + 0.023 * j], [0.008, 0.017, 0.011], 8);
  });
}

/** Legs and webbing use root space so a roll of the ribcage never tips a planted foot. */
export function nestling(i: number) {
  const m = new T.Group();
  const b = new Sculpt(),
    core = joint(m, 0, 0.213, 0),
    head = joint(core, 0, 0.188, -0.087);
  m.scale.setScalar([0.96, 1.027, 0.839][i]);
  b.on(core, () => {
    b.loft(
      colours[i],
      [
        [-0.129, 0, 0],
        [-0.121, 0.073, 0.133, -0.012, 0, 0.75],
        [-0.097, 0.121, 0.177, -0.009, 0, 0.88],
        [-0.049, 0.154, 0.207, 0.006],
        [-0.011, 0.159, 0.213, 0.017],
        [0.036, 0.153, 0.195, 0.014],
        [0.081, 0.139, 0.171, -0.009],
        [0.12, 0.112, 0.119, -0.026],
        [0.134, 0, 0, -0.043],
      ],
      28,
      (p, a, j) => {
        if (j > 3 && cos(a) < -0.56 + 0.113 * (j - 4)) p[4] = crowns[i];
        if (j < 4 || (j < 6 && cos(a) > 0.73)) p[4] = '#ffe5a0';
      },
    );
    for (let v = -2; v < 3; v++) {
      const lift = 0.027 * (2 - abs(v));
      b.stroke(
        v % 2 ? '#ffe08b' : '#fff1b7',
        [
          [v * 0.026, -0.052, 0.105, 0.038],
          [v * 0.033, 0.012, 0.185, 0.043],
          [v * 0.031, 0.055 + lift * 0.5, 0.236, 0.021],
          [v * 0.033, 0.087 + lift, 0.258, 0.0003],
        ],
        10,
        8,
      );
    }
  });
  let face!: ReturnType<typeof down>;
  b.on(head, () => {
    face = down(b, i, head);
  });
  const wings = sides.map((d) => {
    const wing = joint(core, 0.142 * d, 0.058, -0.036);
    b.on(wing, () => paddleWing(b, d, i));
    return wing;
  });
  const legs = sides.map((d) => {
    const foot = joint(m, 0.072 * d, 0, 0.025),
      shin = joint(m, 0.072 * d, 0.018, 0.025);
    b.on(foot, () => paddle(b, d));
    b.on(shin, () => {
      b.loft(
        '#ef7622',
        [
          [0, 0.017, 0.019],
          [0.015, 0.019, 0.021],
          [0.081, 0.014, 0.016],
          [0.135, 0.029, 0.028],
        ],
        11,
      );
      b.bead(raw, [0, 0.019, 0], 0.019, 11);
    });
    return { foot, shin };
  });
  const mesh = b.bind(m, { centre: new T.Vector3(0, 0.34, 0), radius: 0.623 });
  let phase = i * 0.416,
    flight = 0,
    turn = 0,
    energy = 0;
  const { eyes, jaw } = face;
  function pose(
    dt: number,
    time: number,
    metres: number,
    look: number,
    interest: number,
    reply: number,
    reduced: boolean,
  ) {
    const scale = m.scale.x;
    const t = time + i * 1.77;
    const speed = metres / (Math.max(0.0001, dt) * scale);
    energy = damp(energy, smooth(0.04, 1.25, speed), 19, dt);
    flight = damp(flight, smooth(2.13, 4.1, speed), 13, dt);
    const flap = flight * (reduced ? 0.53 : 1),
      swing = 0.154 + smooth(0.5, 2.5, speed) * 0.059;
    phase += Math.min(metres / scale, dt * 2.31) / swing;
    const side = sin(phase * PI) * energy;
    const beat = cos(t * (29 - i) - 1.7);
    const air = flight * (0.137 + 0.026 * (1 - beat) + 0.039 * i);
    const talk = reply * (reduced ? 0.54 : 1);
    const toe = energy * (1 - flight);
    const pulse = (1 - cos(phase * tau)) * 0.5;
    const hop = air + 0.011 * toe * pulse + 0.075 * talk;
    core.position.y = 0.213 + hop + 0.0039 * sin(t * 3.84);
    core.position.x = -0.017 * side * (1 - flight);
    core.rotation.set(
      -0.028 * toe - 0.17 * flight + 0.06 * talk + 0.027 * cos(t * 3.71),
      0.046 * side * (1 - flight),
      0.092 * side * (1 - flight) + 0.02 * sin(t * 2.68),
    );
    const blink = smooth(0.115, 0.042, abs(((t + 1.74) % (3.17 + i * 0.731)) - 1.37));
    const snap = smooth(0.131, 0.028, abs((t % 3.7) - 1.56));
    const replyBeat = 0.5 - 0.5 * cos(16 * t);
    eyes.forEach((e) => (e.scale.y = 1 - 0.949 * blink));
    turn += wrapAngle(clamp(look, -0.72, 0.72) - turn) * (1 - Math.exp(-11 * dt));
    head.rotation.set(
      0.019 +
        interest * 0.24 +
        0.05 * sin(t * 1.91) +
        0.054 * pulse * toe +
        0.185 * talk +
        0.15 * flight -
        0.16 * snap,
      turn + 0.086 * sin(t * 2.59),
      -0.068 * sin(t * 2.46) + 0.036 * side + 0.112 * sin(i * 15 + 0.86) * interest,
    );
    head.position.z = -0.091 - 0.017 * toe * pulse - 0.013 * talk;
    jaw.rotation.x = -0.054 - 0.697 * talk * (0.573 + 0.427 * replyBeat) - snap * (i === 2 ? 0.64 : 0.25);
    wings.forEach((wing, k) => {
      const d = sides[k],
        lift = clamp(0.92 * flap + 0.78 * talk, 0, 1);
      wing.rotation.order = 'ZXY';
      wing.rotation.x = 0.35 * lift;
      wing.rotation.z = d * (0.044 + 0.067 * abs(side) + lift * (1.411 + 0.692 * beat) + 0.039 * cos(6.7 * t));
      wing.rotation.y = d * (0.084 + 0.173 * lift);
    });
    legs.forEach(({ foot, shin }, k) => {
      const d = sides[k],
        u = (phase + k) % 2;
      const progress = u < 1 ? u : 1 - smooth(1, 2, u),
        lift = u < 1 ? 0 : sin((u - 1) * PI);
      const z = lerp((progress - 0.5) * swing * toe, 0.085, flight) + 0.028;
      foot.position.z = z;
      foot.position.y = air + toe * lift * 0.066 + talk * 0.076;
      foot.rotation.set(lerp(-0.43 * lift * cos((u - 1) * PI) * energy, -0.831, flight), -0.156 * d, 0);
      const length = 0.133 + hop - foot.position.y;
      shin.position.set(0.072 * d, foot.position.y + 0.018, z);
      shin.rotation.x = Math.atan2(0.028 - z, length);
      shin.scale.y = Math.hypot(length, 0.028 - z) / 0.133;
    });
    return air * scale;
  }
  return { m, mesh, legs, wings, core, head, pose };
}
export type Nestling = ReturnType<typeof nestling>;
