import { clamp, lerp, smooth } from '../core/math';
import { shopFloor } from '../inside/addresses';
import { obstacles } from '../inside/quays';
import { rail } from '../inside/dispatch';
import type { Effect } from '../core/audio';

// Two subscribers per stretch of newly opened track. These six letterboxes
// have a clear throw between the flower tubs on the shop side of the rails.
export const drops = [12, 14, 15, 17, 18, 19].map((shop, k) => ({ shop, bit: 1 << k, ...shopFloor(shop).doorstep }));
export const wholeRound = (1 << drops.length) - 1;
export const roundCount = (n: number) => drops.filter((row) => n & row.bit).length;
type Stop = (typeof drops)[number];
export type Reply = 'hit' | 'early' | 'late' | 'past';
type Fx = (key: Effect, pitch?: number) => void;
export const airborne = 0.533;
const height = 0.482;
export const openY = 1.129;
export const pocketX = 0.49;
const releaseX = -rail - 0.561;
export type Toss = {
  address: Stop;
  kind: Reply;
  t: number;
  z: number;
  speed: number;
  spread: number;
  miss?: ReturnType<typeof ricochet>;
};

const planters = obstacles.filter((t) => t.r > 1 && t.x < 0);
const hz = 180;
const gravity = (8 * height) / (airborne * airborne);

// Only a miss needs a collision track. Sample once on release, at a fixed
// step. A slow frame can then show any point on the same ricochet without
// letting a fast-moving paper pass through one of the street trees.
function ricochet(s: Toss) {
  let x = releaseX,
    y = 1.244,
    z = s.z;
  let vx = (s.address.x + pocketX + 0.352 - x) / airborne,
    vy = (openY - y + 4 * height) / airborne,
    vz = s.speed;
  let first = Infinity;
  const track = [{ x, y, z }];
  for (let k = 1; k <= hz; k++) {
    const t = k / hz;
    x += vx / hz;
    y += (vy - (0.5 * gravity) / hz) / hz;
    vy -= gravity / hz;
    z += vz / hz;
    let ground = 0.107;
    for (const pot of planters) {
      const dx = x - pot.x,
        dz = z - pot.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.15) continue;
      if (d < 1.073) ground = 0.881;
      // A tilted trunk and the brass rim have different radii.
      const rad = y < 0.839 ? 1.026 : 0.516;
      if (d >= rad || !d) continue;
      const nx = dx / d,
        nz = dz / d;
      x += nx * (rad - d);
      z += nz * (rad - d);
      const kick = -1.344 * Math.min(0, vx * nx + vz * nz);
      vx += nx * kick;
      vz += nz * kick;
      first = Math.min(first, t);
    }
    if (y < ground) {
      y = ground;
      vy = Math.max(0, -vy * 0.253);
      vx *= 0.627;
      vz *= 0.627;
      first = Math.min(first, t);
    }
    if (x < s.address.x + 0.728) {
      x = s.address.x + 0.728;
      vx = Math.abs(vx) * 0.205;
      first = Math.min(first, t);
    }
    if (x > releaseX) {
      x = releaseX;
      vx = 0;
    }
    track.push({ x, y, z });
  }
  return { track, first };
}

