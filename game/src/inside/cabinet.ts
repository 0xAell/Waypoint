import * as T from 'three';
import { moulding } from '../core/sweep';
import { plate } from '../core/joinery';
import { smooth } from '../core/math';
import { aisleX } from './layout';
import { Panels, planks } from './panels';
import { localFrame } from './broadsides';
import { type Paint, ink, brass, half, beam, sign, type XYZ } from './art';
import type { Catalogue } from './catalogue';

const divisions = 6,
  step = 0.806,
  first = 14.167;
const oak = '#7f482e',
  lacquer = '#483029',
  bright = '#bc7650',
  shadow = '#251920',
  patina = '#9b693b',
  gilt = '#e3ac56';
export const top = 0.919,
  pad = 0.93;
export const serviceAt = (i: number) => first - i * step;
const start = serviceAt(divisions - 1) - step * 0.5,
  fullEnd = first + step * 0.5;
const slope = (z: number) => Math.atan2(aisleX(z + 0.017) - aisleX(z - 0.017), 0.034);
const turn = (z: number, d: number) => slope(z) - d * half;
const between = (z: number, across: number, d: number) => aisleX(z) + across * d;
export const surfaceFrame = (i: number, d: number) => {
  const z = serviceAt(i),
    o = new T.Group();
  o.position.set(between(z, 1.055, d), pad, z);
  o.rotation.y = turn(z, d);
  return o;
};
const widthAt = (z: number) => step / Math.cos(slope(z));

// A bookcase and a tea bar are opposite hands of the same joinery. Each
// face follows the measured centreline of the aisle. The convex side is
// allowed to run long, so the lip is continuous on tight corners.
function cases(p: Paint, wood: Panels, d: number, base: string, end: number) {
  const { b } = p;
  const part = (offset: number, y: number, dx: number, h: number, shade: string, segments = 35) =>
    moulding(b, start, end, segments, (z) => [between(z, offset, d), y, dx, h], shade);
  part(1.072, 0.42, 0.51, 0.84, shadow);
  part(1.077, 0.065, 0.59, 0.081, ink);
  part(1.062, 0.108, 0.581, 0.023, d < 0 ? '#b0733a' : '#965632');
  part(1.081, 0.841, 0.567, 0.066, oak);
  part(1.053, 0.871, 0.645, 0.071, bright);
  part(0.74, 0.866, 0.061, 0.035, brass);
  part(0.744, 0.899, 0.041, 0.028, lacquer);
  part(0.742, 0.915, 0.042, 0.009, gilt);
  part(1.309, 0.96, 0.117, 0.086, base);
  part(1.302, 1.011, 0.106, 0.027, patina);
  part(1.296, 1.049, 0.072, 0.047, oak);
  part(1.32, 1.578, 0.077, 1.331, d < 0 ? '#194343' : '#5c2d26');
  for (let k = 0; k < 6; k++) {
    const y = 1.148 + k * 0.094;
    part(1.274, y, 0.013, 0.007, d > 0 ? '#452323' : '#18383c', 24);
  }
  for (const y of [1.596, 1.918]) {
    part(1.14, y - 0.012, 0.423, 0.047, oak);
    part(0.938, y - 0.029, 0.043, 0.062, lacquer);
    part(0.926, y - 0.039, 0.031, 0.017, brass);
    part(1.143, y + 0.018, 0.415, 0.018, bright);
    part(0.979, y - 0.055, 0.048, 0.013, '#b37739');
    part(1.068, y - 0.043, 0.113, 0.011, '#532c25');
  }
  part(0.939, 2.035, 0.053, 0.106, d === 1 ? '#603027' : '#214340');
  part(0.924, 2.017, 0.044, 0.043, brass);
  part(0.919, 2.075, 0.053, 0.023, bright);
  part(1.147, 2.116, 0.483, 0.063, lacquer);
  // Wood grain is in units of length along a board, even on the eased
  // return. Split only the edges; the joints never show radial fan cracks.
  for (let i = 0; i < 46; i++) {
    const a = start + ((end - start) * i) / 46,
      u = start + ((end - start) * (i + 1)) / 46;
    const pt = (z: number, v: number, y = top): XYZ => [between(z, v, d), y, z];
    const inner = d > 0 ? 0.754 : 1.343,
      outer = 2.097 - inner;
    wood.quad(pt(u, inner), pt(u, outer), pt(a, outer), pt(a, inner), '#d7945b', [0, 5 - i / 13, 1, 1 / 13]);
  }
  for (const z of [start, end]) {
    const s = z === start ? -1 : 1,
      x = between(z, 1.073, d);
    b.box(0.556, 0.838, 0.039, base, [x, 0.457, z]);
    b.box(0.466, 0.623, 0.02, lacquer, [x, 0.47, z + s * 0.021]);
    b.box(0.434, 0.592, 0.029, d < 0 ? '#295250' : '#803c31', [x, 0.47, z + s * 0.021]);
    b.box(0.427, 0.51, 0.048, oak, [between(z, 1.14, d), 1.861, z]);
  }
}

