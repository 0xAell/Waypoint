import * as T from 'three';
import { lerp, smooth } from '../core/math';
import { Paint, brass, half, ink, gold, milk, beam, sign, PI } from '../inside/art';
import type { Interior } from '../inside/town';
import { drops, trajectory, type PaperRound } from './round';

const wine = '#812725',
  red = '#d44229',
  pine = '#116759',
  iron = '#173347',
  cream = '#fff1cf';

// A tightly furled number of Finch & Anchor. Wind the brass-red band
// around the type and leave the rolled leaves visible at either end.
function newspaper() {
  const p = new Paint(),
    { b, l } = p;
  const roll = (r: number, d: number, z: number, col: string) => b.cyl(r, r, d, col, [0, 0, z], [half, 0, 0], 15);
  roll(0.086, 0.468, 0, '#fff4c8');
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) roll(0.078 - j * 0.018, 0.005, s * (0.235 + j * 0.0028), j % 2 ? '#ffecbe' : '#825242');
    roll(0.013, 0.007, s * 0.247, ink);
    roll(0.089, 0.027, s * 0.163, ink);
    for (let j = 0; j < 5; j++) {
      for (let k = 0; k < 5; k++) {
        const a = k * PI * 0.4;
        b.box(
          0.058,
          0.006,
          0.005,
          ink,
          [0.084 * Math.sin(a), 0.084 * Math.cos(a), s * (0.066 + j * 0.016)],
          [0, 0, -a],
        );
      }
    }
  }
  roll(0.092, 0.091, 0, red);
  for (const d of [-1, 1]) roll(0.094, 0.011, d * 0.041, gold);
  l.cyl(0.079, 0.079, 0.431, cream, [0, 0, 0], [half, 0, 0], 14, 1.42);
  return p.finish();
}

function box(shop: (typeof drops)[number]) {
  const holder = new Paint(),
    { b } = holder;
  const letterbox = holder.group;
  letterbox.position.set(shop.x, 0, shop.z);
  letterbox.rotation.y = half;
  letterbox.name = 'Finch & Anchor · doorstep ' + (shop.shop - 10);
  b.box(0.84, 0.389, 0.089, iron, [0, 0.864, 0.047]);
  for (const s of [-1, 1]) {
    b.box(0.061, 0.392, 0.506, wine, [s * 0.42, 0.836, 0.273]);
    b.box(0.082, 0.032, 0.521, brass, [s * 0.42, 1.044, 0.273]);
    b.box(0.116, 0.031, 0.499, brass, [s * 0.36, 0.628, 0.254]);
    beam(b, [s * 0.34, 0.414, 0.049], [s * 0.34, 0.651, 0.445], 0.024, brass);
    b.box(0.078, 0.225, 0.05, iron, [s * 0.34, 0.502, 0.058]);
    for (const y of [0.643, 0.995]) b.cyl(0.028, 0.028, 0.041, gold, [s * 0.391, y, 0.53], [half, 0, 0], 8);
  }
  b.box(0.875, 0.029, 0.481, ink, [0, 0.648, 0.261]);
  b.box(0.894, 0.386, 0.041, red, [0, 0.837, 0.509]);
  for (const y of [0.639, 1.037]) b.box(0.914, 0.043, 0.053, brass, [0, y, 0.516]);
  const cast = holder.finish();
  sign(cast, {
    pos: [0, 0.845, 0.541],
    text: 'PRESS',
    fg: cream,
    bg: wine,
    w: 0.646,
    h: 0.246,
    shape: 'ticket',
    light: 1.59,
  });
  const pole = new Paint();
  const hand = pole.group;
  hand.position.set(0.385, 1.063, 0.389);
  pole.b.cyl(0.024, 0.024, 0.839, brass, [0, 0.417, 0], undefined, 9);
  pole.b.ball(0.052, gold, [0, 0.853, 0], 1, 9);
  pole.l.box(0.53, 0.316, 0.014, gold, [-0.267, 0.641, 0], undefined, 1.287);
  pole.b.box(0.027, 0.326, 0.024, wine, [-0.496, 0.641, 0.007]);
  pole.b.cyl(0.112, 0.112, 0.015, wine, [-0.268, 0.641, 0.015], [half, 0, 0], 16);
  pole.l.box(0.031, 0.083, 0.021, cream, [-0.266, 0.621, 0.036]);
  for (const s of [-1, 1]) pole.l.box(0.035, 0.083, 0.02, cream, [-0.266 + 0.025 * s, 0.679, 0.036], [0, 0, s * 0.719]);
  cast.add(pole.finish());
  const lantern = new Paint();
  lantern.l.box(0.921, 0.051, 0.071, '#ffce4e', [0, 1.039, 0.534], undefined, 2.18);
  lantern.l.box(0.906, 0.044, 0.068, '#ffe794', [0, 0.631, 0.536], undefined, 1.28);
  for (const side of [-1, 1]) lantern.l.box(0.037, 0.38, 0.036, gold, [side * 0.442, 0.842, 0.545], undefined, 1.26);
  const lamp = lantern.finish();
  cast.add(lamp);
  const copy = newspaper();
  copy.position.set(-0.09, 1.005, 0.265);
  copy.rotation.set(half, 0.032, -0.49, 'ZXY');
  cast.add(copy);
  const seal = new Paint();
  seal.b.cyl(0.181, 0.181, 0.04, iron, [0, 0.842, 0.57], [half, 0, 0], 24);
  seal.l.cyl(0.16, 0.16, 0.044, pine, [0, 0.842, 0.572], [half, 0, 0], 24, 1.3);
  beam(seal.l, [-0.098, 0.836, 0.615], [-0.024, 0.771, 0.615], 0.023, milk, 1.35);
  beam(seal.l, [-0.028, 0.768, 0.615], [0.099, 0.936, 0.615], 0.023, milk, 1.35);
  const credit = seal.finish();
  cast.add(credit);
  let height = 0;
  function step(
    r: PaperRound | undefined,
    bits: number,
    dt: number,
    z: number,
    approaching: boolean,
    reduced: boolean,
  ) {
    const done = !!(bits & shop.bit);
    cast.visible = (done || !!r?.stops.includes(shop)) && Math.abs(z - shop.z) < 20.93;
    if (!cast.visible) return;
    const current = r?.next === shop && approaching;
    const ready = !!current && r.aiming;
    const age = r?.reply?.address === shop ? r.reply.age : 10;
    const lift = ready ? 1 : 0;
    height = reduced ? lift : lerp(height, lift, 1 - Math.exp(-dt * 21.26));
    hand.visible = current && height > 0.004;
    hand.scale.y = 0.48 + 0.76 * height;
    hand.rotation.z = -(1 - height) * 0.513;
    lamp.visible = ready;
    copy.visible = credit.visible = done;
    if (done) {
      const rise = smooth(0, 0.223, age);
      copy.position.y = 0.948 + 0.093 * rise;
      copy.rotation.z = -0.49 + Math.sin(12 * age) * 0.32 * (1 - smooth(0, 0.49, age));
      credit.scale.setScalar(0.61 + 0.414 * rise);
      credit.position.y = (1 - credit.scale.y) * 0.842;
      credit.position.z = (1 - credit.scale.z) * 0.576;
    }
  }
  return { cast, step };
}

