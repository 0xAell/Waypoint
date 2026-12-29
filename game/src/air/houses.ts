import { type Landscape, type Point } from '../core/scenery';
import { brass, gold, ink, iron, half, PI, milk } from '../inside/art';

const sides = [-1, 1];
const eaves = '#482937',
  white = '#ebd4a4',
  oak = '#975235',
  ebony = '#272835';
export const tiles = [
  ['#7e1c27', '#a22722', '#c7442a', '#b12325', '#df5426'],
  ['#12354a', '#1b585b', '#217672', '#255260', '#42898a'],
  ['#272a4e', '#3c3762', '#523754', '#382f52', '#724163'],
];
export const sashes = ['#5e3130', '#19414b', '#433148'];
const fronts = [
  ['#efd69e', '#dc9663', '#dfb06a', '#d97750'],
  ['#b7d2c3', '#d79457', '#d04331', '#fff0bf'],
  ['#844241', '#854357', '#ad5940', '#6b435c'],
];

export function windowBay(
  p: Landscape,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  trim: string,
  on: boolean,
  fine = false,
) {
  const { b, l } = p;
  if (!fine) {
    // These smaller windows are seen from about a hundred metres.
    // Leave the timber visible between panes, and use a deep reveal so
    // even the curved wall of the mill has somewhere to seat the frame.
    const light = on ? 1.383 + 0.214 * Math.cos(8.1 * x + y * 2.98) : 0.738;
    const face = z + 0.177, edge = w * 0.5 + 0.088, cap = y + 0.5 * h, foot = y - 0.5 * h;
    const lintel = cap + 0.112, split = y + h * 0.154;
    // Exactly adjoining faces keep the mullions steady when a window
    // is only a few pixels across. A backing box can bleed through.
    const bar = (u: number, v: number, low: number, high: number) =>
      b.facet([x + u, low, face], [x + v, low, face], [x + v, high, face], trim, 0.827, [x + u, high, face]);
    bar(-edge, edge, cap, lintel);
    bar(-0.042, 0.042, foot, cap);
    b.facet([x - edge, lintel, face], [x + edge, lintel, face], [x + edge, lintel, z - 0.311],
      trim, 1.316, [x - edge, lintel, z - 0.311]);
    for (const d of sides) {
      const u = x + d * edge, v = d < 0 ? z - 0.311 : face, q = d < 0 ? face : z - 0.311;
      b.facet([u, foot, v], [u, foot, q], [u, lintel, q], trim, 0.618, [u, lintel, v]);
      bar(d * (edge - 0.044) - 0.044, d * (edge - 0.044) + 0.044, foot, cap);
      const left = d < 0 ? -w * 0.5 : 0.042, right = d < 0 ? -0.042 : w * 0.5;
      bar(left, right, split - 0.042, split + 0.042);
      for (const k of sides) {
        const low = k > 0 ? split + 0.042 : foot, high = k > 0 ? cap : split - 0.042;
        const colour = on ? k > 0 ? '#ffda8b' : '#ffc66c' : k > 0 ? '#507688' : '#24415b';
        (on ? l : b).facet([x + left, low, face], [x + right, low, face], [x + right, high, face],
          colour, light, [x + left, high, face], k > 0 ? 0.869 : 0.656);
      }
    }
    b.block([x, foot - 0.067, z + 0.106], [w + 0.318, 0.138, 0.37], white, undefined, 0.544);
    return;
  }
  b.block([x, y, z + 0.036], [w + 0.17, h + 0.21, 0.143], ebony);
  (on ? l : b).block([x, y, z + 0.126], [w, h, 0.058], on ? '#ffce78' : '#386085', undefined, 1, on ? 1.598 : 0.652);
  for (const u of sides) {
    b.block([x + (w * 0.5 + 0.059) * u, y, z + 0.151], [0.117, h + 0.207, 0.142], trim);
    b.block([x, y + (h * 0.5 + 0.048) * u, z + 0.161], [w + 0.262, 0.108, 0.232], u > 0 ? trim : white);
  }
  b.block([x, y, z + 0.169], [0.046, h, 0.065], trim);
  b.block([x, y + h * 0.193, z + 0.174], [w, 0.051, 0.087], trim);
  // Each upper transom is divided into three smaller panes.
  if (w > 1.27)
    for (const d of sides) b.block([x + d * w * 0.253, y + h * 0.352, z + 0.181], [0.039, h * 0.301, 0.047], trim);
  b.block([x, y + h * 0.5 + 0.159, z + 0.086], [w + 0.422, 0.093, 0.222], oak);
  b.block([x, y + h * 0.5 + 0.224, z + 0.083], [w + 0.487, 0.047, 0.187], white);
}

