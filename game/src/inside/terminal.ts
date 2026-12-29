import * as T from 'three';
import { hangPrints, tourPrint } from './broadsides';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Panels, inset, region, tooth, type Brush } from './panels';
import { Paint, half, PI, ink, brass, beam, type XYZ } from './art';

const pine = '#254846',
  red = '#762e26',
  grain = '#794131',
  blue = '#233746';
const swing = ['LEFT LUGGAGE', 'PLATFORMS  1 – 6', 'REFRESHMENTS', 'BOOKING OFFICE'];
const shade = ['#173c3c', '#262f44', '#793e34', '#17434b'];

// The rooms across the pavement have a back wall, a display or a counter,
// a separate set of sashes and a common public bench. Parallax does a lot
// of work in the short glimpses between the window pillars.
function rooms(c: Brush, i: number) {
  const rng = new Rng(4263 + i),
    tea = i === 2,
    store = i === 0;
  const lamp = c.createRadialGradient(148, 112, 17, 160, 100, 255);
  lamp.addColorStop(0, tea ? '#ffd296' : '#ffda94');
  lamp.addColorStop(0.57, tea ? '#d2794b' : '#be7744');
  lamp.addColorStop(1, '#402630');
  c.fillStyle = lamp;
  c.fillRect(0, 0, 320, 320);
  for (let k = 0; k < 6; k++) {
    const u = 3 + 62 * k;
    c.fillStyle = '#622b2455';
    c.fillRect(u, 0, 4, 300);
    c.fillStyle = '#ffc773ad';
    c.fillRect(u + 4, 0, 1.4, 260);
    for (let j = 0; j < 12; j++) {
      c.fillStyle = '#963f2538';
      c.beginPath();
      c.arc(u + 24, 22 * j, k % 2 ? 4 : 6, 0, 2 * PI);
      c.fill();
    }
  }
  c.fillStyle = '#42272a';
  c.fillRect(0, 249, 320, 71);
  c.fillStyle = '#84533a';
  c.fillRect(0, 249, 320, 4);
  for (const x of [0, 309]) {
    c.fillStyle = '#301e25';
    c.fillRect(x, 0, 14, 320);
  }
  if (tea || store) {
    // the bookroom and the tea counter
    for (let j = 0; j < 3; j++) {
      const base = 224 - j * 44;
      let u = 12;
      while (u < 310) {
        const h = rng.range(19, 36),
          w = rng.range(8, 20);
        const tint = rng.pick(['#203033', '#8a372a', '#603724', '#c58f3e', '#4c2833', '#b07139']);
        c.fillStyle = '#3e242768';
        c.fillRect(u + 4, base - h + 1, w + 3, h);
        c.fillStyle = tint;
        c.fillRect(u, base - h, w, h);
        c.fillStyle = '#301f22';
        c.fillRect(u + 1, base - h + 1, w - 2, 2);
        if (tea) {
          c.fillStyle = tint;
          c.fillRect(u + w * 0.27, base - h - 6, w * 0.49, 9);
        }
        c.fillStyle = tea ? '#f0ba71' : '#db9147';
        c.fillRect(u + 1, base - h * 0.765, w - 2, tea ? h * 0.383 : 1.7);
        c.fillRect(u + 1, base - 4, w - 2, 1.4);
        u += w + rng.range(1, 6);
      }
      c.fillStyle = '#623429';
      c.fillRect(6, base, 310, 6);
      c.fillStyle = '#efac62';
      c.fillRect(6, base, 310, 2);
    }
    c.fillStyle = shade[i];
    c.fillRect(52, 46, 216, 51);
    c.fillStyle = '#efca7d';
    c.textAlign = 'center';
    c.font = '700 28px "Barlow Condensed", sans-serif';
    c.fillText(tea ? 'TEA  •  COFFEE' : 'PARCELS', 160, 80, 203);
  } else {
    const timetable = i === 1;
    c.fillStyle = '#55302a';
    c.fillRect(57, 31, 206, 183);
    c.fillStyle = shade[i];
    c.fillRect(61, 35, 198, 174);
    c.fillStyle = '#ffda98';
    c.font = '700 23px "Barlow Condensed", sans-serif';
    c.textAlign = 'center';
    c.fillText(timetable ? 'DEPARTURES' : 'NIGHT SERVICES', 160, 64);
    for (let q = 0; q < 6; q++) {
      const y = 86 + 21 * q;
      c.fillStyle = '#976339';
      c.fillRect(65, y + 5, 190, 0.87);
      c.fillStyle = '#e4b785';
      c.font = '700 13px "Overpass Mono",monospace';
      c.textAlign = 'left';
      c.fillText(['CLOCKTOWER', 'OLD MARKET', 'HARBOUR GATE', 'LONG BRIDGE', 'LIGHTHOUSE', 'PINEWOOD'][q], 83, y);
      c.textAlign = 'right';
      c.fillText(timetable ? `00:${String(q + 1).padStart(2, '0')}` : `2${q + 1}  /  6`, 244, y);
    }
    for (const x of [20, 273]) {
      c.fillStyle = '#53413a';
      c.fillRect(x, 117, 26, 94);
      c.fillStyle = '#e5aa69';
      c.fillRect(x + 2, 119, 22, 90);
      for (let j = 0; j < 13; j++) {
        c.fillStyle = '#a76740';
        c.fillRect(x + 5, 137 + 5 * j, 15, 1.5);
      }
    }
  }
  c.fillStyle = '#332a2b';
  c.fillRect(0, 233, 320, 6);
  c.fillStyle = '#ffd598';
  c.fillRect(0, 238, 320, 4);
  for (const x of [39, 116, 210, 289]) {
    c.fillStyle = '#844429';
    c.fillRect(x - 24, 250, 48, 64);
    c.fillStyle = '#47242a';
    c.fillRect(x - 19, 256, 39, 52);
    c.fillStyle = '#774032';
    c.fillRect(x - 17, 259, 35, 45);
  }
  const v = c.createLinearGradient(0, 0, 0, 320);
  v.addColorStop(0, '#261627bf');
  v.addColorStop(0.26, '#26162700');
  v.addColorStop(1, '#391f2280');
  c.fillStyle = v;
  c.fillRect(0, 0, 320, 320);
  tooth(c, 320, 320, 0.32);
}