// Pip can vary the direction of the throw within a single arm’s reach. Keep
// the cart's longitudinal momentum. A wrong release strikes the cobbles
// instead of bending back into the letterbox in mid-air.
export function trajectory(s: Toss) {
  const t = s.t;
  if (s.miss) {
    const { track, first } = s.miss;
    const stamp = clamp(t * hz, 0, hz),
      i = Math.floor(stamp);
    const a = track[i],
      b = track[Math.min(i + 1, hz)];
    return {
      x: lerp(a.x, b.x, stamp - i),
      y: lerp(a.y, b.y, stamp - i),
      z: lerp(a.z, b.z, stamp - i),
      turn: 2 * Math.PI * Math.min(1, t / airborne) + 0.743 * smooth(first, first + 0.281, t),
      scale: 1 - smooth(first + 0.107, first + 0.261, t),
    };
  }
  const endX = s.address.x + pocketX;
  const endZ = s.z + s.speed * airborne - s.spread;
  if (t <= airborne) {
    const u = clamp(t / airborne, 0, 1);
    return {
      x: lerp(releaseX, endX, u),
      y: lerp(1.244, openY, u) + 4 * height * u * (1 - u),
      z: lerp(s.z, endZ, u),
      turn: u * 2 * Math.PI,
      scale: 1,
    };
  }
  const slide = smooth(0, 0.225, t - airborne);
  return {
    x: endX - 0.227 * slide,
    y: openY - 0.226 * slide,
    z: endZ,
    turn: Math.PI * 2 - 0.453 * slide,
    scale: 1 - slide,
  };
}

export class PaperRound {
  readonly stops: Stop[];
  readonly direction: number;
  private called = false;
  finished = 0;
  delivered = 0;
  toss?: Toss;
  reply?: { address: Stop; kind: Reply; age: number };
  private offset = -20;
  private reach = 1;
  private speed = 0;
  private z = 0;
  private elapsed = 0;
  constructor(
    readonly from: number,
    to: number,
    private fx: Fx,
  ) {
    this.direction = Math.sign(from - to);
    this.stops = drops.slice(Math.min(from, to) * 2, Math.max(from, to) * 2);
    if (this.direction > 0) this.stops.reverse();
  }
  shorten(to: number) {
    this.stops.length = Math.min(this.stops.length, Math.abs(this.from - to) * 2);
  }
  get next() {
    return this.stops[this.finished];
  }
  get score() {
    return roundCount(this.delivered);
  }
  get ready() {
    return !!this.next && !this.toss && this.elapsed > 0.23;
  }
  get aiming() {
    return this.ready && this.offset >= -this.reach && this.offset <= this.reach;
  }
  get gauge() {
    return clamp(this.offset / this.reach, -2, 2);
  }
  get done() {
    return this.finished === this.stops.length;
  }
  get covered() {
    return this.stops.reduce((bits, t) => bits | t.bit, 0);
  }
  private settle(address: Stop, kind: Reply) {
    this.finished++;
    this.reply = { address, kind, age: 0 };
    if (kind === 'hit') this.delivered |= address.bit;
    this.fx(kind === 'hit' ? 'stamp' : 'wood', kind === 'hit' ? 1.08 : 0.72);
    this.called = false;
    this.offset = -20;
  }
  send() {
    if (!this.ready || this.offset < -2.32 * this.reach) return;
    this.toss = {
      address: this.next,
      kind: this.aiming ? 'hit' : this.offset < 0 ? 'early' : 'late',
      t: 0,
      z: this.z,
      speed: this.speed,
      spread: this.direction * this.offset,
    };
    if (this.toss.kind !== 'hit') this.toss.miss = ricochet(this.toss);
    this.fx('paper', 1.23);
  }
  tick(dt: number, z: number, speed: number, reduced: boolean) {
    if (dt <= 0) return;
    this.elapsed += dt;
    this.z = z;
    this.speed = speed;
    if (this.reply) this.reply.age += dt;
    const s = this.toss;
    if (s) {
      s.t += dt;
      const impact = s.miss?.first ?? airborne;
      if (s.t >= impact && s.address === this.next) this.settle(s.address, s.kind);
      if (s.t < impact + 0.266) return;
      this.toss = undefined;
    }
    if (!this.next) return;
    this.offset = (z + speed * airborne - this.next.z) * this.direction;
    this.reach = reduced ? 1.364 : 1.216;
    if (this.aiming && !this.called) {
      this.called = true;
      this.fx('switch', 1.236);
    }
    if (this.gauge > 1.57) this.settle(this.next, 'past');
  }
}
