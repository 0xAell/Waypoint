import { sheds } from './dispatch';
import { walkingX, aisleHalf, aisleX, frontStop } from './layout';
import { approach, clamp, damp, lerp, smooth, wrapAngle } from '../core/math';
import { arrival, cast, chapters, distance, nina, pressCart, type Spot } from '../story/route';

// Gameplay and geometry both read these dimensions. No invisible gaps
// between the landing and the footbridges. Y=0 is the top of a sill.
export const crossings = [-10, -20, -30, -41, -51];
export const waterside = 3.1;
export const width = 12.8;
export const obstacles: (Spot & { r: number })[] = [];
for (const side of [-1, 1]) {
  for (const z of [5, -6, -14.9, -25, -35, -46, -54.5]) obstacles.push({ x: side * 3.7, z, r: 0.48 });
  // Leave a throwing lane from the parcel trolley to each press box.
  const tubs = side < 0 ? [1.7, -9.68, -18, -27.4, -37.44, -49.52, -55.764] : [1.7, -10, -18, -27.4, -39, -48, -55.764];
  for (const z of tubs) obstacles.push({ x: side * 12.25, z, r: 1.02 });
}
export const water = (x: number, z: number) =>
  Math.abs(x) < waterside && z < -2 && z > -54.1 && !crossings.some((k) => Math.abs(z - k) <= 1.67);
// The copper caps at either end of the ropes are solid up to 64 cm.
// A point can be dry yet too close to let a wing pass. The same plan
// serves runners and smaller followers, with different clearances.
export const bridgeRail = { a: 1.965, b: 3.004, z: 1.57 };
export const elbowRoom = [1.253, 1.227, 1.117, 1.268, 1.582, 1.607, 1.259, 1.185, 1.352, 1.376];
const blocked = obstacles
  .map((o) => ({ ...o, walk: o.r < 1 ? 0.967 : 1.591 }))
  .concat(sheds)
  .concat({ x: nina.x, z: nina.z, r: 0.534, walk: 0.977 })
  .concat([-1.175, 0, 1.175].map((dz) => ({ x: pressCart.x, z: pressCart.z + dz, r: 0.876, walk: 1.338 })))
  .concat(cast.map((p, i) => ({ x: p.x, z: p.z, r: 0.72, walk: elbowRoom[i] })));
const ample = 12.603;
function berth(x: number, z: number, pad: number, small: boolean) {
  for (const o of blocked) {
    const dz = z - o.z;
    if (Math.abs(dz) > 2.5) continue;
    const r = (small ? o.r : o.walk) + pad;
    if ((x - o.x) ** 2 + dz * dz < r * r) return false;
  }
  return true;
}
function paving(x: number, z: number, pad: number, bridge: boolean, small: boolean) {
  const u = Math.abs(x);
  const edge = pad + (small ? 0 : 0.221);
  let ok = u >= waterside + edge || z >= -2 + edge || z <= -54.1 - edge || (bridge && u + edge <= 1.048);
  if (u > 3.894 + pad) return true;
  for (const at of crossings) {
    const d = Math.abs(z - at);
    if (d > 2.561) continue;
    const step = d - bridgeRail.z;
    const reach = u - clamp(u, bridgeRail.a, bridgeRail.b);
    if (step * step + reach * reach < ((small ? 0.319 : 0.764) + pad) ** 2) return false;
    if (d <= 1.67 - edge) ok = true;
  }
  return ok;
}
export function dry(x: number, z: number, stage: number, pad = 0, bridge = false, small = true) {
  return (
    Math.abs(x) <= (small ? width : ample) - pad &&
    z <= frontStop - pad &&
    (z <= 7.37 - pad || Math.abs(x - aisleX(z)) <= aisleHalf(z) - pad) &&
    z >= (chapters[stage]?.end ?? -60.2) + pad &&
    paving(x, z, pad, bridge, small) &&
    berth(x, z, pad, small)
  );
}

// A small breadth-first search when someone chooses a destination. The
// destination may be an NPC's feet, so seek a reachable talking distance.
const cols = 53,
  rows = 173,
  cells = cols * rows,
  stride = 0.5;