let sheet: T.MeshBasicMaterial;
function terminalArt() {
  if (sheet) return sheet;
  const map = canvasTexture(1280, 512, (c) => {
    for (let i = 0; i < 4; i++) {
      inset(c, i * 320, 0, 320, 320, () => rooms(c, i));
      inset(c, i * 320, 320, 320, 72, () => {
        c.fillStyle = shade[i];
        c.fillRect(0, 0, 320, 72);
        c.strokeStyle = '#f3bf76';
        c.lineWidth = 1.6;
        c.strokeRect(5, 5, 310, 62);
        c.fillStyle = '#ffe5ac';
        c.textAlign = 'center';
        c.font = '700 33px "Barlow Condensed", sans-serif';
        c.fillText(swing[i], 160, 48, 281);
        tooth(c, 320, 72, 0.34);
      });
      inset(c, i * 320, 396, 320, 116, () => {
        c.fillStyle = ['#6b342b', '#284552', '#a66939', '#224e48'][i];
        c.fillRect(0, 0, 320, 116);
        c.fillStyle = '#e4c589';
        c.fillRect(4, 4, 312, 108);
        c.fillStyle = ['#6b342b', '#284552', '#923c26', '#224e48'][i];
        c.font = '700 48px "Barlow Condensed",sans-serif';
        c.textAlign = 'center';
        c.fillText(['LATE SHIFT', 'TO THE COAST', 'NIGHT BAKERY', 'COACH NO. 13'][i], 160, 61, 290);
        c.font = '700 19px "Overpass Mono",monospace';
        c.fillText(
          [
            'Leave bags until 06.00',
            'A return for the price of one',
            'Fresh at the first train',
            'Tickets from the driver',
          ][i],
          160,
          91,
          292,
        );
        tooth(c, 320, 116, 0.51);
      });
    }
  });
  return (sheet = new T.MeshBasicMaterial({ map, vertexColors: true }));
}

