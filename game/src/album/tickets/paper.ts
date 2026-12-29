import { albumNumber, clockText } from '../directory';
import type { Library } from '../library';
import { sideFor, sides } from '../sequence';
import { worldFor } from '../worlds';
import { ink } from './inks';
import { dies } from './dies';
import pencilled from './notes.json';

type Pen = CanvasRenderingContext2D;
const widths = [
  'Fraunces, Georgia, serif',
  '"Atkinson Next", system-ui, sans-serif',
  'ui-monospace, "Courier New", monospace',
];
const notes: Readonly<Record<number, string>> = pencilled;
const thin = '#4d615d';
const letterpress = '#182f34';
const numeral = (n: number) => String(n).padStart(2, '0');

export function imprint(library: Library, n: number) {
  const track = library.track(n)!;
  const index = sideFor(n);
  const serial = library.log.complete.indexOf(n) + 1;
  const end = worldFor(track.id);
  const order = albumNumber(n);
  const side = sides[index];
  return {
    number: n,
    order,
    destination: end.name,
    track,
    time: library.has(n) ? clockText(library.length(n)) : '—',
    serial,
    group: numeral(index + 1),
    sleeve: side.name,
    color: ink[index],
    stamp: dies[n],
    note: serial ? notes[n] : '',
  };
}
export type Souvenir = ReturnType<typeof imprint>;

const trace = (ctx: Pen, d: string, w: number, ink: string) => {
  ctx.beginPath();
  ctx.lineWidth = w;
  ctx.strokeStyle = ink;
  ctx.stroke(new Path2D(d));
};
const disc = (ctx: Pen, x: number, y: number, r: number, colour: string, outline = 0) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (outline) {
    ctx.lineWidth = outline;
    ctx.strokeStyle = colour;
    ctx.stroke();
  } else {
    ctx.fillStyle = colour;
    ctx.fill();
  }
};

// Draw into one local canvas. No image decodes or cross-origin content,
// so this card also prints from an unhosted file with no network access.
const border =
  'M0 17Q17 17 17 0H925A15 15 0 0 0 955 0H1167Q1167 17 1184 17V532Q1167 532 1167 548H955A15 15 0 0 0 925 548H17Q17 532 0 532Z';
