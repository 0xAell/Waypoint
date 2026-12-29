import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Paint, beam, brass, gold, iron, PI, type XYZ } from './art';
import { wind } from './counters';
import { Panels, disc, inset, region, tooth, unlit, type Brush } from './panels';

const tau = PI * 2, gilt = '#fcd78e', paper = '#ffe6af';
const names = ['LANTERN ARCADE', 'FOUNDRY HILL', 'ALDERWICK STATION', 'ROW TWELVE'];
const color = ['#0e5053', '#942e2e', '#23557a', '#9a4e25', '#4a2d44', '#135d5a'];
const both = [-1, 1];

function line(c: Brush, points: [number, number][], fill?: string) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  } else c.stroke();
}

function lettering(c: Brush, i: number) {
  const h = i === 3 ? 122 : 152;
  const paint = c.createLinearGradient(0, 0, 0, h);
  paint.addColorStop(0, '#180f16');
  paint.addColorStop(0.34, i === 3 ? '#6d232b' : '#552029');
  paint.addColorStop(1, '#230e21');
  c.fillStyle = paint;
  c.fillRect(0, 0, 640, h);
  c.strokeStyle = '#d4974a';
  for (const n of [6, 12]) {
    c.lineWidth = n === 6 ? 3 : 1;
    c.beginPath();
    c.roundRect(n, n, 640 - n * 2, h - n * 2, 22 - n);
    c.stroke();
  }
  for (const x of [32, 608]) {
    line(c, [[x, h / 2 - 24], [x + 9, h / 2], [x, h / 2 + 24], [x - 9, h / 2]], '#d59b53');
    disc(c, x, h / 2, 5, '#421e22');
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 70px "Barlow Condensed", sans-serif';
  c.fillStyle = paper;
  c.fillText(names[i], 320, h * 0.4, 532);
  c.font = 'bold 25px "Barlow Condensed", sans-serif';
  c.fillStyle = '#efb565';
  c.fillText(i === 3 ? 'LEFT LUGGAGE    •    LINE 13' : 'NEXT STOP    •    BY BUS', 320, h * 0.777);
  tooth(c, 640, h, 0.214);
}

/** Line art for the six trades sewn onto the arcade banners. */
function emblem(c: Brush, i: number) {
  c.strokeStyle = gilt;
  c.fillStyle = paper;
  c.lineWidth = 6;
  c.lineJoin = c.lineCap = 'round';
  if (i === 0) {
    c.beginPath();
    c.arc(0, 6, 46, 0, tau);
    c.stroke();
    for (let k = 0; k < 12; k++) {
      const a = k * PI / 6;
      disc(c, 35 * Math.cos(a), 6 + 35 * Math.sin(a), k % 3 ? 2.4 : 3.7, paper);
    }
    line(c, [[-14, -5], [0, 6], [11, -19]]);
    line(c, [[-7, -46], [7, -46]]);
  } else if (i === 1) {
    line(c, [[-49, 21], [50, 21], [31, 40], [-36, 40]], gilt);
    line(c, [[0, -55], [0, 27]]);
    line(c, [[-9, -36], [-9, 10], [-45, 10]], paper);
    line(c, [[8, -43], [8, 10], [43, 10]], gilt);
    line(c, [[-49, 51], [-21, 52], [-9, 48], [47, 51]]);
  } else if (i === 2) {
    line(c, [[0, -56], [0, -43], [39, -19], [-39, -19], [0, -43]]);
    line(c, [[-33, -17], [-24, 34], [24, 34], [33, -17]]);
    line(c, [[-19, 44], [19, 44]]);
    line(c, [[0, -13], [13, 14], [0, 27], [-13, 14]], paper);
    for (const d of both) line(c, [[d * 41, 6], [d * 53, 6]]);
  } else if (i === 3) {
    for (let k = 0; k < 12; k++) {
      c.rotate(PI / 6);
      c.fillStyle = gilt;
      c.fillRect(-6, -51, 12, 21);
    }
    disc(c, 0, 0, 41, gilt);
    disc(c, 0, 0, 26, color[i]);
    disc(c, 0, 0, 9, paper);
  } else if (i === 4) {
    c.beginPath();
    c.arc(0, -2, 23, 0, PI, true);
    c.moveTo(31, 12);
    c.arc(33, 12, 16, -PI / 2, PI / 2);
    c.stroke();
    line(c, [[-35, 1], [-50, -14], [-32, 25], [-14, 37], [14, 37], [33, 25], [31, 1]], gilt);
    line(c, [[-23, -8], [23, -8]]);
    line(c, [[-22, 46], [22, 46]]);
    disc(c, 0, -15, 6, paper);
  } else {
    c.strokeRect(-47, -28, 94, 63);
    line(c, [[-45, -25], [0, 10], [45, -25]]);
    line(c, [[-45, 33], [-16, 1]]);
    line(c, [[45, 33], [16, 1]]);
    disc(c, 0, 7, 12, paper);
    disc(c, 0, 7, 6, '#8f3231');
  }
}

function banner(c: Brush, i: number) {
  const hem: [number, number][] = [[4, 3], [188, 3], [188, 235], [96, 294], [4, 235]];
  line(c, hem, color[i]);
  c.save();
  c.clip();
  c.strokeStyle = '#d3964b';
  c.lineWidth = 7;
  c.stroke();
  c.lineWidth = 2;
  line(c, [[16, 5], [16, 228], [96, 279], [176, 228], [176, 5]]);
  disc(c, 96, 131, 71, '#120d1e68');
  for (const r of [66, 70]) {
    c.beginPath();
    c.arc(96, 131, r, 0, tau);
    c.stroke();
  }
  c.save();
  c.translate(96, 132);
  emblem(c, i);
  c.restore();
  for (const y of [33, 228]) {
    line(c, [[96, y - 13], [112, y], [96, y + 13], [80, y]], gilt);
    disc(c, 96, y, 6, color[i]);
    for (const d of both) line(c, [[96 + d * 26, y], [96 + d * 65, y]]);
  }
  const folds = c.createLinearGradient(0, 76, 197, 46);
  for (let k = 0; k <= 8; k++) folds.addColorStop(k / 8, k % 2 ? '#fff5d311' : '#180e244e');
  c.fillStyle = folds;
  c.fillRect(0, 0, 192, 300);
  for (let y = 4; y < 300; y += 3) {
    c.fillStyle = '#ffedbc1e';
    c.fillRect(0, y, 192, 1);
  }
  tooth(c, 192, 300, 0.366);
  c.restore();
}

function notice(c: Brush, i: number) {
  const paint = i ? '#1f4954' : '#6f252d';
  c.fillStyle = '#d1b47c';
  c.fillRect(0, 0, 320, 416);
  c.strokeStyle = paint;
  c.lineWidth = 4;
  c.strokeRect(9, 9, 302, 398);
  c.fillStyle = paint;
  c.fillRect(20, 91, 280, 234);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 51px Georgia, serif';
  c.fillText(i ? 'LOST' : 'NIGHT MAIL', 160, 58, 265);
  c.fillText(i ? 'PROPERTY' : 'LINE 13', 160, 366, 265);
  c.save();
  c.translate(160, 205);
  if (i) {
    c.rotate(-0.278);
    c.strokeStyle = gilt;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(0, -91);
    c.lineTo(0, 69);
    c.arc(19, 69, 19, PI, 0, true);
    c.stroke();
    c.fillStyle = paper;
    c.beginPath();
    c.arc(0, 2, 86, PI, tau);
    for (let j = 0; j < 4; j++) c.quadraticCurveTo(64 - j * 43, -31, 43 - j * 43, 2);
    c.fill();
  } else {
    c.scale(1.57, 1.57);
    c.rotate(-0.317);
    emblem(c, 5);
    for (let j = 0; j < 3; j++) line(c, [[-72 - 4 * j, -18 + 18 * j], [-52, -18 + 18 * j]]);
  }
  c.restore();
  tooth(c, 320, 416, 0.68);
}

let sheet: T.MeshBasicMaterial | undefined;
export function signs() {
  if (sheet) return sheet;
  return sheet = unlit(canvasTexture(1024, 1024, c => {
    for (let i = 0; i < 4; i++) inset(c, 0, 152 * i, 640, 152, () => lettering(c, i));
    for (let i = 0; i < 6; i++) inset(c, 640 + i % 2 * 192, Math.floor(i / 2) * 308, 192, 300, () => banner(c, i));
    for (let i = 0; i < 2; i++) inset(c, 320 * i, 608, 320, 416, () => notice(c, i));
  }));
}

export const title = (i: number) => region(2, 152 * i + 2, 636, i === 3 ? 118 : 148, 1024);
export const poster = (i: number) => region(320 * i + 2, 610, 316, 412, 1024);

export function standards(scene: T.Scene, p: Paint) {
  const { b } = p;
  const pennants = new Panels();
  for (let j = 0; j < 6; j++) for (const d of both) {
    const z = 6.5 - j * 12;
    const mark = region(640 + j % 2 * 192, Math.floor(j / 2) * 308, 192, 300, 1024);
    const pole = d * 13.66;
    b.box(1.967, 0.064, 0.072, iron, [d * 12.748, 5.723, z]);
    beam(b, [pole, 5.106, z], [d * 12.716, 5.732, z], 0.041, brass, 1, 5);
    b.add(new T.OctahedronGeometry(0.107), gold, [d * 11.759, 5.723, z]);
    for (const u of [-0.387, 0.387]) b.box(0.078, 0.169, 0.087, brass, [d * 12.462 + u, 5.673, z]);
    const point = (u: number, v: number): XYZ =>
      [d * 12.462 + (u - 0.5) * 1.044, 5.643 - v * 1.631, z + 0.051 * Math.sin(PI * 4 * u)];
    const [x, y, w, h] = mark;
    for (let a = 0; a < 10; a++) for (let k = 0; k < 4; k++) {
      const l = a / 10, r = l + 0.1, up = k * 0.25, low = up + 0.25;
      pennants.quad(point(l, low), point(r, low), point(r, up), point(l, up), '#ffe8ce',
        [x + l * w, y + h * (1 - low), w * 0.1, h * 0.25], 0.854);
    }
  }
  const cloth = signs().clone();
  cloth.side = T.DoubleSide;
  const time = { value: 0 };
  cloth.onBeforeCompile = shader => {
    shader.uniforms.breeze = time;
    shader.vertexShader = 'uniform float breeze;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed=position;
      float lengthwise=clamp((5.643-position.y)/1.63,0.,1.);
      float air=breeze*1.827+position.z*.82+position.x*.6;
      transformed.z+=lengthwise*lengthwise*(.112*sin(air)+.041*cos(3.*position.x-1.237*air));
      transformed.y+=.022*lengthwise*sin(air+position.x*3.);
    `);
  };
  pennants.hang(scene, cloth);
  wind(scene, (t, _, reduced) => { time.value = reduced ? 0 : t; });
}
