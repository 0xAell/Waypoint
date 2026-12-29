import * as T from 'three';
import { wheel } from '../bus/runningGear';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { smooth, Rng } from '../core/math';
import { type Paint, half, PI, beam, brass, curve, ink, type XYZ } from './art';
import { aisleX, boardingEdge, doorCenter, frontWall } from './layout';

const x0 = aisleX(frontWall),
  edge = x0 - 1.249;
const across: XYZ = [0, -half, 0],
  axle: XYZ = [0, 0, half];
const claret = '#8d302b',
  frame = '#151e25',
  chrome = '#b9a980',
  nickel = '#747672',
  butter = '#e2c494',
  gilt = '#cf9547';

function escutcheon(parent: T.Group, b: Builder) {
  const z = doorCenter;
  // The cloth in the little roller blind is caught inside the rebate. Long,
  // shallow shoulders let a warm strip of light catch the lower edge.
  plate(b, 1.645, 0.377, 0.091, 0.045, frame, [edge - 0.088, 2.322, z], across, 0.008);
  plate(b, 1.598, 0.353, 0.019, 0.037, chrome, [edge - 0.142, 2.322, z], across);
  plate(b, 1.571, 0.335, 0.023, 0.031, '#262731', [edge - 0.158, 2.322, z], across);
  for (const s of [-1, 1]) {
    b.cyl(0.017, 0.017, 0.012, brass, [edge - 0.167, 2.318, z + s * 0.776], axle, 12);
    b.box(0.005, 0.003, 0.018, ink, [edge - 0.175, 2.318, z + s * 0.776], [0.469 * s, 0, 0]);
  }
  const guide = canvasTexture(1400, 264, (c, w, h) => {
    const cloth = c.createLinearGradient(0, 0, 0, h);
    cloth.addColorStop(0, '#071119');
    cloth.addColorStop(0.24, '#132629');
    cloth.addColorStop(0.72, '#192e30');
    cloth.addColorStop(1, '#0d151c');
    c.fillStyle = cloth;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0c8';
    c.font = '800 218px "Barlow Condensed"';
    c.fillText('13', 23, 211, 185);
    c.fillStyle = '#d49c60';
    c.fillRect(238, 32, 4, 200);
    c.fillStyle = '#fff1cb';
    c.font = '700 130px "Barlow Condensed"';
    c.fillText('CLOCKTOWER SQUARE', 276, 179, 1093);
    const rng = new Rng(92);
    for (let j = 0; j < h; j += 3) {
      c.fillStyle = `rgba(33,16,9,${0.031 + 0.096 * rng.next()})`;
      c.fillRect(0, j, w, 1);
    }
    for (let i = 0; i < 6800; i++) {
      c.fillStyle = i % 3 ? '#edd5ac15' : '#170d1f1f';
      c.fillRect(w * rng.next(), h * rng.next(), 2, 1.5);
    }
  });
  const plateMesh = new T.Mesh(
    new T.PlaneGeometry(1.503, 0.291),
    new T.MeshBasicMaterial({ map: guide, color: new T.Color(1.52, 1.42, 1.26) }),
  );
  plateMesh.position.set(edge - 0.174, 2.322, z);
  plateMesh.rotation.y = -half;
  parent.add(plateMesh);
}

function mudguard(parent: T.Group, b: Builder, z: number) {
  const h = 0.041;
  const rim = wheel(-1, false);
  rim.position.set(x0 - 1.205, h, z);
  parent.add(rim);
  // A full wheel well sits behind the quarter panel; below the chassis
  // only the tread is exposed. Split the chrome fillets around the arch.
  const well = new T.Shape();
  well.moveTo(-0.575, -0.19);
  well.lineTo(-0.553, 0);
  well.absarc(0, 0, 0.553, PI, 0, true);
  well.lineTo(0.56, -0.188);
  well.lineTo(-0.575, -0.19);
  b.extrude(well, 0.022, frame, [edge - 0.049, h, z], across, 0.004, 18);
  for (const [r, t, col] of [
    [0.546, 0.033, claret],
    [0.518, 0.019, nickel],
    [0.568, 0.006, gilt],
  ] as const)
    b.add(new T.TorusGeometry(r, t, 6, 32, PI), col, [edge - 0.086, h, z], across);
  for (const d of [-1, 1]) {
    b.box(0.073, 0.18, 0.071, claret, [edge - 0.061, h - 0.082, z + 0.547 * d]);
    b.box(0.014, 0.185, 0.015, nickel, [edge - 0.094, h - 0.084, z + 0.511 * d]);
  }
  for (let n = 0; n < 11; n++) {
    const a = (PI * n) / 10;
    b.cyl(0.007, 0.007, 0.012, '#c9af7f', [edge - 0.117, h + 0.547 * Math.sin(a), z + 0.547 * Math.cos(a)], axle, 7);
  }
}

