import { Rng } from '../core/math';
import { printJpeg } from '../core/print';
import type { Profile } from '../core/profile';
import { cash } from '../core/service';
import type { Booking } from '../passengers/roster';
import { SPECIALS } from '../passengers/rules';
import { STOPS } from '../world/route';
import { printBlock } from './printBlocks';

const blue = '#123a43',
  green = '#156c60',
  cream = '#fff0ce',
  copper = '#973b21',
  rule = '#b39464';
const sans = '"Atkinson Next", sans-serif',
  serif = 'Fraunces, Georgia, serif',
  mono = '"Overpass Mono",monospace';
const number = (i: number) => String(i).padStart(2, '0');

/** Eight by six inch dispatch slip. Chords use stop boundaries, including
 * the return to Central. It is possible to change riders at the same stop. */
export function runningCard(night: number, list: Booking[], p: Profile) {
  const sheet = document.createElement('canvas');
  sheet.width = 2400;
  sheet.height = 1800;
  const c = sheet.getContext('2d')!;
  c.scale(2, 2);
  const box = (x: number, y: number, w: number, h: number, ink: string) => {
    c.fillStyle = ink;
    c.fillRect(x, y, w, h);
  };
  const pen = (x: number, y: number, w: number, h: number, ink: string, r = 0) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.strokeStyle = ink;
    c.lineWidth = 0.92;
    c.stroke();
  };
  const type = (
    x: number,
    y: number,
    message: string,
    size: number,
    face = sans,
    ink = blue,
    weight = 640,
    center = false,
    width = 1180,
  ) => {
    c.font = weight + ' ' + size + 'px ' + face;
    c.textAlign = center ? 'center' : 'left';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    c.fillText(message, x, y, width);
  };
  const spot = (x: number, y: number, r: number, ink: string) => {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = ink;
    c.fill();
  };
  box(0, 0, 1200, 900, cream);
  const grain = new Rng(1913);
  for (let i = 0; i < 43000; i++) box(grain.range(0, 1200), grain.range(0, 900), 0.7, 1.2, '#86432412');
  pen(15, 15, 1170, 870, blue, 11);
  pen(19, 19, 1162, 862, blue, 8);
  box(33, 32, 1134, 71, blue);
  box(34, 33, 72, 69, copper);
  pen(39, 37, 62, 60, '#f6cb87', 6);
  type(70, 69, '13', 37, serif, cream, 760, true);
  type(122, 51, 'ALDERWICK   •   CENTRAL STATION', 12, mono, '#ffe2a0', 560);
  type(122, 78, 'Night service', 32, serif, cream, 695);
  const best = p.records.find((r) => r.night === night);
  type(414, 54, 'DRIVER’S COPY     /     ' + p.stamps.size + ' OF 10 STAMPED', 13, mono, '#ffdc95');
  type(
    414,
    80,
    best
      ? cash(best.money) + ' best   ·   ' + best.stars + ' / 5 stars   ·   ' + best.streak + ' perfect in a row'
      : 'Drop off at 80% mood or higher to earn a stamp.',
    16,
    sans,
    cream,
  );
  type(1037, 68, 'Night ' + night, 34, serif, cream, 680, true, 220);
  const origin = 574,
    step = 51.2;
  const column = (leg: number) => origin + (leg - 1) * step;
  type(50, 129, 'REGULAR', 13, mono);
  type(279, 129, 'REQUEST', 13, mono);
  type(1133, 129, 'FARE', 13, mono, blue, 620, true);
  box(33, 147, 1134, 1.4, blue);
  box(33, 689, 1134, 1.5, blue);
  for (let i = 1; i <= 11; i++) {
    const x = column(i);
    type(x, 129, number(i), 14, mono, blue, 690, true);
    box(x - 0.45, 149, 0.9, 539, '#6d583355');
  }
  const sitter = document.querySelector<HTMLImageElement>('img[data-riders]');
  const w = (sitter?.complete ? sitter.naturalWidth : 0) / 5;
  list.forEach(({ def, leg, to }, i) => {
    const y = 176 + i * 54;
    const ink = i % 2 ? green : copper;
    if (i % 2 === 0) box(33, y - 27, 1134, 54, '#a2854b15');
    if (i !== 9) box(33, y + 26.5, 1134, 0.6, rule);
    const index = SPECIALS.findIndex((t) => t.id === def.id);
    c.save();
    spot(66, y, 21, def.color);
    c.clip();
    if (sitter && w) c.drawImage(sitter, (index % 5) * w, Math.floor(index / 5) * w, w, w, 45, y - 21, 42, 42);
    else type(66, y, def.name[0], 23, serif, blue, 670, true);
    c.restore();
    type(98, y - 8, def.name, 17.5, serif, blue, 635, false, 168);
    type(
      98,
      y + 12,
      p.stamps.has(def.id) ? '✓ STAMPED' : 'TO COLLECT',
      10.6,
      sans,
      p.stamps.has(def.id) ? green : '#73503d',
      680,
    );
    type(279, y - 8, def.ruleTitle, 17, sans, blue, 675, false, 264);
    type(
      279,
      y + 12,
      STOPS[leg].short + '  →  ' + STOPS[to % STOPS.length].short,
      13.8,
      sans,
      '#704127',
      600,
      false,
      246,
    );
    const from = column(leg),
      end = column(to);
    box(from, y - 3.5, end - from, 7, ink);
    spot(from, y, 9, ink);
    spot(end, y, 9, ink);
    spot(end, y, 5.5, cream);
    type(1133, y, def.fare ? cash(def.fare) : 'Free', 16, sans, blue, 650, true);
  });
  type(51, 709, 'BOARD AT THE SOLID DOT', 12, mono, copper);
  type(310, 709, 'LEAVE AT THE OPEN DOT', 12, mono, copper);
  type(838, 709, 'OVERLAPPING LINES RIDE TOGETHER', 12, mono, blue, 630, true);
  box(33, 726, 1134, 0.95, rule);
  for (let i = 1; i <= 11; i++) {
    const x = 33 + (1134 * (i - 0.5)) / 11;
    printBlock(c, i % STOPS.length, x - 42, 739, 84);
    type(x, 813, number(i), 13, mono, copper, 640, true);
    type(x, 830, STOPS[i % STOPS.length].short, 13, sans, blue, 640, true, 94);
  }
  box(33, 849, 1134, 0.9, blue);
  type(
    600,
    866,
    'LINE 13     /     CLOCKTOWER TO CENTRAL     /     KEEP CLEAR OF THE DOORS',
    12,
    mono,
    blue,
    590,
    true,
  );
  return printJpeg(sheet);
}
