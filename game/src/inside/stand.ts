import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, half, PI, beam, curve, halo, sign, pool, milk, type XYZ } from './art';
import { aisleX, doorCenter, frontWall } from './layout';
import { ticketHall } from './terminal';
import { Forecourt } from './forecourt';

const x0 = aisleX(frontWall);
const rubber = '#172237',
  iron = '#223844',
  green = '#1e5252',
  wood = '#653935',
  brass = '#c78746',
  linen = '#e1bb85';
const taxi = '#fac987';
const west: XYZ = [0, PI, 0];

// A platform lantern has a real fluted foot, a pair of inspection rings,
// sandblasted panes, crown and drain. Position a short one on the kiosk wall.
function lantern(p: Paint, x: number, z: number, h: number, post: boolean) {
  const { b, l } = p;
  if (post) {
    b.lathe(
      [
        [0.18, -0.314],
        [0.18, -0.256],
        [0.128, -0.221],
        [0.121, 0.182],
        [0.147, 0.214],
        [0.114, 0.278],
        [0.117, 0.343],
        [0.086, 0.394],
        [0.057, 0.463],
        [0.044, h - 0.34],
        [0.125, h - 0.282],
      ],
      iron,
      [x, 0, z],
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      b.cyl(0.009, 0.009, 0.414, '#615452', [x + 0.121 * Math.sin(a), -0.02, z + 0.121 * Math.cos(a)], undefined, 5);
    }
    for (const y of [-0.207, 0.183, 0.352, 1.9, h - 0.396])
      b.cyl(y < 0.378 ? 0.135 : 0.064, y < 0.378 ? 0.131 : 0.071, 0.022, brass, [x, y, z]);
  }
  b.lathe(
    [
      [0.052, -0.272],
      [0.112, -0.267],
      [0.145, -0.216],
      [0.169, -0.203],
      [0.169, -0.17],
      [0.124, -0.165],
    ],
    iron,
    [x, h, z],
    undefined,
    8,
  );
  b.cyl(0.144, 0.144, 0.021, brass, [x, h - 0.161, z], undefined, 8);
  const r = 0.162;
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    beam(
      b,
      [x + 0.133 * Math.sin(a), h - 0.184, z + 0.133 * Math.cos(a)],
      [x + r * Math.sin(a), h + 0.201, z + r * Math.cos(a)],
      0.009,
      iron,
    );
  }
  l.cyl(0.155, 0.128, 0.359, taxi, [x, h + 0.016, z], undefined, 8, 2.32);
  b.lathe(
    [
      [0.162, 0.181],
      [0.198, 0.202],
      [0.199, 0.226],
      [0.185, 0.239],
      [0.112, 0.28],
      [0.04, 0.326],
      [0.035, 0.367],
      [0.002, 0.38],
    ],
    iron,
    [x, h, z],
    undefined,
    8,
  );
  b.cyl(0.187, 0.177, 0.016, brass, [x, h + 0.245, z], undefined, 8);
  b.ball(0.032, brass, [x, h + 0.373, z]);
  halo(p.group, [x, h, z], 1.93, '#ffb663', 0.445);
  halo(p.group, [x, h, z], 0.962, '#ffe1ad', 0.247);
}