export function drawers(p: Paint, wood: Panels, cat: Catalogue, d: number, i: number,
  filing?: (row:number, y:number, z:number) => void) {
  const base = d < 0 ? '#1c4950' : '#673429';
  const { b } = p,
    z = serviceAt(i),
    angle = turn(z, d),
    rot: XYZ = [0, angle, 0];
  const x = between(z, 0.786, d),
    sf = localFrame([x, 0, z], rot);
  const name = i + (d < 0 ? 0 : 6);
  for (let k = 0; k < 3; k++) {
    const y = 0.238 + k * 0.227,
      dy = 0.208;
    // Across a drawer the slope changes slightly. Cut the face to that
    // slope, rather than let the neighbouring carcasses show between them.
    const zz = (f: number) => z + step * d * f;
    const here = (f: number, h: number, u: number): XYZ => [between(zz(f), u, d), h, zz(f)];
    const finish = (range: number, h: number, offset: number, shade: string) => {
      for (let q = 0; q < 6; q++) {
        const f = (q / 3 - 1) * range,
          g = f + range / 3;
        wood.quad(
          here(f, y - h, offset),
          here(g, y - h, offset),
          here(g, y + h, offset),
          here(f, y + h, offset),
          shade,
          [q / 6, k * 0.27, 1 / 6, 0.257],
        );
      }
    };
    finish(0.483, dy / 2, 0.799, d < 0 ? '#356360' : '#863d32');
    finish(0.433, dy / 2 - 0.023, 0.795, d === -1 ? '#42776e' : '#9d4f39');
    for (const s of [-1, 1]) {
      moulding(
        b,
        z - 0.433 * step,
        z + 0.433 * step,
        6,
        (z) => [between(z, 0.791, d), y + s * (dy / 2 - 0.023), 0.017, 0.012],
        s < 0 ? base : d > 0 ? '#b06440' : '#728264',
      );
      b.box(0.009, 0.166, 0.017, base, here(s * 0.434, y, 0.791), rot);
    }
    // Pull, brass rose and a handwritten slip.
    b.box(0.214, 0.074, 0.016, patina, sf(0, y + 0.023, 0), rot);
    b.box(0.194, 0.057, 0.019, gilt, sf(0, y + 0.023, 0.005), rot);
    cat.card(name, k, sf, y + 0.023, 0.015);
    for (const side of [-1, 1]) {
      const q = sf(0.078 * side, y - 0.033, 0.016);
      beam(b, sf(0.078 * side, y - 0.033, -0.005), q, 0.013, brass, 1, 9);
      beam(b, q, sf(0.074 * side, y - 0.048, 0.041), 0.007, brass, 1, 7);
    }
    beam(b, sf(-0.078, y - 0.048, 0.04), sf(0.078, y - 0.048, 0.04), 0.008, patina, 1, 8);
    filing?.(k,y,z);
  }
}

