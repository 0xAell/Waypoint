import { Rng } from '../core/math';
import { STOPS } from '../world/route';
import { stopMark } from '../ui/woodcuts';
import type { Strip } from './negatives';

export const marginalia = [
  'One empty seat. Keep it for the town.',
  'He winds it every night at half past one.',
  'Two oranges, a scarf and my first fare.',
  'She used to bring the post from Alderwick.',
  'The long way round. Listen for the tide.',
  'A light on the point. Another in the lunch pail.',
  'Dave lent me his biggest boot for the stamp.',
  'The lettings board moves six feet a night.',
  'The Count leaves a light on for lost drivers.',
  'Every Sunday, somebody brings fresh daisies.',
  'Just an ordinary night on Maple Crescent.',
];
export const folioNumber = (n: number) => String(n + 1).padStart(2, '0');

type Pen = CanvasRenderingContext2D;
const navy = '#112f3d',
  paper = '#fff1ca',
  post = '#b63c26',
  spruce = '#1c625d',
  butter = '#ffc55d';
function pad(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const p = c.getContext('2d', { alpha: false })!;
  p.imageSmoothingQuality = 'high';
  p.fillStyle = paper;
  p.fillRect(0, 0, w, h);
  return p;
}
function rect(p: Pen, x: number, y: number, w: number, h: number, c: string) {
  p.fillStyle = c;
  p.fillRect(x, y, w, h);
}
function disk(p: Pen, x: number, y: number, r: number, c: string) {
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  p.fillStyle = c;
  p.fill();
}
function type(
  p: Pen,
  x: number,
  y: number,
  text: string,
  font: string,
  col = navy,
  align: CanvasTextAlign = 'left',
  max = 3000,
) {
  p.font = font;
  p.textAlign = align;
  p.fillStyle = col;
  p.fillText(text, x, y, max);
}
function inkPaper(p: Pen, count: number) {
  const r = new Rng(1881);
  for (let i = 0; i < count; i++) {
    const x = r.next() * p.canvas.width,
      y = r.next() * p.canvas.height;
    rect(p, x, y, 0.5 + r.next() * 3.4, 0.55 + r.next(), i % 2 ? '#70250b15' : '#fff6d720');
  }
}

/** The notice by Dave's lodge says not to photograph the locals. A
 * woodblock kept under the counter makes an eleventh souvenir instead. */
