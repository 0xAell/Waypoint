import { fittedSeats } from '../bus/fittings';
import type { Placement } from '../bus/cloth';
import { rowPlates, roadRows } from '../bus/rowPlates';
import { Rng } from '../core/math';
import { ease } from '../core/joinery';
import { Paint, half, PI, ink, brass, type XYZ, curve, beam } from './art';
import { firstRow, rowSpacing, aisleX, boardingEdge, frontWall } from './layout';
import { bendStart } from './arcade';
import { Panels } from './panels';
import { hangPrints, localFrame, luggageTag, tourPrint } from './broadsides';

const trim = '#b68a51',
  shell = '#462b26',
  shadow = '#311d1b',
  varnish = '#763b2c';
const base = 1.976,
  sideAxis: XYZ = [0, 0, half];
const leather = ['#684330', '#354a42', '#562e29', '#835437', '#313f4a', '#57383a'];

function prospects(p: Paint, labels: Panels, x: number, z: number, d: number, i: number) {
  const center = x + d * ((i % 3) - 1) * 0.051;
  const { b } = p;
  const size = 0.156 + (i % 5) * 0.014,
    height = size * 1.375;
  const q: XYZ = [center, 0.84 + height * 0.287, z - 0.434],
    angle: XYZ = [0.027, PI, (i % 2 ? 0.061 : -0.091) * d];
  const pt = localFrame(q, angle);
  b.box(size + 0.013, height + 0.01, 0.008, '#c8b184', q, angle);
  const w = size * 0.5,
    h = height * 0.5;
  labels.quad(
    pt(-w, -h, 0.0046),
    pt(w, -h, 0.0046),
    pt(w, h, 0.0046),
    pt(-w, h, 0.0046),
    '#ffeace',
    tourPrint(i % 6),
    1.44,
  );
  if (i % 3 !== 1) {
    const at: XYZ = [x - d * 0.126, 0.884, z - 0.436];
    const yaw: XYZ = [0.031, PI, -d * 0.152],
      h = localFrame(at, yaw);
    b.box(0.048, 0.147, 0.003, '#ead3a2', at, yaw);
    labels.quad(
      h(-0.023, 0.072, 0.0023),
      h(-0.023, -0.072, 0.0023),
      h(0.023, -0.072, 0.0023),
      h(0.023, 0.072, 0.0023),
      '#f7d6b7',
      luggageTag((i + 3) % 6),
      1.71,
    );
  }
}

export function seats(p: Paint) {
  const places: Placement[] = [],
    labels = new Panels();
  const x0 = aisleX(firstRow);
  rowPlates(p.group, p.b, roadRows + 1, x0, 1.913, (i) => firstRow - i * rowSpacing - 0.122);
  let n = 0;
  for (let i = 0; i < 12; i++)
    for (const d of [-1, 1]) {
      const z = firstRow - i * rowSpacing,
        x = aisleX(z) + d * 0.838;
      const index = 2 * i + (d > 0 ? 1 : 0);
      places.push({ x, y: 0, z, vip: i === 1 || i === 2 });
      if ((index * 5) % 7 < 4 && i !== 11) prospects(p, labels, x, z, d, n++);
    }
  fittedSeats(p.group, places, false);
  hangPrints(labels, p.group, 'Folded route leaflets');
}