function paving(p: Paint) {
  const { b } = p;
  const rng = new Rng(6515);
  const curb = x0 - 1.711;
  for (let j = 0; j < 34; j++) {
    const z = 14.711 + j * 0.73;
    const gray = rng.pick(['#777168', '#797776', '#7b796b']);
    b.box(0.176, 0.155, 0.723, gray, [curb, -0.377, z]);
    b.box(0.012, 0.006, 0.716, '#a99f89', [curb + 0.072, -0.299, z]);
    b.box(0.053, 0.002, 0.724, rng.chance(0.38) ? '#c6904b' : '#ba934e', [curb - 0.504, -0.306, z]);
    if (z > 24.1 && z < 28.04) {
      b.box(0.275, 0.012, 0.714, '#ad7745', [curb - 0.233, -0.311, z]);
      for (let k = 0; k < 8; k++)
        for (let l = 0; l < 3; l++)
          b.cyl(
            0.018,
            0.021,
            0.012,
            '#ca9956',
            [curb - 0.149 - 0.074 * l, -0.3, z - 0.302 + k * 0.086],
            undefined,
            6,
          );
    }
    if (j % 5 === 0) {
      b.box(0.26, 0.02, 0.504, rubber, [curb + 0.246, -0.443, z]);
      for (let q = 0; q < 9; q++)
        b.box(0.243, 0.022, 0.027, '#585452', [curb + 0.246, -0.436, z - 0.221 + 0.055 * q]);
    }
    if (z > 27.4 || z < 14.8) {
      for (const x of [-1.3, -1.16]) b.box(0.063, 0.006, 0.722, '#baa279', [x0 + x, -0.435, z]);
    }
  }
  for (let j = 0; j < 6; j++) b.box(0.109, 0.004, 2.18, '#c4b592', [x0 + 3.38, -0.436, 14.7 + j * 4.16]);
  // A pressed leaf here and there, away from the walking route.
  for (let j = 0; j < 49; j++) {
    const x = x0 - rng.range(1.83, 4.66),
      z = rng.range(22.12, 32),
      a = rng.range(-PI, PI);
    if (z > 25.34 && z < 26.93 && x < x0 - 2.15) continue;
    const col = rng.pick(['#a05720', '#d6893e', '#d3a058', '#8d5930']);
    for (const d of [-1, 1])
      b.add(
        new T.OctahedronGeometry(0.024),
        col,
        [x + 0.012 * d * Math.cos(a), -0.29, z - 0.012 * d * Math.sin(a)],
        [0, a + d * 0.265, 0],
        [0.663, 0.134, 1.9],
      );
  }
  for (let n = 0; n < 7; n++) b.box(0.37, 0.005, 3.93, '#d2bfa6', [x0 - 0.91 + n * 0.745, -0.435, 34.12]);
  pool(p.group, x0, 22.6, 4.7, 15.3, '#060715', 0.85, -0.431);
}