export function rangerStamp() {
  const p = pad(1920, 1200);
  const r = new Rng(129);
  const forest = '#103c43',
    first = '#4a9286',
    second = '#246967';
  p.save();
  p.scale(2.4, 2.4);
  const ink = (d: string, c: string) => {
    p.fillStyle = c;
    p.fill(new Path2D(d));
  };
  rect(p, 17, 17, 766, 466, forest);
  rect(p, 21, 21, 758, 458, paper);
  p.beginPath();
  p.rect(28, 28, 744, 444);
  p.clip();
  rect(p, 0, 0, 800, 500, '#155666');
  for (let i = 0; i < 117; i++) disk(p, r.next() * 800, r.next() * 213, r.range(0.33, 1.76), paper);
  for (let i = 0; i < 15; i++)
    rect(p, r.range(45, 645), r.range(121, 254), r.range(28, 135), r.range(0.5, 2.3), '#5b9991');
  disk(p, 558, 216, 78, butter);
  ink('M0 276L117 154 253 267 294 236 349 248 489 157 565 222 609 181 639 186 687 157 800 249V400H0Z', first);
  ink('M382 227L489 157 565 222 519 201 530 215 481 174 493 193 469 182 450 204 455 191Z', paper);
  ink('M532 232L609 181 639 186 687 157 800 249 699 191 704 204 682 178 657 198 634 198 619 200 614 194Z', butter);
  function fir(x: number, y: number, h: number, c: string, sidelight = false) {
    p.save();
    p.translate(x, y);
    p.scale(h / 100, h / 100);
    rect(p, -1.5, -30, 3, 31, c);
    ink('M0-100L11-65 6-67 15-46 9-48 20-27 12-30 24-10 7-13 0-11-22-10-14-25-19-26-8-47-14-45-5-67-11-65Z', c);
    if (sidelight) {
      ink('M0-100L11-65 5-68 1-78 2-68Z M7-63L15-46 8-48 10-50Z M9-46L20-27 13-30Z M13-29L24-10 12-13 19-14Z', first);
      for (let i = 0; i < 32; i++) {
        const y = r.range(-71, -14);
        rect(p, r.range(-0.16, 0.16) * (y + 100), y, r.range(1, 3.2), 0.38, second);
      }
    }
    p.restore();
  }
  for (let i = 0; i < 87; i++) fir(i * 9.6, 307 + r.range(0, 11), r.range(33, 86), second);
  ink('M0 247Q96 293 261 286T537 289Q701 268 800 245V500H0Z', forest);
  ink('M0 309Q178 270 390 314T800 292V500H0Z', first);
  ink('M392 310Q531 325 398 354Q299 373 533 386T559 506H260Q633 411 428 400Q210 371 380 347Q506 325 392 310Z', paper);
  for (let i = 0; i < 141; i++) {
    rect(p, r.range(27, 770), r.range(330, 468), r.range(3, 33), r.range(0.46, 1.42), '#1f63647a');
  }
  for (const [x, h] of [
    [214, 159],
    [241, 91],
    [157, 179],
    [520, 108],
    [592, 154],
    [627, 104],
  ])
    fir(x, 325, h, forest, true);
  // Red ranger's hut, hanging eaves and an open window.
  ink('M238 317V252L304 192 430 202 494 260V313Z', post);
  ink('M350 316V248H494V313L441 318Z', forest);
  for (let i = 0; i < 8; i++) rect(p, 242, 258 + i * 7, 99, 2, '#873226');
  rect(p, 412, 194, 16, 20, post);
  rect(p, 408, 190, 24, 5, forest);
  ink('M219 257L294 194H437L516 250 507 256 353 256 295 206 233 258Z', paper);
  ink('M225 257L295 198 436 199 513 254 352 257 295 216 241 258Z', navy);
  ink('M269 240L295 215 328 244 318 244 296 226 277 244Z', butter);
  for (let i = 0; i < 4; i++) {
    const x = [255, 312, 377, 444][i];
    rect(p, x - 3, 263, 24, 28, paper);
    rect(p, x, 265, 18, 23, butter);
    rect(p, x + 8, 265, 2, 24, navy);
    rect(p, x, 275, 18, 2, navy);
  }
  rect(p, 276, 271, 26, 49, navy);
  rect(p, 280, 275, 18, 22, butter);
  disk(p, 297, 302, 1.8, paper);
  for (let i = 0; i < 3; i++) rect(p, 275 - i * 6, 315 + i * 5, 30 + i * 11, 3, navy);
  for (let i = 0; i < 5; i++) {
    const x = 420 + 2 * i * i;
    disk(p, x, 181 - 8 * i, 4 + i, paper);
    disk(p, x + 4, 180 - 8 * i, 4 + i, '#155666');
  }
  for (const [x, y, h] of [
    [92, 404, 322],
    [175, 418, 246],
    [29, 452, 369],
    [718, 420, 325],
    [640, 390, 196],
    [771, 436, 236],
  ])
    fir(x, y, h, forest, true);
  ink('M0 353Q185 407 354 471L0 500ZM800 371Q651 411 530 474L800 500Z', forest);
  // Four broad prints in the dust, two of them unmistakably little boots.
  function track(x: number, y: number, a: number, size: number) {
    p.save();
    p.translate(x, y);
    p.rotate(a);
    p.scale(size, size);
    ink('M-8 5Q-13-11-3-12Q10-13 8 0L7 9Q0 15-7 9Z', navy);
    for (let i = 0; i < 5; i++) disk(p, -10 + i * 4.95, -12 - 5 * Math.sin(i * 0.69), 2.05 - 0.12 * i, navy);
    p.restore();
  }
  track(526, 454, 0.2, 1.14);
  track(568, 427, -0.32, 0.94);
  track(505, 400, -1.36, 0.75);
  track(474, 394, -1.72, 0.61);
  type(p, 400, 66, '•    O W L    L I N E     1 3    •', '600 16px "Overpass Mono",monospace', butter, 'center');
  type(p, 400, 125, 'Pinewood Edge', 'bold 62px Georgia,serif', paper, 'center', 568);
  type(p, 131, 442, 'FOREST OFFICE', '800 19px "Barlow Condensed",sans-serif', butter, 'center');
  type(p, 694, 453, 'No. 07', 'italic bold 27px Georgia,serif', paper, 'center');
  p.restore();
  inkPaper(p, 43600);
  return p.canvas;
}

function blankBlock(i: number) {
  const mark =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 88" width="480" height="352">' + stopMark(i) + '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mark);
}

