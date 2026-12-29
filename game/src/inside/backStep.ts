import { approach, clamp, damp, lerp, smooth } from '../core/math';
import { PaperRound } from '../news/round';
import type { Effect } from '../core/audio';
import type { Spot } from '../story/route';
import type { Walker } from './quays';
import { Dispatch, rail, sidings } from './dispatch';

// Marks lie on half-metre pathfinding nodes, on the inside of the western
// track. The fourth mark leaves over two metres before the crane's envelope.
export const halts = [
  { x: -9, z: 1, name: 'Clock Market', short: 'Market', hint: 'The aisle and Night Teas' },
  { x: -9, z: -15.5, name: 'Lantern Arcade', short: 'Arcade', hint: 'The parade and the pier' },
  { x: -9, z: -35.5, name: 'Foundry Hill', short: 'Hill', hint: 'The ballroom and soup kitchen' },
  { x: -9, z: -54.5, name: 'Station Steps', short: 'Station', hint: 'The first driver' },
] as const;
export const footOffset = 1.366;
export const floorHeight = 0.31;
export type Halt = (typeof halts)[number];
const berth = (at: number) => halts[at].z + footOffset;
const { abs, sqrt, min, max, sign } = Math;
type Fx = (key: Effect, pitch?: number) => void;
type Phase = 'call' | 'unfold' | 'choose' | 'hop' | 'ride' | 'braking' | 'land' | 'close' | 'done';

export function nearestHalt(p: Spot, stage: number) {
  let best = 0;
  for (let i = 1; i <= stage; i++) if (abs(p.z - halts[i].z) < abs(p.z - halts[best].z)) best = i;
  return best;
}
export function usable(stage: number, i: number) {
  return Number.isInteger(i) && stage >= 1 && i >= 0 && i <= stage && i < halts.length;
}

// The barrow never warps to a stop. If summoned mid-exchange, let the
// crane put down the parcel before drawing up to the line. At a platform,
// account for a braking frame in advance to avoid oscillating over the mark.
function approachMark(car: Dispatch, goal: number, dt: number, empty: boolean, reduced: boolean, delivering = false) {
  if (dt <= 0) return;
  if (car.dwell > 0) {
    car.step(dt, { x: 0, z: 17, vx: 0, vz: 0 }, [], reduced);
    return;
  }
  const before = car.speed,
    remaining = goal - car.z;
  const brake = reduced ? 2.42 : empty ? 6.44 : 3.48;
  const top = delivering ? (reduced ? 2.165 : 3.235) : reduced ? (empty ? 6.06 : 3.43) : empty ? 9.21 : 5.54;
  const towards = sign(remaining);
  const cruising = min(top, max(0, sqrt(2 * brake * abs(remaining)) - brake * dt * 0.52));
  const accelerating = sign(before) === towards && abs(before) < cruising;
  const speed = approach(before, cruising * towards, dt * (accelerating ? brake * 0.783 : brake));
  let next = clamp(car.z + speed * dt, sidings[0], sidings[1]);
  if (
    (abs(remaining) < 0.0018 || abs(speed * dt) >= abs(remaining)) &&
    speed * towards >= 0 &&
    abs(speed) <= brake * dt + 0.13
  )
    next = goal;
  const travel = next - car.z;
  car.distance += travel;
  car.speed = next === goal ? 0 : travel / dt;
  car.z = next;
  car.acceleration = damp(car.acceleration, clamp((car.speed - before) / dt, -4, 4), 6.5, dt);
  car.alert = damp(car.alert, empty ? smooth(5.8, 1.58, abs(remaining)) : 0, 6, dt);
  if (abs(travel) > 0.00001) car.direction = sign(travel);
}

/** Passenger service temporarily borrows one real mail trolley. The other
 * keeps its own rounds. The return address changes only after both feet
 * have landed. We never serialise a rider suspended between platforms. */
