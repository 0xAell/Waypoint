import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { inset, tooth, region, type Brush, type Panels } from './panels';
import { PI, type XYZ } from './art';

// Six little lithographs for places on the real route. A folded copy in a
// seat pocket and a four-sheet outside the station use the same design.
const cream = '#ffe5b1',
  navy = '#182f40',
  sea = '#15706b',
  brick = '#96342b';
const series = [
  ['LIGHTHOUSE', 'POINT', 'Last coach at midnight', '#1a445b', '#f4a459'],
  ['PINEWOOD', 'EDGE', 'Up where the river starts', '#236567', '#eda449'],
  ['LONG', 'BRIDGE', 'The night crossing', '#273451', '#da7253'],
  ['CASTLE', 'HILL', 'The road above the clouds', '#803c35', '#f8b053'],
  ['OLD', 'MARKET', 'Fresh bread at first light', '#92462e', '#cb6950'],
  ['HARBOUR', 'GATE', 'A return to the coast', '#1a4651', '#db9357'],
];
const w = 256,
  h = 352,
  width = w * 3,
  height = 2 * h + 154;

function print(c: Brush, i: number) {
  const rand = new Rng(1119 + i),
    [name, suffix, motto, sky, dawn] = series[i];
  const polygon = (col: string, ...points: number[]) => {
    c.fillStyle = col;
    c.beginPath();
    for (let j = 0; j < points.length; j += 2) c.lineTo(points[j], points[j + 1]);
    c.closePath();
    c.fill();
  };
  const box = (x: number, y: number, a: number, b: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, a, b);
  };
  const disk = (x: number, y: number, r: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    c.fill();
  };
  const tower = (x: number, y: number, dy: number) => {
    box(x - 13, y + 7, 26, dy, navy);
    polygon(cream, x - 13, y + 7, x - 3, y - 2, x - 3, y + dy, x - 13, y + dy);
    polygon(brick, x - 18, y + 9, x - 1, y - 27, x + 18, y + 9);
    for (let j = 0; j < 3; j++) box(x + 4, y + 14 + j * 18, 4, 7, cream);
    box(x, y - 41, 2, 18, navy);
    polygon(cream, x + 1, y - 41, x + 20, y - 36, x + 1, y - 32);
  };
  const pine = (x: number, y: number, r: number, color: string) => {
    for (let j = 0; j < 3; j++) {
      const a = r * (0.16 + 0.05 * j),
        k = y - r * (0.49 - j * 0.192);
      polygon(color, x - a, k, x, k - r * 0.52, x + a, k);
    }
    box(x - r * 0.023, y - r * 0.16, r * 0.046, 0.22 * r, color);
  };
  box(0, 0, w, h, cream);
  const grad = c.createLinearGradient(0, 10, 0, 238);
  grad.addColorStop(0, sky);
  grad.addColorStop(0.42, sky);
  grad.addColorStop(1, dawn);
  c.fillStyle = grad;
  c.fillRect(9, 9, 238, 298);
  c.save();
  c.beginPath();
  c.rect(9, 19, 238, 279);
  c.clip();
  if (i !== 4) {
    // A spot-colour sky and three small swifts, visible even at the size of a stamp.
    disk(i === 1 ? 90 : 174, 149, 51, '#f6ce82');
    disk(i === 1 ? 87 : 171, 145, 46, '#ffdfa0');
    for (let j = 0; j < 14; j++) {
      const x = rand.range(15, w - 14),
        y = rand.range(90, 170);
      box(x, y, 2, 2, cream);
    }
    polygon(dawn, 0, 206, 33, 173, 76, 191, 139, 172, 211, 182, 256, 158, 256, 244, 0, 245);
    polygon(sea, 0, 195, 65, 184, 127, 204, 205, 183, 256, 185, 256, 319, 0, 307);
    for (let j = 0; j < 29; j++) {
      box(rand.range(8, w), rand.range(207, 281), rand.range(7, 29), rand.range(1, 3), j % 3 ? '#469689' : '#78aa92');
    }
    for (let j = 0; j < 3; j++) {
      const x = 150 + j * 21,
        y = 115 + j * 9 + (j === 1 ? 14 : 0);
      polygon(navy, x - 10, y - 3, x, y, x + 8, y - 3, x, y + 4);
    }
  }
  if (i === 0) {
    polygon(navy, 0, 213, 50, 203, 111, 218, 122, 250, 169, 273, 256, 291, 254, 318, 0, 315);
    polygon(cream, 54, 219, 68, 132, 88, 132, 98, 222);
    polygon(brick, 62, 175, 90, 163, 93, 181, 59, 194);
    polygon('#bb7752', 89, 131, 99, 224, 91, 223, 82, 132);
    box(64, 111, 27, 26, navy);
    box(68, 114, 18, 16, cream);
    polygon(cream, 68, 117, 0, 98, 0, 130, 68, 125);
    box(58, 135, 39, 6, navy);
    polygon(brick, 56, 111, 78, 96, 99, 111);
    box(73, 202, 9, 17, navy);
  } else if (i === 1) {
    polygon('#17534e', 0, 210, 36, 192, 83, 217, 128, 213, 199, 188, 254, 202, 255, 312, 0, 315);
    polygon('#edbf73', 64, 217, 71, 217, 146, 249, 107, 276, 165, 299, 94, 299, 75, 266, 118, 248);
    for (let j = 0; j < 7; j++) pine(16 + j * 35, 237 + 13 * Math.sin(j), rand.range(25, 67), navy);
    for (const col of [-1, 1]) pine(130 + col * 96, 293, col > 0 ? 152 : 107, navy);
  } else if (i === 2) {
    box(0, 182, 256, 15, navy);
    for (let j = 0; j < 4; j++) {
      const x = 11 + j * 76;
      box(x, 167, 8, 77, navy);
      box(x - 2, 225, 13, 23, navy);
      box(x - 2, 163, 12, 6, cream);
      c.beginPath();
      c.arc(x + 42, 223, 33, PI, 2 * PI);
      c.strokeStyle = navy;
      c.lineWidth = 13;
      c.stroke();
    }
    for (let j = 0; j < 12; j++) box(j * 21, 175, 2, 9, navy);
    box(0, 174, 256, 2, navy);
    polygon(brick, 15, 176, 20, 152, 74, 154, 80, 176);
    for (let j = 0; j < 6; j++) box(21 + j * 9, 158, 6, 8, cream);
  } else if (i === 3) {
    polygon(navy, -2, 228, 72, 202, 121, 161, 157, 157, 228, 249, 256, 280, 256, 316, 0, 316);
    box(68, 172, 112, 39, navy);
    tower(89, 153, 66);
    tower(130, 114, 83);
    tower(178, 169, 54);
    for (let j = 0; j < 6; j++) box(96 + j * 10, 161, 8, 13, navy);
    pine(36, 277, 98, navy);
    pine(222, 293, 131, navy);
  } else if (i === 4) {
    box(0, 158, 256, 159, navy);
    box(25, 155, 205, 104, '#de7749');
    for (let u = 0; u < 6; u++) box(36 + 32 * u, 165, 26, 68, '#ffce7d');
    box(20, 218, 220, 34, '#73382b');
    for (let j = 0; j < 13; j++) {
      const x = 11 + 18 * j,
        co = j % 2 ? brick : cream;
      polygon(co, x, 156, x + (6 - j) * 3, 102, x + (6 - j) * 3 + 15, 102, x + 18, 156);
      disk(x + 9, 155, 9, co);
    }
    for (let j = 0; j < 10; j++) {
      c.fillStyle = j % 2 ? '#ae4f2b' : '#d18039';
      c.beginPath();
      c.ellipse(26 + 23 * j, 216, 15, 10, -0.35, 0, PI * 2);
      c.fill();
    }
    for (let j = 0; j < 3; j++) box(32, 230 + j * 8, 193, 2, '#bd7546');
  } else {
    for (let j = 0; j < 3; j++) {
      const x = 206 - j * 74,
        y = 232 - j * 13,
        L = 52 - j * 9;
      box(x, y - 1.34 * L, 2, L * 1.41, navy);
      polygon(cream, x + 4, y - 1.34 * L, x + L * 0.52, y - 7, x + 4, y - 7);
      polygon(brick, x - 3, y - L * 1.07, x - 3, y - 6, x - L * 0.46, y - 6);
      polygon(navy, x - L * 0.61, y - 3, x + L * 0.58, y - 3, x + L * 0.41, y + 8, x - L * 0.35, y + 8);
    }
  }
  polygon(navy, -2, 258, 42, 244, 129, 266, 201, 252, 254, 242, 255, 318, 1, 318);
  c.restore();
  c.fillStyle = cream;
  c.textAlign = 'center';
  c.font = '800 42px "Barlow Condensed",sans-serif';
  c.fillText(name, 128, 56, 212);
  c.font = '600 26px "Barlow Condensed",sans-serif';
  c.fillText(suffix, 128, 84, 202);
  box(30, 73, 25, 2, cream);
  box(201, 73, 25, 2, cream);
  c.fillStyle = cream;
  c.font = 'italic 18px Georgia,serif';
  c.fillText(motto, 128, 286, 213);
  c.fillStyle = sky;
  c.font = '800 22px "Barlow Condensed",sans-serif';
  c.fillText('WAYPOINT   •   13', 128, 333, 201);
  tooth(c, w, h, 0.44);
}