export function ticketHall(p: Paint, x: number) {
  const { b, l } = p,
    plates = new Panels();
  billboards(p);
  const rng = new Rng(71053);
  const slats = ['#733a2b', '#8d4f30', '#754432', '#673728'];
  for (let i = 0; i < 5; i++) {
    const z = 14.291 + i * 3.539;
    const n = [1, 0, 2, 3, 1][i],
      xx = x + 0.574;
    const card = (u: number, y: number, v: number, w: number, h: number, from: number, tall: number, k = 1) => {
      const X = xx + u,
        l = z + v + w / 2,
        r = l - w,
        b = y - h / 2,
        t = b + h;
      plates.quad(
        [X, b, l],
        [X, b, r],
        [X, t, r],
        [X, t, l],
        0xffffff,
        region(n * 320 + 2, from + 2, 316, tall - 4, 1280, 512),
        k,
      );
    };
    card(-0.009, 1.343, 0, 2.61, 2.799, 0, 320, i === 1 ? 0.82 : 1.29);
    for (const d of [-1, 1]) {
      b.box(0.051, 1.827, 0.084, grain, [xx + 0.016, 1.066, z + d * 1.255]);
      b.box(0.153, 0.113, 1.104, pine, [xx + 0.083, 0.561, z + d * 0.622]);
      b.box(0.214, 0.035, 1.268, '#926244', [xx + 0.072, 0.627, z + d * 0.627]);
      b.box(0.23, 0.019, 1.293, brass, [xx + 0.067, 0.651, z + d * 0.627]);
    }
    // Beam-mounted pendants, paper shade, threaded stem.
    const h = 1.953 + (i % 2) * 0.184;
    const v = z + (i % 2 ? 0.621 : -0.675);
    b.cyl(0.012, 0.014, 2.842 - h, blue, [xx + 0.096, (2.842 + h) / 2, v], undefined, 7);
    b.cyl(0.053, 0.183, 0.111, shade[n], [xx + 0.096, h, v], undefined, 12);
    l.ball(0.121, '#ffe78b', [xx + 0.096, h - 0.037, v], [1, 0.54, 1], 10, 1.91);
    b.cyl(0.183, 0.188, 0.019, '#e2a552', [xx + 0.096, h - 0.039, v], undefined, 12);
    b.box(0.13, 0.359, 1.612, grain, [xx + 0.179, 2.457, z]);
    card(0.249, 2.457, 0, 1.555, 0.327, 320, 72, 1.31);
    for (const u of [-0.712, 0.712]) b.box(0.059, 0.36, 0.038, brass, [xx + 0.166, 2.774, z + u]);
    if (i === 2 || i === 1) {
      const xx1 = xx + 0.688;
      for (let q = -2; q <= 2; q++) {
        b.box(0.086, 0.039, 2.236, slats[(q + 3) % 4], [xx1 + q * 0.097, 0.164, z]);
        b.box(
          0.054,
          0.093,
          2.236,
          slats[(q + 4) % 4],
          [xx1 - 0.243 - q * 0.016, 0.517 + q * 0.109, z],
          [0, 0, 0.146],
        );
      }
      for (const d of [-1, 1]) {
        for (const u of [-0.165, 0.165]) b.box(0.05, 0.451, 0.045, ink, [xx1 + u, -0.082, z + d * 0.923]);
        b.box(0.45, 0.05, 0.064, ink, [xx1, 0.112, z + d * 0.923]);
        b.box(0.046, 0.834, 0.064, ink, [xx1 - 0.286, 0.441, z + d * 0.923], [0, 0, 0.146]);
        b.box(0.058, 0.231, 0.05, ink, [xx1 + 0.153, 0.297, z + d * 0.923]);
        b.box(0.433, 0.041, 0.067, ink, [xx1 - 0.024, 0.413, z + d * 0.923]);
        b.box(0.356, 0.024, 0.056, brass, [xx1 - 0.016, 0.447, z + d * 0.923]);
      }
      const sc = i === 1 ? red : blue;
      b.box(0.329, 0.36, 0.48, sc, [xx1, 0.368, z + 0.494]);
      b.box(0.335, 0.039, 0.488, grain, [xx1, 0.453, z + 0.494]);
      for (const d of [-0.162, 0.162]) {
        b.box(0.339, 0.371, 0.037, grain, [xx1, 0.368, z + 0.494 + d]);
        b.box(0.024, 0.062, 0.068, brass, [xx1 + 0.173, 0.438, z + 0.494 + d]);
      }
      b.torus(0.067, 0.009, ink, [xx1, 0.544, z + 0.494], [0, half, 0], PI);
    } else if (i !== 4) {
      b.box(0.099, 0.468, 1.174, blue, [xx + 0.167, 1.137, z - 0.546]);
      card(0.218, 1.137, -0.546, 1.131, 0.409, 396, 116, 1.18);
    }
    if (i === 4) continue;
    // A cast-iron planter between the occupied bays, safely off the kerb.
    const root: XYZ = [xx + 0.376, 0.108, z + 1.735];
    b.cyl(0.204, 0.132, 0.423, pine, [root[0], -0.104, root[2]], undefined, 12);
    b.cyl(0.216, 0.213, 0.066, brass, root, undefined, 12);
    b.cyl(0.199, 0.195, 0.041, '#321f28', [root[0], 0.138, root[2]], undefined, 12);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        nd = rng.range(0.091, 0.274),
        d = rng.range(0.32, 0.901);
      const at: XYZ = [root[0] + nd * Math.cos(a), 0.14 + d, root[2] + nd * Math.sin(a)];
      beam(b, root, at, 0.007, '#57582e');
      b.ball(0.093, rng.pick(['#2a5443', '#315144', '#546c39', '#3e6036']), at, [1.18, 1.76, 0.974], 6);
      if (j % 3 === 1) b.ball(0.034, '#bc7c46', [at[0] + 0.093, at[1], at[2]], [1, 0.93, 1], 7);
    }
  }
  plates.hang(p.group, terminalArt()).name = 'Late rooms · Central Station';
}

