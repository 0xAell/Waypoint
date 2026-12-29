/** A folding sky map printed in two passes. The marks are the same
 * punched designs as the tickets. A star takes its colour exclusively
 * from the existing listen log. Coordinates are on an 1800 x 1200 plate. */
import { Rng } from '../../core/math';
import { sides, runningOrder } from '../sequence';
import type { Library } from '../library';
import { dies } from './dies';
import { imprint } from './paper';

type P = [number, number];
type Pen = CanvasRenderingContext2D;
const cream = '#fff0cc',
  warm = '#ffd787',
  pewter = '#a5cdce',
  dark = '#102237';
const shape: P[][] = [
  [
    [29, 70],
    [85, 100],
    [116, 20],
    [171, 67],
    [212, 13],
    [269, 60],
    [306, 29],
    [356, 86],
  ],
  [
    [20, 85],
    [83, 51],
    [143, 51],
    [200, 84],
    [253, 84],
    [290, 15],
    [354, 41],
  ],
  [
    [27, 90],
    [78, 35],
    [130, 83],
    [185, 13],
    [226, 75],
    [293, 42],
    [354, 83],
  ],
  [
    [22, 99],
    [77, 39],
    [135, 82],
    [201, 11],
    [248, 59],
    [299, 24],
    [359, 95],
  ],
  [
    [26, 13],
    [71, 94],
    [122, 65],
    [166, 16],
    [211, 96],
    [273, 91],
    [291, 23],
    [357, 52],
  ],
  [
    [19, 76],
    [75, 40],
    [126, 87],
    [184, 40],
    [246, 90],
    [295, 20],
    [353, 56],
  ],
  [
    [28, 88],
    [85, 60],
    [147, 28],
    [217, 12],
    [280, 32],
    [241, 91],
    [356, 29],
  ],
  [
    [25, 23],
    [79, 72],
    [138, 101],
    [192, 10],
    [236, 66],
    [300, 82],
    [354, 31],
  ],
  [
    [25, 87],
    [60, 15],
    [142, 52],
    [190, 89],
    [241, 38],
    [313, 17],
    [354, 92],
  ],
  [
    [26, 70],
    [84, 22],
    [137, 99],
    [189, 45],
    [251, 90],
    [299, 10],
    [354, 67],
  ],
  [
    [22, 87],
    [83, 72],
    [114, 19],
    [167, 93],
    [218, 14],
    [279, 96],
    [302, 35],
    [356, 70],
  ],
  [
    [22, 13],
    [66, 72],
    [115, 26],
    [159, 91],
    [217, 66],
    [263, 16],
    [306, 99],
    [356, 65],
  ],
];
const colors = [
  '#ffe197',
  '#9ce8d7',
  '#f9bca8',
  '#bfdaf5',
  '#c7df95',
  '#8adbe5',
  '#dbbbff',
  '#ffbfc1',
  '#ffd2a1',
  '#8fe1ca',
  '#ffc479',
  '#ffe299',
];
const sans = '"Atkinson Next", sans-serif',
  ser = 'Fraunces, Georgia, serif',
  mono = '"Overpass Mono", monospace';
const two = (n: number) => String(n).padStart(2, '0');
const pen = (g: Pen, color: string, size = 1) => {
  g.strokeStyle = color;
  g.lineWidth = size;
};
function letter(
  g: Pen,
  text: string,
  x: number,
  y: number,
  face: string,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
  limit = 1800,
) {
  g.fillStyle = color;
  g.font = '600 ' + size + 'px ' + face;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y, limit);
}
function rule(g: Pen, color: string, weight: number, path: string) {
  pen(g, color, weight);
  g.stroke(new Path2D(path));
}
function spot(g: Pen, x: number, y: number, r: number, color: string) {
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fillStyle = color;
  g.fill();
}
function ray(g: Pen, x: number, y: number, r: number, color: string) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.fillStyle = color;
  g.fill(new Path2D('M0 -1 Q.09 -.12 .75 0 Q.09 .12 0 1 Q-.09 .12 -.75 0 Q-.09 -.12 0 -1 Z'));
  g.restore();
}
function disc(g: Pen, x: number, y: number, r: number, color: string) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + '00');
  g.fillStyle = gradient;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function chartEntry(complete: readonly number[], i: number) {
  const side = sides[i];
  const lit = side.tracks.filter((n) => complete.includes(n)).length;
  const target =
    side.tracks.find((n) => !complete.includes(n)) ??
    complete
      .slice()
      .reverse()
      .find((n) => side.tracks.includes(n))!;
  const full = lit === side.tracks.length;
  return { side, target, lit, full, x: 79 + 421 * (i % 4), y: 205 + 222 * Math.floor(i / 4) };
}

