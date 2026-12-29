import * as T from 'three';
import { beam, curve, half, PI, type XYZ } from './art';
import { plate } from '../core/joinery';
import {
  Bench,
  arch,
  biscuit,
  burgundy,
  edge,
  gilt,
  medal,
  milled,
  oval,
  patina,
  petrol,
  river,
  soot,
  tau,
  vermilion,
} from './goldsmith';

const { sin, cos } = Math;

export function windingKey(p: Bench) {
  const b = p.brass;
  // Butterfly handle, double milled collar and a hollow square drive.
  for (const d of [-1, 1]) {
    const x = d * 2.115;
    p.ring(x, 3.19, 1.94, 1.229, 0, 0.46, gilt, 0.103);
    for (const side of [-1, 1]) {
      p.roll(x, 3.19, side * 0.322, 1.783, 0.052, edge);
      p.roll(x, 3.19, side * 0.331, 1.407, 0.049, patina);
      for (let i = 0; i < 22; i++) {
        const a = (i * tau) / 22;
        b.ball(0.091, i % 4 === 0 ? river : edge, [x + sin(a) * 1.601, 3.19 + cos(a) * 1.601, side * 0.308], 1, 8);
      }
    }
    curve(
      b,
      [
        [0, 1.12, 0],
        [x * 0.535, 1.399, 0],
        [x, 1.47, 0],
        [x * 1.52, 1.476, 0],
      ],
      0.193,
      gilt,
    );
    curve(
      b,
      [
        [0, 5.001, 0],
        [x * 0.59, 4.936, 0],
        [x * 0.821, 4.759, 0],
      ],
      0.181,
      gilt,
    );
  }
  b.lathe(
    [
      [0.01, -3.94],
      [0.641, -3.94],
      [0.731, -3.818],
      [0.755, -2.73],
      [0.65, -2.648],
      [0.526, -2.412],
      [0.525, 0.157],
      [0.761, 0.566],
      [0.757, 1.026],
      [0.418, 1.781],
      [0.317, 2.21],
      [0.01, 2.31],
    ],
    gilt,
    undefined,
    undefined,
    42,
  );
  for (const [y, r, t] of [
    [-3.79, 0.71, 0.068],
    [-2.782, 0.72, 0.069],
    [-2.44, 0.549, 0.093],
    [-1.889, 0.536, 0.082],
    [0.024, 0.548, 0.104],
    [0.482, 0.729, 0.132],
    [1.088, 0.682, 0.108],
    [1.38, 0.61, 0.075],
  ]) {
    b.add(new T.TorusGeometry(r, t, 8, 44), edge, [0, y, 0], [half, 0, 0]);
    b.cyl(r, r, t, patina, [0, y + 0.124, 0], undefined, 36);
  }
  const socket = new T.Shape();
  socket.absarc(0, 0, 0.724, 0, tau, false);
  const square = new T.Path();
  square.moveTo(-0.393, -0.393);
  square.lineTo(-0.393, 0.393);
  square.lineTo(0.393, 0.393);
  square.lineTo(0.393, -0.393);
  square.closePath();
  socket.holes.push(square);
  b.extrude(socket, 1.342, gilt, [0, -3.953, 0], [half, 0, 0], 0.037, 26);
  b.box(0.771, 0.032, 0.771, soot, [0, -4.574, 0]);
  p.circle(0, 3.276, 0, 1.42, 0.934, patina);
  p.circle(0, 3.276, 0.305, 1.366, 0.485, gilt);
  p.circle(0, 3.276, 0.595, 1.174, 0.195, petrol);
  p.roll(0, 3.276, 0.616, 1.19, 0.128, edge);
  p.roll(0, 3.276, -0.478, 1.315, 0.083, edge);
  p.circle(0, 3.276, -0.48, 1.195, 0.086, river);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    b.box(
      i % 3 ? 0.061 : 0.139,
      i % 3 ? 0.129 : 0.208,
      0.048,
      i % 3 ? edge : biscuit,
      [sin(a) * 0.899, 3.276 + cos(a) * 0.899, 0.714],
      [0, 0, -a],
    );
  }
  beam(b, [0, 3.276, 0.729], [0.39, 3.567, 0.729], 0.076, edge);
  beam(b, [0, 3.276, 0.732], [-0.396, 3.896, 0.732], 0.054, biscuit);
  b.ball(0.135, vermilion, [0, 3.276, 0.774]);
  // Her private knock appears on the verso in brass inlay.
  for (const x of [0.678, 0.197]) p.circle(x, 3.28, -0.556, 0.169, 0.113, biscuit);
  p.brass.capsule(0.134, 0.463, edge, [-0.524, 3.28, -0.562], [0, 0, half]);
  p.type(1.829, 0.483, [0, 2.766, -0.548], 'DAD', biscuit, [0, PI, 0]);
  p.type(0.823, 0.512, [0, -3.267, 0.767], '13', patina);
}