// A short platform return closes each end of the concourse. The illuminated
// bills are visible from the street at an angle, especially the rear seats.
function billboards(p: Paint) {
  const wall = new Panels(),
    { b, l } = p;
  for (const d of [-1, 1]) {
    const lo = d > 0 ? 3.994 : -2.957,
      hi = d > 0 ? 11.709 : 1.076,
      mid = (lo + hi) / 2,
      span = hi - lo,
      z = d > 0 ? 14.116 : 15;
    const count = d > 0 ? 4 : 2,
      step = span / count;
    b.box(span, 7.382, 0.178, '#374454', [mid, 3.141, z - 0.096]);
    b.box(span, 1.786, 0.159, '#34433d', [mid, 0.376, z + 0.046]);
    b.box(span, 0.73, 0.218, '#272d3d', [mid, -0.099, z + 0.067]);
    for (const y of [-0.117, 0.143, 0.38, 1.096, 2.573, 3.049]) {
      b.box(span + 0.015, 0.055, 0.208, y < 0 ? ink : '#84563e', [mid, y, z + 0.093]);
      b.box(span, 0.013, 0.042, y > 0 ? brass : grain, [mid, y + 0.025, z + 0.187]);
    }
    for (let i = 0; i <= count; i++) {
      const x = lo + i * step;
      b.box(0.158, 5.981, 0.205, pine, [x, 2.575, z + 0.113]);
      b.box(0.067, 5.981, 0.073, '#4a6153', [x, 2.575, z + 0.216]);
      for (const y of [0.32, 0.59, 2.53, 2.862]) {
        b.box(0.223, 0.049, 0.202, '#98643d', [x, y, z + 0.149]);
        b.box(0.232, 0.013, 0.207, brass, [x, y + 0.023, z + 0.151]);
      }
      for (let n = 0; n < 7; n++)
        b.cyl(0.011, 0.011, 0.014, '#91795e', [x, 0.406 * n + 0.452, z + 0.257], [half, 0, 0], 7);
      if (i === count) continue;
      const u = x + step * 0.5,
        top = 2.489,
        y = 1.314;
      for (let j = 1; j < 9; j++) b.box(0.016, 0.758, 0.038, '#47564e', [x + (step * j) / 9, 0.748, z + 0.123]);
      b.box(1.401, 1.931, 0.15, '#33252a', [u, y, z + 0.139]);
      b.box(1.338, 1.854, 0.127, '#b78b47', [u, y, z + 0.165]);
      b.box(1.295, 1.814, 0.111, '#552f2c', [u, y, z + 0.182]);
      wall.front(u, y, z + 0.241, 1.255, 1.741, '#fff6d9', tourPrint(d > 0 ? i : 5 - i), 1.071);
      b.box(0.96, 0.067, 0.307, '#36292a', [u, top, z + 0.226]);
      b.box(0.962, 0.027, 0.302, '#92603e', [u, top - 0.017, z + 0.251]);
      l.box(0.886, 0.033, 0.146, '#ffe7b5', [u, top - 0.049, z + 0.314], undefined, 1.78);
      for (let c = 0; c < 4; c++) {
        const center = x + 0.103 + ((step - 0.187) * (c + 0.5)) / 4;
        l.box(
          (step - 0.23) * 0.222,
          0.342,
          0.013,
          c % 3 ? '#95492c' : '#a65e34',
          [center, 2.799, z + 0.027],
          undefined,
          1.13,
        );
        b.box((step - 0.23) * 0.247, 0.023, 0.128, blue, [center, 2.806, z + 0.063]);
      }
      for (let k = 0; k < 2; k++) {
        b.box(step - 0.118, 0.191, 0.363, blue, [u, 3.19 + k * 1.878, z + 0.093]);
        b.box(step - 0.122, 0.019, 0.371, '#9b7446', [u, 3.256 + k * 1.878, z + 0.093]);
        for (let j = -2; j <= 2; j++) {
          l.box(0.308, 1.381, 0.132, (i + j) % 2 === 0 ? '#403f4c' : '#62433e', [
            u + j * 0.314,
            4.113 + k * 1.88,
            z + 0.046,
          ]);
        }
      }
    }
    if (d < 0) continue;
    b.box(span, 0.128, 1.103, '#715e55', [mid, -0.397, z + 0.53]);
    b.box(span, 0.077, 0.882, '#6d6666', [mid, -0.317, z + 0.398]);
    for (let j = 0; j < 4; j++) {
      const x = lo + 0.548 + (j * (span - 1.096)) / 3;
      b.cyl(0.044, 0.062, 0.587, ink, [x, -0.045, z + 0.883], undefined, 10);
      b.cyl(0.052, 0.052, 0.083, '#dba84b', [x, 0.163, z + 0.883], undefined, 10);
      b.ball(0.059, ink, [x, 0.25, z + 0.883], 1, 9);
    }
  }
  hangPrints(wall, p.group, 'Central Station · Northern Counties travel lithographs', true);
}