// Old shop blinds across from the stand. Built in a single material batch.
// Tiny interiors are separate planes behind the frames, so they travel at
// a different speed when the player passes on the other side of the road.
function houses(p: Paint, rng: Rng) {
  const { b, l } = p;
  const tenancies = [
    'PAPER & INK',
    'BARNES',
    'NIGHT CAFÉ',
    'ROOMS',
    'GLOVER & SONS',
    '13 NORTH',
    'CENTRAL HOTEL',
    'TICKETS',
  ];
  for (let j = 0; j < 8; j++) {
    const bay = new Builder('indexed'),
      glow = new Builder('indexed');
    const corner = j >= 5;
    const x = corner ? x0 + 5.88 - (j - 5) * 5.66 : x0 + 9.189;
    const z = corner ? 38.59 : 12.998 + j * 5.74;
    const a = corner ? PI : -half;
    const col = rng.pick(['#463640', '#39384c', '#453a40', '#254457', '#523d40', '#384666']);
    const base = rng.pick([iron, green, '#5f3539', '#693842', '#323f54']);
    const h = rng.pick([9.4, 12.88, 10.86, 14.875]);
    bay.box(5.835, h, 0.73, col, [0, h / 2 - 0.483, -0.39]);
    for (const y of [2.878, 3.163, h - 0.52]) bay.box(5.85, 0.107, 0.494, '#766254', [0, y, 0]);
    bay.box(5.886, 0.152, 0.61, iron, [0, h - 0.313, -0.058]);
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * 1.751;
      for (let k = 0; k < 4; k++) {
        const y = 4.657 + 2.537 * k;
        if (y > h - 1.45) break;
        bay.box(1.227, 1.989, 0.093, '#69554a', [u, y, 0.012]);
        bay.box(1.137, 1.853, 0.115, rubber, [u, y, 0.073]);
        const lit = rng.chance(0.33),
          m = lit
            ? rng.pick(['#eda35a', '#ffd28e', '#ffcb7a', '#c28546'])
            : rng.pick(['#233954', '#2a3d58', '#213651']);
        for (const d of [-1, 1]) {
          glow.box(0.452, 1.509, 0.017, m, [u + d * 0.251, y, 0.144], undefined, lit ? 1.06 : 0.82);
        }
        bay.box(1.08, 0.05, 0.102, iron, [u, y + 0.109, 0.159]);
        bay.box(1.299, 0.096, 0.351, '#977761', [u, y - 0.893, 0.105]);
        if (lit) {
          bay.box(0.25, 1.53, 0.038, '#623e45', [u + 0.375, y, 0.166], [0, 0, 0.08]);
          bay.box(0.86, 0.456, 0.036, '#774843', [u, y + 0.613, 0.164]);
          bay.box(0.201, 0.208, 0.041, iron, [u - 0.151, y - 0.631, 0.164]);
          for (let f = 0; f < 4; f++)
            bay.ball(
              0.083,
              '#182f3a',
              [u - 0.26 + f * 0.069, y - 0.39, 0.161],
              [0.58, 1.54 - Math.sin(f * 3) * 0.34, 0.173],
              6,
            );
        }
      }
      bay.box(1.747, 2.468, 0.095, rubber, [u, 0.912, 0.087]);
      const lit = i !== 1 || j % 2;
      glow.box(1.52, 1.933, 0.066, lit ? '#ffc479' : '#4c6075', [u, 1.057, 0.204], undefined, 0.79);
      for (const d of [-1, 1]) bay.box(0.14, 2.876, 0.2, base, [u + d * 0.801, 0.913, 0.311]);
      for (const yy of [0.18, 1.251, 1.914]) bay.box(1.564, 0.048, 0.068, iron, [u, yy, 0.323]);
      bay.box(0.047, 1.871, 0.059, base, [u, 1.124, 0.333]);
      for (let f = 0; f < 10; f++) {
        const hh = rng.range(0.107, 0.488);
        bay.box(0.123, hh, 0.098, rng.pick(['#663030', '#775234', iron, '#9d7154']), [
          u - 0.643 + f * 0.14,
          0.191 + hh * 0.5,
          0.268,
        ]);
      }
    }
    bay.box(5.69, 0.683, 0.492, base, [0, 2.51, 0.216]);
    bay.box(5.79, 0.075, 0.486, brass, [0, 2.836, 0.301]);
    bay.box(5.68, 0.21, 0.494, '#88725d', [0, -0.232, 0.206]);
    for (const d of [-1, 1]) bay.box(0.191, 2.91, 0.32, base, [d * 2.708, 1.055, 0.167]);
    if (j % 3)
      for (let i = 0; i < 16; i++)
        bay.box(0.341, 0.038, 0.718, i % 2 ? linen : base, [-2.55 + 0.34 * i, 2.094, 0.712], [0.345, 0, 0]);
    b.merge(bay, [x, 0, z], a);
    l.merge(glow, [x, 0, z], a);
    sign(p.group, {
      pos: [x + (corner ? 0 : -0.474), 2.516, z - (corner ? 0.474 : 0)],
      rot: [0, a, 0],
      text: tenancies[j],
      w: 3.982,
      h: 0.492,
      bg: base,
      fg: '#fed996',
      light: 1.076,
    });
  }
  b.box(0.27, 13, 31, '#1d2941', [x0 + 9.48, 5.2, 24.45]);
  b.box(19, 11, 0.41, '#192c43', [x0, 4.21, 39.17]);
  for (const z of [17.4, 23.76, 31.41]) lantern(p, x0 + 6.87, z, 2.539, true);
  b.box(2.75, 0.154, 28.5, '#696568', [x0 + 8.087, -0.391, 25.276]);
  b.box(0.182, 0.177, 28.7, '#93887b', [x0 + 6.753, -0.389, 25.276]);
}