export function washer(p: Bench) {
  p.ring(0, 0, 3.235, 1.116, 0, 0.427, gilt, 0.068);
  milled(p.brass, 117, 3.279, 0, 0.404, patina, 0.08);
  for (const d of [-1, 1]) {
    p.rim(d * 0.246, 3.187, 0.09);
    p.rim(d * 0.273, 1.112, 0.058);
    p.rim(d * 0.289, 1.282, 0.036, patina);
    p.rim(d * 0.291, 2.907, 0.031, patina);
    for (let i = 0; i < 72; i++) {
      const a = (i * tau) / 72;
      p.brass.ball(0.047, edge, [3.018 * cos(a), 3.018 * sin(a), 0.274 * d], 1, 7);
    }
    for (const s of [-1, 1]) {
      medal(p.brass, 4, 0.298, 0.075, 0.389, patina, [s * 2.186, 0, d * 0.294 - 0.038], 0.053, 0.022);
      p.brass.ball(0.127, edge, [s * 2.186, 0, d * 0.347]);
    }
  }
  p.ink(6.4, 6.4, [0, 0, 0.294], (c) => {
    arch(c, 'REED BROTHERS', 347, 86, 2.178);
    arch(c, 'ONE BUN', 341, 117, 1.664, true, burgundy);
  });
  p.ink(
    6.4,
    6.4,
    [0, 0, -0.294],
    (c) => {
      arch(c, 'GOOD FOR THE HEEL', 341, 81, 1.989);
      arch(c, 'ALDERWICK', 347, 81, 1.733, true);
    },
    [0, PI, 0],
  );
  for (const d of [-1, 1])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = d * (0.17 + 0.119 * i);
        p.brass.add(
          new T.SphereGeometry(0.148, 12, 8),
          edge,
          [side * 2.036 * cos(a), 2.036 * sin(a), -0.3],
          [0, 0, side * d * (a * d - 0.54)],
          [1.9, 0.485, 0.536],
        );
      }
    }
}

export function badge(p: Bench) {
  const b = p.brass;
  // Three little embossed ducks above a crossed anchor.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = d * (3.712 - 0.321 * i),
        y = 0.94 - 0.826 * i;
      plate(b, 3.856 - i * 0.433, 0.818, 0.46, 0.386, gilt, [x, y, -0.22], [0, 0, d * 0.261], 0.071);
      plate(b, 3.685 - i * 0.39, 0.117, 0.068, 0.052, edge, [x, y + 0.178, 0.007], [0, 0, d * 0.261], 0.012);
    }
  }
  p.circle(0, 0, 0, 3.224, 0.594, patina);
  p.circle(0, 0, 0.271, 3.141, 0.256, gilt);
  p.circle(0, 0, 0.446, 2.806, 0.132, petrol);
  p.rim(0.438, 2.864, 0.132);
  p.rim(0.516, 2.058, 0.057, gilt);
  p.rim(-0.294, 2.984, 0.081, gilt);
  p.ink(5.6, 5.6, [0, 0, 0.533], (c) => {
    arch(c, 'ALDERWICK', 438, 86, 1.947, false, biscuit);
    arch(c, 'CAPTAIN', 438, 91, 1.59, true, edge);
  });
  p.ring(0, 0.484, 0.432, 0.179, 0.655, 0.141, edge, 0.032);
  beam(b, [0, 0.224, 0.697], [0, -1.568, 0.697], 0.13, edge, 1, 10);
  beam(b, [-0.737, 0.121, 0.697], [0.737, 0.121, 0.697], 0.091, edge);
  for (const d of [-1, 1]) {
    curve(
      b,
      [
        [0, -1.57, 0.697],
        [d * 0.421, -1.297, 0.697],
        [d * 0.898, -1.141, 0.697],
        [d * 1.157, -0.798, 0.697],
      ],
      0.106,
      edge,
      11,
    );
    b.cone(0.311, 0.482, edge, [d * 1.204, -0.688, 0.697], [0, 0, -d * 0.229]);
    p.circle(d * 2.477, 0, 0.562, 0.173, 0.058, vermilion);
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.79,
      y = 1.37 - 0.188 * Math.abs(i - 1);
    b.ball(0.278, biscuit, [x, y, 0.627], [1.23, 0.63, 0.731], 15);
    b.ball(0.179, edge, [x + 0.158, y + 0.248, 0.675]);
    b.ball(0.139, vermilion, [x + 0.345, y + 0.218, 0.652], [1, 0.424, 0.516], 11);
    b.ball(0.041, soot, [x + 0.183, y + 0.259, 0.849], 1, 9);
  }
  p.pin(0, -0.392, 1.938);
  p.type(3.804, 0.534, [0, 1.31, -0.334], 'PORT  •  STARBOARD', biscuit, [0, PI, 0]);
  p.type(1.928, 0.947, [0, -1.436, -0.338], 'BITE', edge, [0, PI, 0.127]);
}

