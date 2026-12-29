import { finish } from './assembly';
import { Rng } from '../core/math';
import { plate, ease } from '../core/joinery';
import { Paint, PI, half, beam, curve, ink, iron, rust, wood, brass, sign, gold, pool, halo } from '../inside/art';
import { deck } from './hoist';
import { Planks } from './planks';

const timber = '#774232',
  starboard = '#197473',
  port = '#9f332c',
  grey = '#3c3540';
const rope = '#b88758',
  stain = '#472731',
  cream = '#ffd48b';
const sides = [-1, 1];

function pillarBox() {
  const p = new Paint(),
    { b, l } = p;
  const red = '#c83229',
    wine = '#8e1f2c';
  const ring = (y: number, r: number, h: number, color: string) => b.cyl(r, r, h, color, [0, y, 0], undefined, 28);
  b.lathe(
    [
      [0, 0],
      [0.402, 0],
      [0.419, 0.036],
      [0.427, 0.134],
      [0.378, 0.153],
      [0.336, 0.226],
      [0.334, 1.374],
      [0.376, 1.389],
      [0.379, 1.459],
      [0.41, 1.51],
      [0.408, 1.55],
      [0.35, 1.623],
      [0.212, 1.721],
      [0.036, 1.76],
      [0, 1.762],
    ],
    red,
    undefined,
    undefined,
    26,
  );
  ring(0.063, 0.426, 0.119, ink);
  ring(0.139, 0.419, 0.051, brass);
  ring(0.212, 0.36, 0.063, wine);
  ring(0.334, 0.346, 0.051, '#eb5a31');
  ring(1.376, 0.386, 0.069, wine);
  ring(1.426, 0.391, 0.031, brass);
  ring(1.507, 0.421, 0.063, red);
  ring(1.536, 0.438, 0.028, '#e9733d');
  ring(1.746, 0.116, 0.054, brass);
  for (let j = 0; j < 31; j++) {
    const a = ((j + 0.5) * 2 * PI) / 31;
    b.cyl(0.013, 0.013, 0.909, wine, [0.332 * Math.sin(a), 0.795, 0.332 * Math.cos(a)], undefined, 5);
  }
  // The retrieval door hinges open on the left.
  plate(b, 0.483, 0.796, 0.092, 0.054, wine, [0, 0.767, 0.27]);
  plate(b, 0.456, 0.76, 0.075, 0.047, red, [0, 0.768, 0.302]);
  for (const y of [0.489, 0.852]) {
    b.cyl(0.019, 0.02, 0.106, brass, [-0.224, y, 0.338]);
    b.cyl(0.014, 0.017, 0.027, wine, [-0.224, y, 0.338]);
  }
  b.cyl(0.034, 0.035, 0.023, ink, [0.171, 0.679, 0.343], [half, 0, 0]);
  b.cyl(0.026, 0.027, 0.026, brass, [0.171, 0.679, 0.347], [half, 0, 0]);
  b.box(0.006, 0.018, 0.007, ink, [0.171, 0.676, 0.358]);
  sign(p.group, { text: 'POST', pos: [0, 0.943, 0.343], bg: '#c6342c', fg: '#ffedba', w: 0.384, h: 0.162 });
  sign(p.group, {
    text: 'COLLECTION',
    sub: 'ON  THE  HOUR',
    pos: [-0.016, 0.681, 0.343],
    bg: '#efd7a1',
    fg: '#3c2630',
    w: 0.247,
    h: 0.176,
  });
  plate(b, 0.543, 0.217, 0.123, 0.068, '#861920', [0, 1.211, 0.284]);
  plate(b, 0.502, 0.157, 0.061, 0.054, brass, [0, 1.217, 0.327]);
  plate(b, 0.463, 0.107, 0.032, 0.042, '#311728', [0, 1.211, 0.349]);
  ease(b, 0.596, 0.052, 0.221, 0.017, wine, [0, 1.318, 0.33], [0.071, 0, 0]);
  ease(b, 0.603, 0.021, 0.053, 0.008, brass, [0, 1.301, 0.417]);
  l.cyl(0.059, 0.059, 0.109, '#ffc97f', [0, 1.812, 0], undefined, 10, 2.11);
  b.cone(0.1, 0.083, wine, [0, 1.905, 0], undefined, 10);
  halo(p.group, [0, 1.824, 0.019], 1.011, gold, 0.448);
  pool(p.group, 0, 0, 1.62, 1.32, ink, 0.8);
  return p.finish();
}

