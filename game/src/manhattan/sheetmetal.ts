import * as T from 'three';
import { Builder } from '../core/builder';
import { clamp01, type Rng } from '../core/math';
import type { Point } from '../world/craft';
import { PAINTS, greenhouse, type Bumper } from '../world/coachwork';
import { FleetPanels, panels, fleetNumber } from '../world/fleetFinish';
import type { Kind } from './flow';

const graphite = '#242933',
  chrome = '#c8d0d1',
  rubber = '#131820',
  steel = '#77818a',
  soot = '#0a0e14';
const sides = [-1, 1];
const seq = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

// A continuous stamping between successive sections. Share the normals
// within a press. Each subsequent press leaves a crease at the join.
function stamp(b: Builder, paint: string, rows: Point[][], flip = false) {
  const columns = rows[0].length,
    order: number[] = [];
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < columns - 1; j++) {
      const a = (i - 1) * columns + j,
        c = a + columns;
      if (flip) order.push(a, c + 1, c, a, a + 1, c + 1);
      else order.push(a, c, c + 1, a, c + 1, a + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3));
  g.setIndex(order);
  b.add(g, paint);
}

// One outer face. Turn the left hub through pi about the steering axis
// and reverse its rolling angle so both contact patches move together.
export function roadWheel() {
  const b = new Builder('indexed');
  const arc = seq(20).map((i) => i * Math.PI * 2);
  const ring = (x: number, r: number): Point[] => arc.map((t) => [x, r * Math.cos(t), r * Math.sin(t)]);
  const turn = (col: string, profile: [number, number][]) =>
    stamp(
      b,
      col,
      profile.map(([x, r]) => ring(x, r)),
      true,
    );
  turn('#14171c', [
    [-0.106, 0.258],
    [-0.099, 0.31],
    [-0.073, 0.33],
    [0.075, 0.33],
    [0.1, 0.311],
    [0.112, 0.275],
    [0.105, 0.226],
  ]);
  turn('#272932', [
    [0.105, 0.226],
    [0.109, 0.209],
  ]);
  turn('#a9aeb3', [
    [0.109, 0.209],
    [0.113, 0.202],
    [0.111, 0.192],
    [0.094, 0.187],
  ]);
  turn('#373b41', [
    [0.094, 0.187],
    [0.055, 0.188],
  ]);
  const disc = (x: number, r: number, col: string, segments: number, back = false) =>
    b.add(new T.CircleGeometry(r, segments), col, [x, 0, 0], [0, ((back ? -1 : 1) * Math.PI) / 2, 0]);
  disc(-0.106, 0.258, graphite, 16, true);
  disc(0.055, 0.19, graphite, 24);
  // Slightly swept spokes and a machined hub. No separate rim mesh.
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    const spoke = (t: number, r: number, x: number): Point => [x, Math.cos(a + t) * r, Math.sin(a + t) * r];
    stamp(b, '#b7bbbc', [
      [spoke(-0.318, 0.047, 0.115), spoke(0.318, 0.047, 0.115)],
      [spoke(-0.075, 0.122, 0.094), spoke(0.248, 0.122, 0.094)],
      [spoke(0.07, 0.197, 0.11), spoke(0.205, 0.197, 0.11)],
    ]);
    stamp(b, '#737a80', [
      [spoke(0.318, 0.047, 0.115), spoke(0.318, 0.047, 0.081)],
      [spoke(0.248, 0.122, 0.094), spoke(0.248, 0.122, 0.073)],
      [spoke(0.205, 0.197, 0.11), spoke(0.205, 0.197, 0.082)],
    ]);
  }
  disc(0.116, 0.061, steel, 14);
  disc(0.12, 0.033, chrome, 10);
  return b.geometry();
}

