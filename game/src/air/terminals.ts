import * as T from 'three';
import { Landscape, type Point } from '../core/scenery';
import { Rng } from '../core/math';
import { Paint, PI, half, pool, halo, milk, brass, ink, iron, gold, sign, beam } from '../inside/art';
import { harbourLight, sweeper } from '../world/beacon';
import { clockFace } from '../inside/station';
import { door, windowBay, roof, home, fence, chimney, lamp } from './houses';
import { headland, fir, orchard, tuft } from './uplands';
import { letters } from './courier';
import { abutment } from './abutment';
import { dockworks } from './dockworks';

const { sin, cos } = Math;
const sides = [-1, 1],
  tau = 2 * PI;
const green = '#12424b',
  vino = '#912c31',
  oak = '#793c29',
  cream = '#f6d28c';
type Animation = (t: number) => void;
type Plant = (x: number, z: number, h: number) => void;
const rock = ['#736152', '#6c5452', '#5a4758'];

function forecourt(p: Landscape, rng: Rng, zone: number) {
  const { b } = p;
  const slabs = [
    ['#b76947', '#945335', '#c97c52', '#d48154'],
    ['#88797a', '#897679', '#b3967e', '#c6b088'],
    ['#654453', '#77565f', '#695570', '#79707e'],
  ][zone];
  // A central line of dressed stone connects the door to the pier. A
  // parallel path runs around it so the yard stays usable on a wet day.
  for (let i = 0; i < 27; i++) {
    const z = 9.005 - i * 0.324;
    for (let j = -2; j <= 2; j++) b.block([0.586 * j, 0.001, z], [0.573, 0.064, 0.316], rng.pick(slabs));
    if (i === 1 || i === 22) b.block([0, 0.036, z], [2.921, 0.024, 0.096], brass);
  }
  for (const d of sides) {
    b.block([1.516 * d, 0.009, 4.753], [0.121, 0.077, 8.688], cream);
    for (let i = 0; i < 22; i++) {
      const x = (1.842 + i * 0.456) * d;
      b.block([x, 0.006, 3.414], [0.447, 0.052, 1.419], rng.pick(slabs));
      if (i % 3 === 0) b.block([x, 0.021, 4.177], [0.431, 0.059, 0.082], cream);
    }
    const fencepost = zone === 0 ? '#edcf8d' : zone === 1 ? '#245456' : '#57314b';
    fence(p, [d * 1.764, 0, 8.73], [d * 4.087, 0, 8.426], 2, 0.826, fencepost, zone ? brass : oak);
    fence(p, [d * 1.764, 0, 8.73], [d * 1.764, 0, 5.222], 3, 0.826, fencepost, zone ? brass : oak);
    const lampX = d * 2.971;
    lamp(p, lampX, 7.112, 1.81);
    halo(p.root, [lampX, 2.091, 7.151], 1.91, '#ffbb60', 0.238);
    pool(p.root, lampX, 7.118, 2.63, 2.296, gold, 0.19, 0.042, true);
    pool(p.root, lampX, 7.118, 1.13, 0.936, ink, 0.706, 0.041);
    for (let k = 0; k < 113; k++) {
      const x = d * rng.range(2.127, 10.47),
        z = rng.range(4.45, 8.082);
      if (Math.hypot(x / 14.6, z / 8.027) > 1) continue;
      const h = rng.range(0.117, 0.455);
      const flowers =
        zone === 0
          ? ['#f65928', gold, '#fff3d7']
          : zone === 1
            ? ['#f6b826', '#ffc953', '#ff7049']
            : ['#7cb2ff', '#924d84', '#e4926d'];
      if (zone === 1 && rng.chance(0.411)) {
        b.clump([x, 0, z], [h * 1.419, h, h * 1.118], rng.pick(rock), [rng.next(), z, 0.21]);
        continue;
      }
      tuft(p, rng, x, 0, z, h, ['#1e5e3f', '#378856', '#86a83d']);
      if (rng.chance(0.64)) {
        const a: Point = [x + 0.074, h + 0.196, z];
        b.rail([x, 0, z], a, 0.018, '#285633');
        const tone = rng.pick(flowers);
        for (let i = 0; i < 5; i++) {
          const u = (tau * i) / 5;
          b.clump([a[0] + 0.071 * sin(u), a[1] + 0.069 * cos(u), a[2]], [0.047, 0.058, 0.038], tone, [0.432, 0, -u]);
        }
        b.clump(a, [0.061, 0.061, 0.053], gold);
      }
    }
  }
  // The passenger sees the name across the courtyard before docking.
  pool(p.root, 0, 1.416, 22.81, 5.613, ink, 0.735, 0.04);
}
function plaque(p: Landscape, zone: number, y: number, z: number, w: number) {
  const { b } = p;
  const h = 0.932;
  const shade = [green, '#17354a', '#742634'][zone];
  b.block([0, y, z], [w + 0.068, h + 0.063, 0.172], brass);
  sign(p.root, {
    text: letters[zone].place.toUpperCase(),
    pos: [0, y, z + 0.089],
    w,
    h,
    fg: '#fff0bf',
    bg: shade,
    light: 1.14,
  });
  for (const x of sides) b.rail([x * w * 0.446, y - 0.124, z], [x * w * 0.446, y - 0.441, z - 0.817], 0.071, iron);
}
function apple(p: Landscape) {
  const { b } = p;
  for (const d of sides)
    b.round([d * 0.169, 0, 0.016], [0.313, 0.396, 0.172], d < 0 ? '#b52127' : '#ea422a', [0, 0, -0.113 * d]);
  b.rail([0, 0.209, 0.11], [0.081, 0.559, 0.11], 0.048, oak, 7);
  b.clump([0.217, 0.446, 0.111], [0.214, 0.079, 0.069], '#63a83c', [0, 0, 0.312]);
}
function school(p: Landscape, _rng: Rng, plant: Plant): Animation {
  const { b } = p;
  const trim = '#5c2a2b';
  // Twin classroom wings flank a taller stair tower.
  for (const d of sides) {
    p.place([d * 5.323, 0, -1.786], 0, () => {
      b.block([0, 3.446, 0], [6.123, 6.892, 6.042], '#dfac6e', undefined, 0.792);
      b.block([0, 0.367, 0], [6.217, 0.741, 6.183], trim);
      for (const y of [0.754, 3.376, 6.347, 6.591]) b.block([0, y, 0], [6.314, 0.168, 6.186], trim);
      for (let i = -1; i <= 1; i++) {
        for (let j = 0; j < 2; j++) {
          const y = 1.96 + j * 2.859;
          windowBay(p, i * 1.742, y, 3.022, 1.219, 1.848, trim, (i + d + j) % 3 !== 0, true);
          p.place([3.06 * d, 0, 0], d * half, () => windowBay(p, i * 1.732, y, 0, 1.224, 1.818, trim, i !== 0, true));
        }
      }
      for (const s of sides) {
        b.block([s * 2.859, 3.451, 3.067], [0.171, 6.908, 0.205], trim);
        for (let i = 0; i < 12; i++) b.block([s * 2.853, 0.631 + 0.5 * i, 3.19], [0.284, 0.179, 0.051], '#ac5739');
      }
      roof(p, 6.893, 6.151, 6.04, 3.168, 0, true);
      chimney(p, d * 0.922, 7.74, -1.179, 2.772, 0);
      p.place([0, 7.916, 3.108], 0, () => apple(p), 0.861);
    });
    p.place([d * 8.164, 0, 2.5], d * -0.244, () => {
      for (const x of sides) {
        b.block([x * 1.17, 0.269, 0], [0.154, 0.527, 0.507], trim);
        b.rail([x * 1.17, 0.21, -0.13], [x * 1.17, 1.192, -0.296], 0.088, ink);
      }
      for (let i = 0; i < 4; i++) b.block([0, 0.571, (i - 1.5) * 0.131], [2.833, 0.074, 0.126], oak);
      for (let i = 0; i < 2; i++)
        b.block([0, 0.858 + 0.177 * i, -0.241 - 0.028 * i], [2.83, 0.127, 0.092], '#b45a31', [0.147, 0, 0]);
    });
    for (const [x, z, h] of [
      [4.726, 6.022, 3.784],
      [9.941, 5.693, 4.314],
      [11.236, -0.862, 5.761],
      [10.552, -4.025, 4.81],
    ])
      plant(d * x, z, h);
    for (let j = 0; j < 4; j++) {
      const col = 0.86 + j * 0.452;
      b.block([d * col, 5.34, 2.48], [0.157, 2.772, 0.232], trim);
    }
  }
  b.block([0, 5.713, -0.788], [4.986, 11.426, 6.151], '#f5d089', undefined, 0.871);
  for (const d of sides) {
    for (const x of [1.936, 2.371]) {
      b.block([d * x, 5.812, 2.351], [0.197, 11.63, 0.198], trim);
      b.block([d * x, 0.761, 2.457], [0.276, 1.518, 0.342], '#943b29');
    }
    b.block([2.426 * d, 5.796, -0.64], [0.221, 11.597, 0.179], trim);
    windowBay(p, 1.609 * d, 1.846, 2.295, 0.295, 1.888, trim, true, true);
    lamp(p, d * 3.284, 2.223);
  }
  b.block([0, 4.352, 2.276], [4.243, 1.88, 0.393], '#edc786');
  door(p, 0, 2.307, 1.966, green, trim, true);
  plaque(p, 0, 3.231, 2.836, 4.674);
  windowBay(p, 0, 5.561, 2.443, 2.964, 1.631, trim, true, true);
  for (const y of [3.97, 6.963, 7.222, 11.318, 11.578]) {
    b.block([0, y, -0.72], [5.263, 0.201, 6.366], trim);
    b.block([0, y + 0.083, -0.72], [5.329, 0.051, 6.453], brass);
  }
  // The school dial belongs to an early morning, years before the flood.
  const dial = clockFace(1.82, (PI * 4.9) / 6);
  dial.hour.position.set(0, 9.241, 2.457);
  dial.hand.rotation.z = -0.628;
  p.root.add(dial.hour);
  for (let j = 0; j < 4; j++) {
    const r = 3.96 - 0.821 * j;
    b.add(new T.CylinderGeometry(r - 0.854, r, 1.417, 4), '#ae222a', [0, 12.322 + j * 1.362, -0.72], [0, PI / 4, 0]);
    b.add(
      new T.CylinderGeometry(r - 0.048, r + 0.146, 0.172, 4),
      j === 0 ? trim : '#7c1e29',
      [0, 11.677 + j * 1.362, -0.72],
      [0, PI / 4, 0],
    );
  }
  b.cone([0, 17.263, -0.72], 0.683, 0.686, vino);
  b.column([0, 17.938, -0.72], 0.076, 1.023, brass);
  p.place([0, 18.631, -0.72], 0, () => apple(p), 1.417);
  return (t) => {
    dial.hand.rotation.z = -0.628 - ((t - 60) * tau) / 3600;
  };
}

