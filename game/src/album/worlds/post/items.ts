import * as T from 'three';
import { remember } from '../../../borough/rest';
import { approach, clamp, damp } from '../../../core/math';
import type { Box } from '../../../world/colliders';
import type { Keepsake } from '../platform';
import { desk, entry, front, point, sill, type NightOffice } from './grounds';

export const writing = {
  x: entry - desk,
  z: -5.41,
  width: 2.923,
  length: 1.337,
};
export const stove = { x: -4.15, z: -4.9, width: 1.29, length: 1.29 };
export const pigeon = { x: -1.65, z: -5.89, width: 3.19, length: 0.619 };
export const cart = { x: -4.111, z: -1.141, width: 1.239, length: 1.94 };
export const seats = [
  { x: -2.66, z: 0.694, width: 2.67, length: 0.757, angle: 0, inside: false },
  {
    x: 4.417,
    z: -2.36,
    width: 2.67,
    length: 0.757,
    angle: -Math.PI * 0.5,
    inside: true,
  },
];
const origin = point(desk, front);
function furniture(x: number, z: number, w: number, h: number): Box {
  return {
    ...point(desk + x, front - z),
    hx: h / 2,
    hz: w / 2,
    yaw: 0,
    surface: 'timber',
  };
}
function region(
  x: number,
  z: number,
  w: number,
  length: number,
  lo: number,
  hi: number,
) {
  const p = point(desk + x, front - z);
  return new T.Box3(
    new T.Vector3(p.x - length / 2, sill + lo, p.z - w / 2),
    new T.Vector3(p.x + length / 2, sill + hi, p.z + w / 2),
  );
}
interface Cradle extends Keepsake {
  region: T.Box3;
  inside: boolean;
  range: number;
}
export class Fixtures {
  private readonly pieces: Cradle[] = [];
  private readonly intersection = new T.Vector3();
  day = 24;
  flip = 0;
  private linked = false;
  relay = 0;
  drawer = 0;
  ember = 0.37;
  private open = false;
  constructor(office: NightOffice) {
    const { walls } = office;
    for (const { x, z, width, length } of [writing, stove, pigeon, cart]) {
      walls.push(furniture(x, z, width, length));
    }
    for (const { x, z, width, length, angle, inside } of seats) {
      const [w, d] = angle ? [length, width] : [width, length];
      const seat = furniture(x, z, w, d);
      walls.push(seat);
      remember(seat, Math.PI * 0.5 + angle, 0.453, width / 2, length / 2);
      this.pieces.push({
        visit: inside ? 'window seat' : 'bench',
        inside,
        seat,
        region: region(x, z, w, d, 0.164, 1.225),
        range: 1.94,
      });
    }
    this.pieces.push(
      {
        visit: 'daybook',
        inside: true,
        range: 2.25,
        region: region(writing.x, writing.z - 0.135, 1.31, 0.49, 0.94, 1.817),
        use: () => {
          if (this.flip > 0) return;
          this.flip = 0.001;
          if (!this.linked) this.relay = this.flip;
          this.linked = true;
          return 'use';
        },
      },
      {
        visit: 'hearth',
        inside: true,
        range: 2.45,
        region: region(stove.x, stove.z, 1.07, 1.07, 0.065, 1.454),
        use: () => {
          this.open = !this.open;
          return 'relay';
        },
      },
    );
  }
  pick(ray: T.Ray): Keepsake | undefined {
    if (
      Math.abs(ray.origin.z - origin.z) > 6.27 ||
      Math.abs(ray.origin.x - origin.x) > 6.46
    )
      return;
    const indoors = ray.origin.x < origin.x;
    if (
      indoors &&
      (Math.abs(ray.origin.z - origin.z) >= 4.92 ||
        origin.x - ray.origin.x > 6.27)
    )
      return;
    if (
      !indoors &&
      (ray.origin.x - origin.x > 3.4 || Math.abs(ray.origin.z - origin.z) > 5.88)
    )
      return;
    let best: Cradle | undefined,
      near = Infinity;
    for (const a of this.pieces) {
      if (indoors !== a.inside || !ray.intersectBox(a.region, this.intersection))
        continue;
      const distance = ray.origin.distanceTo(this.intersection);
      if (distance < a.range && distance < near) {
        near = distance;
        best = a;
      }
    }
    return best;
  }
  step(dt: number, depth: number) {
    // Release the desk's relay as the reader comes down the path.
    // An unvisited desk never takes over from the recorded cue sheet.
    if (depth < 9.8) this.linked = false;
    this.relay = approach(this.relay, Number(this.linked), dt / 0.572);
    if (this.flip > 0) {
      this.flip = clamp(this.flip + dt / 0.572, 0, 1);
      if (this.flip === 1) {
        this.day = this.day === 31 ? 24 : this.day + 1;
        this.flip = 0;
      }
    }
    this.drawer = approach(this.drawer, this.open ? 1 : 0, dt * 2.84);
    this.ember = damp(this.ember, 0.37 + 0.63 * this.drawer, 1.84, dt);
  }
}