type Station = [x: number, z: number, cut?: number];
const hip = 0.927;
const arch = 0.395;
const axes = [-1.35, 1.35];
function profile(van: boolean) {
  const knots: Station[] = [
    [hip, -1.94],
    [hip, -1.82],
  ];
  for (const axle of axes) {
    if (axle > 0) for (const z of [-0.94, -0.815, -0.35, 0.075, 0.245, 0.64, 0.87, 0.94]) knots.push([hip, z]);
    knots.push([hip, axle - arch - 0.004, 0.231]);
    for (const t of seq(12))
      knots.push([hip, axle - Math.cos(Math.PI * t) * arch, 0.305 + arch * Math.sin(Math.PI * t)]);
    knots.push([hip, axle + arch + 0.004, 0.231]);
  }
  knots.push([hip, 1.827], [hip, 1.94]);
  if (van) knots.push([hip, 2.24]);
  for (const z of van ? [-1.66] : [-1.111, 1.53]) {
    const offset = z - Math.sign(z) * 1.35;
    knots.push([hip, z, 0.305 + Math.sqrt(arch * arch - offset * offset)]);
  }
  knots.sort((a, b) => a[1] - b[1]);
  return knots;
}
function face(van: boolean, end: number, x: number) {
  const s = Math.abs(x) / hip,
    z = van ? (end < 0 ? 2.276 : 2.29) : end < 0 ? 2.248 : 2.239;
  const taper = van && end > 0 ? 0.05 : z - 1.94;
  return end * (z - taper * (0.26 * s * s + 0.29 * s ** 6 + 0.45 * s ** 20));
}

function press(van: boolean, [x, z, y = 0.231]: Station): Point[] {
  const f = z < 0,
    belt = van ? 1.18 : 0.965;
  const nose = f ? (van ? 1.66 : 1.111) : van ? 2.24 : 1.53;
  const t = clamp01((Math.abs(z) - nose) / (Math.abs(face(van, Math.sign(z), 0)) - nose));
  const deck = belt - t ** 1.38 * (van ? (f ? 0.15 : 0.012) : f ? 0.145 : 0.054);
  const crease = 0.737 + (van ? 0.152 : 0) + Math.max(0, z) * 0.013;
  const row = (height: number, sweep: number, setback = 0): Point => [
    (x * sweep) / hip,
    height,
    z - Math.sign(z) * setback * clamp01((Math.abs(z) - 1.94) * 4) * (van && z > 0 ? 0.25 : 1),
  ];
  // True open wheel cutouts. The sill, door, shoulder and bonnet meet at
  // matching points on both ends, including the van's high square back.
  return [
    row(y, 0.88, 0.037),
    row(y + (0.746 - y) * 0.184, 0.916),
    row(y + (crease - y) * 0.608, 0.925),
    row(crease, 0.927),
    row(crease + 0.022, 0.921),
    row(crease + (deck - crease) * 0.59, 0.916, 0.004),
    row(deck - 0.025, 0.906, 0.017),
    row(deck - 0.006, 0.891, 0.038),
    row(deck, van ? 0.875 : 0.877, 0.054),
  ];
}

function sideWidths(z: number, y: number, van: boolean) {
  const rows = press(van, [hip, z]);
  for (let i = 1; i < rows.length; i++) {
    const [x0, h0] = rows[i - 1],
      [x1, h1] = rows[i];
    if (y < h1) return x0 + (x1 - x0) * clamp01((y - h0) / (h1 - h0));
  }
  return rows.at(-1)![0];
}

function pressSheet(b: Builder, paint: string, knots: Station[], van: boolean, reverse: boolean) {
  const columns = knots.map((s) => press(van, s));
  const r = columns[0].map((_, i) => columns.map((c) => c[i]));
  stamp(b, paint, r.slice(0, 4), reverse);
  stamp(b, paint, r.slice(3), reverse);
  return r.at(-1)!;
}

