import * as T from 'three';
import type { Builder } from '../../core/builder';
import { smooth } from '../../core/math';
import { loft, rod, surface, twig } from './forms';
import { vapour } from './mist';
import { halos } from './air';
import { tau, tilt, up, type V, type World, type Pin } from './world';

const coal = 0x292337,
  steel = 0x3f4753,
  copper = 0xc7773a,
  brass = 0xf0b952,
  dough = 0xffe0a0,
  wood = 0x793627,
  chestnut = 0x843921,
  wool = 0xffeac6,
  leather = 0x67331e,
  oak = 0x58312c;
const liveries = [
  [0x1b5761, 0x264d68, 0xf2a538, 0xa65538, 0x522937],
  [0xb52f29, 0x203b46, 0xe84724, 0xd48a55, 0x42282c],
  [0x514272, 0x592638, 0x69c1b8, 0xf6b58a, 0xcebeaa],
  [0x28604b, 0x965534, 0x84223d, 0x84412d, 0x211925],
] as const;
type Livery = (typeof liveries)[number];

/** Sleeves are sewn to the elbow. The right hand and the spoon are on
 * one rigid forearm. All points of its bowl stay inside the copper pan. */
export function turnSpoon(time: number) {
  const cycle = time * 0.78;
  return Math.sin(cycle) * (0.24 + 0.109 * Math.sin(cycle * 0.5)) + 0.033 * Math.sin(4 * cycle);
}

function apron(b: Builder, [, coat, wrap]: Livery) {
  for (const s of [-1, 1]) {
    const x = 0.132 * s;
    b.box(0.166, 0.102, 0.306, leather, [x, 0.066, -0.27], [0, s * 0.19, 0]);
    twig(b, coal, [x, 0.09, -0.33], [x, 0.84, -0.371], 0.078, 0.112, 7);
    b.box(0.17, 0.028, 0.32, coal, [x, 0.014, -0.27], [0, s * 0.19, 0]);
  }
  loft(
    b,
    coat,
    [
      [0.663, 0.285, 0.201, 0, -0.349],
      [0.963, 0.233, 0.172, 0, -0.343],
      [1.234, 0.247, 0.168, 0, -0.329],
      [1.402, 0.258, 0.158, 0, -0.302],
      [1.459, 0.14, 0.121, 0, -0.288],
    ],
    10,
  );
  b.box(0.306, 0.453, 0.043, wool, [0, 1.142, -0.152]);
  for (const s of [-1, 1]) {
    const a: V = [s * 0.205, 1.345, -0.306];
    const j: V = s > 0 ? [0.291, 1.133, -0.178] : [-0.252, 1.205, -0.128];
    twig(b, coat, a, j, 0.108, 0.081, 8);
    b.ball(0.083, coat, j, 1, 7);
    b.ball(0.108, coat, a, 1, 7);
    rod(b, [s * 0.132, 1.292, -0.133], [s * 0.201, 1.408, -0.193], 0.022, wool, 5);
  }
  for (let k = 0; k < 3; k++) b.box(0.012, 0.264, 0.017, wrap, [k * 0.04 - 0.04, 1.049, -0.132]);
  b.box(0.153, 0.079, 0.043, wrap, [-0.013, 1.052, -0.115]);
  for (const s of [-1, 1]) b.ball(0.012, brass, [s * 0.124, 1.32, -0.119], 1, 6);
  b.ball(0.172, wrap, [0, 1.446, -0.278], [1.19, 0.53, 0.98], 10);
  b.ball(0.17, wool, [0, 1.464, -0.281], [1.17, 0.19, 0.98], 9);
  b.box(0.115, 0.291, 0.063, wrap, [0.131, 1.329, -0.095], tilt(0.174));
  // Folded cone held open in a mitten. Its rim sits below the eyes.
  twig(b, coat, [0.291, 1.13, -0.178], [0.268, 1.214, 0.035], 0.081, 0.061, 7);
  b.ball(0.071, leather, [0.252, 1.213, 0.057], [1, 0.91, 1.13], 7);
  b.cyl(0.083, 0.012, 0.234, wool, [0.196, 1.245, 0.063], tilt(0.221), 7);
  b.cyl(0.069, 0.069, 0.007, 0xd99d6a, [0.17, 1.361, 0.063], tilt(0.221), 7);
  b.ball(0.032, leather, [0.226, 1.228, 0.112], [1, 0.85, 1.41], 6);
}

function seller(b: Builder, [, , hat, skin, hair]: Livery) {
  b.ball(0.144, skin, [0, 0.114, 0.036], [0.864, 1.08, 0.94], 11);
  b.ball(0.122, hair, [0, 0.084, -0.015], [1.09, 1.041, 1], 9);
  for (const s of [-1, 1]) {
    b.ball(0.032, skin, [s * 0.12, 0.094, 0.039], [0.59, 1.21, 0.93], 7);
    b.ball(0.019, coal, [s * 0.049, 0.121, 0.157], [0.68, 1, 0.53], 7);
    rod(b, [s * 0.024, 0.149, 0.158], [s * 0.078, 0.155, 0.139], 0.009, hair, 6);
    b.ball(0.037, 0xb94f38, [s * 0.075, 0.085, 0.122], [0.82, 0.461, 0.53], 8);
    // Thick knitted cap, pale welt and a soft asymmetric crown.
    b.ball(0.052, hair, [s * 0.082, 0.033, 0.091], [0.758, 1, 0.79], 7);
    b.ball(0.049, hair, [s * 0.037, 0.054, 0.171], [1.014, 0.41, 0.47], 8);
  }
  b.ball(0.028, skin, [0, 0.092, 0.17], [0.86, 0.84, 1], 7);
  b.ball(0.091, hair, [0, 0.024, 0.105], [0.91, 0.84, 0.861], 9);
  b.ball(0.158, hat, [0.005, 0.221, 0.023], [1, 0.81, 1], 10);
  b.cyl(0.161, 0.163, 0.061, hat, [0, 0.195, 0.032], tilt(-0.094), 13);
  b.cyl(0.166, 0.165, 0.016, wool, [0, 0.191, 0.032], tilt(-0.094), 13);
  b.ball(0.057, wool, [0.081, 0.341, -0.024], 1, 9);
}