function stock(ctx: Pen, s: Souvenir) {
  ctx.clip(new Path2D(border));
  const wash = ctx.createLinearGradient(0, 0, 910, 568);
  wash.addColorStop(0, '#e8d7b5');
  wash.addColorStop(0.16, '#f8efd7');
  wash.addColorStop(0.58, '#f4e8cc');
  wash.addColorStop(1, '#e8d5b1');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1184, 548);
  // Fine moiré lines, ruled at a different phase on each original plate.
  ctx.save();
  ctx.globalAlpha = 0.085;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let i = 0; i < 23; i++) {
    const b = 430 + Math.cos(0.12 * s.number + 0.235 * i) * 44;
    ctx.moveTo(-10, 347 + 7 * i);
    ctx.bezierCurveTo(390, b + 115, 380, b - 125, 712, 384 + 7 * i);
    ctx.bezierCurveTo(913, 470 - 3 * i, 1104, 520 - 4 * i, 1200, 355 + 6 * i);
  }
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = s.color + '0e';
  ctx.fillRect(943, 0, 241, 548);
  ctx.save();
  ctx.setLineDash([6, 10]);
  trace(ctx, 'M940 32V515', 2, '#71583f99');
  ctx.restore();
  // Simulate wood pulp, never a regenerated camera texture per render frame.
  let state = 263 + s.number * 601;
  const roll = () => ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  ctx.fillStyle = '#532d0d16';
  for (let k = 0; k < 1250; k++) ctx.fillRect(roll() * 1184, roll() * 548, 1 + roll() * 3, 1 + roll() * 0.9);
  ctx.fillStyle = '#fffef45c';
  for (let k = 0; k < 320; k++) ctx.fillRect(roll() * 1184, roll() * 548, 2 + roll() * 4, 1.25);
}
function cast(
  ctx: Pen,
  copy: string,
  x: number,
  y: number,
  size: number,
  room: number,
  font = 1,
  weight = 550,
  colour = letterpress,
  align: CanvasTextAlign = 'left',
  italic = false,
) {
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  const type = (s: number) => `${italic ? 'italic ' : ''}${weight} ${s}px ${widths[font]}`;
  ctx.font = type(size);
  const natural = ctx.measureText(copy).width;
  if (natural > room) ctx.font = type(Math.floor((size * room) / natural));
  ctx.fillText(copy, x, y, room);
}
function seal(ctx: Pen, s: Souvenir, x: number, y: number, r: number) {
  const colour = s.serial ? s.color : '#706c5c';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((s.number % 9) - 5) * 0.03);
  ctx.scale(r / 100, r / 100);
  disc(ctx, 0, 0, 97, colour, 4.6);
  disc(ctx, 0, 0, 86, colour, 1.4);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    disc(ctx, 0, -78, 2.55, colour);
  }
  ctx.translate(-71, -71);
  ctx.scale(2.22, 2.22);
  trace(ctx, s.stamp, 2.9, colour);
  ctx.restore();
}
function front(ctx: Pen, s: Souvenir) {
  const { color, track, destination, serial, time, sleeve, group, order } = s;
  const fill = serial ? color : '#5d6862';
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 923, 107);
  disc(ctx, 68, 53, 35, '#f9e9bc', 2.7);
  cast(ctx, '13', 68, 66, 35, 58, 0, 730, '#f9e9bc', 'center');
  cast(ctx, 'WAYPOINT', 129, 67, 36, 233, 1, 750, '#fff7dc');
  cast(ctx, 'SONGS BETWEEN STOPS', 873, 66, 27, 470, 2, 600, '#fff2cb', 'right');
  cast(ctx, 'MANHATTAN', 53, 169, 28, 300, 2, 630, thin);
  trace(ctx, 'M248 159H317m-13-10 13 10-13 9', 3.6, thin);
  cast(ctx, 'SET ' + group + '   /   ' + sleeve.toUpperCase(), 350, 169, 28, 534, 2, 620, thin);
  cast(ctx, destination, 49, 278, 88, 834, 0, 540, color);
  cast(ctx, track.titleEn, 54, 344, 43, 819, 1, 680);
  cast(ctx, track.artist, 54, 394, 35, 819, 1, 490, thin);
  trace(ctx, 'M54 430H884M54 437H884', 1.9, color);
  cast(ctx, serial ? 'ONE PASSENGER' : 'PREVIEW', 55, 503, 29, 342, 2, 590, fill);
  cast(ctx, 'NO. ' + order, 575, 503, 32, 224, 2, 670, fill, 'right');
  cast(ctx, time === '0:00' ? '—' : time, 886, 503, 35, 207, 2, 690, fill, 'right');
  // Stub. A ghost image is left in the unissued stock drawer.
  ctx.save();
  cast(ctx, serial ? 'RIDE' : 'UNCOLLECTED', 1060, 70, 30, 205, 2, 650, fill, 'center');
  if (serial) cast(ctx, numeral(serial), 1060, 153, 79, 158, 0, 570, fill, 'center');
  else {
    trace(ctx, 'M1028 129h64', 4, fill);
    ctx.globalAlpha = 0.55;
  }
  seal(ctx, s, 1060, 283, 91);
  ctx.restore();
  trace(ctx, 'M981 412h158', 1.3, fill);
  cast(ctx, serial ? 'PUNCHED' : 'ONE SONG', 1060, 498, 28, 197, 2, 650, fill, 'center');
}
function reverse(ctx: Pen, s: Souvenir) {
  ctx.save();
  ctx.translate(244, 0);
  cast(ctx, `A NOTE FROM THE DRIVER`, 55, 77, 31, 521, 2, 700, s.color);
  cast(ctx, `NO. ${s.order}`, 878, 77, 30, 250, 2, 560, s.color, 'right');
  trace(ctx, 'M55 103H881', 3, s.color);
  for (let i = 0; i < 4; i++) trace(ctx, `M55 ${203 + i * 72}H880`, 1.45, '#70664e59');
  const words = s.note.split(' ');
  let lines: string[] = [],
    size = 46;
  while (size >= 32) {
    ctx.font = `italic 430 ${size}px ${widths[0]}`;
    lines = [''];
    for (const w of words) {
      const trial = (lines.at(-1) + ' ' + w).trim();
      if (ctx.measureText(trial).width > 807) lines.push(w);
      else lines[lines.length - 1] = trial;
    }
    if (lines.length <= 4) break;
    size -= 1;
  }
  ctx.save();
  ctx.translate(54, 190 + (4 - lines.length) * 18);
  ctx.rotate(-0.014);
  for (const [i, line] of lines.entries()) cast(ctx, line, 3, 72 * i, size, 814, 0, 430, '#25455a', 'left', true);
  ctx.restore();
  cast(ctx, s.destination, 56, 495, 30, 490, 0, 530, s.color);
  ctx.save();
  ctx.translate(667, 454);
  ctx.rotate(-0.11);
  // Evelyn's signature.
  trace(
    ctx,
    'M47 9C69-12 17-12 10 7 4 18 38 17 34 13 30 8 4 17 0 29-7 51 50 45 56 19 43 43 59 55 68 23 59 32 84 32 80 23 70 14 61 40 76 41Q93 41 106 12C120-21 83 22 93 38Q99 49 117 20Q104 62 132 21 117 75 100 59 93 53 131 40L139 23 136 39Q159 2 151 35Q154 44 175 31M30 56Q69 45 180 48',
    3.8,
    '#25455a',
  );
  ctx.restore();
  ctx.restore();
  cast(ctx, 'SET ' + s.group, 124, 82, 29, 192, 2, 550, s.color, 'center');
  seal(ctx, s, 124, 215, 83);
  cast(ctx, 'RIDE', 124, 335, 29, 185, 2, 540, s.color, 'center');
  cast(ctx, numeral(s.serial), 124, 407, 62, 184, 0, 550, s.color, 'center');
}