function arches(b: Builder, van: boolean, paint: string) {
  const y = 0.305,
    w = 0.395,
    axis: [number, number, number] = [0, 0, Math.PI / 2];
  for (const axle of axes) {
    b.cyl(0.36, 0.36, 1.332, soot, [0, 0.378, axle], axis, 16);
    for (const k of sides) {
      const arc = (r: number, x: number): Point[] =>
        seq(12).map((t) => [k * x, y + r * Math.sin(Math.PI * t), axle - r * Math.cos(Math.PI * t)]);
      stamp(b, '#0b1016', [arc(0.37, 0.64), arc(0.37, 0.918)], k < 0);
      stamp(b, graphite, [arc(0.369, 0.918), arc(0.386, 0.934), arc(0.409, 0.939)], k < 0);
      stamp(b, van ? graphite : paint, [arc(0.409, 0.939), arc(0.43, 0.932), arc(0.453, 0.9)], k < 0);
      for (const s of sides) b.box(0.033, 0.098, 0.045, graphite, [k * 0.907, y - 0.047, axle + s * w]);
    }
  }
  b.box(1.62, 0.123, 4.087, soot, [0, 0.289, 0]);
  b.box(1.808, 0.089, 1.851, graphite, [0, 0.244, 0]);
}

function shell(b: FleetPanels, van: boolean, paint: string) {
  const flank = profile(van),
    width = van ? 0.875 : 0.877;
  arches(b, van, paint);
  for (const k of sides) {
    pressSheet(
      b,
      paint,
      flank.map(([x, z, y]) => [x * k, z, y]),
      van,
      k < 0,
    );
    // Rolled door bottoms fit inside the stamped wheel lip.
    const sill = flank.map(([, z, y = 0.231]): Point => [0.88 * k, y, z]);
    stamp(b, graphite, [sill, sill.map(([, y, z]): Point => [k * 0.649, y, z])], k > 0);
    b.box(0.044, 0.033, 1.879, van ? graphite : steel, [0.901 * k, 0.262, 0]);
    const deck = van ? (k < 0 ? -1.66 : 2.24) : k < 0 ? -1.111 : 1.53;
    const stations = [0, 0.28, 0.466, 0.593, 0.731, 0.814, 0.87, 0.912, hip];
    const faces = stations
      .slice(1)
      .reverse()
      .map((x) => -x)
      .concat(stations);
    const end = pressSheet(
      b,
      paint,
      faces.map((x) => [x, face(van, k, x)]),
      van,
      k > 0,
    );
    const base = van ? 1.18 : 0.965;
    const bonnet = (t: number, i: number): Point => {
      const [x, y, z] = end[i];
      const crown = (1 - (x / width) ** 4) * 0.123 * t * (1 - t);
      return [x, base + (y - base) * t ** 1.38 + (van && k > 0 ? 0 : crown), deck + (z - deck) * t];
    };
    if (!(k === 1 && van)) {
      // Match the wing's outer rail exactly. The inside of the crease
      // follows a smaller set of stations to keep the traffic budget low.
      const path = [0, 0.18, 0.51, 0.79, 1];
      const grid = path.map((t) => end.slice(1, -1).map((_, i) => bonnet(t, i + 1)));
      for (const side of sides) {
        const lip = flank.filter(([, z]) => k * (z - deck) >= 0).sort((a, b) => k * (a[1] - b[1]));
        const rail = lip.map(([x, z, h]) => press(van, [side * x, z, h]).at(-1)!);
        const rim = grid.map((line) => line[side < 0 ? 0 : line.length - 1]);
        const pos: number[] = [],
          order: number[] = [];
        const flip = k * side < 0;
        for (const v of [...rim, ...rail]) pos.push(...v);
        let i = 0,
          j = 0;
        while (i + 1 < rim.length || j + 1 < rail.length) {
          const a = i,
            c = rim.length + j;
          const outer = i + 1 >= rim.length || (j + 1 < rail.length && k * (rail[j + 1][2] - rim[i + 1][2]) < 0);
          const next = outer ? rim.length + ++j : ++i;
          order.push(...(flip ? [a, c, next] : [a, next, c]));
        }
        const seam = new T.BufferGeometry();
        seam.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        seam.setIndex(order);
        b.add(seam, paint);
      }
      stamp(b, paint, grid, k < 0);
    } else {
      // Narrow lip under the split doors of the van.
      stamp(b, paint, [end.map(([x]): Point => [x, base + 0.008, 2.235]), end]);
    }
  }
  if (van) greenhouse(b, true, paint);
  else saloon(b, paint);
}