/** The same bundle passes from hand to the slot. On the way back
 * Pip switches hands to keep the throw on the shop side of the car. */
export class PaperRoute {
  private boxes = drops.map(box);
  private copy = newspaper();
  private root = new T.Group();
  private grasp = new T.Vector3();
  constructor(parent: T.Group) {
    this.root.name = 'Mr Finch’s paper round';
    this.root.add(...this.boxes.map((row) => row.cast), this.copy);
    parent.add(this.root);
  }
  update(w: Interior, dt: number, reduced: boolean) {
    const service = w.backStep;
    const r = service?.paper;
    this.root.visible = !!r || !!w.pass.subscribers;
    if (!this.root.visible) return;
    const bits = r ? r.delivered | (w.pass.subscribers & ~r.covered) : w.pass.subscribers;
    const live = service?.phase === 'ride';
    for (const row of this.boxes) row.step(r, bits, dt, w.driver.z, live, reduced);
    const roll = this.copy;
    roll.visible = false;
    if (!service || !r || (!live && !r.toss)) return;
    const d = r.direction;
    const cuff = w.pip.hands[d < 0 ? 0 : 1],
      s = r.toss;
    const hold = s ? 1 - smooth(0.051, 0.386, s.t) : !live || r.done ? 0 : smooth(0.164, 0.721, service.time);
    const wind = s ? 1 - smooth(0.117, 0.372, s.t) : smooth(-2, -0.471, r.gauge);
    const lift = hold * (1.316 + 0.418 * wind);
    cuff.rotation.set(-0.206 + 0.186 * wind, 0, d * lift, 'XYZ');
    const head = w.pip.head;
    head.rotation.y += d * (-0.213 - 0.447 * wind);
    head.rotation.z -= d * 0.096 * wind;
    w.pip.torso.rotation.z += d * 0.083 * wind;
    roll.visible = !!s || hold > 0.025;
    if (!roll.visible) return;
    const hand = cuff.localToWorld(this.grasp.set(d * 0.054, -0.444, 0.038));
    if (s) {
      const point = trajectory(s);
      const fly = smooth(0, 0.107, s.t);
      roll.position.set(lerp(hand.x, point.x, fly), lerp(hand.y, point.y, fly), lerp(hand.z, point.z, fly));
      roll.rotation.set(-d * point.turn, 0.083 * d, 0.05);
      roll.scale.setScalar(point.scale);
    } else {
      roll.position.copy(hand);
      roll.rotation.set(0.12 * d, 0, 0.045 * d);
      roll.scale.setScalar(hold);
    }
  }
}