const offset = (x: number, z: number) => Math.round((x + 13) / stride) + Math.round((z + 60) / stride) * cols;
const at = (i: number) => ({ x: (i % cols) * stride - 13, z: Math.floor(i / cols) * stride - 60 });
export function path(from: Spot, to: Spot, stage: number, radius = 0.4, bridge = false, small = false) {
  // Line up on the compass rose before entering the arcade. A shortest
  // path can otherwise shave a doorjamb and pitch the camera sideways as
  // it changes from the high view of town to the aisle shoulder.
  const inside = from.z > 7.37,
    goingIn = to.z > 7.37;
  const quay = inside ? to : from;
  if (inside !== goingIn && (Math.abs(quay.x) > 0.59 || quay.z < 3.75)) {
    const rose = { x: 0, z: 4 };
    const first = grid(from, rose, stage, 0.086, bridge, small);
    return first.concat(grid(rose, to, stage, radius, bridge, small));
  }
  return grid(from, to, stage, radius, bridge, small);
}
const dirs = [-cols, 1, cols, -1, -cols + 1, cols + 1, cols - 1, -cols - 1];
const links = new Map<number, Uint16Array>();
function grid(from: Spot, to: Spot, stage: number, radius: number, bridge: boolean, small: boolean) {
  // Neighbours depend only on the open district, the walking footprint
  // and the state of the long bridge. Cache them as cells are visited.
  const id = stage * 4 + Number(bridge) * 2 + Number(small);
  let edges = links.get(id);
  if (!edges) {
    edges = new Uint16Array(cells);
    links.set(id, edges);
  }
  const queue = new Uint16Array(cells),
    parent = new Int16Array(cells).fill(-1);
  const start = offset(from.x, from.z);
  queue[0] = start;
  parent[start] = start;
  let tail = 1,
    best = start,
    near = distance(from, to);
  for (let head = 0; head < tail; head++) {
    const i = queue[head],
      p = at(i);
    const d = distance(p, to);
    if (d < near) {
      near = d;
      best = i;
    }
    if (d <= radius) {
      best = i;
      break;
    }
    let mask = edges[i];
    if (!mask) {
      mask = 256;
      for (let k = 0; k < dirs.length; k++) {
        const cell = i + dirs[k];
        if (cell < 0 || cell >= cells) continue;
        const q = at(cell);
        if (
          Math.abs(p.x - q.x) > 0.51 ||
          !dry(q.x, q.z, stage, small ? 0.17 : 0.094, bridge, small) ||
          !dry((p.x + q.x) / 2, (p.z + q.z) / 2, stage, 0.047, bridge, small)
        )
          continue;
        mask |= 1 << k;
      }
      edges[i] = mask;
    }
    for (let k = 0; k < dirs.length; k++) {
      const j = i + dirs[k];
      if (parent[j] !== -1) continue;
      if (!(mask & (1 << k))) {
        // An old save or a step at the very edge can round into a
        // blocked cell. Permit the first step back onto open paving.
        if (i !== start) continue;
        const q = at(j);
        if (Math.abs(p.x - q.x) > 0.51 || !dry(q.x, q.z, stage, 0.025, bridge, small)) continue;
      }
      queue[tail++] = j;
      parent[j] = i;
    }
  }
  const out: Spot[] = [];
  for (let i = best; i !== start; i = parent[i]) out.unshift(at(i));
  // Someone wearing a large pack may have a speaking distance between
  // grid lines. Settle the last fraction of a step off-grid. Never cut
  // across water or come closer than either person's silhouette allows.
  if (!small && best !== start && to.z < 7.105 && near > radius && near < radius + 1.09) {
    const end = out[out.length - 1];
    for (let d = Math.min(near - radius, 0.736); d > 0.041; d -= 0.014) {
      const closer = { x: lerp(end.x, to.x, d / near), z: lerp(end.z, to.z, d / near) };
      if (
        dry(closer.x, closer.z, stage, 0.027, bridge, false) &&
        dry((end.x + closer.x) / 2, (end.z + closer.z) / 2, stage, 0.041, bridge, false)
      ) {
        out.push(closer);
        break;
      }
    }
  }
  // The route search uses a half-metre grid, coarser than a shoulder's
  // clearance along the seats. Project the path onto the walkable strip
  // *before* simplifying. Otherwise a point behind the lip of a counter can
  // never be reached and the walker keeps rubbing against it indefinitely.
  for (const p of out) if (p.z > 7.37) p.x = aisleX(p.z);
  const corners = out.filter(
    (p, i) => !i || !out[i + 1] || 2 * p.x !== out[i - 1].x + out[i + 1].x || 2 * p.z !== out[i - 1].z + out[i + 1].z,
  );
  // Pull the route taut across clear paving. Keep the chair-width
  // samples along the handrail and test the entire chord over the bridges.
  if (from.z > 7.37 || to.z > 7.37 || corners.length < 2) return corners;
  const clear = (a: Spot, b: Spot) => {
    const n = Math.ceil(distance(a, b) / 0.138);
    for (let i = 1; i < n; i++) {
      if (!dry(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n), stage, small ? 0.142 : 0.091, bridge, small)) return false;
    }
    return true;
  };
  const direct: Spot[] = [];
  let a = from;
  for (let i = 0; i < corners.length; i++) {
    const next = corners[i + 1];
    if (next && clear(a, next)) continue;
    a = corners[i];
    direct.push(a);
  }
  return direct;
}