/**
 * Hammered copper rim, brass wire, vitreous enamel. One unit here is 5 mm.
 * Keep the relief on the two existing cart meshes so even a one-off motif
 * costs no extra material, pass or texture. Outlines face the street (+Z).
 */
function insignia(b: Builder, l: Builder, stop: number) {
  const ink = [0x13253d, 0x361e2b, 0x173437, 0x272047][stop % 4],
    red = 0xef4344,
    wine = 0x9e2839,
    orange = 0xfe813f,
    gold = 0xffbd42,
    ivory = 0xfff2d4,
    ice = 0x91edee,
    sea = 0x29a4c2,
    blue = 0x285692,
    rose = 0xff77a0,
    mint = 0x41b795;
  const sides = [-1, 1];
  function cut(k: number, color: number, ...xy: number[]) {
    const ring = [];
    for (let i = 0; i < xy.length; i += 2) ring.push(new T.Vector2(xy[i], xy[i + 1]));
    const g = new T.BufferGeometry();
    g.setIndex(T.ShapeUtils.triangulateShape(ring, []).flat());
    const xyz = ring.flatMap((p) => [p.x * 0.005, 0.663 + p.y * 0.005, 0.71 + k * 0.002]);
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    // The field and cast edge pick up the street lighting. Lighter inlays
    // retain a little of the brazier colour even on the darkest route.
    const matte = k < 0 || color === ink || color === blue || color === wine || color === wood;
    (matte ? b : l).add(g, color);
  }
  const tile = (k: number, c: number, x: number, y: number, w: number, h: number) =>
    cut(k, c, x, y, x + w, y, x + w, y + h, x, y + h);
  function dot(k: number, c: number, x: number, y: number, r: number, h = r, n = 12) {
    const xy = [];
    for (let i = 0; i < n; i++) xy.push(x + r * Math.cos(tau * i / n), y + h * Math.sin(tau * i / n));
    cut(k, c, ...xy);
  }
  function wire(k: number, c: number, width: number, ...xy: number[]) {
    for (let i = 2; i < xy.length; i += 2) {
      const x = xy[i - 2], y = xy[i - 1], dx = xy[i] - x, dy = xy[i + 1] - y;
      const scale = width * 0.5 / Math.hypot(dx, dy), a = dy * scale, d = dx * scale;
      cut(k, c, x + a, y - d, x - a, y + d, x + dx - a, y + dy + d, x + dx + a, y + dy - d);
    }
  }
  const spark = (x: number, y: number, r: number, color = ivory) => {
    const t = r * 0.23, h = r * 1.28;
    cut(9, color, x - r, y, x - t, y + t, x, y + h, x + t, y + t, x + r, y, x + t, y - t, x, y - h, x - t, y - t);
  };
  const flame = (x: number, y: number) => {
    cut(5, orange, x - 6, y, x - 7, y + 7, x - 3, y + 12, x, y + 21,
      x + 2, y + 10, x + 5, y + 13, x + 7, y + 5, x + 5, y);
    cut(6, gold, x - 3, y, x - 4, y + 4, x, y + 12, x + 4, y + 3, x + 2, y);
  };
  const rim = [-36, -47, 36, -47, 54, -41, 65, -29, 70, -14, 70, 14, 65, 29, 54, 41, 36, 47,
    -36, 47, -54, 41, -65, 29, -70, 14, -70, -14, -65, -29, -54, -41];
  surface(b, copper, rim.length / 2, 2, (u, v) => {
    const i = Math.round(u * rim.length / 2) * 2 % rim.length;
    const r = [0.92, 1, 0.95][2 * v] * 0.005;
    return [rim[i] * r, 0.663 + rim[i + 1] * r, [0.646, 0.682, 0.704][2 * v]];
  });
  cut(-3, brass, ...rim.map((v) => v * 0.95));
  cut(-2, wood, ...rim.map((v) => v * 0.921));
  cut(0, ink, ...rim.map((v) => v * 0.875));
  // Short gouges in the brass trace the top lip. Each of the four
  // corner leaves follows its bevel as it narrows towards the centre.
  cut(-2.5, ivory, -29, 43.4, -2, 44.5, -13, 43.5);
  cut(-2.5, dough, 18, 43.4, 26, 44.5, 32, 43.5);
  for (const s of sides) {
    const y = s * 37;
    cut(1, gold, -3.2, y, 0, y + 2.1, 3.2, y, 0, y - 2.1);
    for (const d of sides) {
      cut(1, brass, 4 * d, y, 9 * d, y + 0.9, 36 * d, y, 9 * d, y - 0.9);
      cut(1, copper, 57 * d, 12 * s, 55 * d, 21 * s, 50 * d, 27 * s, 42 * d, 31 * s, 50 * d, 24 * s);
      cut(2, gold, 56 * d, 12 * s, 54 * d, 20 * s, 51 * d, 23 * s, 52 * d, 18 * s);
    }
  }
  // Two of the old chestnuts survive as the fasteners on every badge.
  for (const x of [-55, 55]) {
    cut(1, copper, x - 6, -2, x - 5, 4, x, 9, x + 5, 4, x + 6, -2, x + 4, -6, x - 4, -6);
    cut(2, dough, x - 5, -2, x + 5, -2, x + 3, -5, x - 3, -5);
    wire(2, gold, 1.7, x - 3.6, 0, x - 2, 4);
    cut(2, wood, x + 2, -2, x + 3, 4, x + 5, 3, x + 6, -2);
    wire(3, ivory, 1.7, x - 2, 4, x, 7);
  }

  if (stop === 6) {
    // Switchback Court. One runaway scooter from the row of eight.
    for (let x = -40; x < 0; x += 16) tile(1, sea, x, 24, 10, 5);
    wire(1, gold, 3, -46, 10, -29, 10);
    wire(1, gold, 2, -49, 2, -34, 2);
    for (const x of [-26, 26]) {
      dot(1, ivory, x, -16, 12);
      dot(2, ink, x, -16, 8);
      dot(3, gold, x, -16, 3.8);
      dot(4, ivory, x - 1, -15, 1.5, 1.5, 5);
    }
    cut(4, red, -43, -10, -36, 2, -30, 7, -12, 7, -6, 0, -6, -6, 13, -6, 19, 12,
      15, 22, 22, 22, 28, 3, 23, 3, 15, -13, -8, -13, -17, -7, -32, -7);
    cut(5, wine, -41, -8, -35, 2, -28, 6, -14, 6, -19, 2, -32, 0);
    cut(5, dough, -28, 7, -27, 12, -8, 12, -4, 9, -7, 7);
    wire(5, ivory, 2.5, 24, -16, 20, -7);
    wire(5, orange, 2, 18, 9, 20, 19);
    wire(5, ivory, 3, 5, 24, 22, 24);
    cut(6, gold, 21, 20, 21, 28, 30, 30, 30, 18);
    cut(5, orange, 14, -7, 22, 0, 32, 0, 40, -8, 30, -5, 22, -5);
    tile(6, ivory, -30, -2, 9, 3);
    spark(40, 17, 6);
  } else if (stop === 10) {
    // Sugar Terminal. A crystal heel and a paper flight.
    cut(1, sea, -35, 20, -15, 6, 4, -8, 21, -4, 38, -10, 41, -17,
      30, -22, 5, -22, -8, -8, -24, 2, -26, -22, -31, -22, -31, 1);
    cut(2, ice, -35, 20, -26, 17, 1, -4, 21, -4, 38, -10, 19, -15, 6, -15, -14, 2, -27, 4);
    cut(3, ivory, -35, 20, -24, 16, -16, 7, -27, 10);
    cut(3, ivory, 3, -5, 14, -5, 9, -13);
    cut(3, sea, -20, 8, -6, 0, 0, -10);
    cut(3, ivory, 15, -4, 23, -6, 12, -13);
    cut(3, blue, 6, -17, 33, -13, 13, -20);
    wire(4, ice, 1.6, -29, -21, -28, -1);
    wire(4, rose, 3, -31, -24, -24, -24);
    wire(4, rose, 3, 6, -24, 30, -24, 41, -18);
    cut(2, ivory, 5, 17, 35, 30, 23, 10, 18, 17);
    cut(3, rose, 16, 18, 35, 30, 17, 11);
    spark(-43, -4, 6, rose);
    spark(-6, 22, 9, rose);
    spark(43, 4, 4, rose);
  } else if (stop === 11) {
    // Warm Window. A thread stretched between two gathered curtains.
    tile(1, blue, -39, -26, 78, 55);
    tile(2, ink, -29, -20, 58, 45);
    tile(3, brass, -44, -26, 88, 5);
    for (const s of sides) {
      cut(4, sea, 4 * s, 28, 40 * s, 28, 36 * s, 6, 42 * s, -21, 30 * s, -21, 33 * s, 5, 18 * s, 13);
      wire(5, ice, 2, 34 * s, 8, 19 * s, 24);
      tile(5, gold, 36 * s - 5, 3, 10, 4);
      dot(4, orange, 22 * s, -10, 6, 6, 8);
      dot(5, ink, 22 * s, -10, 3, 3, 8);
      cut(6, ivory, 4 * s, -4, 22 * s, -4, 20 * s, -15, 16 * s, -20, 9 * s, -20, 6 * s, -15);
      tile(7, gold, s * 13 - 8, -10, 16, 3);
      wire(5, dough, 2, 11 * s, 0, 14 * s, 5, 11 * s, 9);
    }
    wire(8, red, 2.8, -36, 6, -21, 16, -6, 11, 6, 11, 22, 16, 35, 6);
    cut(9, red, -8, 15, -6, 19, -2, 18, 0, 16, 3, 19, 7, 18, 8, 14, 0, 6);
    spark(1, 0, 3);
  } else if (stop === 36) {
    // Warmest Corner. The little mittens left on a sled.
    wire(2, gold, 4, -37, -17, 33, -17, 41, -10);
    wire(2, red, 4, -33, -29, 27, -29, 39, -23);
    for (const s of sides) {
      tile(1, copper, 22 * s - 2, -28, 4, 10);
      cut(3, red, 32 * s, 18, 27 * s, 25, 17 * s, 27, 11 * s, 23, 10 * s, 13, 5 * s, 16,
        s, 11, 5 * s, 2, 18 * s, -10, 31 * s, -6);
      cut(4, wine, 27 * s, 20, 31 * s, 16, 30 * s, -5, 22 * s, -6);
      cut(5, ivory, 12 * s, -6, 31 * s, 2, 34 * s, -7, 15 * s, -15);
      wire(6, copper, 1.8, 17 * s, -10, 31 * s, -4);
      spark(20 * s, 13, 6, dough);
      spark(42 * s, 7, 5, ice);
    }
    spark(1, 28, 6, ice);
    wire(5, dough, 2, 35, -17, 37, -22, 41, -21, 46, -14);
  } else if (stop === 43) {
    // Frost Bridge. A fire catches in the gap between broken planks.
    for (const s of sides) {
      cut(1, copper, 48 * s, -3, 14 * s, -10, 8 * s, -20, 20 * s, -13, 34 * s, -11, 44 * s, -18);
      cut(2, ice, 46 * s, 3, 22 * s, -2, 12 * s, 0, 14 * s, -9, 47 * s, -2);
      tile(3, sea, 34 * s - 2, -22, 5, 18);
      tile(3.5, ivory, 36 * s - 2, -10, 3, 8);
      wire(4, blue, 1.9, 24 * s, -4, 25 * s, -13);
      cut(5, ivory, 20 * s, -8, 26 * s, -8, 22 * s, -15);
      spark(29 * s, 18, 9, ice);
      spark(45 * s, 11, 3);
      wire(4, dough, 3.5, -9 * s, -14, 13 * s, -23);
    }
    cut(4.5, red, -12, -12, -16, 7, -8, 1, -2, 32, 5, 20, 7, 4, 17, 12, 14, -7, 8, -13);
    flame(0, -12);
    wire(3, sea, 3, -30, -27, -19, -30, -1, -28, 13, -31, 27, -27);
  } else if (stop === 52) {
    // December Mobile. A pinned butterfly between a pair of candles.
    for (const s of sides) {
      cut(1, sea, 0, 1, 24 * s, -1, 29 * s, -13, 23 * s, -23, 13 * s, -24, 6 * s, -17);
      cut(2, ice, 0, 2, 8 * s, 17, 20 * s, 27, 33 * s, 31, 32 * s, 16, 26 * s, 4, 13 * s, -5);
      cut(3, blue, 8 * s, 2, 18 * s, 16, 30 * s, 25, 23 * s, 8, 17 * s, 3);
      cut(4, rose, 6 * s, -6, 20 * s, -8, 24 * s, -13, 19 * s, -20, 12 * s, -18);
      tile(4, ivory, s * 40 - 3, -21, 6, 13);
      flame(s * 40, -6);
      wire(5, gold, 2, 0, 9, 4 * s, 21, 10 * s, 24);
      cut(4.5, gold, 13 * s, -11, 19 * s, -14, 16 * s, -18);
      dot(4.5, gold, 6 * s, 8, 2.5, 2.5, 6);
      cut(5, blue, 24 * s, 18, 29 * s, 27, 21 * s, 24);
      spark(17 * s, 9, 4);
    }
    dot(6, gold, 0, -2, 4, 16);
    dot(7, dough, 0, 14, 4, 4, 8);
    spark(0, -29, 5);
  } else if (stop === 68) {
    // Amber Junction. The last traveller has packed light.
    dot(1, ivory, -29, 22, 10);
    dot(2, ink, -24, 25, 9);
    wire(1, gold, 4, -19, 8, -19, 15, -6, 15, -6, 8);
    cut(2, orange, -39, -19, -39, 3, -34, 8, 6, 8, 11, 3, 11, -19, 6, -24, -34, -24);
    tile(3, gold, -37, 0, 44, 6);
    for (const x of [-31, -4]) {
      tile(4, wood, x, -24, 5, 32);
      tile(5, dough, x - 1, -3, 7, 5);
    }
    cut(5, ivory, -22, -9, -12, -6, -10, -14, -20, -17);
    wire(6, sea, 2, -20, -11, -13, -9);
    wire(6, sea, 2, -19, -14, -14, -13);
    // Waist, box and sound hole.
    dot(4, gold, 16, -15, 15, 14, 16);
    dot(5, gold, 25, 0, 10);
    wire(6, copper, 7, 22, -6, 37, 21);
    wire(7, ivory, 1.6, 15, -17, 36, 21);
    cut(8, orange, 30, 18, 36, 29, 45, 23, 38, 14);
    dot(8, ink, 19, -9, 5.7);
    wire(8, copper, 3, 9, -15, 19, -21);
    for (const q of [0, 4]) wire(8, gold, 1.4, 25 + q * 0.5, 4 + q, 30 + q * 0.5, 1 + q);
    dot(9, ivory, 36, 20, 1.6, 1.6, 6);
    dot(9, ivory, 38, 24, 1.6, 1.6, 6);
    spark(12, 22, 7);
    spark(42, -10, 5, ice);
  } else if (stop === 83) {
    // Overnight Press. A folded, ember-edged paper sails to a lit window.
    tile(1, red, 19, 3, 19, 21);
    for (const x of [22, 29]) for (const y of [6, 14]) tile(2, gold, x, y, 5, 7);
    wire(2, ice, 3, 15, 21, 28, 30, 43, 19);
    cut(2, orange, -47, 6, -20, 5, 0, 10, -12, -16, -37, -22, -30, -13, -44, -12, -28, -4);
    cut(3, gold, -34, 0, -22, 0, -10, -10, -26, -14, -20, -6);
    cut(4, ivory, -25, 7, 6, 20, 23, -5, -3, -21);
    cut(5, ice, -3, -21, 23, -5, 30, -8, 1, -26, -9, -23);
    wire(6, ink, 4, -18, 6, 5, 15);
    for (let i = 0; i < 3; i++) wire(6, blue, 2, i * 3, 4 - i * 4, 7 + i * 3, 7 - i * 4);
    cut(6, red, -14, 0, -6, 3, 1, -8, -6, -12);
    wire(7, gold, 2, -46, -5, -41, -5);
    wire(7, orange, 2, -24, -24, -18, -23);
    wire(7, copper, 2, -2, -17, 12, -9);
    spark(-24, 20, 5, gold);
    spark(40, -14, 6);
    spark(-41, 15, 3);
  } else if (stop === 86) {
    // Corner Lamp. First trolley of the winter night.
    wire(1, copper, 4, 30, -25, 30, 24, 12, 24);
    tile(2, copper, 24, -26, 11, 5);
    wire(2, gold, 2, 29, 7, 13, 24);
    cut(2, gold, -18, 11, -10, 25, 0, 25, 7, 11);
    dot(3, ivory, -5, 11, 7, 6);
    for (let i = 0; i < 7; i++) {
      const t = 0.46 * i + 0.19;
      wire(3, gold, 2, -5 + Math.cos(t) * 16, 12 + Math.sin(t) * 16, -5 + Math.cos(t) * 22, 12 + Math.sin(t) * 22);
    }
    wire(3, ivory, 2, -22, -9, -33, 9, -43, 9);
    wire(3, ivory, 2, -5, -9, -15, 2, -39, 2);
    tile(2, ice, -43, -29, 83, 3);
    for (const x of [-28, 7]) {
      dot(3, blue, x, -24, 5, 5, 8);
      dot(4, orange, x, -25, 2.2, 2.2, 6);
    }
    cut(4, sea, -38, -22, -38, -9, -34, -3, 9, -3, 15, -9, 17, -22);
    tile(5, blue, -38, -20, 54, 6);
    for (const x of [-34, -25, -16, 1]) tile(6, dough, x, -13, 6, 7);
    tile(5.5, red, -38, -22, 55, 3);
    tile(6, blue, -9, -19, 9, 13);
    wire(7, ice, 1.6, -4.5, -7, -4.5, -19);
    dot(6, gold, 12, -17, 3, 3, 8);
    spark(42, 4, 6);
    spark(-35, 21, 4);
  } else if (stop === 88) {
    // Coffee for Two. Parallel shafts of sunlight and a pair of gold rings.
    for (let i = 0; i < 3; i++) wire(1, copper, 5, -42 + i * 14, -13, -14 + i * 14, 29);
    dot(2, gold, 23, 18, 13, 13, 16);
    tile(3, ink, 5, 11, 32, 3);
    tile(3, ink, 5, 18, 32, 2);
    dot(3, ivory, 25, -5, 13, 11);
    dot(4, ink, 25, -5, 8, 6);
    dot(4, gold, 1, -23, 35, 5);
    cut(5, ivory, -22, 4, 21, 4, 17, -14, 9, -22, -10, -22, -17, -15);
    dot(6, copper, 0, 4, 21.5, 6, 16);
    dot(7, wood, 0, 3, 17, 3);
    wire(7, dough, 2.6, -7, 11, -3, 17, -6, 22, -3, 30);
    for (const x of [-9, 1]) {
      surface(l, x < 0 ? orange : copper, 16, 1, (u, v) => {
        const r = 8 - 3.2 * v;
        return [(x + r * Math.cos(u * tau)) * 0.005, 0.608 + r * Math.sin(u * tau) * 0.005, x < 0 ? 0.724 : 0.726];
      });
    }
    wire(9, orange, 2.7, -2, -8, -6, -5);
    wire(9, dough, 1.5, -16, -10, -13, -5);
    spark(-36, 13, 6, ice);
    spark(40, 7, 5);
  } else if (stop === 89) {
    // Polar Glass. A skyline caught in the lens of an open envelope.
    cut(1, blue, -38, -22, -38, 4, 0, 28, 38, 4, 38, -22);
    dot(2, gold, 0, 8, 26, 26, 20);
    dot(3, sea, 0, 8, 23, 23, 20);
    for (let i = 0; i < 5; i++) {
      const h = [12, 19, 25, 16, 10][i], x = -17 + 7 * i;
      tile(4, ink, x, -6, 6, h);
      tile(5, ice, x + 1, h - 10, 2, 3);
    }
    wire(6, ivory, 2, -16, 16, -9, 23, -1, 26);
    cut(6, ice, -38, 5, 0, -15, 38, 5, 38, -26, -38, -26);
    cut(7, ivory, -38, -26, -4, -7, 4, -7, 38, -26);
    wire(8, sea, 1.9, -37, -25, -4, -7, 4, -7, 37, -25);
    dot(9, red, 0, -14, 5.5, 5.5, 10);
    dot(10, gold, 0, -14, 2.5, 2.5, 6);
    wire(6, ivory, 1.5, 12, 15, 15, 11);
    spark(-35, 19, 6);
    spark(32, 13, 5);
    spark(46, -5, 3, ice);
  } else if (stop === 91) {
    // The Last Winter. A candle in a shuttered window, roses at the sill.
    for (const s of sides) {
      tile(1, mint, s * 32 - 10, -18, 20, 37);
      for (let i = 0; i < 4; i++) tile(2, ink, s * 32 - 8, -9 + i * 7, 16, 3);
      cut(2, gold, 30 * s, -26, 21 * s, -7, 13 * s, -10, 21 * s, -19);
      cut(4, mint, 22 * s, -21, 41 * s, -12, 38 * s, -23, 32 * s, -27);
      cut(5, red, 11 * s, -20, 11 * s, -8, 21 * s, -12, 27 * s, -6, 33 * s, -10, 31 * s, -21, 23 * s, -27, 15 * s, -25);
      cut(6, wine, 18 * s, -18, 28 * s, -12, 28 * s, -19, 22 * s, -24);
      wire(7, rose, 2, 14 * s, -13, 20 * s, -16, 27 * s, -11);
      cut(7, red, 19 * s, -20, 29 * s, -21, 22 * s, -24);
      cut(7, blue, 26 * s, -25, 35 * s, -18, 33 * s, -22);
      tile(4, sea, s * 32 - 10, 16, 20, 3);
      spark(16 * s, 22, 5);
    }
    dot(1, wine, 0, 18, 14, 15);
    tile(4, dough, -8, -22, 16, 29);
    tile(5, ivory, -5, -22, 4, 25);
    tile(6, brass, -13, -27, 26, 5);
    flame(0, 9);
    wire(7, wood, 2, 0, 7, 1, 15);
  } else if (stop === 92) {
    // Rain Junction. Two tin engines and a single station clock.
    for (const s of sides) {
      for (let i = 0; i < 4; i++) wire(1, sea, 2, s * (24 + i * 6), 11, s * (28 + i * 6), 21);
      tile(1, brass, s * 21 - 23, -28, 46, 3);
      for (const x of [14, 31]) {
        dot(2, ice, x * s, -19, 7, 7, 10);
        dot(3, blue, x * s, -19, 3, 3, 8);
      }
      const tint = s < 0 ? red : sea;
      cut(4, tint, 39 * s, -15, 39 * s, 9, 23 * s, 9, 23 * s, -1, 11 * s, -1, 7 * s, -6, 7 * s, -15);
      tile(5, dough, s * 31 - 4, -2, 8, 8);
      tile(5, orange, 15 * s - 3, -3, 6, 8);
      tile(6, ivory, 15 * s - 5, 4, 10, 3);
      tile(6, ivory, 31 * s - 11, 8, 22, 3);
      wire(6, gold, 3, 6 * s, -10, 36 * s, -10);
      wire(7, ivory, 2.2, 14 * s, -19, 31 * s, -18);
      dot(8, orange, 9 * s, -7, 2.6, 2.6, 6);
    }
    dot(5, gold, 0, 19, 15, 15, 16);
    dot(6, ivory, 0, 19, 12, 12, 16);
    wire(7, ink, 2.8, 0, 28, 0, 19, 6, 16);
  } else if (stop === 104) {
    // Last Walnut. Two crowns rising from the cracked shell on a page.
    for (const s of sides) {
      cut(1, orange, 0, -20, 24 * s, -13, 41 * s, -13, 41 * s, -25, 29 * s, -24, 0, -31);
      cut(2, ivory, 0, -20, 24 * s, -9, 41 * s, -8, 41 * s, -22, 29 * s, -20, 0, -29);
      cut(3, copper, s, -22, 8 * s, -14, 3 * s, -8, 11 * s, -4, 5 * s, 3, 21 * s, 3,
        29 * s, -4, 28 * s, -12, 18 * s, -20);
      cut(4, gold, 13 * s, -16, 19 * s, -9, 16 * s, -4, 20 * s, 0, 25 * s, -4, 24 * s, -11);
      cut(4, gold, 10 * s, 9, 6 * s, 25, 14 * s, 20, 20 * s, 31, 26 * s, 20, 34 * s, 25, 30 * s, 9);
      tile(5, orange, 20 * s - 10, 9, 20, 4);
      dot(5, red, 20 * s, 17, 3, 3, 6);
      wire(5, orange, 2, 11 * s, 0, 17 * s, -6, 13 * s, -10);
      wire(5, orange, 1.6, 19 * s, -17, 22 * s, -12);
      cut(5, blue, 1 * s, -27, 29 * s, -17, 6 * s, -27);
      spark(42 * s, 6, 6, ice);
    }
    spark(0, 12, 6);
  } else if (stop === 109) {
    // Red Thread Depot. A line unwinds from the spool to catch the tram.
    tile(1, brass, -15, -27, 51, 3);
    wire(1, ice, 2.5, -8, 24, 33, 24);
    wire(2, dough, 3, 7, 13, 11, 24, 20, 24, 24, 13);
    cut(3, red, -8, -23, -8, 10, -3, 17, 24, 17, 30, 10, 30, -23);
    tile(4, ivory, -8, 0, 38, 14);
    tile(4, dough, -8, -12, 38, 5);
    for (const x of [-5, 6, 17]) {
      tile(5, ink, x, 2, 10, 10);
      wire(6, ice, 1.7, x + 1, 5, x + 6, 11);
      dot(6, gold, x + 5, -16, 2.5, 2.5, 8);
    }
    tile(2, wine, -5, -26, 30, 5);
    tile(5.5, blue, 5, -23, 11, 12);
    tile(3, red, -40, -14, 20, 27);
    for (let i = 0; i < 4; i++) wire(4, rose, 2.3, -40, 10 - i * 6, -20, 7 - i * 6);
    tile(5, brass, -43, 12, 26, 5);
    tile(5, brass, -43, -18, 26, 5);
    wire(7, red, 3, -32, -4, -28, -25, -19, -29, -6, -28, 1, -33, 29, -32, 39, -19, 39, 4);
    spark(-27, 25, 7);
    spark(40, 11, 6);
  } else if (stop === 112) {
    // Six Windows. Only one path through the snow has any footprints.
    cut(1, ice, -44, -5, -23, -2, -4, -10, 19, -5, 46, -6, 29, -29, -32, -29);
    cut(2, sea, -18, -29, -1, -22, 16, -20, 4, -10, 9, -8, 28, -21, 1, -29);
    tile(3, blue, -11, -11, 40, 26);
    tile(2, wine, 20, 15, 6, 12);
    tile(3, ice, 19, 26, 8, 3);
    cut(3, sea, -17, 15, 9, 30, 35, 15);
    wire(4, ivory, 4, -19, 15, 9, 31, 36, 15);
    for (let j = 0; j < 6; j++) tile(5, gold, -6 + (j % 3) * 11, -7 + 11 * Math.floor(j / 3), 8, 8);
    cut(3, mint, -43, -12, -36, 2, -40, 2, -29, 23, -19, 3, -23, 3, -15, -12);
    wire(4, ivory, 3, -39, 2, -29, 20, -21, 4);
    wire(4, ice, 2.5, -35, 0, -29, 3, -23, 0);
    for (const [x, y] of [[0, -26], [5, -23], [13, -23], [20, -20], [15, -17]]) dot(4, ink, x, y, 2, 1.4, 5);
    wire(5, ivory, 1.8, -34, -6, -29, -3, -21, -6);
    dot(4, ivory, 9, 20, 3, 3, 8);
    spark(-12, 26, 4);
    spark(40, 6, 7);
  } else if (stop === 117) {
    // Calendar Road. Eight dates and a turned corner.
    tile(1, red, -26, -28, 52, 53);
    cut(2, ivory, -26, 12, 26, 12, 26, -10, 10, -25, -26, -25);
    cut(3, gold, 10, -25, 10, -10, 26, -10);
    cut(3, wine, 10, -25, 26, -10, 26, -17, 18, -25);
    for (const s of sides) {
      dot(3, wine, s * 16, 18, 5, 5, 8);
      tile(4, gold, s * 16 - 3, 18, 6, 14);
      tile(5, ivory, s * 16 - 2, 21, 1.4, 10);
      wire(4, sea, 3, s * 31, -6, s * 39, 1, s * 46, -7);
      tile(4, ice, s * 39 - 5, -15, 10, 7);
      spark(s * 38, 15, 6);
    }
    for (let i = 0; i < 8; i++) {
      dot(4, i === 7 ? red : blue, -17 + 11 * (i % 4), 4 - 10 * Math.floor(i / 4), 3.6, 3.6, 8);
    }
  } else if (stop === 120) {
    // Matchbox Pines. The seller has kept Lev's striped soup bowl.
    // The last red match is a spoon. Three firs rise with the steam.
    dot(1, orange, -9, 12, 18, 18, 22);
    dot(2, gold, -9, 12, 14, 14, 18);
    for (const [x, h] of [[-23, 18], [-5, 27], [11, 14]]) {
      const dye = x === -5 ? ink : mint;
      cut(x === -5 ? 3.5 : 3, dye, x - 11, -5, x - 5, h * .32, x - 8, h * .32, x, h,
        x + 8, h * .32, x + 5, h * .32, x + 11, -5);
      wire(4, ice, 1.8, x - 4, h * .52, x, h - 2, x + 4, h * .52);
    }
    wire(4, dough, 4, 19, -6, 34, 18);
    dot(5, red, 35, 19, 5, 6);
    dot(6, ivory, 33.5, 21, 1.4, 1.8, 6);
    cut(5, ivory, -36, -2, 36, -2, 30, -15, 20, -23, 11, -26, -11, -26, -20, -23, -30, -15);
    tile(6, red, -35, -9, 70, 5);
    cut(6, red, -30, -13, 30, -13, 28, -16, -28, -16);
    tile(6, gold, -14, -29, 28, 4);
    spark(-39, 13, 6);
    spark(45, -10, 5, gold);
  } else {
    // Unassigned carts carry the roaster's original mark.
    cut(2, orange, -27, -9, -19, 8, 0, 28, 19, 8, 27, -9, 21, -20, 0, -25, -21, -20);
    cut(3, dough, -23, -11, 23, -11, 18, -19, 0, -23, -18, -19);
    wire(4, gold, 4, -16, 0, -6, 12);
    for (const s of sides) spark(32 * s, 14, 8);
  }
}

