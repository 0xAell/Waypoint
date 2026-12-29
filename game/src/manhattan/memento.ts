import { printJpeg } from '../core/print';
import { takeHome } from '../core/takeHome';
import { journeys, isChoice, tickets, type Choice } from '../voyage/events';
import { postmark } from '../voyage/postmarks';
import { driverName, trip } from './recorder';
import { fromRecord, serviceName } from './patterns';
import type { RecordCard } from './duty';
import './memento.css';

const ports = ['Fifth · 1936', 'Vesper', 'Orison', 'Pelagos', 'Canopy · 2316'];
const short = ['1936', 'Vesper', 'Orison', 'Pelagos', '2316'];
const colors = ['#91434c', '#284365', '#ac481e', '#186667', '#136148'];

export function stamps(q: RecordCard) {
  if (q.ticket !== 'tour') return '';
  const dots = journeys
    .map((k, i) => {
      const punched = !!((q.stamps ?? 0) & (1 << i));
      return `<span data-stamped="${punched ? 'yes' : 'no'}" aria-label="${ports[i]} · ${punched ? 'visited' : 'not visited'}">${postmark(k)}<strong>${short[i]}</strong></span>`;
    })
    .join('');
  return `<div class="gt-book" role="group" aria-label="Grand tour ticket">${dots}</div>`;
}