function caseTicket(p: Paint, labels: Panels, x: number, y: number, z: number, d: number, i: number) {
  const o: XYZ = [x, y, z];
  const angle: XYZ = [-0.22 + 0.327 * Math.cos(i), -d * half, 0],
    pt = localFrame(o, angle);
  const a = 0.067,
    h = 0.02;
  p.b.box(a * 2 + 0.004, h * 2 + 0.003, 0.004, '#cf915c', o, angle);
  labels.quad(
    pt(-a, -h, 0.0025),
    pt(a, -h, 0.0025),
    pt(a, h, 0.0025),
    pt(-a, h, 0.0025),
    '#fff8e9',
    luggageTag(i % 6),
    1.658,
  );
}
function valise(p: Paint, labels: Panels, d: number, x: number, z: number, h: number, span: number, i: number) {
  const { b } = p,
    y = base + h / 2,
    a = x - d * 0.161;
  const skin = leather[(i + 3) % leather.length],
    leash = i % 3 ? shadow : varnish;
  ease(b, 0.318, h, span, 0.031, skin, [x, y, z]);
  b.box(0.32, 0.012, span + 0.002, shadow, [x, base + h * 0.627, z]);
  b.box(0.321, 0.004, span + 0.004, trim, [x, base + h * 0.647, z]);
  for (const u of [-1, 1]) {
    const e = z + 0.316 * span * u;
    b.box(0.326, h + 0.005, 0.032, leash, [x, y, e]);
    for (const v of [-1, 1]) b.box(0.327, h + 0.006, 0.002, '#b18052', [x, y, e + v * 0.012]);
    b.box(0.019, 0.039, 0.035, trim, [a, base + h * 0.61, e]);
    b.box(0.026, 0.022, 0.023, shadow, [a, base + h * 0.609, e]);
    b.cyl(0.005, 0.005, 0.03, brass, [a, base + h * 0.622, e], sideAxis, 7);
    for (const side of [-1, 1]) {
      const q = z + u * (span / 2 - 0.026),
        v = side < 0 ? base + 0.021 : base + h - 0.023;
      b.box(0.016, 0.028, 0.038, trim, [a + 0.008 * d, v, q]);
      b.box(0.043, 0.011, 0.043, '#916239', [a + 0.028 * d, v + side * 0.012, q]);
    }
    b.box(0.032, 0.036, 0.023, trim, [a, base + h * 0.657, z + 0.072 * u]);
  }
  const upper = base + h * 0.652;
  curve(
    b,
    [
      [a, upper, z - 0.072],
      [a - d * 0.028, upper + 0.016, z - 0.066],
      [a - d * 0.044, upper + 0.021, z],
      [a - d * 0.028, upper + 0.016, z + 0.066],
      [a, upper, z + 0.072],
    ],
    0.009,
    shadow,
    9,
  );
  if (i % 4 !== 0) caseTicket(p, labels, a - d * 0.007, base + h * 0.284, z + 0.012, d, i);
}
function hatbox(p: Paint, labels: Panels, d: number, x: number, z: number, i: number) {
  const { b } = p,
    light = i % 2 ? '#d9a776' : '#b58058';
  b.cyl(0.157, 0.153, 0.187, light, [x, base + 0.097, z], undefined, 20);
  b.cyl(0.164, 0.164, 0.049, '#693c34', [x, base + 0.206, z], undefined, 20);
  for (const y of [0.019, 0.071, 0.112, 0.152, 0.193, 0.214])
    b.cyl(0.164, 0.161, 0.004, y > 0.18 ? '#ebba7d' : '#894830', [x, base + y, z], undefined, 20);
  b.box(0.028, 0.006, 0.31, '#823d38', [x, base + 0.232, z]);
  for (const s of [-1, 1]) {
    const edge = z + s * 0.118;
    b.cyl(0.013, 0.013, 0.039, shadow, [x - d * 0.096, base + 0.161, edge], sideAxis, 7);
  }
  curve(
    b,
    [
      [x - d * 0.096, base + 0.161, z - 0.118],
      [x - d * 0.169, base + 0.153, z - 0.086],
      [x - d * 0.177, base + 0.122, z + 0.07],
      [x - d * 0.096, base + 0.161, z + 0.118],
    ],
    0.005,
    brass,
    9,
  );
  caseTicket(p, labels, x - d * 0.158, base + 0.09, z, d, i);
}
function post(p: Paint, labels: Panels, d: number, x: number, z: number, i: number) {
  const { b } = p;
  for (let k = 0; k <= 1; k++) {
    const y = base + 0.008 + 0.098 * k,
      col = k ? '#bc8056' : '#905837',
      a = 0.243 + k * 0.022;
    ease(b, a, 0.087, 0.353, 0.009, col, [x, y + 0.044, z]);
    for (const j of [-1, 1]) b.box(a + 0.004, 0.089, 0.007, '#dfc58f', [x, y + 0.044, z + 0.114 * j]);
    b.box(0.007, 0.092, 0.355, '#e4cf9b', [x, y + 0.043, z]);
    caseTicket(p, labels, x - d * (a * 0.5 + 0.002), y + 0.043, z, d, i + k);
  }
}
export function parcels(p: Paint) {
  const rng = new Rng(9127),
    labels = new Panels();
  // Keep the space swept by the diagonal rack braces clear. Each piece
  // rests on the slats behind a single retaining rail.
  let i = 0;
  for (const d of [-1, 1]) {
    const area = ((d < 0 ? boardingEdge : frontWall) - bendStart) / 6;
    const x = aisleX(frontWall) + d * 0.984;
    for (let j = 0; j < 6; j++) {
      const left = bendStart + j * area;
      let pos = left + rng.range(0.107, 0.236);
      if (d > 0 && j === 5) continue;
      for (let k = 0; k < 3; k++) {
        const kind = (j * 2 + k + (d < 0 ? 1 : 4)) % 7;
        const wide = kind === 3 ? 0.343 : kind === 5 ? 0.367 : rng.range(0.445, 0.601);
        if (pos + wide > left + area - 0.098) break;
        const z = pos + wide * 0.5;
        pos += wide + rng.range(0.047, 0.167);
        if (k === 1 && rng.chance(0.37)) continue;
        if (kind === 3) hatbox(p, labels, d, x, z, i);
        else if (kind === 5) post(p, labels, d, x, z, i);
        else valise(p, labels, d, x, z, rng.range(0.181, 0.252), wide, i);
        i++;
      }
    }
  }
  hangPrints(labels, p.group, 'Claims · tied luggage labels');
  // A pair of folded reading glasses left on the cushion beside the
  // working copy. They clear both the rising paper and the back cushion.
  const z = firstRow - 4 * rowSpacing + 0.215,
    x = aisleX(z) - 0.841;
  for (const u of [-1, 1]) {
    p.b.torus(0.035, 0.0037, trim, [x + u * 0.046, 0.624, z], [-half + 0.051, 0, 0]);
    beam(p.b, [x + u * 0.081, 0.622, z], [x - u * 0.044, 0.612, z + 0.008], 0.004, shell);
    p.b.ball(0.0048, ink, [x + 0.081 * u, 0.624, z], 1, 6);
  }
  curve(
    p.b,
    [
      [x - 0.012, 0.624, z],
      [x, 0.632, z - 0.003],
      [x + 0.012, 0.624, z],
    ],
    0.003,
    trim,
    5,
  );
}
