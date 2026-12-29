import { penny } from '../news/penny';
import { Rng } from '../core/math';
import { frontage, type Chapter } from '../inside/waterfront';

// A 6 × 4 inch face at 300 pixels per inch. Work in the same design
// units throughout so the folded sheet and single picture stay identical.
type Pen = CanvasRenderingContext2D;
const paper = '#ffedc4',
  navy = '#122f3e',
  vermilion = '#ac3727',
  flax = '#f5bf6c',
  pine = '#19605d';
const serif = 'Fraunces, Georgia, serif';
const condensed = '"Barlow Condensed", sans-serif';
const mono = '"Overpass Mono", monospace';

export const designs = [
  [
    'The late bus',
    'I got on at midnight for a ride home. I’ve walked half a mile down the aisle and I’m still on the bus.',
  ],
  [
    'On the quay',
    'You can tell who’s at home by the lights in the windows. There are two in ours. I’ve put the kettle on.',
  ],
  [
    'All aboard',
    'Nell saved you a seat. There’s a cat in it at the moment, so try to be here before she falls asleep.',
  ],
  ['The weather', 'A little rain today. The harbour has come in to keep dry. Please water the geranium.'],
  [
    'An invitation',
    'Come down to the quay with me. I’ve got a pocket full of crumbs and I know a duck who’ll take us sailing.',
  ],
  ['Write by hand', ''],
];

export const portraits = ['Pip', 'Dot', 'George', 'June', 'Puddle', 'Edie', 'Penny'];
export interface Postcard {
  stamps: HTMLImageElement;
  stamp: number;
  plate: Chapter;
  label: string;
  face?: HTMLImageElement;
  note: number;
  draft?: string;
}

function canvas(h = 1200) {
  const out = document.createElement('canvas');
  out.width = 1800;
  out.height = h;
  const p = out.getContext('2d', { alpha: false });
  if (!p) throw Error('No drawing surface');
  p.scale(2, 2);
  p.imageSmoothingEnabled = true;
  p.imageSmoothingQuality = 'high';
  return p;
}
function type(
  p: Pen,
  text: string,
  x: number,
  y: number,
  face: string,
  color: string,
  width = 890,
  align: CanvasTextAlign = 'center',
) {
  p.fillStyle = color;
  p.font = face;
  p.textAlign = align;
  p.fillText(text, x, y, width);
}
function disc(p: Pen, x: number, y: number, r: number, c: string) {
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  p.fillStyle = c;
  p.fill();
}
function ring(p: Pen, x: number, y: number, r: number, c: string, w: number) {
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  p.strokeStyle = c;
  p.lineWidth = w;
  p.stroke();
}
function trim(p: Pen, color: string, pad: number, w: number) {
  p.strokeStyle = color;
  p.lineWidth = w;
  p.strokeRect(pad, pad, 900 - pad * 2, 600 - pad * 2);
}
function stock(p: Pen) {
  p.fillStyle = paper;
  p.fillRect(0, 0, 900, 600);
  const stain = p.createLinearGradient(0, 0, 750, 680);
  stain.addColorStop(0, '#98532329');
  stain.addColorStop(0.17, '#ffeec500');
  stain.addColorStop(0.66, '#ffeed000');
  stain.addColorStop(1, '#c390592f');
  p.fillStyle = stain;
  p.fillRect(0, 0, 900, 600);
}
function stipple(p: Pen) {
  const rng = new Rng(1946);
  for (let i = 0; i < 16240; i++) {
    p.fillStyle = i % 3 === 0 ? '#21190d1c' : '#fffbea26';
    p.fillRect(rng.next() * 900, rng.next() * 600, 0.3 + 1.9 * rng.next(), 0.39 + 0.6 * rng.next());
  }
}
function head(p: Pen, s: Postcard, x: number, y: number, d: number) {
  if (s.stamp === 6) return penny(p, x, y, d);
  const w = s.stamps.naturalWidth / 3;
  p.drawImage(s.stamps, (s.stamp % 3) * w, Math.floor(s.stamp / 3) * w, w, w, x - d / 2, y - d / 2, d, d);
}
function roundel(p: Pen, s: Postcard, x: number, y: number, r: number) {
  p.save();
  p.translate(x, y);
  p.rotate(-0.095);
  p.scale(r / 100, r / 100);
  disc(p, 0, 0, 105, navy);
  disc(p, 0, 0, 101, paper);
  disc(p, 0, 0, 97, vermilion);
  for (let k = 0; k < 72; k++) {
    p.rotate((2 * Math.PI) / 72);
    p.fillStyle = paper;
    p.fillRect(-1.66, -97, 3.32, k % 3 === 0 ? 6 : 4);
  }
  disc(p, 0, 0, 89, navy);
  ring(p, 0, 0, 85, flax, 2.9);
  p.beginPath();
  p.arc(0, 0, 83, 0, Math.PI * 2);
  p.clip();
  head(p, s, 0, 8, s.stamp === 0 ? 173 : 181);
  p.restore();
}