export function marshal(p: Bench) {
  const b = p.brass;
  // A crooked paper star folded over a real service badge.
  medal(b, 6, 5.433, 0.287, 0.547, patina, [0, 0, -0.329], 0.036, 0.081);
  medal(b, 6, 5.26, 0.421, 0.522, gilt, [0, 0, -0.282], 0.036, 0.062);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6 + 0.036;
    b.ball(0.361, edge, [sin(a) * 5.139, cos(a) * 5.139, -0.083], 1, 21);
    p.circle(sin(a) * 5.218, cos(a) * 5.218, 0.229, 0.151, 0.072, burgundy);
    const first: XYZ = [sin(a) * 2.781, cos(a) * 2.781, 0.216];
    const end: XYZ = [sin(a) * 4.676, cos(a) * 4.676, 0.216];
    beam(b, first, end, 0.05, edge);
    for (const d of [-1, 1])
      beam(b, [sin(a + d * 0.427) * 2.857, cos(a + d * 0.427) * 2.857, 0.216], end, 0.045, edge);
  }
  p.circle(0, 0, 0.13, 2.792, 0.321, burgundy);
  p.rim(0.258, 2.767, 0.132, edge);
  p.ink(5.421, 5.421, [0, 0, 0.319], (c) => {
    arch(c, 'PARADE MARSHAL', 428, 86, 2.214, false, biscuit);
    arch(c, 'ON DUTY', 422, 101, 1.59, true, biscuit);
  });
  medal(p.base, 5, 1.943, 0.101, 0.42, biscuit, [0, -0.121, 0.364], -0.231, 0.033);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5 - 0.231;
    beam(p.base, [0, -0.12, 0.488], [sin(a) * 1.754, cos(a) * 1.754 - 0.12, 0.496], 0.018, '#b07a52', 1, 5);
  }
  p.type(1.65, 0.916, [0, -0.112, 0.532], '884', burgundy, [0, 0, 0.231]);
  p.pin(0.089, -0.508, 2.167);
  p.type(3.756, 0.61, [0, 1.369, -0.433], 'PARKING FINE', biscuit, [0, PI, 0]);
  p.type(4.18, 0.71, [0, -1.141, -0.433], 'ONE BOAT', edge, [0, PI, 0.074]);
}

export function beacon(p: Bench) {
  const b = p.brass;
  // A pocket tin open on a piano hinge. There is air between the punched
  // holes, the light and the back. The face has no transparent geometry.
  p.circle(0, -1.298, -0.744, 3.477, 0.479, gilt);
  p.ring(0, -1.298, 3.46, 3.093, 0.146, 1.55, petrol, 0.093);
  p.roll(0, -1.298, 0.982, 3.261, 0.129);
  p.roll(0, -1.298, -0.403, 3.434, 0.073, gilt);
  p.roll(0, -1.298, -0.986, 3.097, 0.081, patina);
  p.circle(0, -1.298, -0.459, 3.114, 0.115, '#792e34');
  for (let i = 0; i < 17; i++) {
    const a = (i * tau) / 17;
    b.ball(0.102, edge, [sin(a) * 2.781, -1.298 + cos(a) * 2.781, -0.323], 1, 9);
  }
  const s = [0, -1.298] as const;
  medal(b, 5, 2.819, 0.518, 0.493, '#ed7837', [...s, -0.412], -0.074, 0.131);
  medal(p.light, 5, 2.608, 0.421, 0.468, '#ffaf36', [...s, 0.168], -0.074, 0.14);
  medal(p.light, 5, 2.219, 0.213, 0.488, '#fff593', [...s, 0.65], -0.074, 0.109);
  medal(p.light, 5, 1.677, 0.086, 0.58, '#fffdda', [...s, 0.947], -0.074, 0.071);
  p.ink(
    5.88,
    5.88,
    [0, -1.298, -1.001],
    (c) => {
      arch(c, 'FOR MUM', 388, 129, 1.839, false, petrol);
      arch(c, 'NIGHT SHIFT', 389, 92, 2.11, true, petrol);
      oval(c, 500, 477, 54, 131, burgundy);
      for (const d of [-1, 1]) {
        oval(c, 500 + d * 138, 412, 148, 67, petrol, -d * 0.765);
        oval(c, 500 + d * 89, 543, 72, 93, river, -d * 0.632);
      }
    },
    [0, PI, 0],
  );
  // The keeper catches the bottom of the box, clear of the last step.
  for (let j = -2; j <= 2; j++)
    b.cyl(0.214, 0.214, 0.513, j % 2 ? edge : patina, [j * 0.546, 2.183, 0.853], [0, 0, half], 21);
  plate(b, 1.52, 0.586, 0.218, 0.125, gilt, [0, -4.689, 0.908]);
  // Build the flap in its own plane, then hinge all the pieces as a unit.
  const lid = new Bench();
  const top = new T.Shape();
  top.absarc(0, 0, 3.378, 0, tau, false);
  for (let i = 0; i < 14; i++) {
    const r = i === 0 ? 0 : i < 6 ? 0.963 : 2.077;
    const a = i === 0 ? 0 : i < 6 ? (tau * i) / 5 : (tau * i) / 8 + 0.19;
    const q = new T.Path();
    q.absarc(r * sin(a), r * cos(a), i === 0 ? 0.328 : 0.193, 0, tau, true);
    top.holes.push(q);
  }
  lid.brass.extrude(top, 0.263, river, [0, 0, -0.13], undefined, 0.051, 32);
  for (const d of [-1, 1]) {
    lid.rim(0.161 * d, 3.291, 0.133, gilt);
    lid.rim(0.173 * d, 2.64, 0.062, edge);
    for (let j = 0; j < 31; j++) {
      const a = (tau * j) / 31;
      lid.brass.box(0.112, 0.263, 0.086, edge, [sin(a) * 2.959, cos(a) * 2.959, 0.199 * d], [0, 0, -a]);
    }
  }
  const open = lid.finish(),
    tilt = -0.281;
  open.rotation.x = tilt;
  open.position.set(0, 2.202 + 3.4 * cos(tilt), 0.889 + 3.4 * sin(tilt));
  p.group.add(open);
}