type Label = ReturnType<typeof fleetNumber>;
function ends(b: FleetPanels, l: Builder, van: boolean, taxi: boolean, paint: string, tag: Label, bumpers: Bumper[]) {
  for (const k of sides) {
    const fore = k < 0;
    const sheet = (
      builder: Builder,
      col: string,
      points: number[],
      low: number,
      high: number,
      off: number,
      drift = 0,
    ) => {
      const line = (h: number): Point[] =>
        points.map((x) => [x, h + drift * (Math.abs(x) - 0.474), face(van, k, x) + k * off]);
      stamp(builder, col, [line(low), line(high)], k > 0);
    };
    const trim = (col: string, x: number[], lo: number, hi: number, off: number, drift = 0) =>
      sheet(b, col, x, lo, hi, off, drift);
    const light = (col: string, x: number[], lo: number, hi: number, off: number, drift = 0) =>
      sheet(l, col, x, lo, hi, off, drift);
    const half = [0, 0.337, 0.544, 0.67, 0.762, 0.832, 0.87, 0.9, 0.917],
      across = half
        .slice(1)
        .reverse()
        .map((v) => -v)
        .concat(half);
    // Shadow behind a breakaway lip remains with the chassis.
    trim(soot, across, 0.318, 0.438, 0.006);
    const start = b.vertexCount;
    const edge = (d: number, y: number): Point[] => across.map((x) => [x, y, face(van, k, x) + k * d]);
    stamp(
      b,
      van ? graphite : paint,
      [
        edge(-0.022, 0.239),
        edge(0.031, 0.278),
        edge(0.059, 0.335),
        edge(0.071, 0.429),
        edge(0.059, 0.46),
        edge(-0.017, 0.49),
      ],
      k > 0,
    );
    trim(rubber, across, 0.284, 0.321, 0.063);
    trim(chrome, across, 0.44, 0.464, 0.073);
    if (fore) {
      const slot = [-0.593, -0.554, -0.444, -0.255, 0, 0.255, 0.444, 0.554, 0.593];
      trim(soot, slot, 0.303, 0.453, 0.078);
      for (const y of [0.326, 0.36, 0.398, 0.44]) trim('#393d42', slot, y, y + 0.007, 0.081);
    }
    bumpers.push({ start, end: b.vertexCount, z: face(van, k, 0), loose: false });
    const y = fore ? 0.418 : van ? 0.674 : 0.618;
    const z = face(van, k, 0);
    b.box(0.494, 0.145, 0.031, graphite, [0, y, z + k * (fore ? 0.09 : 0.015)]);
    const p = z + k * (fore ? 0.108 : 0.033);
    b.panel(
      tag.plate,
      [-0.224, y - 0.052, p],
      [-0.224, y + 0.059, p],
      [0.224, y + 0.059, p],
      [0.224, y - 0.052, p],
      k > 0,
      fore ? 1 : 0,
      fore ? 0 : 1,
    );
    if (fore) {
      const grille = [-0.478, -0.444, -0.327, -0.181, 0, 0.181, 0.327, 0.444, 0.478];
      const high = van ? 0.926 : 0.768;
      trim(chrome, grille, 0.553, high, 0.018);
      trim(soot, grille, 0.577, high - 0.017, 0.022);
      const n = van ? 8 : 4;
      for (let i = 0; i < n; i++) {
        const y = 0.593 + ((high - 0.626) * i) / n;
        trim(i === n - 1 || taxi ? steel : '#46505b', grille, y, y + 0.011, 0.026);
      }
      b.box(0.367, 0.021, 0.023, chrome, [0, high - 0.087, z - 0.035]);
      b.cyl(0.064, 0.064, 0.023, chrome, [0, high - 0.082, z - 0.053], [Math.PI / 2, 0, 0], 10);
      b.cyl(0.046, 0.046, 0.021, '#1e363f', [0, high - 0.082, z - 0.061], [Math.PI / 2, 0, 0], 10);
    } else {
      trim('#4a4b4d', across, van ? 1.097 : 0.826, van ? 1.128 : 0.842, 0.003);
      trim(chrome, [-0.497, -0.35, 0, 0.35, 0.497], y + 0.091, y + 0.107, 0.031);
      if (!van) {
        trim(rubber, [-0.327, -0.2, 0, 0.2, 0.327], 0.856, 0.895, 0.011);
        light('#df110b', [-0.302, -0.19, 0, 0.19, 0.302], 0.865, 0.882, 0.015);
        b.box(0.075, 0.061, 0.029, steel, [0, 0.779, z + 0.013]);
      }
    }
    for (const side of sides) {
      const trace = (...xs: number[]) => xs.map((x) => side * x).sort((a, b) => a - b);
      const band = trace(0.453, 0.51, 0.58, 0.65, 0.705, 0.771, 0.825, 0.862, 0.886, 0.904);
      const slit = trace(0.475, 0.51, 0.58, 0.65, 0.705, 0.771, 0.825, 0.862, 0.886);
      const h = fore ? (van ? 0.776 : 0.684) : van ? 0.755 : 0.712;
      const pitch = fore ? 0.132 : 0.047;
      if (!fore && van) {
        const corner = trace(0.699, 0.78, 0.842, 0.874, 0.898);
        trim(graphite, corner, 0.493, 1.079, 0.019);
        trim('#691814', corner, 0.516, 1.052, 0.027);
        for (const y of [0.552, 0.775, 0.848, 0.94]) light('#fb2512', trace(0.727, 0.82, 0.87), y, y + 0.044, 0.038);
        light('#ff9126', trace(0.739, 0.812, 0.871), 0.641, 0.707, 0.039);
        trim('#c2b8a4', corner, 0.718, 0.757, 0.045);
      } else {
        trim(rubber, band, h - 0.087, h + 0.089, 0.033, pitch);
        trim(fore ? '#333638' : '#73100e', slit, h - 0.069, h + 0.071, 0.041, pitch);
        if (fore) {
          // Recessed twin projectors behind a brow that follows the wing.
          for (const x of [0.539, 0.681]) {
            const a = x * side,
              y = h + (x - 0.474) * pitch - 0.012,
              z = face(van, k, a) - 0.063;
            const angle = Math.PI - 0.312 * side;
            b.add(new T.CircleGeometry(0.056, 12), '#b1afa8', [a, y, z], [0, angle, 0], [1.085, 1, 1]);
            l.add(new T.CircleGeometry(0.043, 10), '#fff5d9', [a, y, z - 0.007], [0, angle, 0], [1.045, 1, 1], 3.8);
          }
          light('#fff5e4', slit, h + 0.04, h + 0.054, 0.051, pitch);
          trim(chrome, band, h + 0.079, h + 0.088, 0.041, pitch);
          const slot = trace(0.638, 0.694, 0.755, 0.796, 0.84);
          trim(rubber, slot, 0.324, 0.417, 0.072);
          light('#ede8cc', trace(0.672, 0.698, 0.764, 0.805), 0.368, 0.388, 0.08);
        } else {
          for (const y of [h - 0.054, h + 0.011]) light('#ff210d', slit, y, y + 0.035, 0.049, pitch);
          light('#ff331b', trace(0.472, 0.513), h - 0.043, h + 0.038, 0.054, pitch);
        }
        const amber = trace(0.756, 0.788, 0.827, 0.862);
        light('#ff9126', amber, h - 0.045, h - 0.011, 0.06, pitch);
      }
    }
  }
}
function flanks(b: FleetPanels, l: Builder, van: boolean, taxi: boolean, paint: string, tag: Label) {
  const belt = van ? 1.18 : 0.965;
  for (const k of sides) {
    const strip = (y: number, lo: number, hi: number, shift = 0): Point[] =>
      [lo, hi].map((z) => [k * (sideWidths(z, y, van) + shift), y, z]);
    const line = (col: string, lo: number, hi: number, y: number, h: number, shift: number) =>
      stamp(b, col, [strip(y, lo, hi, shift), strip(y + h, lo, hi, shift)], k < 0);
    const trim = (dy: number, dx: number): Point[] =>
      [-1.882, -1.66, -1.312, -1.111, 0.11, 1.53, 1.75, 1.889].map((z) => {
        const y = press(van, [hip, z]).at(-1)![1] + dy;
        return [k * (sideWidths(z, y, van) + dx), y, z];
      });
    stamp(b, '#373941', [trim(-0.069, 0.008), trim(-0.047, 0.008)], k < 0);
    stamp(b, chrome, [trim(-0.059, 0.012), trim(-0.05, 0.012)], k < 0);
    line(steel, -0.925, 0.925, 0.329, 0.018, 0.013);
    for (const z of van ? [-0.907, -0.126, 0.04, 0.914] : [-0.925, 0.112, 0.91]) {
      const levels = [0.28, 0.327, 0.467, 0.641, 0.746, belt - 0.097, belt - 0.026];
      stamp(
        b,
        graphite,
        levels.map((y) => strip(y, z - 0.005, z + 0.005, 0.005)),
        k < 0,
      );
    }
    for (const z of van ? [-0.284, 0.188] : [-0.04, 0.749]) {
      const h = belt - 0.13;
      const x = sideWidths(z, h, van);
      b.box(0.021, 0.044, 0.197, rubber, [k * (x + 0.005), h, z]);
      b.box(0.034, 0.021, 0.179, van ? steel : chrome, [k * (x + 0.021), h + 0.012, z]);
    }
    const z = van ? -1.236 : -0.826;
    b.box(0.14, 0.044, 0.076, graphite, [k * 0.913, belt + 0.06, z]);
    const y = belt + 0.114;
    b.ball(0.1, graphite, [k * 1.01, y - 0.028, z], [1.19, 0.536, 0.75], 7);
    b.ball(0.099, paint, [k * 1.01, y, z - 0.006], [1.17, 0.56, 0.757], 7);
    b.box(0.157, 0.072, 0.015, '#a2b8c0', [k * 1.017, y - 0.01, z + 0.055], [0, -k * 0.13, 0]);
    l.box(0.019, 0.021, 0.099, '#ff9126', [k * 0.935, belt - 0.165, -1.856]);
    if (taxi) {
      const x = 0.941 * k;
      b.panel(panels.checks, [x, 0.622, -0.898], [x, 0.719, -0.898], [x, 0.719, 0.898], [x, 0.622, 0.898], k < 0);
      for (const y of [0.609, 0.725]) line('#49301d', -0.898, 0.898, y, 0.008, 0.012);
    }
    if (van) {
      b.box(0.075, 0.066, 3.117, graphite, [k * 0.634, 2.115, 0.57]);
      for (const z of [-0.707, 1.923]) b.box(0.162, 0.098, 0.144, rubber, [k * 0.634, 2.121, z]);
      b.box(0.026, 0.815, 0.028, '#38414a', [k * 0.842, 1.599, 0.036], [0, 0, k * 0.08]);
      const x0 = k * 0.884,
        x1 = k * 0.836;
      b.panel(
        tag.van,
        [x0, 1.242, 0.317],
        [x1, 1.918, 0.317],
        [x1, 1.918, 1.865],
        [x0, 1.242, 1.865],
        k < 0,
        k > 0 ? 1 : 0,
        k > 0 ? 0 : 1,
      );
      b.box(0.033, 0.038, 1.787, steel, [k * 0.915, 1.089, 1.06]);
      b.box(0.12, 0.077, 0.067, steel, [k * 0.729, 1.933, 2.248]);
    }
  }
  if (van) {
    for (const z of [-0.707, 1.923]) b.box(1.723, 0.058, 0.119, steel, [0, 2.182, z]);
    b.box(0.019, 0.818, 0.03, graphite, [0, 1.61, 2.24]);
    b.box(0.018, 0.373, 0.076, graphite, [0, 0.977, 2.283]);
    b.box(0.216, 0.063, 0.049, rubber, [0.136, 0.914, 2.31]);
  } else if (taxi) {
    b.box(0.627, 0.029, 0.29, rubber, [0, 1.534, 0.168]);
    b.box(0.562, 0.149, 0.194, '#b89143', [0, 1.62, 0.168]);
    b.box(0.51, 0.016, 0.164, '#f5cd61', [0, 1.695, 0.168]);
    for (const k of sides) {
      const z = 0.168 + k * 0.098;
      b.panel(
        panels.taxi,
        [-0.274, 1.556, z],
        [-0.274, 1.69, z],
        [0.274, 1.69, z],
        [0.274, 1.556, z],
        k > 0,
        k < 0 ? 1 : 0,
        k < 0 ? 0 : 1,
      );
    }
  }
}
export function streetCar(rng: Rng, kind: Kind, badge?: number, batch = false) {
  const topology = batch ? 'indexed' : 'flat';
  const b = new FleetPanels(topology),
    l = new Builder(topology),
    bumpers: Bumper[] = [];
  const tag = fleetNumber(rng, badge);
  const taxi = kind === 'taxi',
    van = kind === 'van';
  const paint = taxi ? '#eda527' : badge === undefined ? rng.pick(PAINTS) : PAINTS[badge % PAINTS.length];
  shell(b, van, paint);
  ends(b, l, van, taxi, paint, tag, bumpers);
  flanks(b, l, van, taxi, paint, tag);
  return { b, l, bumpers };
}