function wingMirror(b: Builder) {
  const x = edge - 0.354,
    z = frontWall + 0.127;
  // Long mirror arm and return stay keep the open door clear.
  plate(b, 0.166, 0.19, 0.075, 0.039, frame, [edge - 0.06, 2.253, frontWall - 0.074], across);
  curve(
    b,
    [
      [edge - 0.026, 2.317, frontWall - 0.092],
      [x + 0.032, 2.326, z - 0.135],
      [x, 2.291, z - 0.053],
      [x, 2.216, z],
      [x, 1.835, z],
    ],
    0.018,
    '#282c2a',
    13,
  );
  beam(b, [edge - 0.059, 2.18, frontWall - 0.058], [x, 2.166, z], 0.012, chrome);
  b.cyl(0.028, 0.028, 0.036, chrome, [x, 2.156, z]);
  plate(b, 0.236, 0.399, 0.078, 0.045, frame, [x, 1.913, z], [0, -2.25, 0], 0.013);
  plate(b, 0.218, 0.379, 0.016, 0.033, nickel, [x - 0.034, 1.913, z - 0.026], [0, -2.25, 0]);
  plate(b, 0.206, 0.362, 0.012, 0.029, '#3d5361', [x - 0.047, 1.913, z - 0.037], [0, -2.25, 0]);
  b.cyl(0.024, 0.021, 0.086, frame, [x, 1.708, z]);
}

