import { Rng } from '../core/math';
import { count, complete } from './duty';

type Pen = CanvasRenderingContext2D;

// Metal dies, drawn on a 24-unit square. Both the watch and the index use
// these outlines so a small child can match a mark without reading its name.
export const dies = [
  'M5 4q7 4 14 0v5Q12 13 5 9ZM9 11v9m-3 0v-9M5 17h5M16 11l4 7-3 2-5-9m3 6 3-2',
  'M2 5q5-2 10 1 5-3 10-1v14q-6-2-10 1-4-3-10-1ZM12 6v14M6 9l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1',
  'M5 3h14v18H5ZM8 7h8M8 11h1m3 0h4m-8 3h1m3 0h4m-8 3h1m3 0h4',
  'M12 16V5M12 12q1-6 8-6-1 6-8 6Zm0-2Q6 10 4 3q7 0 8 7ZM5 14h14v3H5Zm2 3 1 4h8l1-4',
  'M3 8h4V3h14v15q0 3-3 3H5q-2 0-2-2ZM7 8v10q0 3-2 3M10 7h8m-8 4h3v5h-3zm6 0h2m-2 4h2',
  'M2 14h20l-3 5H5ZM11 3v9H4Zm3 1v8h6ZM3 21q2.5 1 5 0t5 0 5 0 4 0',
  'M3 5h18v14H3ZM3 6l9 7 9-7M3 18l6-7m12 7-6-7',
  'M7 9h10V3H7ZM6 18H2v-7l2-2h16l2 2v7h-4M6 14h12v7H6ZM9 17h6',
  'M2 7h5l1-3h8l1 3h5v13H2ZM12 10a3.5 3.5 0 1 0 .01 0M18 10h1',
  'M2 7h20v13H2ZM9 7V4h6v3M7 7v13m10-13v13M2 12h20m-12 0v2h4v-2',
  'M2 11 22 2l-8 20-4-8ZM10 14 22 2M6 16l-3 3m6-1-3 3',
  'M3 9h18v4H3Zm2 4v8h14v-8M12 9v12m0-12Q4 10 5 5q1-4 7 4 5-8 7-4 1 5-7 4Z',
  'M3 19h18M12 19V5M6 11l-4-3 4-3h11v6ZM18 18l4-3-4-3H7v6',
];

const dark = '#11363c',
  leaf = '#17665f',
  paper = '#ffedc6',
  red = '#9b3124',
  gilt = '#f1ba63',
  black = '#28251f';
const serif = 'Fraunces, Georgia, serif',
  block = '"Barlow Condensed", Arial, sans-serif',
  mono = '"Overpass Mono", monospace';
const circle = 2 * Math.PI;

function text(
  c: Pen,
  x: number,
  y: number,
  s: string,
  px: number,
  face = mono,
  ink = dark,
  weight = 600,
  align: CanvasTextAlign = 'left',
  limit = 520,
) {
  c.fillStyle = ink;
  c.font = weight + ' ' + px + 'px ' + face;
  c.textAlign = align;
  c.fillText(s, x, y, limit);
}
function ring(c: Pen, x: number, y: number, r: number, ink: string, width = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, circle);
  if (width) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = ink;
    c.fill();
  }
}
function decoration(c: Pen, r: number, depth: number, repeats: number, ink: string) {
  c.strokeStyle = ink;
  c.lineWidth = 0.65;
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    for (let k = 0; k <= 780; k++) {
      const t = (k * circle) / 780,
        d = r + Math.sin(t * repeats + i * 0.443) * depth;
      c.lineTo(Math.sin(t) * d, Math.cos(t) * d);
    }
    c.closePath();
    c.stroke();
  }
}
function dial(c: Pen, bits: number, portrait?: HTMLImageElement) {
  const finished = bits === complete;
  const brass = c.createLinearGradient(-90, -160, 70, 180);
  for (const [offset, colour] of [
    [0, '#804319'],
    [0.2, '#ffe4a4'],
    [0.46, '#bb732b'],
    [0.72, '#ffeba5'],
    [1, '#9d531e'],
  ] as const)
    brass.addColorStop(offset, colour);
  ring(c, 0, 5, 209, '#3516015b');
  ring(c, 0, 0, 210, black);
  c.fillStyle = brass;
  c.beginPath();
  c.arc(0, 0, 207, 0, circle);
  c.fill();
  ring(c, 0, 0, 201, black, 0.9);
  ring(c, 0, 0, 196, paper, 1.5);
  ring(c, 0, 0, 191, dark);
  ring(c, 0, 0, 188, gilt, 1);
  for (let i = 0; i < 156; i++) {
    c.rotate(circle / 156);
    c.fillStyle = i % 3 ? paper : gilt;
    c.fillRect(-0.7, -188, 1.4, i % 3 ? 3 : 7);
  }
  ring(c, 0, 0, 175, gilt, 1.2);
  ring(c, 0, 0, 115, gilt, 1.2);
  ring(c, 0, 0, 110, finished ? red : leaf);
  decoration(c, 100, 9, 19, '#ffc978');
  ring(c, 0, 0, 86, paper);
  const a = portrait?.naturalWidth ?? 0;
  if (portrait && a && portrait.complete) {
    c.save();
    c.beginPath();
    c.arc(0, 0, 84, 0, circle);
    c.clip();
    for (let y = -76; y < 84; y += 5) {
      c.fillStyle = '#ab643941';
      c.fillRect(-90, y, 180, 0.89);
    }
    c.drawImage(portrait, 0, 0, a / 3, a / 3, -78, -77, 156, 156);
    c.restore();
  } else text(c, 0, 40, '13', 118, block, dark, 800, 'center');
  ring(c, 0, 0, 82, black, 1.6);
  for (let k = 0; k < 13; k++) {
    const t = ((k + 1) * circle) / 13,
      x = 145 * Math.sin(t),
      y = -145 * Math.cos(t);
    const punched = bits & (1 << k);
    const bg = punched ? gilt : '#12333b';
    ring(c, x, y, 26, pressedEdge(punched), 1.7);
    ring(c, x, y, 23, bg);
    c.save();
    c.translate(x - 15, y - 15);
    c.scale(1.25, 1.25);
    c.lineWidth = 1.76;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = punched ? black : '#e8ddbb8b';
    c.stroke(new Path2D(dies[k]));
    c.restore();
    if (punched) ring(c, 112.4 * Math.sin(t), -112.4 * Math.cos(t), 3.2, paper);
  }
}
function pressedEdge(punched: number) {
  return punched ? '#ffd881' : '#dfbd807a';
}