// The three bands follow the three acts. Each individual point, including
// the first and last stop of a line, stays in the same position on reprints.
function constellations(g: Pen, complete: readonly number[]) {
  for (const [i, points] of shape.entries()) {
    const { side, lit, full, x, y } = chartEntry(complete, i),
      color = colors[i];
    g.save();
    g.translate(x, y);
    if (full) disc(g, 181, 55, 205, color + '14');
    for (let j = 1; j < points.length; j++) {
      const [ax, ay] = points[j - 1],
        [bx, by] = points[j];
      const linked = complete.includes(side.tracks[j - 1]) && complete.includes(side.tracks[j]);
      if (!linked) g.setLineDash([3, 6]);
      rule(g, linked ? color + 'c7' : '#8ab4c574', linked ? 2.7 : 1.9, 'M' + ax + ' ' + ay + 'L' + bx + ' ' + by);
      g.setLineDash([]);
    }
    for (const [j, [x, y]] of points.entries()) {
      const id = side.tracks[j];
      if (complete.includes(id)) {
        disc(g, x, y, 48, color + '49');
        spot(g, x, y, 23, color);
        spot(g, x, y, 21.6, dark);
        if (id === complete.at(-1)) {
          for (const [ox, oy] of [
            [0, -29],
            [0, 29],
            [29, 0],
            [-29, 0],
          ])
            ray(g, x + ox, y + oy, 6, cream);
        }
        g.save();
        g.translate(x - 16, y - 16);
        g.scale(0.5, 0.5);
        pen(g, color, 3.5);
        g.stroke(new Path2D(dies[id]));
        g.restore();
      } else {
        spot(g, x, y, 8.3, dark);
        spot(g, x, y, 6, '#89b6bb');
        spot(g, x, y, 4, dark);
      }
    }
    letter(g, two(i + 1), 5, 155, mono, 20, color);
    letter(g, side.name, 47, 154, ser, 24.5, lit ? cream : pewter, 'left', 247);
    if (full) {
      ray(g, 352, 155, 15, warm);
      rule(g, color, 1.4, 'M314 155h19M371 155h7');
    } else letter(g, lit + ' / ' + side.tracks.length, 373, 155, mono, 18.5, lit ? color : pewter, 'right', 72);
    g.restore();
  }
}