export function door(p: Landscape, x: number, z: number, w: number, col: string, trim: string, fine: boolean) {
  const { b, l } = p;
  const h = 2.346;
  b.block([x, h * 0.5, z + 0.062], [w + 0.282, h + 0.147, 0.163], ebony);
  b.block([x, h * 0.5, z + 0.169], [w, h, 0.157], col, undefined, 0.474);
  if (!fine) {
    b.block([x, 0.056, z + 0.308], [w + 0.426, 0.121, 0.39], '#bf9876');
    b.block([x, 2.376, z + 0.158], [w + 0.459, 0.163, 0.394], white, undefined, 0.618);
    b.block([x, 1.06, z + 0.269], [w * 0.487, 0.126, 0.057], brass);
    for (const d of sides) {
      b.block([x + d * w * 0.211, 0.562, z + 0.249], [w * 0.332, 0.617, 0.059], trim);
      const u = x + d * w * 0.206, r = w * 0.174;
      l.facet([u - r, 1.419, z + 0.306], [u + r, 1.419, z + 0.306], [u + r, 2.121, z + 0.306],
        '#ffc968', 1.12, [u - r, 2.121, z + 0.306], 0.706);
    }
    return;
  }
  for (const d of sides) {
    b.block([x + (w * 0.5 + 0.07) * d, 1.157, z + 0.211], [0.137, 2.344, 0.142], trim);
    b.block([x + d * w * 0.231, 0.658, z + 0.261], [w * 0.386, 0.891, 0.061], trim);
    b.block([x + d * w * 0.231, 0.658, z + 0.283], [w * 0.316, 0.802, 0.036], col, undefined, 0.784);
    b.block([x + d * w * 0.231, 1.647, z + 0.256], [w * 0.399, 0.924, 0.071], ink);
    l.block([x + d * w * 0.231, 1.647, z + 0.298], [w * 0.337, 0.849, 0.034], '#ffbf64', undefined, 1, 1.473);
    b.block([x + d * w * 0.231, 1.708, z + 0.342], [w * 0.351, 0.038, 0.066], trim);
  }
  b.block([x, 1.13, z + 0.286], [0.064, 2.232, 0.074], trim);
  b.block([x, 2.314, z + 0.221], [w + 0.383, 0.152, 0.218], trim);
  b.block([x, 2.441, z + 0.125], [w + 0.621, 0.142, 0.423], white);
  b.block([x, 0.054, z + 0.352], [w + 0.412, 0.112, 0.585], '#c69e77');
  for (const d of sides) b.round([x + 0.093 * d, 1.092, z + 0.346], [0.041, 0.038, 0.054], brass);
}

