import type { Negative } from '../../manhattan/filmRoll';
import { albumNumber, clockText } from '../directory';
import { sideFor } from '../sequence';
import list from '../list.json' with { type: 'json' };
import { dies } from './dies';
import { ink } from './inks';

type Pen = CanvasRenderingContext2D;
const display = 'Fraunces, Georgia, serif';
const text = '"Atkinson Next", system-ui, sans-serif';
const mono = 'ui-monospace, "Overpass Mono", monospace';
const navy = '#182f34';

/** Keep the full sensor frame. Portrait stock gives the smaller short
 * edge more space for type. Coordinates in the margin are in plate units. */
export function mountSize(w: number, h: number) {
  const span = w < h ? 1196 : 1590,
    scale = w / span;
  const edge = Math.max(1, Math.round(24 * scale));
  return { width: w + 2 * edge, height: h + edge + Math.ceil(246 * scale), span, scale, edge };
}
function setting(
  g: Pen,
  words: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  family: string,
  room: number,
) {
  g.font = weight + ' ' + size + 'px ' + family;
  const width = g.measureText(words).width;
  if (width > room) g.font = weight + ' ' + Math.max(17, (size * room) / width) + 'px ' + family;
  g.fillText(words, x, y, room);
}
/** The same die as the rider's earned ticket. A postcard is always
 * available, even if the player has only heard a few bars of the song. */
function postmark(g: Pen, right: number, number: number, tone: string) {
  g.save();
  g.translate(right - 113, 121);
  g.rotate(-0.129);
  g.strokeStyle = tone;
  g.fillStyle = tone;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const r of [87, 80]) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.lineWidth = r === 87 ? 3 : 1.5;
    g.stroke();
  }
  g.save();
  g.scale(1.39, 1.39);
  g.translate(-32, -32);
  g.lineWidth = 2.65;
  g.stroke(new Path2D(dies[number]));
  g.restore();
  g.font = '700 17px ' + mono;
  g.textAlign = 'center';
  g.fillText('N° ' + albumNumber(number), 0, 64);
  // Cancellation curves end short of the design in the perforation.
  g.lineWidth = 2.2;
  g.globalAlpha = 0.8;
  for (let i = -2; i <= 2; i++) {
    const h = i * 12 + 7;
    g.beginPath();
    g.moveTo(-160, h);
    g.bezierCurveTo(-122, h - 20, -106, h + 18, -63, h - 1);
    g.stroke();
  }
  g.restore();
}
export function postcard(g: Pen, image: HTMLImageElement, q: Negative) {
  const t = list.find((x) => x.number === q.record);
  if (!t || q.at === undefined || !dies[t.number]) throw Error('Missing album stamp');
  const number = t.number;
  const { edge, span, scale } = mountSize(image.width, image.height);
  const tone = ink[sideFor(number)];
  const { width, height } = g.canvas;
  const wash = g.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, '#f4e8cf');
  wash.addColorStop(0.46, '#fff6df');
  wash.addColorStop(1, '#eee1c8');
  g.fillStyle = wash;
  g.fillRect(0, 0, width, height);
  g.drawImage(image, edge, edge);
  g.save();
  g.translate(edge, edge + image.height);
  g.scale(scale, scale);
  const divider = span - 533;
  g.fillStyle = tone;
  g.fillRect(8, 34, 12, 20);
  setting(g, 'WAYPOINT    /    SONGS BETWEEN STOPS', 35, 52, 22, 670, mono, divider - 61);
  g.fillStyle = navy;
  setting(g, q.subject, 6, 127, 63, 620, display, divider - 34);
  // Separate the two lines to keep even the longest pair of credits legible.
  setting(g, t.titleEn, 9, 171, 31, 620, text, divider - 34);
  g.fillStyle = '#405652';
  setting(g, t.artist, 9, 207, 25, 500, text, divider - 34);
  g.save();
  g.strokeStyle = tone;
  g.globalAlpha = 0.77;
  g.setLineDash([3, 5]);
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(divider, 31);
  g.lineTo(divider, 211);
  g.stroke();
  g.restore();
  const left = divider + 35;
  g.fillStyle = tone;
  setting(g, 'AT ' + clockText(q.at), left, 56, 22, 650, mono, 181);
  g.fillStyle = navy;
  setting(g, q.route, left - 2, 132, 66, 680, display, 193);
  setting(g, q.minute + '  ·  ' + q.negative, left, 195, 22, 580, mono, 212);
  postmark(g, span, number, tone);
  g.restore();
}