function saltwind(p: Landscape, rng: Rng, plant: Plant): Animation {
  const { b } = p;
  // Wick made a table lamp of the beacon on his mother's headland.
  // Reuse the actual optics and masonry of the light seen from the road.
  const scale = 0.834;
  const tower = harbourLight(0, -2.104 * scale, -1.23);
  tower.rotation.y = half + 0.62;
  tower.scale.setScalar(scale);
  const beam = sweeper();
  beam.position.y = 25.366;
  tower.add(beam);
  halo(tower, [0, 25.36, 0], 11.61, '#ffc37a', 0.387);
  p.root.add(tower);
  for (const d of sides) {
    home(p, d * 6.72, -1.653, -d * 0.245, 1, d > 0 ? 2 : 3, true, 1.118);
    for (const [x, z, h] of [
      [11.341, -2.69, 9.54],
      [10.872, 0.327, 7.443],
      [8.631, 4.846, 4.531],
      [12.171, 2.199, 5.622],
      [6.217, -5.697, 8.727],
      [2.041, -6.538, 7.221],
    ])
      plant(x * d, z, h * rng.range(0.841, 1.22));
    for (let i = 0; i < 52; i++) {
      const x = d * rng.range(9.331, 14.6),
        z = rng.range(-4.113, 4.829);
      const h = rng.range(0.348, 1.68);
      b.clump([x, 0, z], [h, h * rng.range(0.45, 1.372), h * 0.854], rng.pick(rock), [0.096 * i, x, h], 0.498);
    }
    // Stacked lobster pots with cork floats and striped marker buoys.
    for (let i = 0; i < 3; i++) {
      const x = d * 5.181 - 0.613 + 0.627 * i,
        z = 5.417;
      for (let k = 0; k <= (i === 2 ? 0 : 1); k++) {
        const y = 0.218 + 0.438 * k;
        b.block([x, y, z], [0.614, 0.427, 0.671], '#5f442f');
        for (let m = -1; m <= 1; m++) b.block([x, y + 0.136 * m, z + 0.343], [0.558, 0.11, 0.028], oak);
        for (const s of sides) b.block([x + s * 0.24, y, z + 0.36], [0.056, 0.433, 0.026], brass);
      }
      b.round([x, i === 2 ? 0.573 : 1.016, z], [0.165, 0.19, 0.154], vino);
      b.column([x, i === 2 ? 0.538 : 0.986, z], 0.169, 0.082, cream);
    }
    b.column([d * 2.648, 2.068, 3.395], 0.093, 4.136, green);
    for (const y of [0.21, 0.914, 2.784, 3.867]) b.column([d * 2.648, y, 3.395], 0.121, 0.129, brass);
    b.round([d * 2.648, 4.21, 3.395], [0.134, 0.144, 0.134], milk);
    const x = d * 3.645,
      z = 5.655;
    b.column([x, 2.766, z], 0.064, 5.512, '#69372d');
    b.column([x, 0.274, z], 0.116, 0.548, ink);
    b.round([x, 5.614, z], [0.094, 0.148, 0.094], brass);
    b.rail([x - 0.914, 5.036, z], [x + 0.914, 5.036, z], 0.095, oak, 7);
    for (const s of sides) {
      b.rail([x + s * 0.824, 5.036, z], [x + s * 0.095, 0.45, z], 0.022, iron);
      for (let i = 0; i < 4; i++) {
        const y = 4.611 - i * 0.598;
        const pos = x + s * (0.743 - i * 0.094);
        b.block([pos + 0.248, y, z], [0.526, 0.357, 0.029], (i + (d + 1) / 2) % 2 ? green : vino, [0.06, 0, -0.05]);
        b.block([pos + 0.209, y, z + 0.02], [0.078, 0.347, 0.011], milk, [0.06, 0, -0.05]);
        b.block([pos + 0.248, y, z + 0.03], [0.521, 0.066, 0.011], milk, [0.06, 0, -0.05]);
      }
    }
  }
  plaque(p, 1, 3.383, 3.472, 5.844);
  return (t) => {
    beam.rotation.y = -t * 0.771;
  };
}