function barrow(b: Builder, l: Builder, [trim]: Livery, snow: boolean, stop: number) {
  const rim = 0x371e1a;
  for (const s of [-1, 1]) {
    const x = s * 0.827;
    b.cyl(0.018, 0.018, 0.782, steel, [x, 0.257, 0.285], up, 7);
    for (const z of [0.014, 0.603]) {
      b.torus(0.231, 0.025, rim, [x, 0.256, z]);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        rod(b, [x, 0.256, z], [x + 0.218 * Math.cos(a), 0.256 + 0.218 * Math.sin(a), z], 0.011, copper, 4);
      }
      b.cyl(0.049, 0.044, 0.107, brass, [x, 0.256, z], up, 7);
    }
    b.box(0.061, 1.739, 0.061, oak, [1.031 * s, 1.422, -0.04]);
    // A 2 mm brass sleeve sits above the wood on all four faces.
    b.box(0.065, 0.362, 0.065, brass, [1.031 * s, 1.106, -0.04]);
    twig(b, copper, [1.031 * s, 1.829, -0.047], [1.031 * s, 2.225, 0.426], 0.031, 0.031, 6);
    b.box(0.159, 0.067, 0.817, steel, [0.808 * s, 0.401, 0.286]);
    b.box(0.704, 0.046, 0.051, brass, [s * 0.718, 0.452, 0.689]);
  }
  b.box(2.119, 0.49, 0.721, trim, [0, 0.662, 0.274]);
  for (const y of [0.417, 0.521, 0.829]) b.box(2.151, 0.042, 0.749, copper, [0, y, 0.27]);
  for (let i = 0; i < 15; i++) b.box(0.016, 0.29, 0.031, wood, [i * 0.143 - 1.001, 0.682, 0.64]);
  b.box(2.29, 0.071, 0.863, wood, [0, 0.928, 0.271]);
  b.box(2.307, 0.019, 0.887, brass, [0, 0.966, 0.272]);
  insignia(b, l, stop);
  // The plate, fire ring, and two rows already cut with a cross.
  b.cyl(0.309, 0.312, 0.073, coal, [-0.252, 1.005, 0.347], undefined, 14);
  l.cyl(0.318, 0.306, 0.023, 0xff7437, [-0.252, 1.022, 0.347], undefined, 16, 2.5);
  b.cyl(0.339, 0.319, 0.04, copper, [-0.252, 1.053, 0.347], undefined, 14);
  b.cyl(0.318, 0.314, 0.013, 0x441f17, [-0.252, 1.072, 0.347], undefined, 14);
  for (let i = 0; i < 32; i++) {
    const t = i * 2.39996,
      r = 0.272 * Math.sqrt((i + 0.43) / 32),
      x = -0.252 + r * Math.sin(t),
      z = 0.347 + r * Math.cos(t);
    b.ball(0.042, i % 3 ? chestnut : wood, [x, 1.092, z], [1, 0.78, 1], 6);
    b.box(0.039, 0.011, 0.014, dough, [x, 1.123, z], [0, t, 0]);
  }
  // Four brass ferrules on a trestle catch the cones just below
  // the fold. Five millimetres separate the paper tip from the board.
  for (const s of [-1, 1]) {
    b.box(0.807, 0.019, 0.018, oak, [0.582, 1.129, 0.471 + s * 0.068]);
    for (const x of [0.194, 0.965]) {
      b.box(0.019, 0.162, 0.022, copper, [x, 1.055, 0.471 + s * 0.068]);
      b.ball(0.016, brass, [x, 1.139, 0.471 + s * 0.068], 1, 5);
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 0.296 + k * 0.19;
    b.cyl(0.09, 0.012, 0.256, k % 2 ? wool : dough, [x, 1.111, 0.471], tilt(-0.086), 8);
    b.cyl(0.093, 0.09, 0.021, k % 2 ? copper : chestnut, [x + 0.009, 1.219, 0.471], tilt(-0.086), 8);
    b.torus(0.064, 0.008, brass, [x + 0.002, 1.129, 0.471], up);
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + k;
      b.ball(
        0.046,
        i % 2 ? wood : chestnut,
        [x + 0.01 + 0.047 * Math.cos(a), 1.237, 0.471 + 0.047 * Math.sin(a)],
        [1, 0.77, 1],
        7,
      );
    }
    b.ball(0.042, chestnut, [x + 0.01, 1.277, 0.471], [1, 0.82, 1], 7);
    b.box(0.043, 0.007, 0.011, dough, [x + 0.01, 1.309, 0.471], [0, k * 0.9, 0]);
  }
  // Strips laid across a ridge instead of a flat rectangle.
  const sheet = Math.hypot(0.66, 0.223);
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * 0.166,
      color = j % 2 ? trim : wool;
    for (const d of [-1, 1]) {
      b.box(0.167, 0.036, sheet, color, [x, 2.251, 0.146 + d * 0.33], [0.326 * d, 0, 0]);
      if (snow) b.box(0.167, 0.019, sheet * 0.97, 0xd2ecff, [x, 2.285, 0.142 + d * 0.322], [0.326 * d, 0, 0]);
      b.box(0.167, 0.119, 0.019, color, [x, 2.087, 0.146 + d * 0.659]);
      b.cyl(0.082, 0.082, 0.022, color, [x, 2.032, 0.146 + d * 0.661], up, 8);
    }
    if (j % 2 === 1) l.ball(0.033, dough, [x, 1.943, 0.769], 1, 6, 2.31);
  }
  b.box(2.43, 0.047, 0.041, brass, [0, 1.992, 0.75]);
  b.box(2.414, 0.068, 0.101, wood, [0, 2.293, 0.155]);
}