export type Motion = 'jump' | 'land' | 'step' | 'splash' | 'flap' | 'fence';
/** Metres between alternate heel strikes. Used by motion and sound. */
export function stepLength(speed:number){
  return .392+Math.min(speed,6.4)*.128-.19*(1-smooth(.12,1.77,speed));
}
export class Walker {
  x = 0;
  z = 4;
  y = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  angle = 0;
  bank = 0;
  stride = 0;
  flap = 0;
  stage = 0;
  bridge = false;
  safe: Spot = { x: 0, z: 4 };
  route: Spot[] = [];
  private delay = 0;
  // Distance-based footfall phase. Each integer is a new contact.
  phase = 0;
  private boost = 0;
  private nudge = 0;
  constructor(readonly sound: (kind: Motion) => void) {}
  place(stage: number) {
    this.stage = stage;
    this.reset({ x: stage === 1 ? -5 : stage === 2 ? 5 : 0, z: arrival(stage) });
    this.angle = 0;
  }
  reset(p: Spot) {
    this.x = p.x;
    this.z = p.z;
    this.safe = { x: this.x, z: this.z };
    this.vy = this.vx = this.vz = this.y = this.flap = this.bank = this.boost = this.delay = 0;
    this.route = [];
  }
  go(to: Spot, radius?: number) {
    this.route = path(this.y > 0 ? this.safe : this, to, this.stage, radius, this.bridge);
    this.vx = this.vz = 0;
    return this.route.length > 0;
  }
  fly() {
    if (this.delay > 0 || this.boost >= 2) return;
    this.sound(this.boost ? 'flap' : 'jump');
    this.delay = 0.21;
    this.vy = this.boost ? 5.9 : 7.1;
    this.flap = 1;
    this.boost++;
    this.route = [];
  }
  get speed() {
    return Math.hypot(this.vx, this.vz);
  }
  trailTo(to: Spot) {
    return path(this, to, this.stage, 0.38, this.bridge);
  }
  get boundary() {
    return chapters[this.stage]?.end ?? -60.2;
  }
  pace(distance: number) {
    this.stride += distance;
    const prev = this.phase;
    this.phase += distance / stepLength(this.speed);
    if (Math.floor(this.phase) > Math.floor(prev)) this.sound('step');
  }
  update(dt: number, right: number, forward: number, yaw: number, glide: boolean) {
    this.delay = Math.max(0, this.delay - dt);
    this.nudge -= dt;
    const mag = Math.max(1, Math.hypot(right, forward));
    let dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) / mag;
    let dz = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) / mag;
    let auto = false,
      limit = 10;
    if (right || forward) this.route = [];
    while (this.route.length) {
      const p = this.route[0],
        d = distance(this, p);
      if (d < 0.089) {
        this.route.shift();
        if (!this.route.length) this.vx = this.vz = 0;
        continue;
      }
      dx = (p.x - this.x) / d;
      dz = (p.z - this.z) / d;
      const next = this.route[1];
      // Carry speed over a straight seam, brake for a turn and come
      // gently to rest before triggering a conversation.
      if (next) {
        const dot = ((next.x - p.x) * dx + (next.z - p.z) * dz) / Math.max(0.01, distance(next, p));
        const corner = lerp(1.088, 4.087, smooth(-0.596, 0.96, dot));
        limit = Math.hypot(corner, Math.sqrt(16.3 * d));
      } else limit = Math.sqrt(17.32 * d);
      limit = Math.min(limit, d / Math.max(0.0001, dt));
      auto = true;
      break;
    }
    const flight = this.y > 0 || this.vy > 0;
    const cruise = flight ? 6.4 : lerp(auto ? 4.08 : 4.364, auto ? 2.934 : 2.84, smooth(3.5, 7.35, this.z));
    const change = (flight ? 23 : 27.8) * dt;
    const speed = auto ? Math.min(limit, cruise, this.speed + 12.68 * dt) : cruise;
    this.vx = auto ? dx * speed : approach(this.vx, dx * speed, change);
    this.vz = auto ? dz * speed : approach(this.vz, dz * speed, change);
    if (this.speed > 0.08) {
      const turn = wrapAngle(Math.atan2(-this.vx, -this.vz) - this.angle);
      this.angle += turn * (1 - Math.exp(-dt * 15));
      this.bank = damp(this.bank, clamp(turn, -1, 1) * 0.2, 9, dt);
    } else this.bank = damp(this.bank, 0, 9, dt);
    this.flap = approach(this.flap, 0, dt * 3);
    if (flight) {
      this.vy = Math.max(glide ? -1.55 : -13, this.vy - 18 * dt);
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = this.vy = this.boost = 0;
        this.sound('land');
      }
    }
    let x = this.x + this.vx * dt,
      z = this.z + this.vz * dt;
    if (z < this.boundary && this.stage < 3 && this.nudge <= 0) {
      this.nudge = 4;
      this.sound('fence');
    }
    x = clamp(x, -ample, ample);
    z = clamp(z, this.boundary, frontStop);
    // Slide along the upholstery. Approaching the arcade from the quay
    // mustn't pull a player sideways through the shop counter.
    if (z > 7.37) {
      const middle = aisleX(z);
      if (this.z <= 7.37 && Math.abs(x - middle) > 0.592) z = 7.37;
      else {
        if (this.z >= 7.37 && !auto) x += middle - aisleX(this.z);
        x = walkingX(x, z);
        if (this.y > 0.573) {
          this.y = 0.573;
          this.vy = Math.min(0, this.vy);
        }
      }
    }
    // Slide along furniture, including in flight. A low wall can be
    // cleared by a jump. Trees, lamp heads and people cannot.
    for (const o of blocked) {
      const dx = x - o.x,
        dz = z - o.z;
      if (Math.abs(dz) > 2.25 || Math.abs(dx) > 2.25) continue;
      const d = Math.hypot(dx, dz);
      if (d >= o.walk) continue;
      const angle = Math.atan2(dz, dx);
      x = clamp(o.x + Math.cos(angle) * (o.walk + 0.00001), -ample, ample);
      z = clamp(o.z + Math.sin(angle) * (o.walk + 0.00001), this.boundary, frontStop);
    }
    if (this.y === 0) {
      const solid = (u: number, v: number) => paving(u, v, 0, this.bridge, false) && berth(u, v, 0, false);
      if (!solid(x, z)) {
        if (flight) {
          this.reset(this.safe);
          this.sound('splash');
          return;
        }
        if (solid(this.x, z)) x = this.x;
        else if (solid(x, this.z)) z = this.z;
        else {
          x = this.x;
          z = this.z;
        }
      }
      this.pace(Math.hypot(this.x - x, this.z - z));
      if (dry(x, z, this.stage, 0.06, this.bridge, false)) this.safe = { x, z };
    }
    this.x = x;
    this.z = z;
  }
}

// Measure from the far end so each pair stays planted on the same stones
// as the player walks. A corner can lie anywhere between two impressions.
export function impressions(
  origin: Spot,
  route: Spot[],
  n: number,
  put: (i: number, x: number, z: number, yaw: number, weight: number) => void,
) {
  if (!route.length) return 0;
  const spacing = 0.979;
  let remain = 0,
    last = origin;
  for (const q of route) {
    remain += distance(last, q);
    last = q;
  }
  let i = 0,
    start = origin;
  let left = 0.37 + ((remain + spacing - 0.37 - 0.429) % spacing);
  for (const q of route) {
    const dx = q.x - start.x,
      dz = q.z - start.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.001) continue;
    const yaw = Math.atan2(dx, dz);
    while (i < n && left < len) {
      const weight = smooth(0.3, 1.16, distance(origin, start) + left) * smooth(n, n - 3, i);
      put(i++, start.x + (dx * left) / len, start.z + (dz * left) / len, yaw, weight);
      left += spacing;
    }
    if (i >= n) break;
    start = q;
    left -= len;
  }
  return i;
}
