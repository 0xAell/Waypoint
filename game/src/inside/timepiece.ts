import * as T from 'three';
import {
  arch,
  Bench,
  biscuit,
  burgundy,
  edge,
  gilt,
  oval,
  patina,
  petrol,
  river,
  soot,
  tau,
  type,
  vermilion,
  type Pen,
} from './goldsmith';
import { paintWaypoint } from '../bus/waypoint';
import { PI } from './art';

const midnight = '#132d3f';
const { sin, cos } = Math;
export const nellId = 10;

function enamel(c: Pen) {
  oval(c, 500, 500, 496, 496, biscuit);
  for (let i = 0; i < 60; i++) {
    const angle = (i * tau) / 60;
    c.save();
    c.translate(500, 500);
    c.rotate(angle);
    c.fillStyle = i % 5 ? petrol : burgundy;
    c.fillRect(i % 5 ? -2 : -5, -483, i % 5 ? 4 : 10, i % 5 ? 19 : 36);
    if (i % 5 === 0) oval(c, 0, -433, 5, 5, gilt);
    c.restore();
  }
  for (let i = 1; i <= 12; i++) {
    const a = (i * tau) / 12;
    type(c, String(i), 500 + 359 * sin(a), 504 - 359 * cos(a), 95, 128, i % 3 ? midnight : burgundy);
  }
  type(c, 'ALDERWICK', 500, 329, 42, 293, midnight);
  type(c, 'Nº  13', 500, 379, 32, 148, patina);
  // Keep the twelve legible above the signwriter's enamel roundel.
  oval(c, 500, 239, 82, 45, gilt);
  oval(c, 500, 239, 77, 41, petrol);
  paintWaypoint(c, 439, 200, 122);
  for (const d of [-1, 1]) {
    oval(c, 500 + d * 72, 612, 85, 13, gilt, d * -0.38);
    oval(c, 500 + d * 67, 645, 54, 8, petrol, d * -0.4);
  }
  oval(c, 500, 644, 38, 38, petrol);
  type(c, '13', 500, 648, 43, 53, biscuit);
  type(c, 'NIGHT SERVICE', 500, 748, 30, 263, patina);
}

function engraving(c: Pen) {
  oval(c, 500, 500, 498, 498, gilt);
  oval(c, 500, 500, 489, 489, midnight);
  for (let i = 0; i < 112; i++) {
    const a = (i * tau) / 112;
    oval(c, 500 + 470 * sin(a), 500 - 470 * cos(a), i % 4 === 0 ? 6 : 2.8, i % 4 === 0 ? 6 : 2.8, edge);
  }
  arch(c, 'FOR  PIP', 406, 69, 1.49, false, biscuit);
  arch(c, 'I SAW YOU RUNNING', 407, 49, 2.446, true, biscuit);
  oval(c, 500, 500, 355, 355, edge);
  c.save();
  c.beginPath();
  c.arc(500, 500, 345, 0, tau);
  c.clip();
  const night = c.createLinearGradient(0, 164, 0, 825);
  night.addColorStop(0, midnight);
  night.addColorStop(0.6, river);
  night.addColorStop(1, '#ffb35f');
  c.fillStyle = night;
  c.fillRect(0, 0, 1000, 1000);
  oval(c, 605, 331, 109, 109, biscuit);
  for (let j = 0; j < 17; j++) {
    const x = 168 + j * 44,
      y = 189 + ((j * 141) % 229),
      s = j % 3 === 0 ? 3 : 1.7;
    if (Math.hypot(x - 605, y - 331) < 119) continue;
    oval(c, x, y, s, s * 3.3, edge);
    oval(c, x, y, s * 2.9, s, edge);
  }
  // The works, the water tower, and the houses along the first street.
  for (let i = 0; i < 15; i++) {
    const x = 110 + i * 54,
      y = 336 + ((i * 53) % 171);
    c.fillStyle = petrol;
    c.fillRect(x, y, 59, 302);
    c.fillStyle = midnight;
    c.fillRect(x + 4, y - 22, 7, 62);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = k === i % 3 ? edge : midnight;
      c.fillRect(x + 6 + k * 15, y + 14, 8, 13);
    }
  }
  c.fillStyle = midnight;
  c.fillRect(110, 563, 780, 323);
  // A little bus climbing the bridge at the end of its shift.
  c.save();
  c.translate(511, 566);
  c.rotate(-0.093);
  const body = (x: number, y: number, w: number, h: number, r: number, tone: string) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = tone;
    c.fill();
  };
  body(-176, -167, 352, 155, 35, edge);
  body(-172, -160, 344, 144, 31, burgundy);
  body(-161, -147, 320, 91, 16, biscuit);
  body(-173, -63, 339, 11, 3, vermilion);
  for (let i = 0; i < 5; i++) {
    body(-151 + i * 51, -134, 42, 63, 6, midnight);
    oval(c, -128 + i * 51, -94, 13, 20, river);
    oval(c, -128 + i * 51, -97, 11, 11, edge);
  }
  body(105, -134, 45, 61, 7, petrol);
  body(107, -43, 57, 11, 3, biscuit);
  type(c, '13', 127, -101, 31, 38, edge);
  for (const x of [-112, 112]) {
    oval(c, x, -19, 24, 24, soot);
    oval(c, x, -19, 15, 15, gilt);
    oval(c, x, -19, 8, 8, midnight);
  }
  c.fillStyle = edge;
  c.fillRect(-399, 2, 798, 13);
  c.restore();
  for (let k = -2; k <= 2; k++) {
    const x = 508 + k * 164;
    oval(c, x, 697, 75, 97, gilt);
    oval(c, x, 701, 69, 88, river);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? midnight : edge;
      c.fillRect(x - 51 + 17 * (i % 3), 664 + i * 15, 81 - ((i * 11) % 52), 4);
    }
  }
  c.fillStyle = midnight;
  c.fillRect(0, 790, 1000, 36);
  c.restore();
  for (const d of [-1, 1]) {
    oval(c, 500 + d * 407, 488, 12, 31, gilt);
    oval(c, 500 + d * 407, 488, 28, 7, gilt);
  }
}