function sortingOffice(p: Landscape, rng: Rng, plant: Plant): Animation {
  const { b, l } = p;
  // Towers either side of the main pneumatic sorting hall. A narrow
  // conveyor runs from the sack lift through the two covered mouths.
  const brick = '#833339',
    ebony = '#211f26',
    base = '#153247',
    copper = '#ab613d';
  const machines = [-6.087, 6.087];
  const hall = 6.846;
  const front = 1.19;
  b.block([0, hall * 0.5, -2.931], [12.115, hall, 8.242], brick, undefined, 0.648);
  p.place([0, 0, -2.931], 0, () => roof(p, hall, 12.122, 8.256, 3.837, 2, true));
  for (const d of sides) {
    const x = d * 6.087,
      h = d > 0 ? 12.259 : 10.622,
      r = 2.531;
    const z = -0.11;
    b.column([x, h * 0.5, z], r, h, brick, undefined, 18);
    for (const v of [0.336, 3.356, 4.932, 5.41, h - 3.813, h - 0.312]) {
      b.column([x, v, z], r + 0.151, 0.271, base, undefined, 18);
      b.column([x, v + 0.098, z], r + 0.211, 0.053, brass, undefined, 18);
    }
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18;
      p.place([x, 0, z], a, () => {
        b.block([0, h * 0.5, r], [0.124, h, 0.207], copper, undefined, 0.641);
        if (i % 2)
          for (const h0 of [1.864, h - 1.951]) windowBay(p, 0, h0, r - 0.073, 0.582, 1.616, base, true, true);
      });
    }
    // Oxidised copper cupolas with ribs, louvers and a signal basket.
    const points: [number, number][] = [
      [0, h - 0.074],
      [r, h - 0.074],
      [r + 0.24, h + 0.066],
      [r - 0.07, h + 0.337],
      [r - 0.262, h + 1.083],
      [r - 0.688, h + 1.714],
      [r - 1.38, h + 2.236],
      [0.58, h + 2.374],
      [0, h + 2.394],
    ];
    b.add(
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      d > 0 ? '#22665b' : '#295d6e',
      [x, 0, z],
    );
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      for (let q = 3; q < 8; q++) {
        const coord = (k: number): Point => [
          x + points[k][0] * sin(a),
          points[k][1] + 0.024,
          z + points[k][0] * cos(a),
        ];
        b.rail(coord(q - 1), coord(q), 0.064, brass, 5);
      }
    }
    b.column([x, h + 2.454, z], 0.765, 0.167, base);
    l.column([x, h + 2.967, z], 0.51, 0.935, '#ffdf7d', undefined, 9, 3.179);
    b.cone([x, h + 3.783, z], 0.827, 0.887, copper);
    b.column([x, h + 4.483, z], 0.062, 0.813, brass);
    l.clump([x, h + 4.983, z], [0.141, 0.233, 0.141], gold, undefined, 0.812);
    halo(p.root, [x, h + 2.952, z], 6.219, '#ffab60', 0.553);
    home(p, d * 10.05, -1.724, -d * 0.617, 2, d < 0 ? 0 : 2, true, 0.827);
    b.block([x, 4.329, 2.32], [1.54, 1.719, 2.365], base);
    b.block([x - d * 0.773, 4.314, 2.793], [0.053, 0.911, 1.014], ebony);
    b.block([x - d * 0.278, 4.301, 3.055], [0.963, 1.688, 0.911], base);
    windowBay(p, x, 4.34, 3.499, 0.851, 0.928, base, true, true);
    for (const [x0, z0, h] of [
      [5.473, 6.571, 3.014],
      [8.765, 4.525, 4.245],
      [12.189, -2.693, 8.497],
      [1.268, -8.304, 7.552],
    ])
      plant(d * x0, z0, h);
    chimney(p, 2.786 * d, 8.011, -5.881, 3.732, 2);
    for (let i = 0; i < 3; i++)
      windowBay(p, d * (1.531 + i * 0.827), 1.857, front, 0.479, 1.431, base, i !== 2, true);
  }
  b.block([0, 5.806, front], [7.184, 0.157, 0.641], base);
  for (let i = -3; i <= 3; i++) windowBay(p, i * 0.917, 5.937, front, 0.568, 1.183, base, true, true);
  door(p, 0, front, 1.837, green, brass, true);
  plaque(p, 2, 3.082, 1.92, 6.534);
  const inside = new Landscape();
  inside.l.column([0, 0, 0], 1.03, 0.176, '#ffcd68', [half, 0, 0], 34, 2.079);
  inside.b.column([0, 0, 0.129], 0.926, 0.074, base, [half, 0, 0], 36);
  inside.b.block([0, 0, 0.243], [1.227, 0.827, 0.141], cream);
  for (const d of sides) inside.b.rail([d * 0.621, 0.383, 0.319], [0, -0.107, 0.319], 0.098, vino);
  inside.b.column([0, -0.123, 0.361], 0.144, 0.067, vino, [half, 0, 0], 12);
  const badge = inside.finish();
  badge.position.set(0, 7.971, front + 0.434);
  p.root.add(badge);
  const belts = [2.34, 3.03];
  for (const z of belts) {
    b.block([0, 3.719, z], [11.17, 0.222, 0.107], brass);
    b.block([0, 3.771, z], [11.17, 0.128, 0.188], base);
  }
  for (let i = -20; i <= 20; i++) b.column([i * 0.262, 3.831, 2.691], 0.082, 0.62, iron, [half, 0, 0]);
  for (const x of [-4.762, -3.507, 3.507, 4.762]) {
    b.rail([x, 3.624, 2.677], [x, 2.46, 1.232], 0.124, copper);
  }
  const parcels = Array.from({ length: 8 }, (_, i) => {
    const pack = new Landscape();
    const w = 0.414 + rng.next() * 0.332,
      h = 0.282 + rng.next() * 0.188;
    pack.b.block([0, h * 0.5, 0], [w, h, 0.465], i % 3 ? cream : vino, undefined, 0.816);
    pack.b.block([0, h * 0.5, 0], [0.089, h + 0.013, 0.474], i % 3 ? vino : brass);
    pack.b.block([0, h * 0.646, 0], [w + 0.012, 0.063, 0.486], milk);
    pack.b.block([w * 0.29, h + 0.004, 0], [0.096, 0.01, 0.176], milk);
    const box = pack.finish();
    p.root.add(box);
    return box;
  });
  // A guide arm measures the star altitude over the roof of the hall.
  const star = new Paint();
  for (const a of [0, 0.56, -0.74]) star.b.torus(1.446, 0.059, brass, [0, 0, 0], [a, 1.344 * a, 0.127]);
  star.l.ball(0.43, '#ffb469', [0, 0, 0], 1, 16, 2.45);
  star.b.torus(0.6, 0.062, ink);
  beam(star.b, [0, -1.561, 0], [0, 1.64, 0], 0.065, brass);
  const sphere = star.finish();
  sphere.position.set(0, 12.841, -0.652);
  p.root.add(sphere);
  b.column([0, 11.134, -0.652], 0.199, 0.606, ink);
  b.column([0, 10.889, -0.652], 0.437, 0.269, brass);
  const span = machines[1] - machines[0];
  return (t) => {
    sphere.rotation.y = -t * 0.264;
    parcels.forEach((item, i) => {
      const u = (i / parcels.length + t * 0.117) % 1;
      item.position.set(machines[0] + u * span, 3.922, 2.691);
      item.rotation.z = 0.013 * sin(37.7 * t + i);
    });
  };
}

export function destination(zone: number) {
  const p = new Landscape(),
    rng = new Rng(775483 + zone * 242);
  headland(p, rng, zone, 17.41, 12.51, 24.17);
  abutment(p, zone);
  // The flower beds and fruit on individual branches are only visible
  // on approach. Keep the same architectural silhouette on the horizon.
  const garden = new Landscape(), distant = new Landscape();
  const grove = new Rng(8449);
  forecourt(garden, rng, zone);
  const service = dockworks(garden, zone);
  const plant: Plant = (x, z, h) => {
    if (zone === 1) {
      fir(garden, rng, zone, x, z, h, true);
      fir(distant, grove, zone, x, z, h);
    } else {
      orchard(garden, rng, zone, x, z, h, zone === 0, true);
      orchard(distant, grove, zone, x, z, h);
    }
  };
  const animate = [school, saltwind, sortingOffice][zone](p, rng, plant);
  const root = p.finish(), near = garden.finish(), far = distant.finish();
  root.add(near, far);
  far.visible = false;
  return {
    root,
    update(t: number, remaining = 0) {
      near.visible = remaining < 218;
      far.visible = !near.visible;
      if (near.visible) service(t);
      animate(t);
    },
  };
}