// Heading toward +Z. The roof has a ridge, unequal shingle courses,
// fascia boards, turned gable finials and two round copper gutters.
export function roof(p: Landscape, y: number, w: number, d: number, rise: number, zone: number, fine = false) {
  const { b } = p;
  const angle = Math.atan2(rise, w * 0.5),
    c = Math.cos(angle);
  const k = tiles[zone],
    len = (w * 0.5) / c + 0.388,
    top = y + rise;
  const nx = fine ? 9 : 5;
  const h = len / nx;
  const edge = d * 0.5 + 0.381;
  for (const z of [d * 0.5, -d * 0.5]) {
    if (z > 0)
      b.facet([-w * 0.5, y - 0.021, z], [w * 0.5, y - 0.021, z], [0, top, z], white, 0.896, undefined, 0.761);
    else b.facet([w * 0.5, y - 0.021, z], [-w * 0.5, y - 0.021, z], [0, top, z], white, 0.896, undefined, 0.761);
    b.block([0, y - 0.056, z], [w + 0.441, 0.223, 0.158], eaves);
    b.block([0, y + rise * 0.5, z], [0.144, rise, 0.144], eaves);
    for (const s of sides) {
      if (fine || z > 0)
        b.rail([s * w * 0.357, y, z], [0, y + rise * 0.486, z], 0.111, eaves);
      if (fine)
        b.block([s * w * 0.221, y + 0.271 * rise, z], [0.087, rise * 0.549, 0.086], eaves);
    }
  }
  for (const s of sides) {
    p.place([0, top, 0], [0, 0, -s * angle], () => {
      b.block([s * len * 0.5, 0.008, 0], [len, 0.202, d + 0.658], k[0]);
      for (let j = 0; j < nx; j++) {
        const t = (j + 0.5) * h;
        const z = s * t;
        const colour = k[((j + zone * 2) % 4) + 1];
        if (fine) {
          b.block([z, 0.127, 0], [h + 0.017, 0.087, d + 0.712], colour, [0, 0, 0.052 * s]);
          b.block([s * (t + h * 0.473), 0.164, 0], [0.041, 0.021, d + 0.715], k[0]);
          for (let m = 0; m < Math.ceil(d / 0.551); m++) {
            const r = -d * 0.5 + (m + 0.5 * (j % 2)) * 0.551;
            b.block([z, 0.177, r], [h * 0.916, 0.021, 0.029], k[0], [0, 0, 0.046 * s]);
          }
        } else {
          const a = z - h * 0.5, c = z + h * 0.5;
          const low = 0.176 - s * h * 0.043, high = 0.176 + s * h * 0.043;
          const extent = 0.5 * d + 0.356;
          const start = s * (t + 0.5 * h), lip = 0.176 + h * 0.043;
          const r = extent * s;
          b.facet([start, 0.097, r], [start, 0.097, -r], [start, lip, -r], k[0], 0.79, [start, lip, r]);
          let end = -extent;
          for (let i = 0; end < extent; i++) {
            const u = Math.min(extent, end + (i === 0 && j % 2 ? 0.377 : 0.754));
            b.facet([a, low, end], [a, low, u], [c, high, u], colour,
              0.957 + 0.137 * Math.sin(1.931 * i + j), [c, high, end], 0.697);
            end = u;
          }
        }
      }
      for (const u of sides) {
        b.block([s * len * 0.5, 0.012, u * edge], [len + 0.203, 0.288, 0.112], zone === 2 ? oak : eaves);
        b.block([s * len * 0.5, 0.106, u * (edge + 0.046)], [len + 0.186, 0.056, 0.051], white);
      }
      b.column([s * len, 0, 0], 0.092, d + 0.981, iron, [half, 0, 0], 7);
    });
  }
  b.column([0, top + 0.132, 0], 0.159, d + 1.218, k[1], [half, 0, 0], 10);
  if (fine)
    for (const z of sides) {
      b.column([0, top + 0.17, z * edge], 0.065, 0.683, brass);
      b.round([0, top + 0.511, z * edge], [0.081, 0.14, 0.081], gold);
    }
}

