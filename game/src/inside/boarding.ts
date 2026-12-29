import * as T from 'three';
import { bodywork, steps } from './bodywork';
import { cockpit } from '../bus/cockpit';
import { rolledVisor } from '../bus/trim';
import { type VisorCard, visorClip } from '../bus/postcard';
import { smooth } from '../core/math';
import { Paint, PI, half, sign, brass, iron, ink, beam, pool } from './art';
import { press } from './fare';
import { aisleX, boardingEdge, doorCenter, frontWall } from './layout';

const rubber = '#1d2629',
  white = '#eddbb9',
  scarlet = '#98332b',
  metal = '#918c7d',
  yellow = '#d39b33';
const x0 = aisleX(frontWall);

function entrance(parent: T.Group, d: number) {
  const panel = new Paint();
  const { b } = panel;
  const z = -d * 0.372;
  b.box(0.064, 0.54, 0.756, scarlet, [0, 0.235, z]);
  b.box(0.088, 0.041, 0.755, metal, [0, 0.047, z]);
  b.box(0.073, 0.032, 0.755, white, [0, 0.413, z]);
  b.box(0.063, 0.182, 0.752, white, [0, 2.136, z]);
  b.box(0.093, 0.051, 0.756, rubber, [0, 2.05, z]);
  b.box(0.083, 0.035, 0.733, rubber, [0, 0.518, z]);
  for (const edge of [-1, 1]) {
    b.box(0.074, 2.294, 0.078, rubber, [0, 1.091, z + edge * 0.339]);
    b.box(0.079, 2.19, 0.028, metal, [0, 1.091, z + edge * 0.312]);
    const f = edge === d ? 0 : 0.64;
    for (const y of [0.36, 1.812]) {
      b.cyl(0.023, 0.023, 0.13, metal, [-0.039, y, -d * f]);
      b.box(0.023, 0.061, 0.105, rubber, [-0.036, y, -d * (f + 0.042)]);
    }
  }
  for (const y of [0.582, 1.568]) {
    b.cyl(0.014, 0.014, 0.103, metal, [0.076, y, z - d * 0.201], [0, 0, half], 9);
    b.box(0.021, 0.078, 0.047, rubber, [0.047, y, z - d * 0.201]);
  }
  b.cyl(0.016, 0.017, 1.047, yellow, [0.118, 1.074, z - d * 0.201], undefined, 9);
  for (const y of [0.633, 1.493]) b.cyl(0.02, 0.02, 0.038, rubber, [0.118, y, z - d * 0.201]);
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.62, 1.508),
    new T.MeshBasicMaterial({
      color: '#567581',
      transparent: true,
      opacity: 0.174,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  glass.rotation.y = half;
  glass.position.set(0, 1.292, z);
  const leaf = panel.finish();
  leaf.add(glass);
  leaf.position.set(x0 - 1.239, 0, doorCenter + d * 0.751);
  parent.add(leaf);
  return leaf;
}
function controls(p: Paint) {
  const { b, l } = p,
    z = frontWall - 0.145;
  const print = press(p);
  const seat = x0 + 0.894;
  const controls = cockpit();
  controls.root.position.set(seat, 0, 26.112);
  controls.root.rotation.y = Math.PI;
  controls.update(1 / 60, 0, 1, 0, 0, 1, 0);
  p.group.add(controls.root);
  b.box(0.62, 0.549, 0.076, '#374546', [seat, 0.295, boardingEdge + 0.043]);
  b.box(0.614, 0.017, 0.081, '#bd8d4e', [seat, 0.562, boardingEdge + 0.043]);
  b.box(0.601, 0.023, 0.091, '#412a26', [seat, 0.583, boardingEdge + 0.043]);
  b.box(2.49, 0.084, 0.183, ink, [x0, 0.872, z + 0.074]);
  b.box(2.518, 0.846, 0.104, scarlet, [x0, 0.419, frontWall - 0.051]);
  b.box(2.56, 0.361, 0.121, white, [x0, 2.251, frontWall - 0.087]);
  b.box(0.074, 1.249, 0.094, rubber, [x0 + 0.064, 1.508, frontWall - 0.064]);
  for (const side of [-1, 1]) {
    b.box(0.103, 2.437, 0.118, rubber, [x0 + side * 1.208, 1.201, frontWall - 0.104]);
    beam(
      b,
      [x0 + 0.584 * side, 0.893, frontWall + 0.047],
      [x0 + 0.737 * side, 1.448, frontWall + 0.049],
      0.009,
      rubber,
    );
    b.cyl(0.01, 0.01, 0.574, rubber, [x0 + 0.753 * side, 1.391, frontWall + 0.041], [0.004, 0, -0.14], 8);
  }
  // Destination blind seen from the street. A plain fleet number on the cab side.
  sign(p.group, {
    text: '13  CLOCKTOWER SQUARE',
    w: 1.772,
    h: 0.243,
    pos: [x0, 2.238, frontWall + 0.019],
    bg: '#16242b',
  });
  sign(p.group, {
    text: 'ALDERWICK   /   013',
    w: 1.113,
    h: 0.172,
    pos: [x0 - 0.063, 2.246, frontWall - 0.161],
    rot: [0, PI, 0],
    bg: '#182d32',
  });
  l.box(0.973, 0.043, 0.176, '#ffdaa1', [x0, 2.329, doorCenter - 0.164], undefined, 1.84);
  const front = new T.Mesh(
    new T.PlaneGeometry(2.351, 1.183),
    new T.MeshBasicMaterial({
      color: '#718593',
      transparent: true,
      opacity: 0.125,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  front.position.set(x0, 1.48, frontWall - 0.058);
  p.group.add(front);
  return print;
}

export function boarding(p: Paint, card: VisorCard) {
  // The vestibule has a higher windscreen and faces the opposite way.
  // The small clip, binding and print are the same size on both set builds.
  const blind = new Paint();
  rolledVisor(blind.b);
  visorClip(blind.b);
  const hinge = blind.finish();
  hinge.add(card.root);
  hinge.rotation.y = PI;
  hinge.position.set(x0, -0.321, frontWall - 5.565);
  p.group.add(hinge);
  const { b, l } = p;
  const print = controls(p);
  const x = x0 - 1.249;
  for (const [i, side] of [-1, 1].entries()) {
    const z = doorCenter + side * 0.78;
    b.box(0.122, 2.573, 0.111, rubber, [x, 1.029, z]);
    b.box(0.123, 0.184, 0.146, '#a59c88', [x, 0.008, z]);
    b.cyl(0.022, 0.022, 1.979, brass, [x + 0.133, 1.02, z + side * 0.036]);
    b.box(0.209, 0.186, 0.054, ink, [x + 0.095, 0.175, z + side * 0.037]);
    for (let j = 0; j < 4; j++) b.cyl(0.011, 0.011, 0.012, metal, [x - 0.069, 0.152 + j * 0.57, z], [0, 0, half], 7);
    b.box(0.112, 0.101, 0.073, iron, [x + 0.14, 2.085, z]);
    if (!i) {
      b.box(0.04, 0.954, 0.221, scarlet, [x - 0.057, 0.388, z - 0.129]);
      b.box(0.035, 0.033, 0.227, brass, [x - 0.062, 0.618, z - 0.129]);
      b.cyl(0.045, 0.05, 0.036, '#c58137', [x - 0.081, 0.741, z - 0.171], [0, 0, half], 10);
    }
  }
  const unfold = steps(p);
  bodywork(p);
  b.box(0.182, 0.274, 1.562, white, [x, 2.323, doorCenter]);
  b.box(0.204, 0.062, 1.598, rubber, [x, 2.187, doorCenter]);
  b.box(0.139, 0.578, 0.112, scarlet, [x, 1.958, frontWall - 0.049]);
  l.box(0.122, 0.038, 1.338, '#ffdaa1', [x - 0.043, 2.18, doorCenter], undefined, 1.92);
  // Kerb reflections sit on the pavement.
  pool(p.group, x - 0.72, doorCenter, 1.81, 2.989, '#f4b26e', 0.24, -0.294, true);
  const left = entrance(p.group, -1),
    right = entrance(p.group, 1);
  return (u: number) => {
    print(u);
    const a = 1.557 * smooth(0.036, 0.262, u) * (1 - smooth(1.11, 1.379, u));
    unfold(a);
    left.rotation.y = a;
    right.rotation.y = -a;
  };
}