function night(g: Pen, amount: number, r: Rng) {
  const paint = g.createLinearGradient(0, 0, 0, 1180);
  for (const [u, c] of [
    [0, '#0a182b'],
    [0.46, '#152d42'],
    [0.64, '#194157'],
    [0.75, '#30737f'],
    [0.84, '#ffa66a'],
    [0.95, '#2a1d34'],
  ] as const)
    paint.addColorStop(u, c);
  g.fillStyle = paint;
  g.fillRect(0, 0, 1800, 1200);
  // Very fine astronomical grid in the paper under the drawn stars.
  for (let i = 0; i < 20; i++) {
    pen(g, '#8bbdc715', 1.24);
    g.beginPath();
    g.arc(905, -1690, 1680 + 75 * i, 0, Math.PI);
    g.stroke();
  }
  for (let i = -12; i <= 12; i++) rule(g, '#8bbdc713', 1.25, 'M905 -1690L' + (905 + i * 150) + ' 1210');
  for (let i = 0; i < 2900; i++) {
    const x = r.range(0, 1800),
      y = r.range(0, 927);
    const rad = r.range(0.27, 1.73),
      opacity = r.range(0.11, 0.49);
    g.globalAlpha = opacity;
    spot(g, x, y, rad, r.chance(0.24) ? warm : pewter);
    if (i < 73) ray(g, x, y, r.range(4, 10), cream);
  }
  g.globalAlpha = 1;
  disc(g, 1475, 915, 286, '#ffdf905d');
  const waxing = amount / runningOrder.length;
  g.save();
  g.translate(1461, 923);
  g.rotate(-0.47);
  spot(g, 0, 0, 69, '#feefd0');
  if (waxing < 1) {
    g.save();
    g.beginPath();
    g.arc(0, 0, 69, 0, Math.PI * 2);
    g.clip();
    spot(g, -31 - 106 * waxing, -8, 67, '#4c7882');
    g.restore();
  }
  pen(g, '#fcefc04e', 2);
  for (const radius of [78, 90, 106]) {
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  // The river, strips of clouds, and distant banks of lights.
  for (let k = 0; k < 70; k++) {
    g.globalAlpha = r.range(0.06, 0.2);
    g.fillStyle = k % 4 ? cream : '#1e3a56';
    g.fillRect(r.int(15, 1660), r.int(867, 1001), r.int(33, 201), r.int(1, 4));
  }
  g.globalAlpha = 1;
  for (let layer = 0; layer < 2; layer++) {
    const body = layer ? '#213d51' : '#396073';
    for (let x = 12; x < 1780;) {
      const w = r.int(22, 69);
      const h = r.int(26, 131) + Math.sin(0.019 * x + 2 * layer) * 32;
      const y = 1023 - h + (layer ? 16 : 0);
      g.fillStyle = body;
      g.fillRect(x, y, w, 1060 - y);
      if (h > 108) {
        g.fillRect(x + 4, y - 12, w - 8, 14);
        g.fillRect(x + w * 0.5 - 2, y - r.int(19, 34), 3.8, 26);
      }
      for (let j = x + 7; j < x + w - 6; j += 10)
        for (let k = y + 8; k < 1027; k += 10)
          if (r.chance(0.21 + waxing * 0.14)) {
            g.fillStyle = r.chance(0.5) ? '#ffdc99af' : '#9ce6e799';
            g.fillRect(j, k, 4, 5);
          }
      x += w + r.int(1, 10);
    }
  }
}

// The last bus crosses a plate-girder viaduct, seen broadside against
// a hand-set Manhattan skyline. Draw the wheels before the body.
function bridge(g: Pen, amount: number) {
  for (let j = 0; j < 2; j++) {
    g.save();
    g.translate(j ? 1490 : 243, 979);
    const ink = j ? '#263649' : '#203449';
    g.fillStyle = ink;
    g.fillRect(-57, -114, 18, 161);
    g.fillRect(39, -114, 18, 161);
    g.fillRect(-61, -121, 122, 13);
    g.fillRect(-57, -17, 114, 11);
    rule(g, ink, 7, 'M-48 -70Q0 -124 48 -70M-54 -30Q0 -84 54 -30');
    for (const sign of [-1, 1]) {
      g.fillRect(49 * sign - 6, -136, 12, 17);
      ray(g, 49 * sign, -141, 8, warm);
      g.save();
      g.scale(sign, 1);
      rule(g, ink, 4, 'M45 -112Q207 16 558 29');
      for (let x = 0; x < 472; x += 26) {
        const t = (-324 + Math.sqrt(324 ** 2 + 756 * x)) / 378;
        const y = -112 + 256 * t - 115 * t * t;
        g.fillRect(45 + x, y, 2.4, 48 - y);
      }
      g.restore();
    }
    g.restore();
  }
  g.fillStyle = '#102231';
  g.fillRect(20, 1025, 1760, 150);
  for (let x = 42; x < 1785; x += 30) {
    g.fillStyle = '#151d2e';
    g.fillRect(x, 1005, 4, 23);
    g.fillStyle = '#fecc8f';
    g.fillRect(x + 2, 1031, 2, 2);
    g.fillRect(x + 17, 1031, 2, 2);
  }
  rule(g, '#151d2e', 3, 'M23 1011H1777M23 1005H1777');
  rule(g, '#f3bb7780', 1.5, 'M27 1037H1773');
  for (const x of [157, 528, 1216, 1640]) {
    rule(g, dark, 5, 'M' + x + ' 1025v-112q2 -25 32 -25h11');
    g.fillStyle = dark;
    g.fillRect(x + 30, 887, 23, 5);
    disc(g, x + 42, 894, 57, '#ffd9948a');
    spot(g, x + 42, 894, 5, cream);
  }
  g.save();
  g.translate(900, 1025);
  const box = (x: number, y: number, w: number, h: number, bg: string, corners = 0) => {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(x, y, w, h, corners);
    g.fill();
  };
  for (const x of [-93, 97]) {
    spot(g, x, -18, 19, '#07131f');
    spot(g, x, -18, 12, '#afb3a5');
    spot(g, x, -18, 8, '#344356');
    spot(g, x, -18, 4, '#debe84');
  }
  // Painted amber trim and a thin glint on the dash.
  box(-113, -112, 85, 14, '#253947', 5);
  box(9, -108, 99, 12, '#253947', 4);
  box(-152, -103, 304, 85, '#102131', 12);
  box(-151, -99, 302, 74, '#b85a42', 10);
  box(-151, -94, 302, 58, '#ffe7b0', 7);
  box(-153, -29, 306, 5, '#dfaf76', 2);
  box(-153, -85, 306, 47, '#152638', 4);
  box(-153, -88, 306, 4, '#813b32', 1);
  box(129, -25, 28, 6, '#a5987b', 2);
  for (let j = 0; j < 10; j++) {
    const x = -148 + j * 29.9,
      lit = amount > j * 8.8 || j === 9;
    box(x, -81, 26.5, 36, lit ? '#ffcf75' : '#4d7b83', 3);
    box(x, -73, 26.5, 2, '#344553');
    if (j === 3 || j === 8) {
      box(x - 0.8, -81, 28, 53, '#213745', 2);
      for (const side of [x + 1, x + 14]) box(side, -71, 10.8, 34, '#7e9a91', 2);
    } else if (j === 9 || (lit && j !== 1)) {
      spot(g, x + 15, -62, 5.4, dark);
      box(x + 7, -57, 14, 13, dark, 4);
    }
    if (lit) disc(g, x + 13, -69, 41, '#fba04f46');
  }
  letter(g, '13', 111, -90, mono, 11, dark, 'center');
  g.fillStyle = '#fff9cf2b';
  g.fill(new Path2D('M150 -31L402 -4L151 -6Z'));
  disc(g, 148, -31, 39, '#ffcd6eac');
  spot(g, 149, -31, 4.5, cream);
  disc(g, -151, -28, 23, '#ff5d449e');
  spot(g, -151, -28, 3, '#fa6345');
  g.restore();
}

export function itinerary(lib: Library) {
  const log = lib.log.complete;
  const first = log.length ? imprint(lib, log[0]).destination : '';
  const last = log.length ? imprint(lib, log[log.length - 1]).destination : '';
  const full = log.length === runningOrder.length;
  const message = full
    ? 'I used to bring the bus back empty. Thank you for staying.  —  Mr. March'
    : log.length
      ? 'Choose a constellation for the next uncollected ticket in that set. A gold star marks a finished set.'
      : 'Listen to a whole song to light its star. Choose any constellation to see its first ticket.';
  return { log, first, last, full, message };
}
export function nightChart(sheet: HTMLCanvasElement, lib: Library, scale = 1) {
  sheet.width = 1800 * scale;
  sheet.height = 1200 * scale;
  const g = sheet.getContext('2d')!;
  g.scale(scale, scale);
  g.lineJoin = g.lineCap = 'round';
  const { log, first, last, full, message } = itinerary(lib);
  const seed = new Rng(131988);
  g.fillStyle = '#132638';
  g.fillRect(0, 0, 1800, 1200);
  g.save();
  g.beginPath();
  g.rect(22, 22, 1756, 1156);
  g.clip();
  night(g, log.length, seed);
  bridge(g, log.length);
  // Flecks printed under the legends. Deterministic on both print sizes.
  for (let i = 0; i < 15800; i++) {
    g.fillStyle = i % 3 ? '#e6efdb12' : '#0521302d';
    g.fillRect(seed.int(20, 1778), seed.int(24, 1172), seed.range(0.32, 3.1), seed.range(0.5, 2.7));
  }
  g.restore();
  pen(g, '#d2b77e', 2);
  g.strokeRect(22, 22, 1756, 1156);
  pen(g, '#d2b77e74', 1);
  g.strokeRect(30, 30, 1740, 1140);
  for (const x of [30, 1770]) for (const y of [30, 1170]) ray(g, x, y, 15, warm);
  // Route shield and the two little punches at the top of the paper.
  spot(g, 114, 108, 47, warm);
  spot(g, 114, 108, 42, dark);
  spot(g, 114, 108, 39, warm);
  letter(g, '13', 114, 112, ser, 46, dark, 'center');
  letter(g, 'WAYPOINT    /    SONGS BETWEEN STOPS', 190, 72, mono, 19.9, pewter);
  letter(g, 'The long way home', 186, 129, ser, 64, cream);
  letter(g, 'PASSENGER   /   STAR CHART', 1717, 73, mono, 19.9, pewter, 'right');
  const count = sides.filter((s) => s.tracks.every((n) => log.includes(n))).length;
  letter(g, two(log.length) + ' of ' + runningOrder.length + ' stops', 1717, 129, ser, 52, warm, 'right');
  letter(g, count + (count === 1 ? ' set' : ' sets') + ' complete', 1296, 132, sans, 25, cream, 'right');
  rule(g, '#9fd1c280', 1.2, 'M76 181H878M922 181H1724');
  ray(g, 900, 181, 12, warm);
  constellations(g, log);
  if (last) {
    const label = log.length === 1 ? 'FIRST STOP' : full ? 'LAST STOP' : 'LATEST STOP';
    if (log.length > 1) {
      letter(g, 'FIRST STOP', 81, 1076, mono, 18, pewter);
      letter(g, first, 80, 1122, ser, 37, cream, 'left', 445);
    }
    letter(g, label, 1717, 1076, mono, 18, pewter, 'right');
    letter(g, last, 1718, 1122, ser, 37, cream, 'right', 445);
  }
  if (full) {
    letter(g, message.split('  —')[0], 900, 1094, ser, 22.5, warm, 'center', 674);
    letter(g, '—  Mr. March', 900, 1131, ser, 21, pewter, 'center');
  } else {
    letter(g, 'MANHATTAN    •    NIGHT SERVICE', 900, 1104, mono, 22.5, cream, 'center', 658);
    for (const x of [619, 1181]) ray(g, x, 1103, 13, warm);
  }
}