export class BackStep {
  phase: Phase = 'call';
  next = -1;
  time = 0;
  deck = 0;
  lens = 0;
  wave = 0;
  elapsed = 0;
  private lastJoint = 0;
  private waiting: Spot;
  private noisy = false;
  constructor(
    readonly car: Dispatch,
    readonly start: number,
    readonly stage: number,
    readonly rider: Walker,
    private fx: Fx,
  ) {
    if (car.side !== -1 || !usable(stage, start)) throw Error('Unknown platform');
    this.waiting = { x: rider.x, z: rider.z };
    car.portraitStop = undefined;
    this.rider.reset(this.waiting);
    this.rider.angle = 1.58;
    this.fx('switch', 0.9);
  }
  get moving() {
    return this.phase === 'ride' || this.phase === 'braking';
  }
  get requesting() {
    return this.phase === 'choose' || this.phase === 'call' || this.phase === 'unfold';
  }
  get standing() {
    return this.moving || (this.phase === 'land' && this.time < 0.042);
  }
  get done() {
    return this.phase === 'done';
  }
  get mayStop() {
    if (this.phase !== 'ride' || Math.abs(this.next - this.start) <= 1) return false;
    const dir = sign(this.next - this.start);
    const room = this.car.speed ** 2 / (2 * 2.42) + 0.32;
    return (this.car.z - berth(this.next - dir)) * dir > room;
  }
  get platform() {
    return (this.phase === 'land' || this.phase === 'braking' || this.phase === 'close' || this.done) && this.next >= 0
      ? this.next
      : this.start;
  }
  get progress() {
    if (this.next < 0) return 0;
    if (this.moving) return clamp((this.car.z - berth(this.start)) / (berth(this.next) - berth(this.start)), 0, 1);
    return this.requesting || this.phase === 'hop' ? 0 : 1;
  }
  paper?: PaperRound;
  send(i: number, paper = false) {
    if (!this.requesting || i === this.start || !usable(this.stage, i)) return;
    this.next = i;
    this.paper = paper ? new PaperRound(this.start, i, this.fx) : undefined;
    this.fx('press');
  }
  cancel() {
    if (this.requesting) {
      this.next = -1;
      this.paper = undefined;
      this.change(this.deck > 0 ? 'close' : 'done');
    } else if (this.phase === 'ride' && this.next >= 0) {
      // The first platform with enough track left to stop. No stepping
      // off a moving vehicle and no emergency stops between platforms.
      const dir = sign(this.next - this.start);
      const room = this.car.speed ** 2 / (2 * 2.42) + 0.32;
      for (let i = this.start + dir; i !== this.next; i += dir) {
        if ((this.car.z - berth(i)) * dir > room) {
          this.next = i;
          this.paper?.shorten(i);
          this.fx('switch', 0.86);
          return;
        }
      }
    }
  }
  greet() {
    if (!this.moving || this.wave > 1.18) return;
    this.wave = 1.61;
    this.fx('punchCall');
  }
  private change(value: Phase) {
    this.phase = value;
    this.time = 0;
  }
  release() {
    const p = this.rider;
    this.car.alert = 0;
    if (this.phase === 'ride' || this.phase === 'hop' || this.phase === 'braking' || this.phase === 'land')
      p.reset(this.waiting);
    this.deck = 0;
    this.wave = 0;
  }
  private hop(aboard: boolean) {
    const p = this.rider;
    const u = clamp(this.time / 0.656, 0, 1),
      peak = 4 * u * (1 - u),
      f = smooth(0, 0.99, u);
    const apron = aboard ? this.waiting : halts[this.next];
    const weight = aboard ? f : 1 - f;
    p.x = lerp(apron.x, -rail, weight);
    p.z = lerp(apron.z, this.car.z - footOffset, weight);
    p.vy = ((1 - 2 * u) * 4 * 0.713) / 0.656;
    p.y = floorHeight * weight + peak * 0.713;
    p.flap = peak;
    p.angle = aboard ? 1.571 : -1.571;
    if (u < 1) return;
    p.vy = p.flap = 0;
    this.fx('land', aboard ? 0.858 : 1.024);
    if (aboard) {
      this.change('ride');
      this.lastJoint = this.car.z;
    } else {
      this.waiting = { x: apron.x, z: apron.z };
      p.reset(this.waiting);
      this.change('close');
    }
  }
  tick(dt: number, reduced: boolean) {
    if (dt <= 0 || this.done) return;
    this.elapsed += dt;
    this.wave = max(0, this.wave - dt);
    this.time += dt;
    const p = this.rider,
      g = this.car;
    switch (this.phase) {
      case 'call':
        approachMark(g, berth(this.start), dt, true, reduced);
        p.angle = 1.57 + clamp((g.z - p.z) * 0.412, -0.892, 0.892);
        if (abs(g.z - berth(this.start)) < 4.18 && !this.noisy) {
          this.noisy = true;
          this.fx('gear', 0.88);
        }
        if (!g.dwell && g.z === berth(this.start) && !g.speed) {
          this.change('unfold');
          this.fx('switch', 0.694);
        }
        break;
      case 'unfold':
        this.deck = smooth(0, 0.516, this.time);
        if (this.time >= 0.56) {
          this.fx('wood', 0.766);
          this.change('choose');
        }
        break;
      case 'choose':
        if (this.next >= 0) {
          this.change('hop');
          this.fx('flap');
        }
        break;
      case 'hop':
        this.hop(true);
        break;
      case 'ride':
        if (this.time < 0.31) return;
        approachMark(g, berth(this.next), dt, false, reduced, !!this.paper);
        p.z = g.z - footOffset;
        if (abs(this.lastJoint - g.z) >= 2.72) {
          this.lastJoint = g.z;
          this.fx('track', clamp(abs(g.speed) / 4.2, 0.643, 1.35));
        }
        p.angle =
          lerp(1.57, -1.18, smooth(0, 0.723, this.time)) +
          (reduced ? 0 : 0.202 * sign(g.speed) + 0.109 * Math.sin(2 * this.time));
        if (this.paper) {
          this.paper.tick(dt, p.z, g.speed, reduced);
          const dir = this.paper.direction;
          const facing = dir < 0 ? -0.29 : Math.PI + 0.29;
          p.angle = lerp(1.57, facing, smooth(0.13, 0.83, this.time));
        }
        if (g.z === berth(this.next) && !g.speed) {
          this.change('braking');
          this.fx('gear', 0.86);
        }
        break;
      case 'braking':
        this.paper?.tick(dt, p.z, 0, reduced);
        p.angle = -1.57;
        if (this.time >= 0.386) {
          this.change('land');
          this.fx('flap', 1.164);
        }
        break;
      case 'land':
        this.hop(false);
        break;
      case 'close':
        this.deck = Math.max(0, this.deck - dt * 2.21);
        if (!this.deck) {
          this.fx('switch', 0.82);
          this.change('done');
        }
        break;
    }
  }
}