function lettered(p: Pen, s: Postcard) {
  p.save();
  p.translate(31, 31);
  p.scale(838 / 700, 520 / 434);
  frontage(p, s.plate);
  p.restore();
  // Printed title catches the darker side of the water. Keep the
  // lighthouse and moon unobstructed, even at the narrowest trim.
  const shade = p.createLinearGradient(0, 310, 0, 552);
  shade.addColorStop(0, '#0c263200');
  shade.addColorStop(0.28, '#0c263264');
  shade.addColorStop(1, '#091b2bec');
  p.fillStyle = shade;
  p.fillRect(31, 309, 838, 242);
  p.save();
  p.translate(267, 400);
  p.rotate(-0.077);
  for (const [y, c] of [
    [3, navy],
    [0, paper],
  ] as const)
    type(p, 'Greetings from', 0, y, 'italic bold 37px Georgia, serif', c, 365);
  p.restore();
  p.lineJoin = 'round';
  let cursor = 57;
  for (const [i, c] of [...'ALDERWICK'].entries()) {
    p.save();
    const turn = i / 8 - 0.5;
    p.translate(cursor, 505 + 54 * turn * turn);
    p.rotate(turn * 0.179);
    p.font = '800 123px ' + condensed;
    const wid = p.measureText(c).width;
    p.textAlign = 'left';
    p.lineWidth = 9;
    p.strokeStyle = navy;
    p.strokeText(c, 4, 6);
    p.fillStyle = '#e66839';
    p.fillText(c, 4, 6);
    p.strokeStyle = navy;
    p.lineWidth = 4;
    p.strokeText(c, 0, 0);
    p.fillStyle = paper;
    p.fillText(c, 0, 0);
    cursor += wid + 4;
    p.restore();
  }
  roundel(p, s, 727, 393, 115);
  trim(p, navy, 15, 3);
  trim(p, navy, 21, 1.2);
}
function photograph(p: Pen, s: Postcard) {
  // The full frame is visible. Never trim a passenger or the top of
  // the station clock because a camera has a different aspect ratio.
  p.fillStyle = navy;
  p.fillRect(32, 24, 836, 524);
  p.drawImage(s.face!, 34, 26, 832, 520);
}
function front(p: Pen, s: Postcard) {
  stock(p);
  if (s.face) photograph(p, s);
  else lettered(p, s);
  const y = s.face ? 580 : 574;
  const rule = s.face ? 551 : 553;
  p.fillStyle = navy;
  p.fillRect(31, rule, 838, 1.3);
  type(p, 'LINE 13', 34, y, '800 21px ' + condensed, vermilion, 180, 'left');
  type(p, s.label.toUpperCase(), 450, y, '600 15px ' + mono, vermilion, 420);
  type(p, 'ALDERWICK   ·   00.13', 867, y, '700 18px ' + condensed, vermilion, 197, 'right');
  stipple(p);
}
function stamp(p: Pen, s: Postcard) {
  p.save();
  p.translate(774, 118);
  p.rotate(0.058);
  const ink = [pine, vermilion, '#385164', '#255373', '#76522d', '#663753', '#812830'][s.stamp];
  p.fillStyle = ink;
  p.fillRect(-65, -80, 130, 160);
  p.strokeStyle = paper;
  p.lineWidth = 1.6;
  p.strokeRect(-55, -70, 110, 140);
  for (const side of [-1, 1]) {
    for (let k = -7; k <= 7; k++) disc(p, side * 65, k * 10, 3.34, paper);
    for (let k = -6; k <= 6; k++) disc(p, k * 10, side * 80, 3.34, paper);
  }
  p.save();
  p.beginPath();
  p.rect(-51, -48, 102, 93);
  p.clip();
  disc(p, 0, 5, 47, flax);
  head(p, s, 0, 1, 106);
  p.restore();
  type(p, s.stamp===6?'RAIL POST':'BOAT POST', 0, -52, '700 18px ' + condensed, paper, 94);
  type(p, portraits[s.stamp].toUpperCase(), -46, 64, '700 17px ' + condensed, paper, 54, 'left');
  type(p, '13', 47, 64, '800 22px ' + condensed, paper, 31, 'right');
  p.restore();
  p.save();
  p.translate(663, 142);
  p.rotate(-0.19);
  p.globalAlpha = 0.77;
  for (const r of [59, 54, 34]) ring(p, 0, 0, r, navy, r === 59 ? 2.37 : 1.42);
  for (const a of [-1, 1]) {
    const chars = a === 1 ? 'ALDERWICK' : 'NIGHT MAIL';
    for (let i = 0; i < chars.length; i++) {
      p.save();
      p.rotate((i - (chars.length - 1) * 0.5) * 0.249 * a);
      type(p, chars[i], 0, -a * 42 + 4.7, 'bold 14px ' + mono, navy);
      p.restore();
    }
  }
  type(p, '00.13', 0, 6, 'bold 20px ' + condensed, navy);
  for (let k = -2; k <= 2; k++) {
    p.beginPath();
    p.moveTo(58, k * 9);
    p.bezierCurveTo(88, k * 9 - 18, 117, k * 9 + 16, 162, k * 9 - 2);
    p.strokeStyle = navy;
    p.lineWidth = 2;
    p.stroke();
  }
  p.restore();
}
function reverse(p: Pen, s: Postcard) {
  stock(p);
  trim(p, '#b7905e', 15, 1.3);
  type(p, 'POST CARD', 56, 92, '800 53px ' + serif, navy, 338, 'left');
  type(p, 'ALDERWICK    /    LINE 13', 59, 125, '600 14px ' + mono, vermilion, 339, 'left');
  p.fillStyle = '#8e6c46';
  p.fillRect(463, 52, 1.6, 481);
  p.fillStyle = '#74533167';
  for (let i = 0; i < 4; i++) p.fillRect(507, 286 + i * 76, 337, 1.3);
  type(p, 'TO', 507, 256, 'bold 18px ' + mono, vermilion, 50, 'left');
  stamp(p, s);
  const text = designs[s.note][1];
  if (s.draft) {
    const ink = writing(p, s.draft);
    if (!ink) throw Error('Message too long');
    p.font = ink.font;
    p.textAlign = 'left';
    p.fillStyle = navy;
    ink.lines.forEach((line, i) => p.fillText(line, 58, 202 + i * ink.gap, 372));
  } else if (text) {
    const face = 'italic 28px Georgia, serif';
    const words = text.split(' ');
    const lines = [''];
    p.font = face;
    for (const word of words) {
      const k = lines.length - 1;
      if (p.measureText(lines[k] + word).width > 364) lines.push(word + ' ');
      else lines[k] += word + ' ';
    }
    type(p, 'Dear friend,', 58, 201, face, navy, 380, 'left');
    for (const [i, line] of lines.entries()) type(p, line.trimEnd(), 58, 251 + i * 42, face, navy, 374, 'left');
    type(p, 'Pip', 374, Math.min(514, 269 + lines.length * 42), 'italic bold 38px Georgia, serif', pine, 166, 'right');
  }
  type(p, 'Printed at the quay    ·    Carried by ' + portraits[s.stamp], 450, 566, '600 15px ' + mono, navy, 650);
  stipple(p);
}
// Fit the note to the ruled half. Keep hard breaks and shrink only if we have
// to. Never crop a message or turn user text into markup.
function writing(p: Pen, text: string) {
  for (const size of [30, 28, 26, 24, 22, 20]) {
    const font = 'italic ' + size + 'px Georgia, serif';
    p.font = font;
    const lines: string[] = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (let token of para.trim().split(/\s+/)) {
        if (line && p.measureText(line + ' ' + token).width > 371) {
          lines.push(line);
          line = '';
        }
        if (p.measureText(token).width > 371) {
          // Keep whole graphemes, even when there are no spaces.
          const chars =
            typeof Intl.Segmenter === 'function'
              ? [...new Intl.Segmenter().segment(token)].map((g) => g.segment)
              : Array.from(token);
          token = '';
          for (const ch of chars) {
            if (token && p.measureText(token + ch).width > 371) {
              lines.push(token);
              token = '';
            }
            token += ch;
          }
        }
        line += (line ? ' ' : '') + token;
      }
      lines.push(line);
    }
    const gap = Math.round(size * 1.4);
    if ((lines.length - 1) * gap <= 302) return { font, lines, gap };
  }
}
export function fits(text: string) {
  return text.length <= 140 && !!writing(document.createElement('canvas').getContext('2d')!, text);
}
export function pull(s: Postcard, back: boolean) {
  const p = canvas();
  if (back) reverse(p, s);
  else front(p, s);
  return p.canvas;
}

export function fold(front: HTMLCanvasElement, back: HTMLCanvasElement) {
  const p = canvas(2400);
  p.translate(900, 600);
  p.rotate(Math.PI);
  p.drawImage(back, 0, 0, 900, 600);
  p.setTransform(2, 0, 0, 2, 0, 0);
  p.drawImage(front, 0, 600, 900, 600);
  p.fillStyle = navy;
  for (const x of [0, 884]) p.fillRect(x, 599.5, 16, 1);
  return p.canvas;
}
