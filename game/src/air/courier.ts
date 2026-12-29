import { clamp, damp, lerp, smooth } from '../core/math';

import { receipt, type Run } from './ratings';
import { Slipstream } from './draught';

export const letters = [
  {
    place: 'Orchard School',
    cargo: 'A letter from Tock',
    postmark: 'The morning before the flood',
    secret: 'Two quick knocks. One long. I’ll be at the kitchen door after school, Dad. Love, Nina.',
    wind: 'Still air',
    time: 'Sunrise',
    track: [
      [0, 0],
      [-5, 1],
      [-10, 3],
      [-6, 7],
      [2, 5],
      [8, 2],
      [11, -3],
      [5, -5],
      [-4, -4],
      [-9, 0],
      [-4, 4],
      [4, 2],
      [0, 0],
    ],
  },
  {
    place: 'Saltwind Point',
    cargo: 'Wick’s lighthouse',
    postmark: 'Tomorrow afternoon',
    secret: 'It’s on the sill, Wick. It shines across my tea. The ships can find their way back to the saucer. Mum.',
    wind: 'Sea breeze',
    time: 'Afternoon',
    track: [
      [0, -2],
      [7, -5],
      [11, 0],
      [4, 6],
      [-6, 7],
      [-13, 0],
      [-10, -7],
      [0, -8],
      [10, -3],
      [14, 4],
      [6, 7],
      [-6, 4],
      [-2, 0],
    ],
  },
  {
    place: 'Moon Sorting Office',
    cargo: 'A very full soup pot',
    postmark: 'Tonight’s night shift',
    secret: 'Thirteen bowls washed and packed. We used the lid to get a parcel down from the moon.',
    wind: 'Gusts',
    time: 'Midnight',
    track: [
      [-3, 2],
      [-11, 6],
      [-14, -2],
      [-2, -7],
      [11, -4],
      [14, 6],
      [4, 9],
      [-10, 5],
      [-14, -5],
      [-1, -9],
      [12, -3],
      [7, 6],
      [0, 0],
    ],
  },
] as const;

export type Steering = { right: number; up: number; boost: boolean; target?: { x: number; y: number } };
export const STEP = 82,
  distance = STEP * 14,
  ceiling = 12.6,
  range = 19;
export function waypoint(course: number, index: number) {
  const [x, y] = letters[course].track[index] ?? [0, 0];
  return { x, y, s: STEP * (index + 1), radius: [6.3, 5.6, 5.16][course] };
}
export type Hit = 'centre' | 'edge' | 'miss' | 'stamp';
// Weather vanes, suspended flags and the pilot feel the same crosswind.
// Use flight time here even when secondary animation is slowed down.
export const crosswind = (course: number, time: number) => course * Math.sin(time * 1.82) * 2.66;