async function block(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

const red = '#b7442c';
function chart(p: Pen, strip: Strip) {
  rect(p, 0, 0, 728, 455, navy);
  type(p, 364, 56, 'O W L   L I N E   1 3', '600 29px "Overpass Mono",monospace', butter, 'center');
  const xy = STOPS.map(({ at: [x, z] }) => [370 + (x + 28) * 0.6, 260 + (z + 60) * 0.403]);
  p.strokeStyle = paper;
  p.lineWidth = 9;
  p.lineJoin = 'round';
  p.beginPath();
  for (const [x, y] of xy) p.lineTo(x, y);
  p.closePath();
  p.stroke();
  xy.forEach(([x, y], i) => {
    disk(p, x, y, 26, paper);
    disk(p, x, y, 21, strip[i] ? red : spruce);
    type(p, x, y + 9, folioNumber(i), '800 26px "Barlow Condensed",sans-serif', paper, 'center');
  });
  type(p, 356, 283, '13', 'bold 118px Georgia,serif', paper, 'center');
  type(p, 356, 321, 'C I R C U L A R', '600 24px "Overpass Mono",monospace', butter, 'center');
}

/** Twelve 8:5 fields. Ten photographs, a woodcut and the route itself.
 * The opening sheet is useful as a route guide, even before the first stop. */
export async function poster(strip: Strip) {
  const pictures = await Promise.all(strip.map((src, i) => block(src || blankBlock(i))));
  const p = pad(3300, 2550),
    count = strip.filter(Boolean).length;
  const dark = '#123745';
  function border(n: number, col: string, b: number) {
    p.lineWidth = b;
    p.strokeStyle = col;
    p.strokeRect(n, n, p.canvas.width - 2 * n, p.canvas.height - 2 * n);
  }
  border(42, dark, 9);
  border(58, spruce, 3);
  for (const x of [58, 3242]) for (const y of [58, 2492]) disk(p, x, y, 13, dark);
  type(p, 136, 161, 'ALDERWICK      /      MOTOR SERVICES', '600 37px "Overpass Mono",monospace', spruce);
  type(p, 125, 301, 'The Picture Run', 'bold 137px Georgia,serif', dark);
  type(p, 3165, 160, 'S O U V E N I R    E D I T I O N', '600 34px "Overpass Mono",monospace', red, 'right');
  type(
    p,
    3169,
    273,
    count === 11 ? 'All the way round' : 'Stops collected   ' + count + ' / 11',
    'italic bold 79px Georgia,serif',
    dark,
    'right',
  );
  rect(p, 129, 340, 3042, 6, red);
  rect(p, 129, 354, 3042, 2, red);
  for (let i = 0; i < 12; i++) {
    const x = 130 + (i % 4) * 771,
      y = 409 + Math.floor(i / 4) * 641;
    p.save();
    p.translate(x, y);
    const im = pictures[i];
    if (!im) chart(p, strip);
    else if (strip[i]) {
      p.drawImage(im, 0, 0, 728, 455);
    } else {
      rect(p, 0, 0, 728, 455, '#decfa6');
      p.globalAlpha = 0.7;
      p.drawImage(im, 154, 73, 420, 308);
      p.globalAlpha = 1;
    }
    rect(p, 0, 455, 728, 6, strip[i] || !im ? spruce : '#bfae85');
    disk(p, 35, 522, 35, im ? (strip[i] ? red : spruce) : dark);
    type(p, 35, 535, im ? folioNumber(i) : '↻', '800 39px "Barlow Condensed",sans-serif', paper, 'center');
    type(p, 88, 538, STOPS[i]?.name ?? 'Central to Central', 'bold 53px Georgia,serif', dark, 'left', 636);
    type(
      p,
      2,
      588,
      !im ? 'One last bus and eleven good reasons to miss it.' : strip[i] ? marginalia[i] : 'A place to come back to.',
      'italic 35px Georgia,serif',
      spruce,
      'left',
      720,
    );
    p.restore();
  }
  rect(p, 129, 2331, 3042, 5, red);
  type(p, 130, 2432, 'PIP     /     CONDUCTOR & PHOTOGRAPHER', '600 34px "Overpass Mono",monospace', dark);
  type(
    p,
    3171,
    2432,
    'O W L   L I N E     1 3      •      THE LONG AISLE',
    '600 34px "Overpass Mono",monospace',
    dark,
    'right',
  );
  inkPaper(p, 64100);
  return p.canvas;
}