// The roof meets the side windows in a bowed rail. Each pillar shares
// both of its edges with the windscreen and the adjacent window.
function saloon(b: FleetPanels, paint: string) {
  const sill = [-1.111, -1.018, 0.071, 0.168, 0.758, 0.787, 1.379, 1.53];
  const roof = [-0.428, -0.354, 0.045, 0.143, 0.663, 0.691, 0.772, 0.938];
  const columns = [-1, -0.915, -0.65, 0, 0.65, 0.915, 1];
  const rail = (u: number, i: number): Point => {
    const a = roof[i];
    const v = (a - 0.255) / 0.683;
    const y = 1.531 - 0.054 * u ** 4 - 0.049 * v * v;
    return [u * 0.712, y, a - (i === 0 ? 0.05 : i === roof.length - 1 ? -0.027 : 0) * (1 - u * u)];
  };
  const pane = (t: number, i: number, u: number): Point => {
    const [x, y, z] = rail(u, i);
    return [
      x * t + 0.877 * u * (1 - t) + 0.025 * t * (1 - t) * u,
      0.965 + (y - 0.965) * t,
      sill[i] + (z - sill[i]) * t,
    ];
  };
  // waist, brightwork, glass and upper rubber, roof edge
  const grid = [0, 0.024, 0.062, 0.883, 0.912, 0.963, 1];
  for (const k of sides) {
    const side = (j: number) => roof.map((_, i) => pane(grid[j], i, k));
    const glass = k < 0 ? panels.front : panels.rear;
    const screen = (j: number) => columns.map((u) => pane(grid[j], k < 0 ? 0 : roof.length - 1, u));
    for (let j = 0; j < grid.length - 1; j++) {
      const lo = side(j),
        hi = side(j + 1),
        f = screen(j),
        g = screen(j + 1);
      if (j !== 2) {
        const finish = j === 0 ? steel : j === 1 || j === 3 ? rubber : paint;
        stamp(b, finish, [lo, hi], k < 0);
        stamp(b, j === 0 ? rubber : finish, [f, g], k > 0);
        continue;
      }
      for (let i = 0; i < lo.length - 1; i++) {
        if (i % 2 === 1) b.panel(i === 1 ? panels.side : panels.quarter, lo[i], hi[i], hi[i + 1], lo[i + 1], k < 0);
        else stamp(b, i === 2 || i === 4 ? rubber : paint, [lo.slice(i, i + 2), hi.slice(i, i + 2)], k < 0);
      }
      const uv = (i: number) => 0.5 + (k * columns[i]) / 1.83;
      for (let i = 0; i < f.length - 1; i++) {
        if (i === 0 || i === f.length - 2) stamp(b, paint, [f.slice(i, i + 2), g.slice(i, i + 2)], k > 0);
        else b.panel(glass, f[i], g[i], g[i + 1], f[i + 1], k > 0, uv(i), uv(i + 1));
      }
    }
  }
  stamp(
    b,
    paint,
    roof.map((_, i) => columns.map((u) => rail(u, i))),
  );
}