export function lens(p: Bench) {
  const b = p.brass;
  p.ring(0, 0, 4.072, 2.908, -0.058, 3.264, soot);
  p.ring(0, 0, 4.184, 2.814, 1.548, 0.758, patina);
  p.ring(0, 0, 4.086, 2.76, -1.716, 0.769, gilt);
  p.ring(0, 0, 4.121, 2.809, 1.974, 0.101, petrol);
  p.rim(2.062, 3.988, 0.117, edge);
  p.rim(2.063, 2.929, 0.111, gilt);
  p.rim(-2.097, 3.831, 0.097, patina);
  p.rim(-2.103, 2.821, 0.089, edge);
  for (const [z, r, c, t] of [
    [1.181, 4.081, gilt, 0.184],
    [0.813, 4.093, river, 0.117],
    [-0.853, 4.067, gilt, 0.132],
    [-1.322, 4.067, patina, 0.119],
    [-0.989, 4.092, edge, 0.041],
  ] as const)
    p.rim(z, r, t, c);
  milled(b, 88, 4.08, -0.024, 1.251, '#674b46', 0.168);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const flag = new T.Shape();
    flag.moveTo(0, 1.487);
    flag.lineTo(2.978, 1.487);
    flag.lineTo(2.512, 2.288);
    flag.lineTo(0.357, 3.187);
    flag.lineTo(-0.072, 3.097);
    flag.closePath();
    b.extrude(flag, 0.013, i % 2 ? '#4a4950' : '#675f59', [0, 0, 0.127 + 0.022 * i], [0, 0, -a]);
    p.circle(sin(a) * 3.446, cos(a) * 3.446, -2.119, 0.215, 0.178, patina);
    b.box(0.062, 0.291, 0.043, soot, [sin(a) * 3.446, cos(a) * 3.446, -2.21], [0, 0, -a + 0.91]);
  }
  // A real curved doublet. The iris stays visible below the reflections.
  const meniscus = new T.Mesh(
    new T.SphereGeometry(2.891, 56, 24),
    new T.MeshPhongMaterial({
      color: '#278185',
      specular: '#bcfff4',
      shininess: 47,
      transparent: true,
      opacity: 0.446,
      depthWrite: false,
    }),
  );
  meniscus.scale.z = 0.321;
  meniscus.position.z = 0.733;
  p.group.add(meniscus);
  p.ink(8.042, 8.042, [0, 0, 2.09], (c) => {
    arch(c, 'D. FOOT   •   SKY EYE', 431, 71, 2.145, false, biscuit);
    arch(c, '1 : 2.8     55 mm', 431, 76, 1.851, true, edge);
    for (const x of [77, 923]) oval(c, x, 500, 25, 25, vermilion);
  });
}