function clockwork(p: Paint, x: number, y: number, z: number, r: number) {
  const { b, l } = p;
  const dial = new Builder('indexed');
  dial.cyl(r, r, 0.126, iron, [0, 0, 0], [half, 0, 0], 32);
  dial.torus(r * 0.912, 0.017, brass, [0, 0, 0.079]);
  dial.torus(r * 0.777, 0.004, wood, [0, 0, 0.08]);
  for (let n = 0; n < 60; n++) {
    const a = (2 * PI * n) / 60,
      m = n % 5 !== 0;
    dial.box(
      m ? 0.006 : 0.012,
      r * (m ? 0.066 : 0.137),
      0.006,
      '#2a2731',
      [Math.sin(a) * r * 0.769, Math.cos(a) * r * 0.769, 0.084],
      [0, 0, -a],
    );
  }
  for (const [angle, length, width] of [
    [(PI * 13) / 30, 0.68, 0.016],
    [(PI * 13) / 360, 0.49, 0.024],
  ]) {
    dial.box(
      width,
      r * length,
      0.012,
      rubber,
      [Math.sin(angle) * r * length * 0.45, Math.cos(angle) * r * length * 0.45, 0.093],
      [0, 0, -angle],
    );
  }
  dial.cyl(0.024, 0.025, 0.018, wood, [0, 0, 0.106], [half, 0, 0], 14);
  b.merge(dial, [x, y, z], PI);
  l.cyl(r * 0.86, r * 0.86, 0.018, milk, [x, y, z - 0.066], [half, 0, 0], 32, 1.19);
}

// Only the front papers need a masthead. The piled copies underneath are
// folded around string and the stack has left a dark ring in the sill.
function paperStand(p: Paint, rng: Rng, x: number, z: number) {
  const { b, l, group } = p;
  b.box(2.288, 2.341, 0.889, green, [x, 0.861, z + 0.361]);
  b.box(2.146, 1.489, 0.151, iron, [x, 1.277, z - 0.083]);
  for (const d of [-1, 1]) {
    b.box(0.083, 2.396, 0.207, brass, [x + 1.117 * d, 0.89, z - 0.046]);
    b.box(0.131, 2.432, 0.277, green, [x + 1.084 * d, 0.89, z - 0.037]);
    b.box(0.025, 2.263, 0.073, brass, [x + 1.084 * d, 0.89, z - 0.163]);
    for (let i = 0; i < 7; i++) b.box(0.112, 0.682, 0.089, '#143a3a', [x + d * (0.08 + i * 0.147), 0.128, z - 0.081]);
    l.box(0.858, 1.266, 0.088, '#e0a360', [x + 0.503 * d, 1.296, z - 0.151], undefined, 1.21);
    b.box(0.039, 1.3, 0.071, green, [x + 0.436 * d, 1.318, z - 0.223]);
    b.box(0.968, 0.041, 0.118, wood, [x + 0.51 * d, 1.64, z - 0.258]);
  }
  for (const y of [0.461, 0.548, 0.926, 1.293]) b.box(2.076, 0.055, 0.397, wood, [x, y, z - 0.226]);
  b.box(2.233, 0.106, 0.52, green, [x, 0.453, z - 0.239]);
  b.box(2.217, 0.018, 0.024, brass, [x, 0.476, z - 0.502]);
  const colours = ['#2e6a70', '#a03925', '#d7a44c', '#903537', '#324557', '#f7d3a7'];
  for (let i = 0; i < 12; i++) {
    const a = x - 0.882 + 0.158 * i;
    const h = rng.range(0.18, 0.311);
    b.box(0.154, h, 0.058, rng.pick(colours), [a, 0.933 + h * 0.5, z - 0.291], [0.22, 0, 0]);
    b.box(0.135, 0.04, 0.04, milk, [a, 0.867 + h, z - 0.328], [0.21, 0, 0]);
    if (i < 4 || i > 7) b.box(0.122, 0.269, 0.098, rng.pick(colours), [a, 0.674, z - 0.272]);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      b.box(
        0.362,
        0.018,
        0.31,
        i % 3 ? linen : '#e4d8bc',
        [x + 0.65 * d + rng.range(-0.02, 0.02), 0.495 + i * 0.019, z - 0.467],
        [0, rng.range(-0.089, 0.089), 0],
      );
    b.box(0.013, 0.154, 0.35, '#925731', [x + 0.69 * d, 0.566, z - 0.459]);
    b.box(0.445, 0.69, 0.069, wood, [x + 0.67 * d, 0.171, z - 0.562], [0.26, 0, 0]);
  }
  const paper = canvasTexture(640, 452, (c) => {
    for (const side of [0, 1]) {
      c.save();
      c.translate(320 * side, 0);
      c.fillStyle = '#f8deb0';
      c.fillRect(0, 0, 320, 452);
      c.fillStyle = '#342c28';
      c.font = 'italic bold 51px Georgia,serif';
      c.textAlign = 'center';
      c.fillText('The Gazette', 160, 60, 279);
      c.fillRect(11, 71, 298, 4);
      c.font = '800 51px "Barlow Condensed"';
      c.fillText(side ? 'STORM AT SEA' : 'THE LOST ROW', 160, 130, 288);
      c.fillStyle = '#485960';
      c.fillRect(16, 149, 288, 149);
      c.fillStyle = '#e8bc7c';
      c.beginPath();
      c.arc(216, 199, 36, 0, 2 * PI);
      c.fill();
      c.fillStyle = '#1f3038';
      for (let i = 0; i < 14; i++) {
        const h = rng.range(16, 68);
        c.fillRect(16 + i * 20, 298 - h, 21, h);
      }
      c.fillRect(108, 188, 34, 106);
      c.beginPath();
      c.moveTo(105, 188);
      c.lineTo(126, 154);
      c.lineTo(145, 188);
      c.fill();
      c.fillStyle = '#fcdfb3';
      c.fillRect(115, 197, 20, 7);
      c.fillStyle = '#584138';
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 14; i++) c.fillRect(14 + 99 * j, 310 + i * 8, rng.range(64, 89), 3);
      c.restore();
    }
  });
  const mat = new T.MeshBasicMaterial({ map: paper });
  for (const [i, d] of [-1, 1].entries()) {
    const geo = new T.PlaneGeometry(0.398, 0.634);
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + i) * 0.5);
    const advert = new T.Mesh(geo, mat);
    advert.position.set(x + d * 0.67, 0.181, z - 0.601);
    advert.rotation.set(-0.26, PI, 0, 'YXZ');
    group.add(advert);
  }
  b.box(2.35, 0.47, 0.492, iron, [x, 2.126, z - 0.144]);
  sign(group, {
    text: 'EVENING  NEWS',
    bg: iron,
    fg: milk,
    pos: [x, 2.126, z - 0.401],
    rot: west,
    w: 2.071,
    h: 0.38,
  });
  for (let i = 0; i < 12; i++) {
    const a = x - 1.126 + i * 0.204;
    const colour = i % 2 ? '#8e2c29' : '#ffd5a2';
    b.box(0.205, 0.041, 1.594, colour, [a, 2.453, z - 0.051], [-0.226, 0, 0]);
    b.box(0.204, 0.152, 0.045, colour, [a, 2.223, z - 0.82]);
    b.cyl(0.102, 0.102, 0.045, colour, [a, 2.155, z - 0.82], [half, 0, 0], 12);
  }
  pool(group, x, 0.005 + z, 4.312, 3.612, '#0a0712', 0.784, -0.305);
}

