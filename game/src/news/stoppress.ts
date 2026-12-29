import { takeHome } from '../core/takeHome';
import { extra, issues } from './editions';
import { engraving } from './linocut';

// A souvenir, rendered independently of the game's resolution and device
// pixel ratio. Never copies text or photographs from a save file.
export function printExtra() {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 1980;
  const c = canvas.getContext('2d')!;
  const ink = '#192536',
    red = '#a13a28',
    teal = '#26535b',
    page = '#f6e2b8';
  const rule = (x: number, y: number, w: number, h = 4, colour = ink) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const put = (str: string, y: number, font: string, w = 1256, x = 720, col = ink) => {
    c.fillStyle = col;
    c.font = font;
    c.textAlign = 'center';
    c.fillText(str, x, y, w);
  };
  const display = ' Georgia, serif';
  const label = 'bold 35px "Barlow Condensed",sans-serif';
  const mono = '600 32px "Overpass Mono",monospace';
  rule(0, 0, 1440, 1980, page);
  for (let i = 0; i < 2; i++) {
    const pad = i ? 59 : 44;
    c.lineWidth = i ? 3 : 10;
    c.strokeStyle = ink;
    c.strokeRect(pad, pad, 1440 - 2 * pad, 1980 - 2 * pad);
  }
  rule(92, 93, 1256, 8);
  rule(92, 167, 1256);
  put('✦    S P E C I A L    E D I T I O N    ✦', 146, label, 744, 720, red);
  put('ALDERWICK', 146, label, 220, 202, ink);
  put('LINE 13', 146, label, 220, 1229, ink);
  put('Finch & Anchor', 346, 'bold 194px' + display);
  rule(92, 383, 1256, 14);
  rule(92, 408, 1256);
  put(extra.headline, 524, 'bold 109px' + display);
  put('BY MR FINCH     •     ROW THREE     •     LAST NIGHT ON DUTY', 592, label, 1190, 720, teal);
  c.drawImage(engraving(4, 7), 90, 630);
  // Keep the engraved byline legible even when the platform's serif
  // fallback is much wider than Georgia. Fit at most three lines.
  let copy: string[] = [];
  let face = '';
  for (let size = 47; size >= 26; size--) {
    face = 'italic ' + size + 'px' + display;
    c.font = face;
    copy = [''];
    for (const word of extra.copy.split(' ')) {
      const end = copy.length - 1;
      const proposed = copy[end] ? copy[end] + ' ' + word : word;
      if (c.measureText(proposed).width > 1240) copy.push(word);
      else copy[end] = proposed;
    }
    if (copy.length <= 3) break;
  }
  copy.forEach((part, line) => put(part, 1503 + 55 * (line - (copy.length - 1) * 0.5), face));
  rule(92, 1596, 1256, 9);
  rule(92, 1671, 1256, 3);
  put('THE NIGHT DESK’S WORD LADDERS     /     SOLUTIONS', 1648, label, 1100, 720, red);
  issues.forEach(({ start, ladder }, i) => {
    const x = i % 2 ? 1035 : 405;
    put([start, ...ladder.map((l) => l[0])].join(' · '), 1726 + Math.floor(i / 2) * 60, mono, 596, x);
  });
  rule(92, 1824, 1256);
  put(extra.ad, 1881, 'italic bold 38px' + display, 1174, 720, teal);
  takeHome('Waypoint-Extra.png', canvas.toDataURL('image/png'));
}