// Images on a keepsake come only from our own vector plates. Saved games
// supply numeric trip data and validated route codes, never image markup.
async function plate(id: Choice) {
  const graphic = postmark(id).split('<svg ')[1].split('</svg>')[0];
  const im = new Image();
  im.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg width="1824" height="552" ' + graphic + '</svg>');
  await im.decode();
  return im;
}
const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
export async function memento(q: RecordCard) {
  const line = fromRecord(q);
  if (!line || !isChoice(q.ticket) || !Number.isFinite(q.start)) throw Error('No trip recorded');
  const { code, name } = line;
  const tour = q.ticket === 'tour';
  const place = q.passage && isChoice(q.passage) ? q.passage : q.ticket;
  const plates = await Promise.all((tour ? [...journeys] : [place]).map(plate));
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 2250;
  canvas.height = 900;
  const c = canvas.getContext('2d', { alpha: false });
  if (!c) throw Error('No print surface');
  const ink = '#122f3b',
    brick = '#9e3622',
    paper = '#fbefd8',
    ochre = '#e8af54',
    sea = '#326264';
  const frame = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const rule = (x: number, y: number, w: number, h: number, color: string, weight = 3) => {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.strokeRect(x, y, w, h);
  };
  const word = (
    text: string,
    x: number,
    y: number,
    size: number,
    max: number,
    color = ink,
    align: CanvasTextAlign = 'left',
    mono = false,
  ) => {
    c.font =
      (mono ? '600 ' : '700 ') +
      size +
      'px ' +
      (mono ? '"Overpass Mono", monospace' : '"Barlow Condensed", sans-serif');
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(text, x, y, max);
  };
  const serial = 'Nº  ' + String(Math.max(0, q.seed | 0)).padStart(10, '0');
  const time = q.start!;
  const route = serviceName[line.pattern || 'local'];
  const driver = driverName(trip(q).driver);
  const run = 'E ' + line.north + '   /   E ' + line.south + '   /   E ' + line.north;
  const span = tour ? 'GRAND TOUR' : tickets[place][0].toUpperCase();
  const on = (i: number) => !!((q.stamps ?? 0) & (1 << i));
  frame(0, 0, 2250, 900, ink);
  frame(23, 23, 2204, 854, paper);
  rule(39, 39, 2172, 822, ink, 4);
  rule(52, 52, 2146, 796, ink, 2);
  // Serial stub and perforation.
  const edge = 1838;
  frame(edge + 19, 68, 324, 764, ink);
  for (let y = 25; y < 880; y += 18) frame(edge, y, 3, 9, ink);
  for (const y of [23, 877]) {
    c.beginPath();
    c.arc(edge + 1, y, 27, 0, Math.PI * 2);
    c.fillStyle = ink;
    c.fill();
  }
  word('WAYPOINT', 2019, 141, 46, 255, paper, 'center', true);
  frame(1892, 179, 254, 256, ochre);
  word(code, 2019, 367, 165, 213, ink, 'center');
  word('SERVICE', 2019, 521, 39, 235, paper, 'center', true);
  word('GRADE', 2019, 567, 39, 235, paper, 'center', true);
  word(String(q.points), 2019, 704, 139, 230, paper, 'center');
  word('OUT OF 100', 2019, 773, 32, 240, ochre, 'center', true);
  word('ALDERWICK TRANSIT    /    MANHATTAN DIVISION', 99, 122, 33, 1160, sea, 'left', true);
  word(serial, 1783, 122, 34, 410, brick, 'right', true);
  frame(98, 151, 1685, 4, ink);
  word(name, 95, 268, 116, 825);
  word(span, 1780, 261, 61, 826, brick, 'right');
  if (tour)
    for (let i = 0; i < 5; i++) {
      const x = 98 + i * 340,
        w = 325;
      const y = 304,
        h = 211;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.globalAlpha = on(i) ? 1 : 0.31;
      c.drawImage(plates[i], x + (w - (h * 304) / 92) / 2, y, (h * 304) / 92, h);
      c.restore();
      frame(x, y + h, w, 65, on(i) ? colors[i] : sea);
      word(ports[i], x + w / 2, 558, 34, w - 38, paper, 'center', true);
      // A punched rosette belongs only to a landscape reached in play.
      if (on(i)) {
        c.save();
        c.translate(x + w - 44, y + 42);
        c.rotate(-0.13);
        c.fillStyle = paper;
        c.beginPath();
        c.arc(0, 0, 32, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = colors[i];
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, 26, 0, Math.PI * 2);
        c.stroke();
        word(two(i + 1), 0, 10, 30, 42, colors[i], 'center', true);
        c.restore();
      }
    }
  else {
    const pic = plates[0];
    c.save();
    c.beginPath();
    c.rect(98, 304, 1685, 276);
    c.clip();
    // Print the complete picture. Side panels carry the direction signs.
    const w = 912;
    frame(98, 304, 1685, 276, ink);
    c.drawImage(pic, 941 - w / 2, 304, w, 276);
    for (let i = 0; i < 2; i++) {
      const x = i === 0 ? 292 : 1590;
      word(i === 0 ? 'FIFTH' : 'MADISON', x, 413, 67, 315, paper, 'center');
      word(i === 0 ? 'DOWNTOWN' : 'UPTOWN', x, 474, 34, 312, ochre, 'center', true);
      word('E ' + (i === 0 ? line.south : line.north) + ' ST', x, 532, 36, 315, paper, 'center', true);
    }
    c.restore();
  }
  const stats = [
    ['SERVICE', route],
    ['DEPART', two((time / 3600) % 24) + ':' + two((time / 60) % 60)],
    ['RUN TIME', Math.floor(q.time / 60) + 'm ' + two(q.time % 60) + 's'],
    ['BOARDED', String(q.aboard)],
    ['DRIVER', driver],
  ] as const;
  for (let i = 0; i < stats.length; i++) {
    const x = [99, 493, 775, 1119, 1397][i];
    if (i) frame(x - 39, 625, 2, 107, sea);
    word(stats[i][0], x, 658, 32, 265, sea, 'left', true);
    word(stats[i][1], x, 729, 66, [320, 221, 279, 204, 380][i]);
  }
  frame(98, 766, 1685, 4, ink);
  word('FIFTH & MADISON    /    ' + run, 99, 817, 31, 1190, ink, 'left', true);
  word('SOUVENIR   •   NO FARE VALUE', 1780, 817, 26, 480, brick, 'right', true);
  return printJpeg(canvas);
}

export async function saveTicket(q: RecordCard, b: HTMLButtonElement) {
  if (b.disabled) return;
  b.disabled = true;
  try {
    const print = await memento(q);
    if (b.isConnected) takeHome('Waypoint-' + q.code + '-' + (q.seed | 0) + '-ticket.jpg', print);
  } catch {
    if (b.isConnected) b.textContent = 'Print failed · retry';
  } finally {
    b.disabled = false;
  }
}