function sockets(p: Paint, d: number, z: number) {
  const x = between(z, 1.158, d),
    { b, l } = p;
  b.box(0.072, 1.384, 0.039, lacquer, [between(z, 1.266, d), 1.486, z]);
  b.box(0.081, 0.853, 0.038, oak, [between(z, 0.805, d), 0.422, z]);
  b.box(0.037, 0.711, 0.014, brass, [between(z, 0.771, d), 0.477, z]);
  b.box(0.411, 0.53, 0.042, '#4c2922', [x, 1.816, z]);
  b.box(0.055, 0.533, 0.064, oak, [between(z, 0.947, d), 1.817, z]);
  b.box(0.026, 0.497, 0.021, brass, [between(z, 0.918, d), 1.815, z]);
  b.box(0.244, 0.041, 0.047, bright, [between(z, 1.169, d), 1.55, z]);
  beam(b, [between(z, 0.986, d), 1.571, z], [between(z, 1.285, d), 1.281, z], 0.026, lacquer, 1, 9);
  beam(b, [between(z, 0.996, d), 1.59, z], [between(z, 1.272, d), 1.326, z], 0.009, brass, 1, 8);
  for (const y of [1.589, 1.907]) {
    b.box(0.077, 0.045, 0.064, patina, [between(z, 0.936, d), y, z]);
    b.box(0.051, 0.012, 0.079, gilt, [between(z, 0.91, d), y + 0.007, z]);
  }
  const peg = between(z, 1.103, d);
  b.cyl(0.082, 0.064, 0.025, brass, [peg, 1.542, z]);
  l.ball(0.055, '#ffdf92', [peg, 1.529, z], [1, 0.39, 1], 12, 1.547);
}

function onShelf(p: Paint, cat: Catalogue, d: number, i: number) {
  const z = serviceAt(i),
    span = widthAt(z) - 0.154,
    rng = cat.rng;
  const real = (q: number) => z + d * q * Math.cos(slope(z));
  const deck = 1.623,
    tea = d < 0;
  let offset = -span * 0.5;
  // The first bay contains cups and books together. The two collections
  // separate once the rail becomes the fascia of the counter.
  if (tea && i !== 0) {
    const n = Math.min(5, Math.floor(span / 0.149));
    const group = i % 2 === 0;
    for (let j = 0; j < n; j++) {
      const u = real((j - (n - 1) / 2) * 0.152),
        xx = between(u, 1.083 + rng.range(-0.013, 0.022), d);
      cat.tin(xx, deck, u, turn(u, d) + rng.range(-0.194, 0.159), group ? 0.221 : rng.range(0.16, 0.233));
    }
  } else {
    const step = i === 4 ? 0.206 * span : 0.49 * span;
    for (let j = 0; j < 16; j++) {
      const gap = i === 5 || i === 1 ? 0.006 : 0.013;
      const w = rng.range(0.033, 0.067);
      if (offset + w > step) break;
      const u = real(offset + w / 2),
        h = rng.range(0.166, 0.246);
      const tilt = j === 0 && i % 3 === 0 ? 0.097 : 0;
      cat.book(between(u, 1.091 + rng.range(-0.026, 0.04), d), deck, u, turn(u, d), w, h, tilt);
      offset += w + gap + (tilt ? 0.022 : 0);
    }
  }
  // Labelled boxes live above the stock, in the former luggage racks.
  const count = i % 3 === 2 ? 2 : 3;
  for (let j = 0; j < count; j++) {
    const u = real(((j - (count - 1) * 0.5) * span) / count);
    const wh = span / count - 0.017;
    const o: XYZ = [between(u, 1.106, d), 2.018, u],
      rt: XYZ = [0, turn(u, d), 0];
    p.b.box(
      wh,
      0.166,
      0.247,
      rng.pick(tea ? ['#744134', '#814b37', '#663732'] : ['#234850', '#344245', '#4b3236']),
      o,
      rt,
    );
    p.b.box(wh + 0.004, 0.012, 0.254, patina, [o[0], 1.985, u], rt);
  }
}