let shared: T.CanvasTexture;
function sheet() {
  if (!shared)
    shared = canvasTexture(width, height, (c) => {
      series.forEach((_, i) => inset(c, (i % 3) * w, i >= 3 ? h : 0, w, h, () => print(c, i)));
      for (let i = 0; i < 6; i++) {
        inset(c, (i % 3) * w, 2 * h + (i >= 3 ? 77 : 0), w, 77, () => {
          const [name, suffix] = series[i];
          c.fillStyle = i % 2 ? '#cf9360' : '#edd19f';
          c.fillRect(0, 0, w, 77);
          c.fillStyle = i % 2 ? navy : brick;
          c.fillRect(3, 4, 56, 68);
          c.fillStyle = cream;
          c.textAlign = 'center';
          c.font = '700 36px "Barlow Condensed",sans-serif';
          c.fillText('13', 31, 52);
          c.fillStyle = navy;
          c.textAlign = 'left';
          c.font = '700 29px "Barlow Condensed",sans-serif';
          c.fillText(name + ' ' + suffix, 64, 36, 187);
          c.font = '700 15px "Overpass Mono",monospace';
          c.fillText('CLM-' + (4827 + 531 * i) + '   /  RETURN', 65, 62, 181);
          c.strokeStyle = navy;
          c.lineWidth = 1;
          c.strokeRect(2, 2, w - 4, 73);
          tooth(c, w, 77, 0.47);
        });
      }
    });
  return shared;
}
export function tourPrint(i: number) {
  return region((i % 3) * w + 2, i >= 3 ? h + 2 : 2, w - 4, h - 4, width, height);
}
export function luggageTag(i: number) {
  return region((i % 3) * w + 2, 2 * h + (i >= 3 ? 79 : 2), w - 4, 73, width, height);
}
export function hangPrints(labels: Panels, parent: T.Object3D, name: string, lit = false) {
  const args = { map: sheet(), vertexColors: true };
  const m = labels.hang(parent, lit ? new T.MeshBasicMaterial(args) : new T.MeshLambertMaterial(args));
  m.name = name;
}

export function localFrame(pos: XYZ, rot: XYZ) {
  const e = new T.Euler(...rot),
    v = new T.Vector3();
  return (x: number, y: number, z: number): XYZ =>
    v.set(x, y, z).applyEuler(e).add({ x: pos[0], y: pos[1], z: pos[2] }).toArray();
}