export function pressTicket(canvas: HTMLCanvasElement, ticket: Souvenir, back = false, scale = 1) {
  canvas.width = Math.round(1184 * scale);
  canvas.height = Math.round(548 * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.save();
  // The punch and clipped paper corners must meet on both sides.
  const verso = back && !!ticket.note;
  if (verso) {
    ctx.translate(1184, 0);
    ctx.scale(-1, 1);
    stock(ctx, ticket);
    ctx.scale(-1, 1);
    ctx.translate(-1184, 0);
    reverse(ctx, ticket);
  } else {
    stock(ctx, ticket);
    front(ctx, ticket);
  }
  ctx.restore();
  if (ticket.serial) {
    ctx.globalCompositeOperation = 'destination-out';
    disc(ctx, verso ? 124 : 1060, 446, 15, '#000');
    ctx.globalCompositeOperation = 'source-over';
  }
  return canvas;
}

export async function postcard(s: Souvenir) {
  if (!s.serial) return;
  const card = document.createElement('canvas'),
    leaf = document.createElement('canvas');
  card.width = 2560;
  card.height = 2480;
  const ctx = card.getContext('2d')!;
  ctx.fillStyle = '#102c33';
  ctx.fillRect(0, 0, card.width, card.height);
  ctx.shadowColor = '#061014a8';
  ctx.shadowOffsetY = 20;
  ctx.shadowBlur = 34;
  ctx.drawImage(pressTicket(leaf, s, false, 2), 96, 96);
  ctx.drawImage(pressTicket(leaf, s, true, 2), 96, 1288);
  return await new Promise<Blob | null>((resolve) => card.toBlob(resolve, 'image/png'));
}
