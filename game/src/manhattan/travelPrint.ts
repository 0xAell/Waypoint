import { printJpeg } from '../core/print';
import { mountSize, postcard } from '../album/tickets/postcard';
import { clockText as clockLabel } from '../album/directory';
import { dies } from '../album/tickets/dies';
import type { Negative } from './filmRoll';

const paper = '#f8efd9',
  navy = '#122e3b',
  red = '#b5432c';
const picture = (w: number, h: number) => {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  const ctx = sheet.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Photo paper unavailable');
  return ctx;
};

export const gels = ['none', 'sepia(.46) saturate(1.34) contrast(1.05)', 'grayscale(1) contrast(1.19)'] as const;

/** Bake the same film stock as the finder. In browsers without canvas
 * filters we use a per-pixel equivalent instead of saving the wrong film. */
export function negative(frame: HTMLCanvasElement, gel: number) {
  const { width, height } = frame;
  if (gel === 0) return printJpeg(frame, 0.928);
  const g = picture(width, height);
  const optical = typeof g.filter === 'string';
  if (optical) g.filter = gels[gel];
  g.drawImage(frame, 0, 0);
  if (!optical) {
    const film = g.getImageData(0, 0, width, height),
      v = film.data;
    for (let i = 0; i < v.length; i += 4) {
      const r = v[i],
        b = v[i + 2],
        t = v[i + 1];
      if (gel === 2) {
        v[i] = v[i + 1] = v[i + 2] = (r * 0.2126 + t * 0.7152 + b * 0.0722 - 127.5) * 1.19 + 127.5;
        continue;
      }
      const a = 0.54 * r + 0.46 * (0.393 * r + 0.769 * t + 0.189 * b);
      const c = 0.54 * t + 0.46 * (0.349 * r + 0.686 * t + 0.168 * b);
      const d = 0.54 * b + 0.46 * (0.272 * r + 0.534 * t + 0.131 * b);
      const l = a * 0.213 + c * 0.715 + d * 0.072;
      v[i] = (l + (a - l) * 1.34 - 127.5) * 1.05 + 127.5;
      v[i + 1] = (l + (c - l) * 1.34 - 127.5) * 1.05 + 127.5;
      v[i + 2] = (l + (d - l) * 1.34 - 127.5) * 1.05 + 127.5;
    }
    g.putImageData(film, 0, 0);
  }
  return printJpeg(g.canvas, 0.928);
}
function stamp(g: CanvasRenderingContext2D, x: number, y: number, k: number, no: string) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.rotate(-0.122);
  g.fillStyle = red;
  g.strokeStyle = red;
  for (const r of [54, 49]) {
    g.lineWidth = r === 54 ? 2.75 : 1.15;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.textAlign = 'center';
  g.font = '700 14px "Overpass Mono", monospace';
  g.fillText('WAYPOINT', 0, -23);
  g.font = '700 36px "Barlow Condensed",sans-serif';
  g.fillText(no, 0, 12);
  g.font = '700 13px "Overpass Mono",monospace';
  g.fillText('N.Y.', 0, 34);
  for (let i = 0; i < 3; i++) {
    const z = 14 * i - 14;
    g.beginPath();
    g.moveTo(49, z);
    g.bezierCurveTo(80, z - 21, 90, z + 18, 137, z - 10);
    g.lineWidth = 2.6;
    g.stroke();
  }
  g.restore();
}
const develop = async (jpeg: string) => {
  const source = new Image();
  source.src = jpeg;
  await source.decode();
  return source;
};
/** Never crop the negative. The height of the mount follows the view,
 * whether it came from a portrait phone, a laptop or an ultrawide. */
export async function mounted(q: Negative) {
  const image = await develop(q.jpeg);
  const w = image.width,
    h = image.height;
  if (q.record && q.at !== undefined && dies[q.record]) {
    const { width, height } = mountSize(w, h);
    const g = picture(width, height);
    postcard(g, image, q);
    return printJpeg(g.canvas, 0.96);
  }
  const scale = Math.min(Math.max(w / 1800, 0.53), Math.max(0.65, h / 850));
  const edge = Math.round(31 * scale);
  const g = picture(w + edge * 2, h + edge * 2 + Math.round(scale * 147));
  const width = g.canvas.width;
  g.fillStyle = paper;
  g.fillRect(0, 0, width, g.canvas.height);
  g.drawImage(image, edge, edge);
  g.translate(edge, h + edge);
  g.scale(scale, scale);
  const right = w / scale;
  g.fillStyle = navy;
  g.font = '700 56px "Barlow Condensed", sans-serif';
  g.fillText(q.subject, 5, 79, right * 0.6);
  g.font = '500 22px "Overpass Mono", monospace';
  g.fillText(q.detail.toUpperCase(), 8, 125, right * 0.64);
  g.textAlign = 'right';
  g.font = '700 28px "Overpass Mono", monospace';
  g.fillText(q.minute, right - 266, 81);
  g.font = '500 19px "Overpass Mono", monospace';
  g.fillText(q.negative.toUpperCase(), right - 266, 118);
  stamp(g, right - 161, 82, 1.06, q.route);
  return printJpeg(g.canvas, 0.951);
}

export async function contact(frames: Negative[]) {
  const rows = Math.max(1, Math.ceil(frames.length / 3));
  const g = picture(2100, 267 + rows * 507);
  g.fillStyle = navy;
  g.fillRect(0, 0, 2100, g.canvas.height);
  g.fillStyle = paper;
  g.font = '700 84px "Barlow Condensed",sans-serif';
  g.fillText('Line 13   /   Window studies', 70, 126);
  g.fillStyle = '#f8bd61';
  g.font = '600 27px "Overpass Mono", monospace';
  g.textAlign = 'right';
  const group = frames.some((q) => q.record)
    ? frames.every((q) => q.record)
      ? 'SONGS BETWEEN STOPS'
      : 'CITY & ALBUM'
    : 'NEW YORK';
  g.fillText(group + '    •    ' + frames.length + (frames.length === 1 ? ' FRAME' : ' FRAMES'), 2025, 111);
  g.textAlign = 'left';
  for (let i = 0; i < frames.length; i++) {
    const q = frames[i],
      photo = await develop(q.jpeg);
    const x = 68 + (i % 3) * 666,
      y = 194 + 507 * Math.floor(i / 3),
      w = 630,
      h = 376;
    const s = Math.min(w / photo.width, h / photo.height);
    const a = photo.width * s,
      b = photo.height * s;
    g.fillStyle = '#061b25';
    g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.drawImage(photo, x + (w - a) / 2, y + (h - b) / 2, a, b);
    g.fillStyle = paper;
    g.font = '600 32px "Barlow Condensed", sans-serif';
    g.fillText(q.subject, x + 1, y + h + 46, w - 199);
    g.fillStyle = '#f8bd61';
    g.textAlign = 'right';
    g.font = '600 23px "Overpass Mono", monospace';
    const address =
      q.record && q.at !== undefined
        ? 'N° ' + String(q.record).padStart(3, '0') + ' · ' + clockLabel(q.at)
        : q.route + ' · ' + q.minute;
    g.fillText(address, x + w - 1, y + h + 44, 185);
    g.textAlign = 'left';
  }
  g.fillStyle = '#adc6b7';
  g.font = '500 21px "Overpass Mono", monospace';
  g.fillText('PASSENGER SERVICE    /    CONTACT SHEET    •    300 PPI', 68, g.canvas.height - 54);
  return printJpeg(g.canvas, 0.944);
}
