import { printJpeg } from '../core/print';
import type { Passport } from './passport';
import { printAt } from './plates';
import first from '../../docs/media/manhattan-met-bus.jpg?url';
import market from './prints/market.jpg?url';
import manhattan from '../../docs/media/through/dash.jpg?url';
import whales from './prints/whales.jpg?url';
import post from './prints/post.jpg?url';
import ticket from './prints/ticket.jpg?url';
import orison from '../../docs/media/through/orison.jpg?url';
import home from './prints/home.jpg?url';

// The same photographs are used in the passport and the printable series.
// The four musical destinations already own a full-bleed photograph.
const stills = new Map<string, string>([
  ['first-fare', first],
  ['stops', manhattan],
  ['market', market],
  ['photograph', whales],
  ['post', post],
  ['transfers', ticket],
  ['tour', orison],
  ['home', home],
]);
export function illustration(id: string) {
  return (
    stills.get(id) ??
    (id === 'marsh' ? printAt(119, 'Visitors') : printAt(id === 'crossing' ? 31 : id === 'sides' ? 82 : 46))
  );
}

const paper = '#fff0cd',
  night = '#112f3e',
  copper = '#99391e';
const serif = 'Fraunces, Georgia, serif';
const rail = '"Overpass Mono", monospace';
const pair = (n: number) => String(n).padStart(2, '0');

function writeNote(g: CanvasRenderingContext2D, message: string) {
  for (let size = 44; size >= 30; size -= 2) {
    g.font = '460 ' + size + 'px ' + serif;
    const lines: string[] = [''];
    for (const word of message.split(' ')) {
      const i = lines.length - 1;
      const next = (lines[i] + ' ' + word).trim();
      if (g.measureText(next).width > 1254 && lines[i]) lines.push(word);
      else lines[i] = next;
    }
    if (lines.length > 3) continue;
    for (let i = 0; i < lines.length; i++) g.fillText(lines[i], 65, 1010 + i * (size + 7), 1254);
    return;
  }
  throw Error('The letter needs a second sheet');
}

/** 6 × 4 in at 300 ppi. Only in-game photos, authored notes and punches.
 * No username, profile, location, device timestamp or saved text is included. */
export function souvenir(book: Passport, index: number, image: HTMLImageElement, caption: string) {
  const trip = book.milestones[index];
  if (!trip?.earned || !(image.complete && image.naturalWidth > 0)) return;
  const print = document.createElement('canvas');
  print.width = 1800;
  print.height = 1200;
  const g = print.getContext('2d', { alpha: false });
  if (!g) return;
  g.fillStyle = paper;
  g.fillRect(0, 0, 1800, 1200);
  const width = 1716,
    height = 765;
  const zoom = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sw = width / zoom,
    sh = height / zoom;
  g.drawImage(
    image,
    (image.naturalWidth - sw) / 2,
    (image.naturalHeight - sh) * (trip.id === 'photograph' ? 0.3 : 0.5),
    sw,
    sh,
    42,
    42,
    width,
    height,
  );

  const silk = g.createLinearGradient(0, 515, 0, 807);
  silk.addColorStop(0, 'rgba(3,17,26,0)');
  silk.addColorStop(1, 'rgba(3,17,26,.91)');
  g.fillStyle = silk;
  g.fillRect(42, 515, width, 292);
  g.fillStyle = paper;
  g.font = '600 38px ' + rail;
  g.fillText('LINE 13   /   ' + caption.toUpperCase(), 82, 757, 1150);
  g.font = '700 58px ' + serif;
  g.textAlign = 'right';
  g.fillText('Waypoint', 1716, 759);
  g.textAlign = 'left';
  g.fillStyle = night;
  g.font = '620 78px ' + serif;
  g.fillText(trip.title, 62, 931, 1258);
  writeNote(g, trip.reward);
  g.strokeStyle = '#cdb489';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(1360, 856);
  g.lineTo(1360, 1152);
  g.stroke();
  g.save();
  g.translate(1551, 985);
  g.rotate(-0.14);
  g.textAlign = 'center';
  g.strokeStyle = copper;
  g.fillStyle = copper;
  for (const r of [127, 138]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * Math.PI);
    g.lineWidth = r === 127 ? 2 : 5;
    g.stroke();
  }
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-49, -83);
  g.lineTo(-23, -39);
  g.lineTo(0, -73);
  g.lineTo(23, -39);
  g.lineTo(49, -83);
  g.stroke();
  g.font = '650 89px ' + serif;
  g.fillText(pair(index + 1), 0, 46);
  g.font = '600 26px ' + rail;
  g.fillText('STAMPED', 0, 86);
  g.restore();
  g.strokeStyle = '#bd9a68';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(1424, 1152);
  g.lineTo(1677, 1152);
  g.stroke();
  book.milestones.forEach((p, i) => {
    g.beginPath();
    g.arc(1424 + i * 23, 1152, 7, 0, 2 * Math.PI);
    g.fillStyle = p.earned ? copper : paper;
    g.fill();
    g.stroke();
  });
  return printJpeg(print, 0.96);
}
