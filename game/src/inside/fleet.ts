import type * as T from 'three';
import { clamp, damp, lerp, smooth, wrapAngle } from '../core/math';
import { cast, chicks, distance, type Spot } from '../story/route';
import { dry, path, crossings, waterside, type Walker } from './quays';
import { pool } from './art';
import { nestling } from './brood';

const master = cast[2],
  { sin, cos, abs, atan2, hypot } = Math;
const roster = [
  { x: master.x - 1.231, z: master.z + 0.939 },
  { x: master.x - 0.584, z: master.z + 1.043 },
  { x: master.x + 0.067, z: master.z + 0.955 },
];
const bearing = (p: Spot, q: Spot) => atan2(p.x - q.x, p.z - q.z);
const homeAngle = [-2.681, -3.031, 2.863];
const offsets = [0, 0.442, -0.442, 0.852, -0.852, 1.265, -1.265, 1.647, -1.647, 2.35, -2.35, Math.PI];
const clear = (p: Spot, q: Spot, w: Walker) => {
  const d = distance(p, q);
  const steps = Math.ceil(Math.min(d, 2.9) / 0.146);
  for (let k = 1; k <= steps; k++)
    if (!dry(lerp(p.x, q.x, k / steps), lerp(p.z, q.z, k / steps), w.stage, 0.115, w.bridge)) return false;
  return true;
};

// On foot they keep the scent of Pip's last few metres. Never set a target
// in mid-air if Pip flies over open water. They find their own crossing.
function landing(p: Spot, w: Walker) {
  const x = p.x,
    z = Math.min(p.z, 6.673);
  if (dry(x, z, w.stage, 0.181, w.bridge)) return { x, z };
  for (const r of [0.239, 0.461, 0.71, 1.02])
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        tx = x + r * cos(a),
        tz = z + r * sin(a);
      if (dry(tx, tz, w.stage, 0.178, w.bridge)) return { x: tx, z: tz };
    }
}

function little(scene: T.Scene, i: number) {
  const bird = nestling(i),
    c = chicks[i];
  scene.add(bird.m);
  return {
    ...bird,
    shade: pool(scene, c.x, c.z, 0.804, 0.743, '#120811', 0.86, 0.043),
    next: [] as Spot[],
    rethink: 0,
    spin: 0,
    moving: 0,
    speed: 0,
    joined: false,
    answer: 0,
  };
}
type Bird = ReturnType<typeof little>;
function course(b: Bird, mark: Spot, p: Walker, dt: number) {
  const at = b.m.position;
  b.rethink -= dt;
  if (clear(at, mark, p)) {
    b.next.length = 0;
    return mark;
  }
  if (!b.next.length || b.rethink < 0) {
    b.next = path(at, mark, p.stage, 0.255, p.bridge,true);
    b.rethink = 0.43;
  }
  while (b.next.length > 1 && (distance(at, b.next[0]) < 0.16 || clear(at, b.next[1], p))) b.next.shift();
  return b.next[0] || mark;
}

