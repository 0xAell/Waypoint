import type { Material } from 'three';
import type { Builder } from '../../../core/builder';
import { Rng } from '../../../core/math';
import { across, type World } from '../world';
import { printAt } from './lettering';
import { brass, cream, forest, gold, pitch, postPin, tea, warm } from './paint';

// A travel print over the writing desk. The coach, the tower
// and the night train all show up again at full size along the walk.
type Ink = CanvasRenderingContext2D;
const blue = '#102d37',
  peacock = '#235660',
  robin = '#52868b',
  morning = '#98b6ad';
const snow = '#f2dfb2',
  torch = '#f9be61',
  vermilion = '#a33b29',
  claret = '#5f2825';
function disk(c: Ink, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}
function cut(c: Ink, color: string, ...points: number[]) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function spruce(c: Ink, x: number, y: number, h: number, color: string) {
  const crown = y - h;
  c.fillStyle = color;
  c.fillRect(x - h * 0.018, crown + h * 0.6, h * 0.036, h * 0.4);
  for (let i = 0; i < 4; i++) {
    const spread = (0.092 + i * 0.038) * h,
      foot = crown + (0.282 + i * 0.18) * h;
    cut(
      c,
      color,
      x - spread,
      foot,
      x,
      crown + i * 0.125 * h,
      x + spread,
      foot,
      x,
      foot - 0.016 * h,
    );
  }
}
function spire(c: Ink, x: number, y: number, h: number, shade: string) {
  c.save();
  c.translate(x, y);
  c.scale(h / 240, h / 240);
  c.fillStyle = shade;
  c.fillRect(-34, -141, 68, 141);
  c.fillRect(-27, -171, 54, 83);
  c.fillRect(-20, -190, 40, 28);
  c.fillRect(-12, -203, 24, 38);
  c.fillRect(-5, -218, 10, 35);
  c.fillRect(-1, -240, 2, 36);
  c.fillStyle = snow;
  for (let i = -3; i <= 3; i++) {
    const t = Math.abs(i);
    c.fillRect(i * 8 - 1, -185 + t * 14, 2, 72 - t * 10);
  }
  c.fillStyle = torch;
  c.fillRect(-1, -222, 2, 28);
  disk(c, 0, -240, 2, vermilion);
  c.restore();
}
function skyline(c: Ink, r: Rng) {
  const horizon = c.createLinearGradient(0, 0, 0, 248);
  horizon.addColorStop(0, blue);
  horizon.addColorStop(0.48, robin);
  horizon.addColorStop(0.74, morning);
  horizon.addColorStop(1, snow);
  c.fillStyle = horizon;
  c.fillRect(0, 0, 1600, 400);
  c.fillStyle = '#e4d498';
  for (let i = 0; i < 131; i++) {
    const x = r.range(0, 1600),
      y = r.range(3, 170),
      a = r.range(0.7, 3);
    c.fillRect(x, y, a, a);
    if (i % 9 === 0) {
      c.fillRect(x + 1, y - 6, 1.4, 14);
      c.fillRect(x - 5, y + 1, 13, 1.4);
    }
  }
  disk(c, 409, 120, 85, '#c2bd8a');
  disk(c, 409, 120, 79, snow);
  for (const [x, y, w] of [
    [13, 69, 427],
    [0, 82, 290],
    [404, 94, 208],
    [438, 102, 241],
    [1210, 125, 410],
    [976, 139, 310],
  ]) {
    cut(c, '#e7d3a3', x, y, x + w * 0.67, y - 5, x + w, y, x + w * 0.31, y + 3);
  }
  for (let layer = 0; layer < 4; layer++) {
    const color = [morning, robin, peacock, blue][layer];
    const base = 201 + layer * 47;
    for (let x = -45; x < 1600; ) {
      const w = r.int(19, 74),
        reach =
          Math.exp(-Math.abs(x - 331) / 257) + 0.55 * Math.exp(-Math.abs(x - 830) / 116);
      const y = base - r.int(19, 58) - reach * r.range(7, 99);
      c.fillStyle = color;
      c.fillRect(x, y, w, 420 - y);
      c.fillRect(x + 5, y - r.int(2, 9), w * 0.62, 18);
      if (r.chance(0.33)) c.fillRect(x + w * 0.37, y - 18, 1.5, 20);
      if (layer > 0) {
        c.fillStyle = layer === 1 ? snow : torch;
        for (let z = x + 6; z < x + w - 4; z += 8)
          for (let j = y + 7; j < base + 32; j += 11)
            if (r.chance(0.42)) c.fillRect(z, j, 3.4, 5.6);
      }
      x += w - 1;
    }
    if (layer === 1) spire(c, 316, 265, 241, peacock);
    if (layer === 2) spire(c, 168, 322, 233, blue);
  }
}
function railway(c: Ink) {
  // Keep light coming through the viaduct.
  c.fillStyle = peacock;
  for (let i = 0; i < 7; i++) {
    const x = 601 + 133 * i;
    c.beginPath();
    c.moveTo(x, 310);
    c.lineTo(x, 177);
    c.lineTo(x + 133, 177);
    c.lineTo(x + 133, 310);
    c.lineTo(x + 123, 310);
    c.arc(x + 66.5, 248, 56.5, 0, -Math.PI, true);
    c.lineTo(x + 10, 310);
    c.fill();
  }
  c.fillStyle = blue;
  c.fillRect(590, 171, 980, 11);
  c.fillStyle = snow;
  c.fillRect(594, 167, 962, 5);
  for (let j = 0; j < 8; j++) {
    const x = 825 + j * 73;
    c.fillStyle = claret;
    c.fillRect(x, 145, 69, 22);
    c.fillStyle = vermilion;
    c.fillRect(x + 1, 143, 67, 17);
    c.fillStyle = snow;
    c.fillRect(x - 1, 141, 71, 3);
    c.fillStyle = torch;
    for (let i = 0; i < 7; i++) c.fillRect(x + 6 + i * 8, 147, 5, 8);
  }
  c.fillStyle = blue;
  c.fillRect(775, 143, 50, 21);
  c.fillRect(807, 132, 17, 22);
  c.fillRect(782, 132, 8, 19);
  cut(c, blue, 771, 153, 785, 150, 785, 167, 761, 167);
  disk(c, 774, 148, 4, torch);
  for (let i = 0; i < 8; i++)
    disk(c, 785 + i * 14, 123 - i * 4 + Math.sin(i) * 5, 5 + 1.9 * i, snow);
}
function depot(c: Ink) {
  c.fillStyle = claret;
  c.fillRect(1181, 205, 342, 116);
  c.fillStyle = vermilion;
  c.fillRect(1203, 207, 281, 92);
  cut(c, vermilion, 1160, 210, 1341, 111, 1517, 210);
  cut(c, blue, 1143, 207, 1339, 90, 1541, 211, 1494, 220, 1340, 133, 1175, 220);
  cut(c, snow, 1140, 199, 1338, 79, 1554, 202, 1533, 214, 1338, 100, 1155, 213);
  c.fillStyle = blue;
  c.fillRect(1169, 206, 342, 14);
  for (let x = 1190; x < 1507; x += 48) {
    c.fillStyle = blue;
    c.fillRect(x - 6, 213, 8, 92);
    c.fillRect(x + 1, 227, 34, 47);
    c.fillStyle = torch;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) c.fillRect(x + 4 + i * 15, 231 + j * 22, 13, 19);
  }
  c.fillStyle = peacock;
  c.fillRect(1379, 221, 46, 83);
  c.fillStyle = snow;
  c.fillRect(1384, 226, 15, 42);
  c.fillRect(1403, 226, 15, 42);
  disk(c, 1339, 174, 28, blue);
  disk(c, 1339, 174, 23, snow);
  cut(c, blue, 1319, 171, 1339, 172, 1337, 154, 1341, 154, 1342, 177, 1319, 174);
}
function bus(c: Ink) {
  c.save();
  c.translate(540, 218);
  c.rotate(-0.035);
  cut(c, blue, 7, 5, 350, 5, 368, 20, 373, 134, 352, 142, 2, 130);
  c.fillStyle = vermilion;
  c.fillRect(0, 58, 366, 70);
  c.fillStyle = snow;
  c.fillRect(0, 13, 358, 77);
  c.fillStyle = claret;
  c.fillRect(0, 87, 363, 4);
  for (let j = 0; j < 10; j++) {
    const x = 6 + j * 35;
    c.fillStyle = blue;
    c.fillRect(x, 25, 33, 52);
    c.fillStyle = torch;
    c.fillRect(x + 3, 28, 27, 46);
    c.fillStyle = snow;
    c.fillRect(x + 4, 29, 24, 6);
    c.fillStyle = peacock;
    c.fillRect(x + 2, 36, 28, 3);
    if (j !== 9 && j % 3) {
      disk(c, x + 17, 54, 8, blue);
      disk(c, x + 16, 74, 12, blue);
    }
  }
  for (const x of [114, 327]) {
    c.fillStyle = blue;
    c.fillRect(x, 21, 27, 105);
    c.fillStyle = torch;
    c.fillRect(x + 3, 27, 9, 76);
    c.fillRect(x + 15, 27, 9, 76);
  }
  c.fillStyle = blue;
  c.fillRect(238, 1, 76, 22);
  c.fillStyle = snow;
  c.textAlign = 'center';
  c.font = 'bold 15px sans-serif';
  c.fillText('13  FIFTH', 276, 18);
  c.fillRect(3, 124, 367, 6);
  for (const x of [62, 284]) {
    disk(c, x, 125, 27, blue);
    disk(c, x, 125, 17, morning);
    disk(c, x, 125, 13, peacock);
    disk(c, x, 125, 8, blue);
  }
  disk(c, 364, 108, 8, snow);
  disk(c, 5, 108, 5, torch);
  cut(c, '#f9c46988', 369, 102, 367, 114, 580, 148, 581, 86);
  c.restore();
}