export function nellWatch(p: Bench) {
  const b = p.brass;
  p.circle(0, 0, 0, 4.04, 1.06, patina, 92);
  p.circle(0, 0, 0, 4.16, 0.71, gilt, 92);
  p.roll(0, 5.56, 0, 0.796, 0.123, edge);
  b.cyl(0.2, 0.184, 0.88, patina, [0, 4.34, 0], undefined, 21);
  b.cyl(0.34, 0.34, 0.28, gilt, [0, 4.72, 0], undefined, 21);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    b.cyl(0.038, 0.038, 0.286, edge, [0.349 * sin(a), 4.72, 0.349 * cos(a)], undefined, 6);
  }
  for (const d of [-1, 1]) {
    p.rim(0.44 * d, 3.963, 0.185, gilt);
    p.rim(0.53 * d, 3.863, 0.071, edge);
    p.rim(0.526 * d, 3.539, 0.14, patina);
    p.rim(0.59 * d, 3.516, 0.079, edge);
    p.rim(0.217 * d, 4.147, 0.051, edge);
    for (let j = 0; j < 60; j++) {
      const a = (j * tau) / 60;
      b.ball(j % 5 ? 0.049 : 0.091, j % 5 ? edge : river, [3.719 * sin(a), 3.719 * cos(a), d * 0.56], 1, 7);
    }
  }
  p.ink(7.052, 7.052, [0, 0, 0.556], enamel, undefined, 768, 0.07);
  p.ink(7.052, 7.052, [0, 0, -0.556], engraving, [0, PI, 0], 896, 0.07);
  const pivot = (name: string, z: number, length: number, width: number, color: string) => {
    const part = new Bench();
    const tip = new T.Shape();
    tip.moveTo(0, length);
    tip.lineTo(width, length * 0.68);
    tip.lineTo(width * 0.43, length * 0.21);
    tip.lineTo(width * 0.47, -0.43);
    tip.lineTo(-width * 0.47, -0.43);
    tip.lineTo(-width * 0.43, length * 0.21);
    tip.lineTo(-width, length * 0.68);
    tip.closePath();
    part.brass.extrude(tip, 0.021, color, [0, 0, 0], undefined, 0.008, 3);
    part.circle(0, length * 0.68, 0.025, width * 0.49, 0.019, edge, 16);
    const obj = part.finish();
    obj.position.z = z;
    obj.name = name;
    p.group.add(obj);
  };
  pivot('hour', 0.616, 1.93, 0.174, petrol);
  pivot('minute', 0.694, 2.966, 0.127, midnight);
  pivot('second', 0.769, 3.133, 0.046, vermilion);
  p.circle(0, 0, 0.755, 0.174, 0.293, gilt, 32);
  b.ball(0.122, burgundy, [0, 0, 0.922], 1, 12);
}

// Bind the new clone only. The next visit must never inherit its pose.
export function setHands(pivot: T.Object3D) {
  const hour = pivot.getObjectByName('hour')!;
  const minute = pivot.getObjectByName('minute')!;
  const second = pivot.getObjectByName('second')!;
  return (elapsed: number) => {
    hour.rotation.z = (-PI * (11 + 13 / 60 + elapsed / 3600)) / 6;
    minute.rotation.z = (-PI * (13 + elapsed / 60)) / 30;
    second.rotation.z = (-PI * (Math.floor(elapsed) + 36)) / 30;
  };
}
