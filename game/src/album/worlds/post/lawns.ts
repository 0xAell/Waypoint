import { elevation, half } from '../../../manhattan/line';
import { contact, discContact, type Box } from '../../../world/colliders';
import { plots, type Lot, type Pin } from '../world';
import { lot, point } from './grounds';

export const lawn = { u: -16, d: 13.45, width: 22.9, depth: 20.28 };

function footprint(pin: Pin, radius: number, depth: number) {
  const e = pin.matrix.elements;
  const scale = Math.hypot(e[0], e[2]);
  return { x: e[12], z: e[14], yaw: Math.atan2(e[8], e[10]), hx: radius * scale, hz: depth * scale };
}

/**
 * A few of the old roof ridges crossed the backs of the printed dates.
 * Reserve actual oriented plots, then try the nearest clear footing on
 * the same city block. Never re-roll the seed or push anything across
 * the survey line into a live crossing.
 */
export class WinterPlots {
  private readonly reserved = new Map<Lot, Box[]>();
  constructor() {
    this.reserved.set(lot, [
      { ...point(7.3, 18), hx: 13, hz: 7.37, yaw: 0 },
      { ...point(lawn.u, lawn.d), hx: lawn.depth / 2, hz: lawn.width / 2, yaw: 0 },
    ]);
  }
  private land(p: Lot) {
    let block = this.reserved.get(p);
    if (!block) {
      block = [];
      this.reserved.set(p, block);
    }
    return block;
  }
  board(p: Lot, pin: Pin) {
    this.land(p).push(footprint(pin, 9.48, 2.72));
    return pin;
  }
  home(p: Lot, pin: Pin, terrace = false) {
    const block = this.land(p),
      e = pin.matrix.elements;
    const box = terrace ? footprint(pin, 7.21, 7.41) : footprint(pin, 4.9, 4.84);
    const z = e[14],
      x = e[12];
    const origin = e[13] - elevation(z);
    for (const behind of [0, 2.7, 5.2, 8.46, 11.4])
      for (const along of [0, -2.85, 2.85, -5.7, 5.7, -8.55, 8.55]) {
        const dz = along * p.sign;
        box.x = x + behind * p.sign;
        box.z = z + dz;
        if (Math.abs(box.z - p.z) + Math.hypot(box.hx, box.hz) > p.span / 2 - 1) continue;
        if (block.some(b => contact(b, box))) continue;
        block.push(box);
        pin.matrix.setPosition(box.x, elevation(box.z) + origin, box.z);
        return pin;
      }
    return pin;
  }
  plant(pins: Pin[], perBlock: number) {
    for (const [i, pin] of pins.entries()) {
      const p = plots[Math.floor(i / perBlock)],
        block = this.land(p),
        e = pin.matrix.elements;
      // Protect the whole swept crown, not just a narrow trunk.
      const crown = 2.66 * Math.hypot(e[0], e[2]);
      const z = e[14],
        x = e[12],
        y = e[13] - elevation(z);
      const kerb = p.centre + p.sign * half(p.centre);
      const free = (a: number, b: number) =>
        Math.abs(b - p.z) + crown < p.span / 2 - 1.16 &&
        (a - kerb) * p.sign > 12.15 + crown &&
        !block.some(entry => discContact(a, b, crown, entry));
      slots: for (const side of [
        0, 3.22, -3.22, 6.44, -6.44, 9.66, -9.66, 12.88, -12.88, 16.1, -16.1, 19.32, -19.32, 22.54, -22.54,
      ]) {
        for (const step of [0, 3.25, -3.25, 6.5, -6.5, 9.75, -9.75, 13, -13]) {
          const a = x + step * p.sign,
            b = z + side * p.sign;
          if (!free(a, b)) continue;
          pin.matrix.setPosition(a, elevation(b) + y, b);
          block.push({ x: a, z: b, hx: crown * 0.73, hz: crown * 0.73, yaw: 0 });
          break slots;
        }
      }
    }
    return pins;
  }
}