function arcade(p: Paint, rng: Rng) {
  const { b, l } = p;
  const x = x0 - 5.922;
  ticketHall(p, x);
  for (let i = 0; i < 7; i++) {
    const z = 14.291 + i * 3.539;
    b.box(0.841, 8.49, 3.57, '#523c38', [x, 3.837, z]);
    b.box(0.369, 5.361, 0.252, '#987757', [x + 0.414, 2.263, z - 1.697]);
    b.box(0.337, 4.116, 0.282, iron, [x + 0.525, 2.063, z - 1.697]);
    b.box(0.396, 3.776, 2.792, iron, [x + 0.36, 1.583, z]);
    for (const d of [-1, 1])
      for (let k = 0; k < 2; k++) {
        if (i >= 5)
          l.box(
            0.012,
            2.765,
            0.535,
            '#f4a762',
            [x + 0.581, 1.357, z + d * (0.335 + k * 0.61)],
            undefined,
            i % 3 === 2 ? 0.736 : 0.96,
          );
        for (let j = 0; j < 4; j++)
          b.box(0.032, 0.027, 0.634, iron, [x + 0.601, 0.62 + 0.496 * j, z + d * (0.335 + k * 0.61)]);
        b.box(0.036, 0.742, 0.589, wood, [x + 0.61, 0.08, z + d * (0.335 + k * 0.61)]);
        b.box(0.026, 1.155, 0.163, '#aec6be', [x + 0.599, 3.69, z + d * (0.263 + k * 0.37)]);
      }
    for (let j = 0; j < 12; j++) {
      const u = ((j + 0.5) * PI) / 12;
      b.box(
        0.172,
        0.323,
        0.403,
        j % 2 ? '#be8f5e' : '#cda777',
        [x + 0.609, 2.177 + 1.453 * Math.sin(u), z + 1.453 * Math.cos(u)],
        [half - u, 0, 0],
      );
    }
    if (i % 2 === 0) lantern(p, x + 0.971, z - 1.697, 2.26, false);
  }
  // The last bay turns across the paving. Hipped canopy, iron spandrels,
  // destination clock, hooks and cut-glass lighting over the paper seller.
  const u = x0 - 3.621,
    v = doorCenter + 5.245;
  paperStand(p, rng, u, v - 1.669);
  b.box(3.973, 7.81, 0.69, '#573d38', [u, 3.331, v]);
  for (let d = -1; d <= 1; d++) {
    b.box(1.139, 3.234, 0.186, iron, [u + 1.21 * d, 1.225, v - 0.402]);
    l.box(1.043, 2.762, 0.038, '#d09253', [u + 1.21 * d, 1.232, v - 0.512]);
    for (let j = 0; j < 4; j++) b.box(1.129, 0.031, 0.063, wood, [u + 1.21 * d, 0.148 + j * 0.52, v - 0.543]);
    b.box(0.037, 2.983, 0.054, wood, [u + 1.21 * d, 1.184, v - 0.544]);
  }
  for (let k = 0; k < 2; k++) {
    const x1 = x0 - 1.844 - 3.461 * k;
    b.lathe(
      [
        [0.108, -0.316],
        [0.111, 0.173],
        [0.14, 0.225],
        [0.091, 0.267],
        [0.054, 0.324],
        [0.042, 3.088],
        [0.124, 3.169],
      ],
      iron,
      [x1, 0, v - 2.45],
    );
    for (const h of [0.181, 2.53, 2.975])
      b.cyl(h < 0.4 ? 0.13 : 0.076, h < 0.4 ? 0.12 : 0.061, 0.04, brass, [x1, h, v - 2.45]);
    const d = k ? 1 : -1;
    curve(
      b,
      [
        [x1, 2.251, v - 2.45],
        [x1 + d * 0.133, 2.655, v - 2.45],
        [x1 + d * 0.362, 2.901, v - 2.45],
        [x1 + d * 0.916, 3.095, v - 2.45],
      ],
      0.035,
      green,
    );
    b.torus(0.121, 0.012, brass, [x1 + d * 0.21, 2.911, v - 2.45]);
    lantern(p, x1, v - 2.67, 1.976, false);
    beam(b, [x1, 2.437, v - 2.45], [x1, 2.437, v - 2.675], 0.022, brass);
    b.cyl(0.017, 0.017, 0.102, brass, [x1, 2.403, v - 2.675]);
  }
  for (const y of [3.09, 3.244, 4.568]) {
    b.box(4.081, 0.102, 3.032, green, [u, y, v - 1.298]);
    b.box(4.108, 0.025, 3.056, brass, [u, y + 0.058, v - 1.298]);
  }
  for (let i = 0; i < 9; i++) b.box(0.089, 0.102, 2.741, iron, [u - 1.865 + 0.465 * i, 3.045, v - 1.203]);
  b.box(4, 0.415, 0.188, green, [u, 2.989, v - 2.66]);
  sign(p.group, { text: 'CENTRAL   STATION', bg: green, pos: [u, 2.981, v - 2.763], rot: west, w: 3.417, h: 0.408 });
  clockwork(p, u, 3.838, v - 2.09, 0.49);
  b.box(0.159, 1.569, 0.189, iron, [u, 3.871, v - 1.931]);
}

export function* stand(p: Paint) {
  const rng = new Rng(327);
  const plane = new Forecourt(p);
  paving(p);
  yield 'paving';
  houses(p, rng);
  yield 'station terraces';
  arcade(p, rng);
  yield 'station lamps';
  return plane;
}