export function chestnuts(w: World, sites: Pin[]) {
  const palette = liveries[(w.place.number + Math.floor(w.place.number / 10)) % 4];
  const snow = w.setting.ground[0] === 'snow';
  w.piece('Chestnut cart', sites, (b, l) => {
    apron(b, palette);
    barrow(b, l, palette, snow, w.place.number);
    // Hanging hurricane lamp and the extra stack of rolled paper.
    for (const s of [-1, 1]) {
      const x = s * 0.978;
      rod(b, [x, 2.104, 0.607], [x, 1.867, 0.607], 0.011, steel, 5);
      b.cyl(0.048, 0.135, 0.109, copper, [x, 1.834, 0.607], undefined, 7);
      l.cyl(0.077, 0.091, 0.259, dough, [x, 1.675, 0.607], undefined, 8, 2.321);
      b.cyl(0.109, 0.077, 0.059, brass, [x, 1.535, 0.607], undefined, 8);
      for (const j of [-1, 1]) rod(b, [x + j * 0.094, 1.55, 0.607], [x + j * 0.081, 1.804, 0.607], 0.009, coal, 4);
    }
    b.box(0.33, 0.111, 0.2, wood, [0.738, 1.013, 0.005]);
    for (let i = 0; i < 5; i++) {
      const x = 0.627 + i * 0.057;
      b.cyl(0.041, 0.006, 0.226 + 0.017 * (i % 2), i % 2 ? wool : dough, [x, 1.151, 0.022], tilt(-0.29), 7);
    }
  });
  w.piece('The winter seller', w.offset(sites, 0, 1.481, -0.275), (b) => seller(b, palette), {
    motion: (w, o, f) => {
      const head = smooth(0.22, 0.71, Math.sin(0.591 * w.t + f));
      o.rotation.order = 'YXZ';
      o.rotation.x = 0.346 - 0.356 * head;
      o.rotation.y = -0.38 + head * (0.34 + 0.413 * Math.sin(0.792 * w.t)) + turnSpoon(w.t + f) * 0.297;
      o.rotation.z = 0.062 * Math.cos(0.91 * w.t + f);
    },
  });
  w.piece(
    'Chestnut spoon',
    w.offset(sites, -0.252, 1.205, -0.128),
    (b) => {
      twig(b, palette[1], [0, 0, 0], [0, 0.075, 0.229], 0.079, 0.063, 8);
      twig(b, palette[2], [0, 0.063, 0.194], [0, 0.075, 0.232], 0.072, 0.071, 8);
      b.ball(0.068, leather, [0, 0.072, 0.264], [0.967, 1, 1.274], 8);
      b.ball(0.032, leather, [0.048, 0.098, 0.297], 1, 6);
      rod(b, [0, 0.11, 0.197], [0, -0.067, 0.457], 0.014, copper, 6);
      b.ball(0.073, brass, [0, -0.064, 0.485], [1, 0.184, 1.177], 8);
    },
    {
      motion: (w, o, f) => {
        o.rotation.y = turnSpoon(w.t + f);
      },
    },
  );
  const plate = w.offset(sites, -0.253, 1.132, 0.385);
  vapour(w, 'Fresh from the brazier', plate, wool, 0.447, 0.91, 0.355, undefined, false, 78);
  w.glow(w.offset(sites, 0, 1.626, 0.443), 0xffc68e, 3.4, () => 0.93);
  halos(
    w,
    [-1, 1].flatMap((s) => w.offset(sites, s * 0.978, 1.671, 0.61)),
    0xffbe5e,
    0.867,
    1.135,
    0.174,
    undefined,
    91,
  );
}