export function bodywork(p: Paint) {
  const b = new Builder('indexed'),
    x = edge;
  const axleZ = 24.131;
  // A weather bead above the windows, beads of rivets under the sash,
  // bronze indicator, flutes around the front ventilator and scuff plates.
  ease(b, 0.094, 0.061, 12.053, 0.019, frame, [x - 0.064, 2.502, 21.18]);
  b.box(0.016, 0.022, 11.937, nickel, [x - 0.102, 2.504, 21.163]);
  ease(b, 0.092, 0.19, 11.76, 0.043, butter, [x - 0.038, 2.449, 21.233]);
  for (let i = 0; i < 7; i++) {
    const z = boardingEdge - ((boardingEdge - 15.14) * i) / 6;
    if (i > 0) {
      ease(b, 0.073, 1.369, 0.124, 0.015, butter, [x - 0.026, 1.55, z]);
      b.box(0.011, 1.233, 0.017, nickel, [x - 0.061, 1.573, z - 0.043]);
    }
    if (i === 6) break;
    for (const side of [-1, 1]) {
      const yy = side > 0 ? 2.037 : 0.91;
      b.box(0.036, 0.027, 1.718, frame, [x - 0.051, yy, z - 0.861]);
    }
    for (const n of [0, 1, 2, 3, 4, 5]) {
      const zz = z - 0.18 - 0.277 * n;
      b.cyl(0.006, 0.006, 0.009, chrome, [x - 0.054, 0.763, zz], axle, 7);
    }
  }
  for (const [y, ht, c] of [
    [0.744, 0.022, gilt],
    [0.726, 0.011, butter],
    [0.69, 0.023, claret],
    [0.681, 0.01, chrome],
    [0.875, 0.027, nickel],
  ] as const)
    b.box(0.042, ht, 10.432, c, [x - 0.047, y, 20.367]);
  for (const [start, end] of [
    [15.2, axleZ - 0.569],
    [axleZ + 0.569, 25.616],
  ])
    for (const [y, h, c] of [
      [-0.117, 0.064, frame],
      [-0.091, 0.017, nickel],
      [0.102, 0.023, butter],
      [0.078, 0.008, gilt],
    ] as const)
      b.box(0.068, h, end - start, c, [x - 0.036, y, (start + end) * 0.5]);

  // Front grille, constrained to the panel between the arch and jamb.
  plate(b, 0.53, 0.383, 0.021, 0.038, '#642320', [x - 0.048, 0.388, 25.166], across);
  plate(b, 0.49, 0.355, 0.02, 0.023, nickel, [x - 0.061, 0.388, 25.166], across);
  plate(b, 0.461, 0.332, 0.021, 0.017, frame, [x - 0.073, 0.388, 25.166], across);
  for (let i = 0; i < 9; i++) {
    b.box(0.028, 0.017, 0.43, '#9a4033', [x - 0.085, 0.253 + i * 0.033, 25.166], [-0.02, 0, 0.593]);
    b.box(0.007, 0.005, 0.424, '#b16b4f', [x - 0.103, 0.252 + i * 0.033, 25.166]);
  }
  for (const d of [-1, 1])
    for (const h of [0.238, 0.541]) b.cyl(0.007, 0.007, 0.01, chrome, [x - 0.079, h, 25.166 + d * 0.232], axle, 6);
  for (const q of [24.853, doorCenter + 0.803]) {
    const xx = q > 26 ? x - 0.079 : x - 0.056;
    const h = q > 26 ? 0.681 : 0.637;
    plate(b, 0.137, 0.077, 0.036, 0.023, frame, [xx, h, q], across);
    plate(p.l, 0.104, 0.049, 0.026, 0.019, '#ff8d24', [xx - 0.024, h, q], across);
  }
  // Rounded corner, inset black rubber seal, two enamel fillets.
  for (const [h, w, c] of [
    [0.403, 0.83, claret],
    [1.442, 1.212, frame],
    [2.205, 0.383, butter],
  ] as const)
    ease(b, 0.172, w, 0.203, 0.034, c, [x + 0.039, h, frontWall - 0.069]);
  b.box(0.024, 1.82, 0.061, chrome, [x - 0.046, 1.348, frontWall - 0.053]);
  ease(b, 0.276, 0.157, 0.371, 0.023, '#29272a', [x + 0.015, -0.032, frontWall - 0.031]);
  b.box(0.035, 0.036, 0.344, nickel, [x - 0.125, -0.011, frontWall - 0.032]);
  wingMirror(b);
  mudguard(p.group, b, axleZ);
  escutcheon(p.group, b);
  const lacquer = b.mesh(enamel, false);
  lacquer.name = '013 • near side';
  p.group.add(lacquer);
}

/** Telescoping tread comes out only with the doors open. The ribbed
 * surface, yellow scuff strip and studs all travel with it. */
export function steps(p: Paint) {
  const moving = new Builder('indexed');
  for (let n = 0; n < 2; n++) {
    const b = n ? p.b : moving;
    const y = -0.161 * (1 - n);
    const x = edge - 0.212 + 0.258 * n;
    ease(b, 0.266, 0.132, 1.436, 0.021, '#28252b', [x, y - 0.073, doorCenter]);
    ease(b, 0.055, 0.032, 1.447, 0.007, '#be7a1b', [x - 0.108, y - 0.004, doorCenter]);
    b.box(0.033, 0.009, 1.391, '#efad36', [x - 0.115, y + 0.009, doorCenter]);
    b.box(0.241, 0.008, 1.377, frame, [x + 0.006, y - 0.003, doorCenter]);
    b.box(0.009, 0.012, 1.398, nickel, [x - 0.131, y - 0.066, doorCenter]);
    for (let i = 0; i < 7; i++) b.box(0.013, 0.013, 1.378, '#484444', [x - 0.071 + i * 0.03, y + 0.003, doorCenter]);
    for (let i = 0; i < 9; i++)
      b.cyl(0.008, 0.008, 0.009, chrome, [x - 0.135, y - 0.034, doorCenter - 0.634 + i * 0.158], axle, 6);
  }
  const tread = moving.mesh(enamel, false);
  tread.name = 'Boarding tread';
  p.group.add(tread);
  return (angle: number) => {
    tread.position.x = 0.344 * (1 - smooth(0.024, 1.07, angle));
  };
}