// A local writing pad is also the exact support surface for the ledger,
// the returned picture book, tea things and the reader's final landing.
function padFor(p: Paint, z: number, d: number) {
  const { b } = p,
    angle = turn(z, d),
    tr: XYZ = [0, angle, 0],
    pos: XYZ = [between(z, 1.055, d), 0, z];
  const at = localFrame(pos, tr);
  const rest = d > 0;
  const w = rest ? 0.757 : 0.798,
    depth = rest ? 0.464 : 0.446;
  const pose: XYZ = [half, 0, -angle];
  plate(b, w, depth, 0.011, 0.023, rest ? '#351e28' : '#cc955d', at(0, pad - 0.0055, 0), pose, 0.002);
  for (let i = -1; i <= 1; i += 2) {
    const x = (w - 0.041) * 0.5 * i,
      v = (depth - 0.041) * 0.5 * i;
    b.box(0.003, 0.001, depth - 0.041, rest ? '#b88559' : '#7c4930', at(x, pad, 0), tr);
    b.box(w - 0.041, 0.001, 0.003, rest ? '#b88559' : '#7c4930', at(0, pad, v), tr);
  }
}
function plaque(p: Paint, d: number) {
  // Project out over the writing mat. Keep the blade above the full
  // raised hat height, between pendants and just inside the handrail.
  const z = serviceAt(d > 0 ? 4 : 2) + 0.414,
    x = between(z, 0.336, d);
  const ceiling = 2.421 + 0.52 * smooth(15.14, 8.1, z),
    h = 2.241;
  const rot = slope(z) - 0.179 * d;
  const rt: XYZ = [0, rot, 0],
    at = localFrame([x, h, z], rt);
  const name = d < 0 ? 'NIGHT TEAS' : 'LENDING DESK';
  const hue = d < 0 ? '#155258' : '#652f2c';
  plate(p.b, 0.635, 0.205, 0.036, 0.027, '#633525', at(0, 0, 0), rt);
  plate(p.b, 0.62, 0.193, 0.043, 0.023, '#be8246', at(0, 0, 0), rt);
  for (const s of [-1, 1]) {
    sign(p.group, {
      text: name,
      sub: d < 0 ? 'PLEASE RETURN CUPS' : 'RETURN BOOKS HERE',
      w: 0.601,
      h: 0.182,
      pos: at(0, 0, 0.022 * s),
      rot: [0, rot + (s < 0 ? Math.PI : 0), 0],
      bg: hue,
      light: 1.059,
    });
    const u = s * 0.21;
    beam(p.b, at(u, 0.061, 0), at(u, ceiling - h + 0.044, 0), 0.008, brass);
    p.b.cyl(0.019, 0.019, 0.03, ink, at(u, 0.116, 0), undefined, 9);
    p.b.cyl(0.031, 0.024, 0.077, brass, at(u, ceiling - h - 0.032, 0), undefined, 10);
  }
}

export function cabinetry(p: Paint, cat: Catalogue, booth = false) {
  const wood = new Panels();
  for (const d of [-1, 1]) {
    const base = d < 0 ? '#1c4950' : '#673429';
    const from = booth && d < 0 ? 2 : 0;
    cases(p, wood, d, base, fullEnd - from * step);
    for (let i = from; i < divisions; i++) {
      const z = serviceAt(i);
      // The walking edition batches these separately so the brassware,
      // slips and drawer linings can travel together on a pull.
      if (!booth) drawers(p, wood, cat, d, i);
      sockets(p, d, z + step * 0.5);
      onShelf(p, cat, d, i);
      if (i === (d < 0 ? 2 : 4)) padFor(p, z, d);
      if (i === (d < 0 ? 2 : 4) || (i === 4 && d < 0)) {
        const scale = d < 0 && i === 4;
        const u = scale ? z - 0.084 : z;
        cat.print(d < 0 ? (i === 2 ? 0 : 2) : 1, between(u, 1.222, d), scale ? 1.39 : 1.339, u, turn(u, d));
      }
    }
    sockets(p, d, start);
    plaque(p, d);
  }
  wood.hang(p.group, planks()).name = 'Curved service desks';
}