function buffer(p: Paint, floor: Planks, x: number, z: number, colour: string) {
  const { b, l } = p;
  if (Math.abs(x) < 1.6) {
    // Light the busy corners of the quay. Leave the inner handrails
    // dark behind the recipients, with turned caps on the posts.
    b.cyl(0.083, 0.097, 0.156, iron, [x, 0.077, z], undefined, 9);
    b.cyl(0.047, 0.074, 0.77, colour, [x, 0.489, z], undefined, 9);
    for (const y of [0.162, 0.467, 0.838])
      b.cyl(0.08, 0.084, 0.082, brass, [x, y, z], undefined, 10);
    b.ball(0.066, brass, [x, 0.876, z], 1, 8);
    floor.shadow(x, z, 0.267, 0.231, 0.848);
    return;
  }
  b.cyl(0.193, 0.197, 0.193, ink, [x, 0.096, z]);
  b.cyl(0.129, 0.184, 0.724, colour, [x, 0.491, z], undefined, 15);
  b.cyl(0.193, 0.208, 0.199, iron, [x, 0.84, z]);
  b.cyl(0.179, 0.197, 0.044, brass, [x, 0.948, z]);
  b.cyl(0.134, 0.139, 0.058, ink, [x, 0.984, z]);
  l.cyl(0.126, 0.131, 0.183, '#ffce6b', [x, 1.094, z], undefined, 13, 2.216);
  b.cyl(0.132, 0.183, 0.104, colour, [x, 1.228, z]);
  b.ball(0.041, gold, [x, 1.294, z], 1, 7);
  for (let j = 0; j < 6; j++) {
    const u = (j * PI) / 3;
    b.cyl(0.012, 0.012, 0.232, iron, [x + Math.cos(u) * 0.134, 1.094, z + Math.sin(u) * 0.134], undefined, 5);
  }
  for (let j = 0; j < 4; j++)
    b.torus(0.163 - 0.003 * j, 0.026, rope, [x, 0.337 + j * 0.044, z], [half, 0.17 * j, 0.027]);
  floor.shadow(x, z, 0.446, 0.376, 0.969);
  halo(p.group, [x, 1.085, z], 1.211, '#ffac63', 0.388);
}

function fenders(p: Paint) {
  const { b } = p;
  for (let j = 0; j <= 12; j++) {
    const x = -3.58 + 0.633 * j;
    b.box(0.139, 0.73, 0.427, iron, [x, -0.518, -5.523], [0, 0, 0.014]);
    b.box(0.177, 0.117, 0.436, brass, [x, -0.276, -5.523]);
    for (const h of [-0.593, -0.417]) b.cyl(0.029, 0.039, 0.031, brass, [x, h, -5.291], [half, 0, 0], 8);
  }
  for (let i = 0; i < 3; i++) {
    const x = -3.076 + i * 3.239,
      z = -5.118;
    b.torus(0.284, 0.091, '#292338', [x, -0.772, z]);
    b.torus(0.239, 0.049, grey, [x, -0.772, z + 0.033]);
    for (const side of sides)
      beam(b, [x + 0.198 * side, -0.571, z + 0.048], [x + 0.307 * side, -0.068, z - 0.274], 0.038, rope);
  }
}