export class Flight {
  readonly wake = new Slipstream();
  course = 0;
  t = 0;
  end = 0;
  s = 0;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  speed = 0;
  bank = 0;
  pitch = 0;
  assist = false;
  chain = 0;
  combo = 0;
  boost = 0;
  marks: Hit[] = [];
  proof?: Run;
  private guided = false;
  get score() {
    return this.marks.filter((s) => s === 'centre' || s === 'stamp').length;
  }
  get next() {
    return waypoint(this.course, this.marks.length);
  }
  get home() {
    return this.s >= distance - 0.03;
  }
  reset(index: number, assist: boolean) {
    this.t = this.end = this.s = this.x = this.y = this.vx = this.vy = this.speed = this.bank = this.pitch = 0;
    this.marks = [];
    this.proof = undefined;
    this.guided = false;
    this.wake.reset();
    this.course = index;
    this.assist = assist;
    this.boost = this.chain = this.combo = 0;
  }
  step(dt: number, input: Steering): Hit | undefined {
    this.t += dt;
    if (this.home) {
      this.end += dt;
      return;
    }
    const gate = this.next,
      last = this.marks.length >= 13;
    const throttle = input.boost ? 1 : 0;
    this.boost = damp(this.boost, throttle, 5, dt);
    // Sway and steering are forces. Near the post office Marigold slows
    // down, folds her fins and takes the final approach by herself.
    const tail = last ? smooth(distance - 70, distance - 4, this.s) : 0;
    const cruise = 20.6 + this.course * 1.32 + this.boost * 9.21;
    // Slip the moorings at walking speed, then build up to cruise.
    const departure = this.s < 10 ? smooth(1.08, 2.304, this.t) : 1;
    const initial = lerp(1.217, cruise, departure);
    this.speed = damp(this.speed, lerp(initial, 5.44, tail), 2.84, dt);
    const float = (p: number, v: number, x: number) => clamp((x - p) * 12 - v * 5.61, -65, 65);
    const auto = last || this.assist;
    // Cross upright before banking for the next leg. A sudden full
    // turn while the flukes are still beside a line swings them out.
    const from = this.marks.length ? waypoint(this.course, this.marks.length - 1) : gate;
    // Spread a turn over the open stretch instead of snapping to the
    // next flag as soon as we clear this one. At high speed the pilot
    // starts levelling out a little earlier to leave room for the tail.
    const pull = smooth(1.3, 48.2 - 4.2 * this.boost, this.s - from.s);
    // Marigold can feel the crosswind and trims into it on glide.
    // A residue of natural drift keeps the ride alive in the breeze.
    const breeze = crosswind(this.course, this.t) * (auto ? 0.253 : 1);
    // A neutral stick lets Marigold spread her fins to arrest the turn.
    // Keep the original drift in light airs, with firmer braking after
    // a sustained input. Small corrections need no opposite key press.
    const trim = (v: number, helm: number) => 3.9 * smooth(0.32, 0.03, Math.abs(helm)) * smooth(1.3, 5, Math.abs(v));
    const ax = auto
      ? float(this.x, this.vx, lerp(from.x, gate.x, pull))
      : input.target
        ? float(this.x, this.vx, input.target.x)
        : input.right * 57.6 - this.vx * (3.81 + trim(this.vx, input.right));
    const ay = auto
      ? float(this.y, this.vy, lerp(from.y, gate.y, pull))
      : input.target
        ? float(this.y, this.vy, input.target.y)
        : input.up * 48.8 - this.vy * (4.18 + trim(this.vy, input.up));
    // The pilot has enough room to trim while tied up. Open full
    // lateral authority as the tail clears the end of the two piers.
    const steer = smooth(3.89, 14.4, this.s);
    // The initial lift and the final approach always belong to Marigold.
    // Record even partial assistance once the player has steering authority.
    if (!last && this.assist && steer > 0) this.guided = true;
    this.vx = clamp(this.vx + (ax + breeze * (1 - tail)) * dt * steer, -17, 17);
    this.vy = clamp(this.vy + (ay + breeze * 0.24 * (1 - tail)) * dt * steer, -13, 13);
    const prev = this.s,
      oldX = this.x,
      oldY = this.y;
    this.s = Math.min(distance, this.s + this.speed * dt);
    if (this.home) this.s = distance;
    this.x = clamp(this.x + this.vx * dt, -range, range);
    this.y = clamp(this.y + this.vy * dt, -ceiling, ceiling);
    if (Math.abs(this.x) === range && this.vx * this.x > 0) this.vx *= -0.21;
    if (Math.abs(this.y) === ceiling && this.vy * this.y > 0) this.vy *= -0.19;
    const n = this.marks.length;
    if (!last) this.wake.push(this, gate, n, dt);
    if (n > 0) this.wake.push(this, waypoint(this.course, n - 1), n - 1, dt);
    this.bank = damp(this.bank, -this.vx * 0.031, 4.4, dt);
    this.pitch = damp(this.pitch, this.vy * 0.022, 6.71, dt);
    if (last || this.s < gate.s) return;
    // Interpolate the exact plane crossing. A dropped frame cannot turn
    // a grazing hit into a stamp or award the same waypoint twice.
    const q = clamp((gate.s - prev) / (this.s - prev), 0, 1);
    const dx = lerp(oldX, this.x, q) - gate.x,
      dy = lerp(oldY, this.y, q) - gate.y;
    const r = Math.max(Math.abs(dx), Math.abs(dy));
    const hit: Hit = this.wake.lines[n].some((line) => line.buffeted)
      ? 'edge'
      : r < gate.radius * 0.36
        ? 'centre'
        : r < gate.radius - 0.65
          ? 'stamp'
          : 'miss';
    this.marks.push(hit);
    if (this.marks.length === 13) this.proof = receipt(this.marks, this.t - (1 - q) * dt, this.guided);
    this.chain = hit === 'centre' || hit === 'stamp' ? this.chain + 1 : 0;
    this.combo = Math.max(this.combo, this.chain);
    return hit;
  }
}