export function lastMail(c: Ink) {
  const r = new Rng(713);
  skyline(c, r);
  railway(c);
  for (let i = 0; i < 22; i++) spruce(c, r.range(1047, 1660), 303, r.range(97, 259), peacock);
  depot(c);
  cut(c, morning, 0, 312, 403, 263, 1100, 294, 1600, 272, 1600, 400, 0, 400);
  cut(
    c,
    snow,
    0,
    320,
    430,
    277,
    845,
    298,
    1162,
    277,
    1490,
    295,
    1600,
    303,
    1600,
    400,
    0,
    400,
  );
  for (const [x, y, h] of [
    [22, 354, 391],
    [94, 330, 176],
    [474, 323, 170],
    [1153, 304, 142],
    [1526, 340, 249],
    [1580, 365, 355],
  ])
    spruce(c, x, y, h, blue);
  cut(c, robin, 156, 400, 361, 358, 1086, 328, 1349, 302, 1472, 308, 1100, 359, 553, 400);
  cut(c, blue, 254, 391, 439, 360, 852, 332, 1013, 330, 963, 338);
  bus(c);
  for (let i = 0; i < 290; i++)
    disk(c, r.range(0, 1600), r.range(0, 400), r.range(0.54, 2.18), '#ffe6afcc');
  c.fillStyle = '#19363019';
  for (let y = 0; y < 400; y += 3) c.fillRect(0, y, 1600, 0.84);
  for (const [d, width, color] of [
    [6, 10, blue],
    [13, 4, snow],
    [18, 2, torch],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.strokeRect(d, d, 1600 - 2 * d, 400 - 2 * d);
  }
  const wash = c.createRadialGradient(800, -42, 119, 800, -55, 870);
  wash.addColorStop(0, '#ffd18232');
  wash.addColorStop(0.67, '#e5884b0b');
  wash.addColorStop(1, '#371c2581');
  c.fillStyle = wash;
  c.fillRect(0, 0, 1600, 400);
}

const x = 1.938,
  y = 2.372;
function carving(b: Builder, l: Builder) {
  b.box(3.816, 1.127, 0.042, pitch, [x - 0.012, y - 0.027, -6.121]);
  b.box(3.775, 1.092, 0.094, tea, [x, y, -6.098]);
  b.box(3.723, 1.037, 0.084, brass, [x, y, -6.063]);
  b.box(3.682, 0.993, 0.057, cream, [x, y, -6.046]);
  b.box(3.594, 0.922, 0.073, forest, [x, y, -6.042]);
  for (const side of [-1, 1]) {
    const stem = x + side * 0.511;
    b.box(0.043, 0.082, 0.254, brass, [stem, 2.914, -5.973]);
    b.cyl(0.069, 0.069, 0.066, gold, [stem, 2.909, -5.844], across, 10);
  }
  b.cyl(0.046, 0.046, 1.576, brass, [x, 2.902, -5.844], across, 10);
  l.box(1.437, 0.012, 0.043, warm, [x, 2.856, -5.856], undefined, 0.81);
}

export function panorama(w: World, wood: Material) {
  w.piece('Post · carved surround', [postPin()], carving, { far: 56, pigment: wood });
  printAt(
    w,
    'December mail',
    postPin(x, y, -6.001),
    3.558,
    0.8895,
    [1600, 400],
    lastMail,
    44,
  );
}
