import type { Bone } from 'three';
import { clamp01, smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { lock } from '../../passengers/portrait';
import { sides, tau, type Knot, type Point, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth, saucer } from './acting';
import { turnback } from './needles';
import type { Moment, Part } from './part';

const { PI, sin, cos } = Math;
const garnet = '#8d3048', rose = '#ca5460', claret = '#541f37', wine = '#3c2339';
const ink = '#141a33', indigo = '#233460', lake = '#205277', blue = '#51a6d1', tide = '#6dd6eb';
const silver = '#b5d6ed', moon = '#e1f9ff', salt = '#ffefd4', amber = '#ffbc54', copper = '#bb6237';
const stone = '#495777', bronze = '#824231', cordage = '#eab977';

// The two crossings and the sounding agree with the full-size well outside.
const first = 38.39, last = 138.69, leap = 2.217, impact = 121.317;
const water = .037, hinge = .065, shaft = .169, radius = .0105, lineZ = -.027;
const bar = .0625, anchor = .002, axisZ = -.012, axisX = .006, travel = .007;
const hold = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * smooth(d, c, t);
const open = (t: number) => hold(t, 7.97, 12.77, 52.91, 57.46) + hold(t, 115.03, 118.39, 159.77, 165.71);
const glimmer = (t: number) => hold(t, 7.53, 12.79, 49.39, 61.79) + hold(t, 117.89, 125.37, 147.17, 165.71);
const phase = (t: number) => clamp01((t - (t < 90 ? first : last)) / leap);
const stroke = (t: number, start: number) => hold(t - start, 0, .43, 1.02, 1.69);
const press = (t: number, d: Side) => d < 0
  ? stroke(t, 37.6) + stroke(t, 68.31) + stroke(t, 120.18) + stroke(t, 125.33)
  : stroke(t, 7.45) + stroke(t, 52.39) + stroke(t, 114.52) + stroke(t, 159.26);

/** An engraved split moon. The polished outside forms one disc when shut.
 * The blue reverses carry the two halves of the same star chart. */
function shutter(b: Sculpt, d: Side) {
  const face = (r: number, a: number, y: number): Point =>
    [d * (.0003 + r * cos(a) - hinge), y, r * sin(a)];
  for (const side of sides) {
    const outside = side === 1;
    b.surface(.31, .11, () => b.grid(outside ? silver : ink, 12, 32, (u, v, i) => {
      const a = PI * (v - .5), r = .064 * u;
      const pattern = .86 + .17 * sin(a * 9 + d * u * 4) + .09 * cos(a * 11 - u * 5);
      return [...face(r, a, side * .0012), pattern, i === 12 ? gold
        : outside ? i < 9 ? moon : silver : i === 9 ? lake : indigo];
    }, false, d !== side), outside ? .27 : .12);
    const y = side * .00167;
    for (const r of [.049, .062]) b.stroke(outside ? copper : gold, Array.from({length: 22}, (_, j) =>
      [...face(r, PI * (j / 21 - .5), y), .00087]), 27, 5);
    b.stroke(gold, [[-d * (hinge - .0017), y, -.062, .00079], [-d * (hinge - .0017), y, .062, .00079]], 4, 5);
    if (outside) {
      for (let j = 0; j < 9; j++) {
        const a = PI * ((j + .5) / 9 - .5);
        b.bead(j % 2 ? amber : bronze, face(.055, a, y), [.0021, .0008, .0021], 7);
      }
      for (const [x, z, r] of [[.013, -.018, .008], [.029, .013, .005], [.008, .023, .003]]) {
        b.place([d * (x - hinge), y, d * z], [PI / 2, 0, 0], () =>
          b.rim(silver, [0, 0, 0], r, r, .0011, 12));
      }
    } else {
      const path: Knot[] = [];
      for (let j = 0; j < 7; j++) {
        const star = face(.029 + .012 * sin(2.73 * j + d), d * (j - 3) * .43, y);
        path.push([...star, .00051]);
        b.light(.82, () => b.bead(j % 2 ? moon : amber, star, j % 3 ? .0019 : .0031, 7));
      }
      b.stroke(blue, path, 9, 4);
      for (let j = 0; j < 13; j++) {
        const a = PI * ((j + .5) / 13 - .5);
        b.stroke(silver, [[...face(.051, a, y), .00083], [...face(.059, a, y), .00037]], 2, 4);
      }
    }
  }
  b.grid(copper, 32, 1, (u, v) => face(.064, PI * (u - .5), .0024 * (v - .5)), false, d < 0);
}

function basin(b: Sculpt, f: Figure, item: Bone) {
  // The keys have separate stems. The thumbs can slide along their crowns
  // while both palms and all eight fingers stay under the turned rim.
  b.loft(wine, [[-.018, 0, 0], [-.018, .087, .087], [-.012, .093, .093], [.013, .093, .093],
    [.018, .089, .089], [.018, 0, 0]], 52);
  b.metal(() => {
    band(b, copper, 0, .0932, .0932, .024, 0, .0017, 52);
    for (const d of sides) band(b, gold, .0097 * d, .0934, .0934, .0031, 0, .0011, 52);
    for (let j = 0; j < 26; j++) {
      const a = tau * (j + .5) / 26;
      if (Math.abs(sin(a)) > .89) continue;
      b.place([.093 * sin(a), 0, -.093 * cos(a)], [0, -a, 0], () => {
        b.bead(bronze, [0, 0, 0], [.008, .0067, .0014], 7);
        b.bead(j % 2 ? glint : tide, [0, 0, -.0011], [.0041, .0041, .0017], 7);
      });
    }
  });
  for (const d of sides) {
    f.extra(b, d < 0 ? 'keyL' : 'keyR', item, [d * .088, .0274, .006], () => b.metal(() => {
      b.loft(gold, [[-.013, .003, .004], [-.003, .003, .004], [-.003, .006, .014], [-.002, .007, .015],
        [-.0004, .007, .015], [0, .0066, .0146], [0, 0, 0]], 18);
      b.bead(d < 0 ? tide : rose, [0, -.0001, .011], [.0023, .0006, .0023], 7);
    }));
  }
  const well = f.extra(b, 'well', item, [0, 0, 0], () => {
    b.loft(ink, [[.017, .075, .075], [.041, .075, .075], [.041, .064, .064], [.03, .064, .064]], 39);
    // Offset the two courses by half a stone. The bevels leave a fine
    // line of dark mortar on the inner wall above the water as well.
    for (let row = 0; row < 2; row++) for (let j = 0; j < 13; j++) {
      b.grid((j + row) % 3 ? stone : indigo, 5, 4, (u, _v, _i, k) => {
        const a = tau * (j + .5 * row + .94 * u) / 13;
        const r = [.074, .076, .076, .074, .064][k];
        const y = [.018, .0197, .0276, .0291, .0291][k] + row * .012;
        return [r * sin(a), y, -r * cos(a), [.63, .82, 1, 1.27, .93][k]];
      });
    }
    b.metal(() => {
      band(b, gold, .021, .077, .077, .0037, 0, .0024, 52);
      band(b, copper, .041, .078, .078, .0051, 0, .0034, 52);
      for (const d of sides) b.stroke(gold, [[d * hinge, .046, -.017, .0033], [d * hinge, .046, .017, .0033]], 4, 8);
    });
    b.surface(.39, .01, () => b.grid(lake, 52, 13, (u, v) => {
      const a = tau * u, r = .065 * v;
      const shine = .76 + .21 * sin(9 * a + 3 * v) + .16 * cos(7 * a - 17 * v);
      return [r * sin(a), water, r * cos(a), shine, v > .92 ? tide : v > .61 ? lake : indigo];
    }, true), .29);
    for (let j = 0; j < 19; j++) {
      const a = 2.4 * j, r = .058 * Math.sqrt((j + 1) / 20);
      b.bead(j % 3 ? blue : silver, [r * sin(a), water, r * cos(a)], [.0011, .00053, .0021], 5);
    }
  });
  for (const d of sides)
    f.extra(b, d < 0 ? 'gateL' : 'gateR', well, [hinge * d, .046, 0], () => shutter(b, d));
  return well;
}

/** The dark stone is always tied on. The line leaves the near tangent of
 * the drum and winds back on as the last rings reach the wall. */
function windlass(b: Sculpt, f: Figure, well: Bone) {
  const axle = lineZ - radius;
  b.metal(() => {
    for (const d of sides) {
      b.stroke(copper, [[.023 * d, .033, -.070, .0059], [.026 * d, .102, -.071, .0047],
        [.023 * d, .151, -.059, .0041], [.021 * d, shaft, axle, .0043]], 16, 8);
      b.stroke(gold, [[.023 * d, .053, -.066, .0013], [.025 * d, .104, -.067, .0014],
        [.022 * d, .147, -.056, .0011], [.021 * d, shaft, axle, .001]], 11, 5);
      b.stroke(bronze, [[.024 * d, .091, -.070, .0037], [.035 * d, .152, -.059, .0024],
        [.044 * d, .177, -.043, .0023], [.035 * d, .191, -.036, .0017],
        [0, .198, axle, .0019]], 17, 6);
      b.bead(gold, [d * .022, shaft, axle], .0069, 9);
    }
    b.rim(gold, [0, .196, axle], .0113, .0113, .0018, 23);
    b.light(.87, () => b.bead(moon, [0, .196, axle], [.0083, .0083, .0031], 12));
  });
  f.extra(b, 'drum', well, [0, shaft, axle], () => {
    b.place([0, 0, 0], [0, 0, -PI / 2], () => b.metal(() => {
      b.loft(bronze, [[-.033, 0, 0], [-.033, .0024, .0024], [-.017, .0024, .0024],
        [-.016, radius, radius], [.016, radius, radius], [.017, .0024, .0024],
        [.033, .0024, .0024], [.033, 0, 0]], 22);
      for (const d of sides) band(b, gold, d * .014, .014, .014, .0041, 0, .006, 23);
      for (let i = -4; i <= 4; i++) band(b, i % 2 ? copper : cordage, .0026 * i, .0109, .0109, .0022, 0, .001, 17);
    }));
    b.stroke(gold, [[.03, 0, 0, .0026], [.032, .015, 0, .0023], [.043, .015, 0, .0024]], 6, 7);
    b.bead(rose, [.042, .015, 0], [.0053, .0037, .0037], 8);
  });
  f.extra(b, 'cord', well, [0, shaft, lineZ], () =>
    b.stroke(cordage, [[0, 0, 0, .00091], [0, -1, 0, .00091]], 2, 6));
  f.extra(b, 'pebble', well, [0, .138, lineZ], () => {
    b.metal(() => {
      b.rim(gold, [0, .0071, 0], .0029, .0029, .00097, 11);
      b.bead(ink, [0, 0, 0], [.009, .008, .0087], 13);
      band(b, gold, .0043, .008, .008, .0027, 0, .0019, 15);
      band(b, tide, -.0021, .0091, .0089, .0017, 0, .001, 15);
      b.bead(moon, [-.0037, .002, .0075], .00139, 7);
    });
  });
  for (let j = 0; j < 3; j++) {
    f.extra(b, 'wake' + j, well, [0, water, 0], () => b.light(.81, () => {
      b.place([0, 0, 0], [PI / 2, 0, 0], () => b.rim(j === 0 ? moon : tide, [0, 0, 0], 1, 1, .028, 35));
    }));
  }
}

// Pleat the fins between the stiffer rays. The trailing edge has a scallop
// at the end of each ray and both faces remain visible in a turn.
function fan(b: Sculpt, length: number, height: number, rise: number, fork = false) {
  const web = (u: number, v: number): Point => {
    const reach = fork ? .37 + .63 * Math.sqrt(v) : 1 - .19 * v;
    const r = u * (reach - .024 * sin(PI * 5 * v) ** 2);
    return [-length * r, rise * u + height * u * (v - .5) + .0027 * sin(PI * u),
      .0013 * sin(PI * u) + .00081 * u * cos(tau * 5 * v)];
  };
  for (const back of [false, true]) b.surface(.23, .027, () => {
    b.grid(blue, 11, 10, (u, v, _i, j) => [...web(u, v), .73 + .41 * u + .17 * (j % 2),
      u < .3 ? lake : u > .91 ? silver : v > .67 ? tide : blue], false, back);
  }, .23);
  for (let j = 0; j <= 5; j++) b.stroke(j === 5 ? glint : silver, Array.from({length: 6}, (_, i) =>
    [...web(i / 5, j / 5), .00086 - .00006 * i]), 8, 4);
}

function fish(b: Sculpt, f: Figure, well: Bone) {
  const lever = () => b.metal(() => {
    b.stroke(copper, [[0, 0, 0, .0026], [bar * .5, 0, 0, .0016], [bar, 0, 0, .0026]], 5, 7);
    b.bead(gold, [0, 0, 0], [.0037, .0037, .0029], 9);
    b.bead(ink, [0, 0, .0023], .0013, 6);
  });
  const rocker = f.extra(b, 'rocker', well, [axisX, anchor, axisZ], lever);
  f.extra(b, 'link', rocker, [bar, 0, 0], () => {
    lever();
    b.stroke(gold, [[bar, 0, 0, .0021], [bar, 0, .025, .0021]], 3, 7);
    b.bead(gold, [bar, 0, 0], .0037, 8);
  });
  const flank = (v: number, a: number, skin = 0): Point => {
    const depth = Math.max(0, sin(PI * v)) ** .61;
    const h = depth * (.0129 + .0061 * v) + .0047 * (1 - v) ** 2;
    return [-.032 + .073 * v, .0017 * depth + (h + skin) * sin(a), (.681 * h + skin) * cos(a)];
  };
  const minnow = f.extra(b, 'minnow', well, [axisX, .011, .013], () => {
    b.surface(.39, .051, () => {
      b.grid(silver, 26, 28, (u, v) => {
        const a = tau * u, side = sin(a), fleck = .137 * cos(11 * a + v * 43);
        return [...flank(v, a), .93 + .118 * side + fleck,
          side > .87 ? lake : side > .57 ? blue : side < -.26 ? moon : silver];
      }, true);
    }, .19);
    // A run of raised, overlapping scales ends at each hinged gill plate.
    for (const d of sides) {
      const side = d > 0 ? 0 : PI;
      const spot = (v: number, a: number, r: number): Knot => [...flank(v, side + d * a, .00045), r];
      for (let row = -1; row <= 1; row++) for (let i = 0; i < 7; i++) {
        const v = .224 + .065 * i + .032 * Math.abs(row), a = .113 + .43 * row;
        b.stroke(row ? blue : i % 3 ? moon : gold, [spot(v, a - .201, .00041),
          spot(v - .031, a, .00081), spot(v, a + .201, .0004)], 5, 4);
      }
      b.metal(() => {
        b.stroke(gold, [spot(.759, -.84, .0007), spot(.691, -.37, .001),
          spot(.719, .24, .0013), spot(.78, .791, .00053)], 11, 5);
        const [x, y, z] = flank(.847, side + d * .189, .00069);
        b.bead(glint, [x, y, z], [.0051, .0051, .0029], 11);
        b.bead(ink, [x + .00061, y, z + d * .0016], [.0039, .0039, .0026], 11);
        b.light(1.21, () => b.bead(moon, [x + .0014, y + .0013, z + d * .0037], .00119, 7));
        b.stroke(indigo, [spot(.907, -.419, .00047), spot(.946, -.53, .00083),
          spot(.99, -.39, .00079), [.041, -.0002, 0, .00047]], 8, 5);
      });
    }
    b.bead(gold, [-.03, 0, 0], [.0039, .0061, .0051], 9);
  });
  f.extra(b, 'crest', minnow, [.009, .014, 0], () => fan(b, .028, .016, .012));
  f.extra(b, 'tail', minnow, [-.03, 0, 0], () => {
    for (const d of sides) b.place([0, 0, 0], [d > 0 ? 0 : PI, 0, .031], () => fan(b, .026, .021, .01, true));
    b.bead(copper, [-.0003, 0, 0], [.0029, .0057, .0057], 8);
  });
  for (const d of sides) f.extra(b, d < 0 ? 'finL' : 'finR', minnow, [.014, 0, d * .0103], () => {
    fan(b, .021, .013, -.01);
    b.bead(gold, [0, 0, 0], [.0026, .0026, .0021], 7);
  });
  f.extra(b, 'spark', minnow, [.011, .008, .004], () => {});
}

function swim(f: Figure, m: Moment) {
  const { minnow, tail, crest, finL, finR, rocker, link } = f.extras;
  const t = m.time, u = phase(t), jump = 4 * u * (1 - u);
  const awake = hold(t, 12.77, 18.23, 47.81, 52.78) + hold(t, 137.93, last, 153.51, 159.61);
  const run = hold(t, 35.79, first, first + leap, 43.46) + hold(t, 137.93, last, last + leap, 143.67);
  const glide = awake - run, flex = t * 4.17 + tau * u * 2;
  const x = .0051 * sin(.797 * t) * glide * m.motion + travel * (2 * u - 1) * run;
  const y = .011 + awake * (water - .011) + glide * (.009 + .004 * cos(t * 1.31) * m.motion)
    + jump * (t < 90 ? .076 : .083) * (.49 + .51 * m.motion);
  // The pin on the end of the two-bar lift passes through the belly.
  // Fold the links to the left as the fish settles back under the water.
  const half = Math.acos(Math.hypot(x, y - anchor) / (2 * bar));
  rocker.rotation.z = Math.atan2(y - anchor, x) + half;
  link.rotation.z = -2 * half;
  minnow.position.set(axisX + x, y, .013);
  minnow.rotation.set(-.291 * awake, .083 * sin(.74 * t) * glide * m.motion,
    m.motion * (.69 * sin(tau * u) + .089 * glide * cos(1.17 * t)), 'ZXY');
  crest.rotation.z = .58 - .37 * awake - .23 * jump;
  tail.rotation.set(.13 * jump, (.247 + .23 * jump) * sin(flex - .91) * m.motion, -.089 * sin(tau * u));
  finL.rotation.x = .57 + .28 * m.motion * sin(flex);
  finR.rotation.x = -.57 - .28 * m.motion * sin(flex + .43);
}

function rings(f: Figure, m: Moment) {
  const t = m.time;
  const crossing = t < impact ? first : last;
  const stone = t >= impact && t < last;
  const landed = t >= crossing + leap;
  const elapsed = t - (stone ? impact : crossing + (landed ? leap : 0));
  for (let i = 0; i < 3; i++) {
    const ring = f.extras['wake' + i], k = elapsed - i * .27;
    const r = .005 + (stone ? .029 : .038) * (1 - smooth(1.61, 0, k));
    const rise = hold(k, 0, .09, 1.21, 1.61);
    ring.position.set(stone ? 0 : axisX + (landed ? travel : -travel), water - .002 + .0023 * rise, stone ? lineZ : .013);
    ring.scale.set(r, .029 * m.motion, r);
  }
}

function tackle(b: Sculpt, f: Figure, item: Bone) {
  const well = basin(b, f, item);
  b.on(well, () => windlass(b, f, well));
  fish(b, f, well);
}

// The storm collar falls to a point in front and turns back into the
// neckline on both edges. The centre of the back sits above the yoke.
function collar(b: Sculpt) {
  const foldAt = (a: number, v: number, edge = 0): Point => {
    const front = Math.max(0, cos(a));
    const fold = .0031 * cos(14 * a + 2.3 * v) + .0037 * sin(4 * PI * v);
    const low = .594 - .142 * front ** 3.7 + .027 * Math.min(0, cos(a));
    const width = .129 + .012 * front - (.029 + .012 * front) * v ** 1.67 + fold + edge;
    const depth = .104 + .084 * front - (.009 + .084 * front) * v + fold + edge;
    const height = low + (.613 - low) * v + .0039 * cos(3 * a - v) + Math.min(0, edge) * .37;
    return [width * sin(a), height, -depth * cos(a)];
  };
  b.grid(indigo, 84, 22, (u, _v, i, j) => {
    const v = clamp01((j - 1) / 20);
    const p = foldAt(tau * u, v, j === 0 ? -.061 : j === 22 ? -.048 : 0);
    const a = tau * u;
    const embroidery = j === 6 + Math.round(1.1 * cos(14 * a));
    return [...p, .84 + .127 * v + .061 * cos(i * PI / 3),
      j === 3 || j === 18 ? cordage : embroidery ? silver : j < 8 ? lake : indigo];
  }, true);
  for (const v of [.1, .85]) b.stroke(cordage, Array.from({length: 85}, (_, j) =>
    [...foldAt(tau * j / 84, v, .0011), .0018]), 98, 5);
}

// The patch is curved round the sleeve. Its little moon still reads in
// profile when the hook-and-eye fastenings face the front of the bus.
function badge(b: Sculpt, d: Side) {
  const patch = (x: number, y: number, relief = 0): Point => {
    const h = -.092 + y, high = smooth(-.118, -.059, h);
    const a = x / .074, r = .072 + .0079 * high + relief;
    return [d * r * cos(a), h, .007 * (1 - high) + d * r * sin(a)];
  };
  b.grid(ink, 36, 9, (u, v, i, j) => [...patch(.043 * v * sin(tau * u), .052 * v * cos(tau * u)),
    .93 + .09 * (i % 2), j === 8 ? cordage : j === 9 ? bronze : indigo], true);
  const knot = (x: number, y: number, r: number): Knot => [...patch(x, y, .0017), r];
  for (let j = 0; j < 3; j++) {
    b.stroke(j === 0 ? tide : blue, Array.from({length: 11}, (_, k) =>
      knot((k - 5) * (.0061 - .0006 * j), -.008 - .0097 * j + .004 * sin(1.31 * k - j), .0019)), 15, 5);
  }
  b.grid(salt, 19, 4, (u, v) => {
    const a = PI * (u - .5), outer = 4 * a / 3, inner = .017 * sin(2 * PI / 3);
    return patch(-.004 - .017 * cos(outer) * (1 - v) + (.0085 - inner * cos(a)) * v,
      .015 + .017 * sin(outer) * (1 - v) + inner * sin(a) * v, .0026);
  }, false, true);
  for (const [x, y] of [[.014, .016], [.023, .006], [-.021, .024]]) {
    b.stroke(glint, [knot(x, y - .004, .0011), knot(x, y + .004, .0011)], 3, 5);
    b.stroke(glint, [knot(x - .003, y, .0011), knot(x + .003, y, .0011)], 3, 5);
  }
}

export const shoals: Part = {
  name: 'Anya Rill',
  seed: 6539,
  closeup: { lift: .079 },
  lamp: tide,
  secondLamp: ['pebble', amber],
  style: {
    scale: .949, head: [.762, .811, .764], breadth: .946, hunch: .071, seed: 5.317,
    skin: {
      base: '#bb7352', flush: '#bf594d', crease: '#783535', lips: '#993c4e', hair: '#98a1b7',
      iris: '#397679', jaw: .943, aperture: .417, slant: .043, arch: -.152, nose: .039,
      noseTip: -.038, brow: .0083, smile: .004, detail: true, mature: true, freckles: true,
    },
    cut: 'fade', shine: '#fff2db', outfit: 'pea',
    wool: garnet, trim: claret, cloth: rose, trousers: indigo, leather: wine,
  },
  score: [
    [0, 'road'], [3.74, 'screen'], [7.21, 'hands', .41, .73], [10.71, 'window', .51],
    [13.31, 'screen', .31], [17.96, 'hands', .63], [21.41, 'window', .49],
    [23.44, 'road', .31], [26.37, 'screen', .28], [28.59, 'neighbor', .53], [31.08, 'window', .59],
    [33.71, 'screen', .47], [36.79, 'hands', .81, .76], [38.39, 'hands', .97],
    [41.27, 'neighbor', .83], [43.67, 'window', .73], [46.17, 'screen', .39], [50.21, 'hands', .51],
    [52.37, 'hands', .73, .91], [55.74, 'road', .41], [58.21, 'window', .37], [61.81, 'screen', .23],
    [65.23, 'hands', .46], [68.31, 'hands', .59, .67], [70.97, 'window', .42], [74.03, 'screen', .37],
    [78.81, 'neighbor', .43], [81.28, 'road', .27], [84.66, 'window', .31], [88.79, 'hands', .47],
    [91.11, 'rest', .24], [94.79, 'road', .19], [98.73, 'screen', .31], [102.97, 'window', .43],
    [106.67, 'hands', .51], [109.54, 'screen', .39], [112.97, 'window', .31], [114.49, 'hands', .63, .79],
    [118.39, 'screen', .71], [119.69, 'hands', .88, .76], [121.32, 'hands', .94],
    [124.93, 'hands', .89, .51], [127.93, 'window', .73], [131.41, 'hands', .81],
    [137.21, 'hands', .98], [141.31, 'neighbor', .93], [143.67, 'window', .81], [147.31, 'screen', .61],
    [151.07, 'hands', .69], [154.57, 'window', .59], [158.73, 'hands', .56, .61],
    [162.27, 'road', .33], [165.79, 'window', .11],
  ],
  expression(m, at) {
    const t = m.time, hands = at === 'hands', u = phase(t), arc = 4 * u * (1 - u);
    const withdrawn = hold(t, 44.79, 52.91, 114.49, 118.39);
    const breath = hold(t, 130.07, 131.41, 138.47, 139.37);
    const answer = hold(t, last, 139.47, 146.19, 156.71);
    const wince = hold(t, 121.29, 121.48, 121.61, 122.11);
    return {
      yaw: hands ? .159 * (1 - 2 * u) * arc : 0,
      pitch: hands ? .163 * arc - .057 * breath - .054 * wince : -.029 * withdrawn,
      lean: -.029 * breath + .049 * arc, tilt: m.turn * (.067 * answer - .047 * withdrawn),
      smile: -.107 - .29 * withdrawn - .31 * breath + .13 * arc + .411 * answer,
      brow: .347 * arc + .129 * breath - .173 * withdrawn + .277 * wince,
      lids: .193 * withdrawn + .58 * wince + .109 * hold(t, 12.7, 13.3, 15.7, 16.4),
    };
  },
  garment(b, m) {
    m.panel(claret, [[-.079, -.099, .099], [0, -.111, .111], [.071, -.121, .121], [.151, -.127, .127],
      [.233, -.13, .13], [.336, -.137, .137], [.411, -.139, .139], [.491, -.137, .137], [.537, -.121, .121]]);
    for (const d of sides) {
      m.seam(rose, [[d * .119, -.071], [d * .101, .139], [d * .116, .319], [d * .151, .487]], .0057, .013);
      m.seam(cordage, [[d * .099, .181], [d * .109, .31], [d * .139, .481]], .0021, .017);
      for (let i = 0; i < 5; i++) {
        const x = d * (.109 + i * .0071), y = .321 + .033 * i;
        m.seam(i % 2 ? glint : rose, [[x, y - .009], [x + d * .013, y + .006],
          [x + d * .012, y + .013]], .0047, .021);
      }
    }
    for (let j = 0; j < 4; j++) {
      const y = .063 + j * .079;
      m.seam(bronze, [[-.047, y + .001], [0, y - .007], [.047, y]], .0091, .021);
      for (const d of sides) m.stud(.047 * d, y, .0097, gold);
    }
    collar(b);
    b.place([0, .422, m.front(0, .422, .024)], [-.11, 0, -.19], () => b.metal(() => {
      b.bead(ink, [0, 0, 0], [.033, .033, .009], 17);
      b.rim(gold, [0, 0, -.005], .032, .032, .0031, 23);
      b.bead(moon, [-.004, .002, -.009], [.021, .021, .0033], 15);
      b.bead(ink, [.005, .008, -.012], [.0177, .0177, .0027], 15);
      b.bead(amber, [.009, .006, -.015], .0043, 8);
    }));
  },
  cuff(b, a) {
    turnback(b, a, ink, glint);
    b.on(a.upper, () => badge(b, a.side));
    b.on(a.elbow, () => {
      band(b, indigo, -.117, .067, .067, .061, .004, .009, 28);
      for (const d of sides) band(b, cordage, -.117 + d * .021, .068, .068, .004, .004, .004, 28);
      b.grid(blue, 56, 4, (u, v) => {
        const angle = tau * u;
        return [.068 * sin(angle), -.117 + .009 * cos(7 * angle) + .008 * (v - .5),
          .004 - .068 * cos(angle), .91 + .17 * v, v > .74 ? silver : lake];
      }, true);
    });
  },
  crown(b, f, s) {
    // Lift the fringe towards one side of the bun, leaving both brows clear.
    const hair = s.skin.hair;
    for (let j = 0; j < 4; j++) {
      const v = j / 3;
      lock(b, hair, s.shine, [[.107, .176 + .041 * v, -.051 + .057 * v, .0027],
        [.061, .173 + .051 * v, -.143 + .069 * v, .031],
        [-.029, .137 + .087 * v, -.181 + .093 * v, .033],
        [-.119, .119 + .068 * v, -.137 + .08 * v, .031],
        [-.165, .103 + .009 * v, -.063 + .101 * v, .019],
        [-.157, .063, .057, .0011]]);
    }
    for (let j = 0; j < 3; j++) {
      const v = j / 2;
      lock(b, hair, s.shine, [[.041, .18 + .029 * v, -.091 + .079 * v, .004],
        [.113, .147 + .048 * v, -.124 + .077 * v, .03],
        [.161, .109 + .034 * v, -.059 + .093 * v, .027],
        [.161, .091, .061 + .051 * v, .013], [.121, .081, .118, .002]]);
    }
    b.bead(hair, [0, .182, .148], [.123, .107, .106], 17);
    for (let j = 0; j < 4; j++) {
      const a = .029 * j;
      lock(b, j === 1 ? '#b2bcd1' : hair, s.shine, [[-.093, .131 + a, .103, .002],
        [-.106, .168 + .71 * a, .169, .021], [-.054, .191 + .97 * a, .239 - .59 * a, .026],
        [.061, .179 + .91 * a, .241 - .53 * a, .028], [.111, .154 + .86 * a, .174, .019],
        [.081, .133 + .71 * a, .08, .002]]);
    }
    for (const d of sides) {
      lock(b, hair, s.shine, [[d * .077, .167, -.084, .003], [d * .143, .139, -.119, .028],
        [d * .177, .067, -.061, .027], [d * .167, -.003, -.071, .017],
        [d * .149, -.051, -.109, .0081], [d * .13, -.069, -.108, .001]]);
      for (let j = 0; j < 3; j++) {
        const v = j / 2;
        lock(b, j === 1 ? silver : hair, s.shine, [[d * .117, .129 - v * .03, -.102, .01],
          [d * .173, .097 + .037 * v, .011, .021], [d * .147, .12 + .053 * v, .126, .027],
          [d * .083, .209 + .033 * v, .208, .019], [0, .231 + .049 * v, .207, .002]]);
      }
      // A pair of grass combs catches the little wisps at her temples.
      b.place([d * .186, .103, -.014], [0, -d * 1.23, -.17 * d], () => {
        for (let j = -1; j <= 1; j++) {
          b.place([0, 0, 0], [-.169, 0, d * (.457 * j + .37)], () => {
            const h = .101 - .019 * Math.abs(j);
            b.stroke(gold, [[0, 0, 0, .0031], [.007, h * .57, 0, .0023], [0, h, 0, .00063]], 7, 6);
            for (let k = 0; k < 5; k++) {
              const side = k % 2 ? 1 : -1;
              b.bead(j ? cordage : salt, [.004 + .006 * side, h * (.46 + .119 * k), 0],
                [.0049, .014, .0041], 7, -.43 * side);
            }
          });
        }
        b.rim(glint, [0, 0, -.002], .023, .023, .0037, 16);
        b.bead(garnet, [0, 0, -.004], [.021, .021, .013], 12);
        b.bead(rose, [-.004, .009, -.013], .0047, 7);
      });
      f.extra(b, d < 0 ? 'dropL' : 'dropR', f.head, [d * .182, -.049, -.017], () => {
        b.bead(gold, [0, 0, 0], .0087, 8);
        b.rim(gold, [0, -.021, 0], .0131, .023, .0021, 15);
        b.loft(tide, [[-.056, 0, 0], [-.051, .0081, .0081], [-.043, .0097, .0097],
          [-.027, .0021, .0021], [-.024, 0, 0]], 11);
        b.bead(moon, [.004, -.044, -.007], .0027, 6);
      });
    }
  },
  build: tackle,
  animate(f, m) {
    const { item, well, gateL, gateR, keyL, keyR, drum, cord, pebble, dropL, dropR } = f.extras;
    const t = m.time, k = open(t), light = glimmer(t);
    const sway = sin(.79 * t) * m.motion;
    dropL.rotation.set(-f.head.rotation.x + .059 * sway, .79, -.059 + f.swayZ);
    dropR.rotation.set(-f.head.rotation.x - .059 * sway, -.79, .059 + f.swayZ);
    m.emission = .093 + .39 * light + .32 * sin(PI * phase(t));
    m.secondEmission = .197 + .29 * k;
    item.position.set(-.024 * m.turn * m.ride, .226 + .117 * m.lift, depth(m, .266, .311, .332));
    item.rotation.set(.091 + .031 * m.lift, .054 * m.turn * m.ride, .121 * m.turn * m.ride + .011 * sway, 'YXZ');
    well.rotation.y = -m.turn * m.ride * (1.217 + .114 * sin(PI * phase(t)) ** 2 + .037 * m.touch);
    keyL.position.y = .0274 - .0077 * press(t, -1);
    keyR.position.y = .0274 - .0077 * press(t, 1);
    gateL.rotation.z = 2.193 * k;
    gateR.rotation.z = -2.193 * k;
    const cast = clamp01((t - 120.61) / (impact - 120.61));
    const payout = .053 * hold(t, 51.91, 68.17, 94.79, 114.39) + .093 * cast ** 2 * smooth(132.91, 125.33, t);
    pebble.position.y = .138 - payout;
    cord.scale.y = .023 + payout;
    drum.rotation.x = payout / radius;
    swim(f, m);
    rings(f, m);
  },
  hand(a, item, m) {
    saucer(a, item);
    curl(a, .963, 1.114, -.996 + .284 * press(m.time, a.side));
  },
};