function serial(c: Pen, bits: number) {
  c.save();
  c.translate(930, 300);
  c.rotate(-Math.PI / 2);
  text(c, 0, 0, 'A L D E R W I C K   •   O W L   L I N E   1 3', 15, mono, paper, 600, 'center', 478);
  text(c, 0, 29, 'Nº   OL  –  0013  –  ' + String(bits).padStart(4, '0'), 18, mono, gilt, 600, 'center', 328);
  c.restore();
  for (const y of [70, 530]) {
    ring(c, 936, y, 15, paper, 1.8);
    ring(c, 936, y, 10, gilt);
    ring(c, 936, y, 6, dark);
  }
}

function signed(c: Pen) {
  // One continuous handwritten signature. The underline follows the nib.
  c.save();
  c.translate(683, 488);
  c.rotate(-0.054);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = '#25455e';
  c.lineWidth = 3.5;
  c.stroke(
    new Path2D(
      'M1 16C9 6 30-49 20-20S5 21 19-16 29-20 33 0 44-8 60-36C67-50 36 16 51 10L69 6C92-4 65-10 62 2Q55 20 80 6C104-12 116-63 92-26Q62 30 101 3C125-20 133-64 112-25Q88 20 118 6L147-4',
    ),
  );
  c.lineWidth = 1.9;
  c.stroke(new Path2D('M-7 29 Q61 12 152 12'));
  c.restore();
}

/** Render the small journal proof or a full 8 × 4.8 inch keepsake at
 * 300 pixels per inch. No account, device or real clock data go on it. */
export function dayPass(bits: number, scale = 2.4) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(1000 * scale);
  canvas.height = Math.round(600 * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  const land = bits === complete,
    edge = land ? red : dark;
  c.fillStyle = paper;
  c.fillRect(0, 0, 1000, 600);
  c.save();
  c.translate(248, 315);
  decoration(c, 257, 61, 36, '#ba743834');
  decoration(c, 282, 59, 21, '#d1995833');
  c.restore();
  c.fillStyle = edge;
  c.fillRect(880, 0, 120, 600);
  c.strokeStyle = edge;
  c.lineWidth = 6;
  c.strokeRect(14, 14, 852, 572);
  c.lineWidth = 1.4;
  c.strokeRect(22, 22, 836, 556);
  c.strokeStyle = paper;
  c.strokeRect(894, 14, 92, 572);
  for (const x of [31, 848])
    for (const y of [31, 569]) {
      ring(c, x, y, 12, edge);
      ring(c, x, y, 7, paper, 1.2);
      ring(c, x, y, 3, gilt);
    }
  c.fillStyle = edge;
  c.fillRect(41, 39, 798, 49);
  text(c, 63, 72, 'ALDERWICK TRANSIT', 29, block, paper, 700);
  text(c, 816, 70, 'NIGHT SERVICE     /     CONDUCTOR', 16, mono, paper, 600, 'right');
  c.save();
  c.translate(253, 328);
  dial(c, bits, document.querySelector<HTMLImageElement>('[data-stamps]') ?? undefined);
  c.restore();
  const left = 490;
  text(c, left, 147, land ? 'KEEPER OF THE LINE' : 'THROUGH TICKET', 23, mono, red, 600);
  text(c, left - 2, 222, 'Nell’s round', 62, serif, dark, 700, 'left', 343);
  c.fillStyle = red;
  c.fillRect(left, 244, 342, 2);
  text(c, left, 282, 'ISSUED TO', 16);
  text(c, left, 346, 'Pip', 62, serif, black, 600);
  text(c, 830, 282, 'PUNCHES', 16, mono, dark, 600, 'right');
  text(c, 830, 341, twoDigit(count(bits)) + ' / 13', 44, block, red, 700, 'right');
  c.fillStyle = '#aa704a';
  c.fillRect(left, 374, 342, 1.4);
  text(c, left, 418, land ? 'You kept every promise.' : 'Good all the way home.', 25, serif, dark, 600, 'left', 343);
  text(c, left, 516, 'DRIVER', 17, mono, dark, 600);
  signed(c);
  serial(c, bits);
  const grain = new Rng(1883);
  for (let i = 0; i < 24160; i++) {
    c.fillStyle = i % 3 ? '#41251712' : '#fff9d723';
    c.fillRect(grain.next() * 1000, grain.next() * 600, 0.3 + grain.next() * 1.7, 0.4 + grain.next() * 0.4);
  }
  return canvas;
}
const twoDigit = (n: number) => String(n).padStart(2, '0');