export function* buildWharf() {
  const p = new Paint(),
    { b } = p,
    rng = new Rng(9283);
  const weather = ['#ab6846', '#b27451', '#965739', '#975439', '#a66345', '#ae7653', '#8e5238'];
  const floor = new Planks(-0.002);
  const cuts: [number, number, number, number, string][] = [];
  const board = (x: number, z: number, w: number) => {
    cuts.push([x, z, w, 0.276, rng.pick(weather)]);
    for (const d of sides) {
      for (const v of [-0.071, 0.071])
        b.cyl(0.016, 0.016, 0.009, grey, [x + (w / 2 - 0.131) * d, -0.002, z + v], undefined, 6);
      const length = rng.range(0.087, 0.363);
      b.box(length, 0.008, 0.009, '#b67b4c', [x + (w * 0.37 - length * 0.6) * d, -0.004, z + 0.104 * d]);
    }
  };
  for (let j = 0; j < 31; j++) {
    const z = -5.471 - 0.283 * j;
    if (j < 16) {
      const seam = 0.237 + ((j % 3) - 1) * 1.874;
      board((-3.736 + seam) * 0.5, z, 3.723 + seam);
      board((4.329 + seam) * 0.5, z, 4.316 - seam);
    } else board(0, z, 3.185);
  }
  b.box(8.28, 0.294, 0.293, iron, [0.296, -0.226, -5.491]);
  b.box(8.273, 0.059, 0.309, brass, [0.296, -0.084, -5.49]);
  b.box(7.934, 0.241, 4.167, stain, [0.302, -0.212, -7.7]);
  yield;
  for (const side of sides) {
    const out = side < 0 ? -3.616 : 4.164,
      colour = side < 0 ? port : starboard;
    for (const x of [out, side * 1.414]) {
      b.box(0.216, 0.448, 7.937, timber, [x, -0.277, -9.422]);
      b.box(0.255, 0.073, 7.906, ink, [x, -0.473, -9.437]);
      beam(b, [x, -0.427, -6.313], [x, -3.813, -13.367], 0.137, iron);
      beam(b, [x, -0.404, -9.171], [x, -4.483, -13.538], 0.129, wood);
    }
    // Short guard ropes stop at the crane's opening. The tail of
    // the transfer trolley clears the nearest post by half a metre.
    const inner = side < 0 ? -2.097 : 1.876;
    for (const x of [out, inner]) buffer(p, floor, x, -5.677, colour);
    for (const h of [0.751, 0.541])
      curve(
        b,
        [
          [out, h, -5.677],
          [(inner + out) * 0.5, h - 0.148, -5.677],
          [inner, h, -5.677],
        ],
        0.023,
        rope,
        13,
      );
    for (const [x0, z0, x1, z1] of [
      [out, -5.677, out, -7.539],
      [out, -7.539, out, -9.62],
      [out, -9.62, side * 1.524, -9.62],
      [side * 1.524, -9.62, side * 1.524, -11.751],
      [side * 1.524, -11.751, side * 1.524, -13.413],
    ]) {
      buffer(p, floor, x1, z1, colour);
      for (const y of [0.467, 0.838]) beam(b, [x0, y, z0], [x1, y, z1], 0.028, brass);
    }
    b.box(0.06, 0.006, 3.337, cream, [side * 1.061, 0, -11.808]);
    b.box(0.037, 0.006, 3.337, rust, [side * 1.171, 0, -11.808]);
    yield;
  }
  fenders(p);
  const box = pillarBox();
  box.position.set(-2.926, 0, -8.225);
  box.rotation.y = 0.431;
  p.group.add(box);
  floor.shadow(-2.926, -8.225, 0.574, 0.591);
  floor.shadow(3.245, -7.113, 0.961, 0.834);
  floor.shadow(-0.217, -6.583, 0.941, 0.574, 0.438);
  floor.shadow(0.907, -7.224, 0.61, 0.808);
  for (const cut of cuts) floor.board(...cut);
  p.group.add(floor.finish());
  const root = p.finish();
  root.position.y = deck;
  return root;
}

export function wharf() {
  return finish(buildWharf());
}