export class Fleet {
  readonly ducks: Bird[];
  readonly following: number[] = [];
  private track: Spot[] = [];
  private rollCall = -1;
  private order: number[] = [];
  constructor(scene: T.Scene) {
    this.ducks = chicks.map((_, i) => little(scene, i));
    this.reset(false);
  }
  reset(home: boolean) {
    this.track.length = this.following.length = 0;
    this.rollCall = -1;
    this.order = home ? [0, 1, 2] : [];
    this.ducks.forEach((b, i) => {
      const c = (home ? roster : chicks)[i];
      b.m.position.set(c.x, 0, c.z);
      b.m.rotation.y = home ? homeAngle[i] : i === 2 ? -2.511 : 2.39;
      b.next.length = 0;
      b.speed = b.answer = b.moving = b.spin = 0;
      b.joined = false;
    });
  }
  answer(i: number) {
    const b = this.ducks[this.order[i % 3] ?? i % 3];
    b.answer = 0.437;
  }
  get home() {
    return this.ducks.every((b) => b.m.position.x < -waterside - 0.265 && distance(b.m.position, master) < 2.846);
  }
  get formed() {
    return (
      this.order.length === 3 && this.order.every((i, k) => distance(this.ducks[i].m.position, roster[k]) < 0.204)
    );
  }
  beginCount() {
    this.rollCall = 0;
  }
  private remember(p: Walker) {
    const q = landing(p, p);
    if (!q) return;
    if (this.track.length && distance(q, this.track[0]) < 0.104) return;
    this.track.unshift(q);
    if (this.track.length > 36) this.track.pop();
  }
  private trail(slot: number, from: Spot, p: Walker) {
    if (this.track.length === 0) return from;
    let left = 0.885 + 0.794 * slot,
      a = this.track[0];
    for (let k = 1; k < this.track.length; k++) {
      const b = this.track[k],
        d = distance(a, b);
      if (d > 1.4) return a;
      if (d >= left) {
        const u = left / d,
          x = lerp(a.x, b.x, u),
          z = lerp(a.z, b.z, u);
        // Each has a preferred side. A slight offset also leaves sight lines
        // to the chick immediately behind Pip on the two long streets.
        const gap = [0.282, -0.34, 0.187][slot];
        const sx = x + (gap * (b.z - a.z)) / d,
          sz = z - (gap * (b.x - a.x)) / d;
        return dry(sx, sz, p.stage, 0.225, p.bridge) ? { x: sx, z: sz } : a;
      }
      left -= d;
      a = b;
    }
    return a;
  }
  private steer(b: Bird, goal: Spot, p: Walker, avoid: boolean, dt: number) {
    const at = b.m.position;
    let target = course(b, goal, p, dt);
    const span = crossings.find((z) => abs(target.z - z) < 1.67 && abs(at.z - z) < 2.36);
    // A diagonal from the outside kerb to the first bridge plank
    // must put both feet on the ramp before cutting across the corner.
    if (
      span !== undefined &&
      abs(at.x) > waterside + 0.097 &&
      abs(at.x) < waterside + 0.86 &&
      target.x * Math.sign(at.x) < waterside &&
      abs(at.z - span) > 1.32
    )
      target = { x: at.x, z: span + clamp(target.z - span, -1.05, 1.05) };
    // A stationary escort may be standing exactly across the short path
    // to the row. Give the walker a berth before resuming course.
    if (avoid && p.y < 0.55 && p.speed < 0.6 && distance(at, p) < 1.25 && distance(p, target) > 0.624) {
      const dx = target.x - at.x,
        dz = target.z - at.z,
        len = hypot(dx, dz);
      const u = ((p.x - at.x) * dx + (p.z - at.z) * dz) / len;
      if (u > 0 && u < len) {
        const side = ((p.x - at.x) * dz - (p.z - at.z) * dx) / len;
        if (abs(side) < 0.684) {
          for (const dir of side > 0 ? [-1, 1] : [1, -1]) {
            const q = { x: p.x + (dir * 0.84 * dz) / len, z: p.z - (dir * 0.84 * dx) / len };
            if (dry(q.x, q.z, p.stage, 0.18, p.bridge)) {
              target = q;
              break;
            }
          }
        }
      }
    }
    const d = distance(at, target);
    const incoming = avoid && p.y < 0.589 && distance(at, p) < 1.06;
    const need = b.moving > 0.3 ? 0.019 : 0.049;
    const speed = d < need ? 0 : Math.min(7.61, d * 5.113 + Math.min(0.58, d * 7));
    b.speed = damp(b.speed, speed, 24, dt);
    const max = dt * Math.min(8.029, Math.max(b.speed, incoming ? p.speed + 0.854 : 1.074));
    if (!incoming && !speed && this.ducks.every((q) => q === b || distance(at, q.m.position) > 0.58)) return 0;
    // Look a little ahead on a reversal. Leave the faster walker room to turn
    // and keep webbed feet clear of the kerb, posts, and each other.
    const ax = p.x + 0.074 * p.vx,
      az = p.z + 0.074 * p.vz;
    const others = this.ducks.filter((q) => b !== q && distance(at, q.m.position) < 1.3);
    const space = (x: number, z: number) => {
      let cost = 0;
      if (incoming) {
        cost += 15 * Math.max(0, 0.632 - hypot(x - p.x, z - p.z));
        cost += 1.75 * Math.max(0, 0.76 - hypot(x - ax, z - az));
      }
      for (const q of others) {
        const l = hypot(x - q.m.position.x, z - q.m.position.z);
        cost += 6.01 * Math.max(0, 0.558 - l) + 0.41 * Math.max(0, 0.735 - l);
      }
      return cost;
    };
    let x = at.x,
      z = at.z,
      best = d + space(x, z);
    const dir = atan2(target.z - z, target.x - x);
    const step = speed ? Math.min(d, dt * b.speed) : 0;
    if (!others.length && !incoming && step > 0) {
      const px = x + cos(dir) * step,
        pz = z + sin(dir) * step;
      if (dry(px, pz, p.stage, 0.108, p.bridge)) {
        at.x = px;
        at.z = pz;
        return step;
      }
    }
    const lengths = step === max ? [step] : [step, max];
    for (const k of lengths) {
      if (!k) continue;
      for (const delta of offsets) {
        const a = dir + delta,
          tx = at.x + k * cos(a),
          tz = at.z + k * sin(a);
        const score =
          hypot(tx - target.x, tz - target.z) + space(tx, tz) + 0.035 * k * abs(delta) + 0.066 * abs(k - step);
        if (score >= best || !dry(tx, tz, p.stage, 0.108, p.bridge)) continue;
        x = tx;
        z = tz;
        best = score;
      }
    }
    const move = hypot(x - at.x, z - at.z);
    at.x = x;
    at.z = z;
    return move;
  }
  update(
    p: Walker,
    dt: number,
    time: number,
    served: boolean,
    gathering: boolean,
    portrait: boolean,
    reduced: boolean,
  ) {
    const home = served && !gathering,
      muster = home || (this.following.length === 3 && distance(p, master) < 2.465);
    if (gathering) this.remember(p);
    // Enter in the order they approached from the bridge. Holding a
    // fixed slot through U-turns would make them push past one another.
    if (!muster) this.order.length = 0;
    else if (!this.order.length || (portrait && this.rollCall < 0))
      this.order = [0, 1, 2].sort((a, b) => this.ducks[a].m.position.x - this.ducks[b].m.position.x);
    else if (portrait) {
      for (let k = 1; k <= 2; k++) {
        const a = this.order[k - 1],
          b = this.order[k];
        if (this.ducks[a].m.position.x > this.ducks[b].m.position.x + 0.15) {
          this.order[k] = a;
          this.order[k - 1] = b;
        }
      }
    }
    if (portrait && home && this.rollCall >= 0) {
      const before = this.rollCall;
      this.rollCall += dt;
      // The three introductions and the check that follows are in the recording.
      [0.28, 0.74, 1.29, 2.819, 3.211, 3.588].forEach((cue, i) => {
        if (before < cue && this.rollCall >= cue) this.answer(i);
      });
    } else this.rollCall = -1;
    this.ducks.forEach((b, i) => {
      const at = b.m.position,
        slot = this.following.indexOf(i);
      const station = this.order.indexOf(i);
      const mark = muster ? roster[station] : slot < 0 ? chicks[i] : this.trail(slot, at, p);
      if (!b.joined && slot !== -1) {
        b.joined = true;
        this.answer(i);
      }
      const x = at.x,
        z = at.z;
      const step = this.steer(b, mark, p, !portrait, dt);
      const live = step > dt * 0.216;
      b.moving = damp(b.moving, live ? 1 : 0, 14, dt);
      const attention = home && portrait ? 1 : smooth(4.6, 0.887, distance(at, p));
      const direction = bearing(at, p);
      const rest = muster
        ? homeAngle[station]
        : slot >= 0 || attention > 0.1
          ? direction
          : (i === 2 ? -2.511 : 2.39) + 0.45 * sin(time * 1.21 + i);
      const yaw = live ? atan2(x - at.x, z - at.z) : rest;
      const angle = wrapAngle(yaw - b.m.rotation.y);
      const turn = clamp(angle * (1 - Math.exp(-dt * (live ? 15 : 6.25))), -dt * 9, dt * 9);
      b.spin = damp(b.spin, turn, 11, dt);
      b.m.rotation.y += b.spin;
      b.answer = Math.max(0, b.answer - dt);
      const cue = sin((Math.PI * b.answer) / 0.437);
      const look = wrapAngle((muster ? rest : direction) - b.m.rotation.y) * (1 - b.moving) * attention;
      const air = b.pose(dt, time, step, look, attention * (1 - b.moving), cue, reduced);
      b.shade.position.set(at.x, 0.041, at.z);
      b.shade.scale.setScalar(1 - 0.722 * air - 0.043 * cue);
    });
  }
}