export function chimney(p: Landscape, x: number, y: number, z: number, h: number, zone: number): Point {
  const { b } = p;
  b.block([x, y + h * 0.5, z], [0.648, h, 0.571], zone === 1 ? '#875356' : '#a24a37', undefined, 0.55);
  b.block([x, y + h, z], [0.792, 0.193, 0.721], eaves);
  for (const d of sides) {
    b.column([x + d * 0.167, y + h + 0.257, z], 0.122, 0.426, oak);
    b.column([x + d * 0.167, y + h + 0.446, z], 0.151, 0.091, eaves);
  }
  return [x + 0.167, y + h + 0.446 + 0.091 / 2, z];
}
export function home(
  p: Landscape,
  x: number,
  z: number,
  yaw: number,
  zone: number,
  kind: number,
  fine = false,
  s = 1,
  wheel = false,
): Point {
  const { b } = p;
  const height = kind % 2 ? 5.862 : 3.043;
  const width = 4.881,
    depth = 5.236;
  const trim = sashes[zone];
  let outlet: Point = [0, 0, 0];
  p.place(
    [x, 0, z],
    yaw,
    () => {
      b.block([0, height * 0.5, 0], [width, height, depth], fronts[zone][kind % 4], undefined, 0.65);
      b.block([0, 0.25, 0], [width + 0.076, 0.5, depth + 0.079], eaves);
      b.block([0, height - 0.126, 0], [width + 0.129, 0.251, depth + 0.13], trim);
      if (kind % 2) b.block([0, 3.027, 0], [width + 0.111, 0.19, depth + 0.141], trim);
      const colour = zone === 0 ? '#1c5954' : '#873131';
      if (wheel) {
        b.column([0, 3.014, depth * 0.5 + 0.074], 0.479, 0.296, trim, [half, 0, 0], 10);
        p.place([-width * 0.5, 0, 0], -half, () => door(p, 0, 0, 1.274, colour, trim, false));
      } else door(p, 0, depth * 0.5, 1.274, colour, trim, fine);
      for (const d of sides) {
        const edge = d * width * 0.5;
        for (const a of sides) b.block([edge, height * 0.5, a * depth * 0.5], [0.183, height, 0.19], trim);
        const levels = (kind % 2) + 1;
        for (let j = 0; j < levels; j++) {
          const y = j * 2.854 + 1.622;
          if (!wheel) windowBay(p, d * 1.521, y, depth * 0.5, 0.873, 1.283, trim, kind !== 1 || d < 0, fine);
          p.place([edge, 0, 0], d * half, () => {
            const beside = wheel && d < 0 && j === 0;
            for (const u of sides)
              windowBay(p, u * (beside ? 1.643 : 1.179), y, 0, beside ? 0.836 : 1.197,
                1.284, trim, d !== u || zone === 2, fine);
          });
        }
      }
      roof(p, height, width, depth, 1.96 + 0.193 * (kind % 3), zone, fine);
      outlet = chimney(p, -1.441, height - 0.186, -0.861, 2.456, zone);
    },
    s,
  );
  const [u, h, v] = outlet;
  return [x + s * (u * Math.cos(yaw) + v * Math.sin(yaw)), s * h,
    z + s * (v * Math.cos(yaw) - u * Math.sin(yaw))];
}

export function lamp(p: Landscape, x: number, z: number, h = 2.34) {
  const { b, l } = p;
  b.column([x, h * 0.5, z], 0.056, h, ink);
  b.column([x, 0.274, z], 0.113, 0.559, iron);
  b.column([x, 0.121, z], 0.174, 0.216, ink);
  for (const y of [0.576, h - 0.079]) b.column([x, y, z], 0.106, 0.076, brass);
  b.column([x, h, z], 0.238, 0.129, iron);
  l.column([x, h + 0.282, z], 0.206, 0.476, '#ffcd78', undefined, 6, 2.95);
  b.cone([x, h + 0.649, z], 0.336, 0.306, ink);
  b.clump([x, h + 0.827, z], [0.061, 0.144, 0.061], gold);
  for (let j = 0; j < 6; j++) {
    const a = (PI * j) / 3;
    const q: Point = [x + Math.sin(a) * 0.207, h + 0.262, z + Math.cos(a) * 0.207];
    b.column(q, 0.023, 0.559, brass, undefined, 5);
  }
}
export function fence(
  p: Landscape,
  start: Point,
  end: Point,
  n: number,
  h = 0.97,
  cap = milk,
  post = oak,
  decks = 2,
) {
  const { b } = p;
  const at = (a: number, y: number): Point => [
    start[0] + (end[0] - start[0]) * a,
    start[1] + y + (end[1] - start[1]) * a,
    start[2] + (end[2] - start[2]) * a,
  ];
  for (let i = 0; i <= n; i++) {
    const a = i / n;
    b.block(at(a, h * 0.5), [0.125, h, 0.125], post, undefined, 0.593);
    b.block(at(a, h), [0.192, 0.046, 0.192], cap);
    b.cone(at(a, h + 0.06), 0.111, 0.096, post);
    if (i)
      for (let j = 0; j < decks; j++) {
        const y = h * (0.863 - j * 0.36);
        b.rail(at((i - 1) / n, y), at(a, y), 0.073, cap);
      }
  }
}
