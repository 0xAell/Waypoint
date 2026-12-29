import { printJpeg } from '../core/print';
import { Rng } from '../core/math';
import { paper, paw, printLeaf, type LeafKind } from './printshop';
import { ginger, plate } from './plates';

type Pen = CanvasRenderingContext2D;
const green = '#12373d',
  foil = '#f5c077',
  red = '#a53a2a',
  warm = '#ffedc6',
  ink = '#15333c';
// One piece of paper, one cut along the middle half. After collapsing
// the four arms, the covers join between columns three and four.
const imposition = [5, 4, 3, 2, 6, 7, 8, 1] as const;
const leaves: LeafKind[] = ['left', 'start', 'back', 'end'];
const wide = 512,
  high = 724;

function title(g: Pen, text: string, x: number, y: number, size: number, c = ink, display = false, limit = 455) {
  g.font = display ? `600 ${size}px "Fraunces", Georgia,serif` : `650 ${size}px "Atkinson Next",sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = c;
  g.fillText(text, x, y, limit);
}
function edge(g: Pen, c = foil) {
  g.strokeStyle = c;
  g.lineWidth = 1.5;
  g.strokeRect(21, 20, 470, 684);
  g.lineWidth = 3.2;
  g.beginPath();
  g.roundRect(28, 28, 456, 668, 24);
  g.stroke();
  for (const x of [54, 458])
    for (const y of [54, 670]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 5, y);
      g.lineTo(x, y - 7);
      g.lineTo(x + 5, y);
      g.lineTo(x, y + 7);
      g.fill();
    }
}
function cloth(g: Pen) {
  g.fillStyle = green;
  g.fillRect(0, 0, wide, high);
  const r = new Rng(13);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = i % 2 === 0 ? '#000c1730' : '#ffeeba1a';
    g.fillRect(r.range(0, 512), r.range(0, 724), r.range(1, 6), 1.4);
  }
  edge(g);
}
function binding(g: Pen, front: boolean) {
  cloth(g);
  if (front) {
    title(g, 'A L D E R W I C K    •    N o   9', 256, 86, 19, foil);
    title(g, 'The Night', 256, 170, 70, warm, true);
    title(g, 'Reader', 256, 249, 82, warm, true);
    g.save();
    g.translate(49, 223);
    g.scale(0.811, 0.811);
    plate(g, false);
    g.restore();
    title(g, 'LINE 13      •      POCKET EDITION', 256, 650, 19, foil);
  } else {
    title(g, 'ALDERWICK LENDING DESK', 256, 94, 22, foil);
    title(g, 'This copy belongs to', 256, 172, 32, warm, true);
    g.strokeStyle = foil;
    g.lineWidth = 1.55;
    g.beginPath();
    g.moveTo(86, 258);
    g.lineTo(426, 258);
    g.stroke();
    g.fillStyle = foil;
    paw(g, 256, 373, -0.27, 2.58);
    title(g, 'No return date.', 256, 497, 41, warm, true);
    title(g, 'Keep it as long as you like.', 256, 552, 26, foil);
    title(g, 'LINE 13     /     THE LONG AISLE', 256, 648, 18, foil);
  }
}
function endpapers(g: Pen, p: number) {
  paper(g, wide, high);
  edge(g, '#9f613b');
  title(g, p === 6 ? 'LIBRARY RECORD' : 'NIGHT TEAS', 256, 91, 24, red);
  if (p === 6) {
    title(g, 'One book.', 256, 162, 52, ink, true);
    title(g, 'Thirteen winters.', 256, 220, 39, ink, true);
    const rand = new Rng(39);
    for (let i = 0; i < 13; i++) {
      const row = Math.floor(i / 4),
        col = i % 4;
      g.fillStyle = i === 12 ? red : green;
      paw(
        g,
        i === 12 ? 256 : 120 + col * 90 + rand.range(-9, 9),
        303 + row * 77 + rand.range(-6, 6),
        rand.range(-0.39, 0.4),
        i === 12 ? 2.2 : 1.6,
      );
    }
    title(g, 'Borrowed by Marmalade', 256, 629, 31, red, true);
  } else {
    title(g, '“I kept a seat for him', 256, 174, 36, ink, true);
    title(g, 'all those years.', 256, 223, 36, ink, true);
    title(g, 'He prefers the counter.”', 256, 272, 35, ink, true);
    title(g, '— Nell', 256, 330, 26, red);
    const fill = (d: string, c: string) => {
      g.fillStyle = c;
      g.fill(new Path2D(d));
    };
    fill('M58 551h392v19H58Zm29 19h331v9H87', green);
    fill('M182 540q44 24 93 0z', red);
    fill('M163 536q65 11 130 0q-63-9-130 0', green);
    ginger(g, 186, 545, 1.42, true);
    fill('M274 453h101c-4 97-97 91-101 0M265 531q63 9 125 0-64 35-125 0', red);
    g.strokeStyle = red;
    g.lineWidth = 10;
    g.stroke(new Path2D('M374 465q34-11 20 20-7 16-33 16'));
    g.strokeStyle = warm;
    g.lineWidth = 5;
    g.stroke(new Path2D('M278 470h93M286 487h78'));
    g.strokeStyle = green;
    g.lineWidth = 4;
    g.stroke(new Path2D('M312 438c43-41-36-35 2-75m24 78q-15-19 1-37t-4-33'));
    title(g, 'A seat for one', 256, 634, 28, red, true);
  }
}

function instructions(g: Pen) {
  g.save();
  g.translate(44, 1515);
  const captions = [
    ['01', 'Trim the outside border.', 'Crease the eight panels.'],
    ['02', 'Open the sheet flat.', 'Slit only the dashed red line.'],
    ['03', 'Fold lengthways, ink outside.', 'Press the ends together.'],
    ['04', 'Make a cross. Fold the leaves', 'under the front cover.'],
  ];
  for (let i = 0; i < 4; i++) {
    const [num, a, b] = captions[i];
    g.fillStyle = ink;
    g.beginPath();
    g.arc(36, 52, 32, 0, 2 * Math.PI);
    g.fill();
    title(g, num, 36, 61, 26, warm);
    g.fillStyle = ink;
    g.textAlign = 'left';
    g.font = '550 28px "Atkinson Next", sans-serif';
    g.fillText(a, 91, 44, 410);
    g.fillText(b, 91, 79, 410);
    g.translate(wide, 0);
  }
  g.restore();
}

/** Generated only after the player asks for a copy. Print one side, landscape. */
export function chapbook() {
  const canvas = document.createElement('canvas');
  canvas.width = 3204;
  canvas.height = 2448;
  const g = canvas.getContext('2d', { alpha: false })!;
  g.fillStyle = '#fffdf5';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(1.5, 1.5);
  title(
    g,
    'THE NIGHT READER    /    Print one side, landscape    /    Fold a pocket book',
    1068,
    31,
    23,
    green,
    false,
    2000,
  );
  g.save();
  g.translate(44, 48);
  for (const [i, p] of imposition.entries()) {
    g.save();
    g.translate((i % 4) * wide, Math.floor(i / 4) * high);
    if (i < 4) {
      g.translate(wide, high);
      g.rotate(Math.PI);
    }
    g.beginPath();
    g.rect(0, 0, wide, high);
    g.clip();
    if (p === 1 || p === 8) binding(g, p === 1);
    else if (p === 6 || p === 7) endpapers(g, p);
    else {
      g.scale(1, high / 674);
      printLeaf(g, leaves[p - 2], p);
    }
    g.restore();
  }
  g.lineWidth = 1.5;
  g.strokeStyle = green;
  g.strokeRect(0, 0, 4 * wide, 2 * high);
  for (let i = 1; i < 4; i++) {
    for (const y of [0, 2 * high]) g.fillRect(i * wide - 1, y - 12, 2, 24);
  }
  for (const x of [0, 4 * wide]) g.fillRect(x - 12, high - 1, 24, 2);
  g.setLineDash([9, 6]);
  g.strokeStyle = red;
  g.lineWidth = 2.25;
  g.beginPath();
  g.moveTo(wide, high);
  g.lineTo(3 * wide, high);
  g.stroke();
  for (const x of [wide, wide * 3]) {
    g.fillStyle = red;
    g.beginPath();
    g.arc(x, high, 4.2, 0, 2 * Math.PI);
    g.fill();
  }
  g.restore();
  instructions(g);
  return printJpeg(canvas, 0.963);
}
