import { clamp, lerp, smooth } from '../core/math';

/** One stop on the line. `at` is a rough map position that is snapped to the road. */
export interface StopDef {
  name: string;
  short: string;
  at: [number, number];
}

export const STOPS: StopDef[] = [
  { name: 'Central Station', short: 'Central', at: [-220, 300] },
  { name: 'Clocktower Square', short: 'Clocktower', at: [-40, 236] },
  { name: 'Old Market', short: 'Old Market', at: [112, 180] },
  { name: 'Harbour Gate', short: 'Harbour', at: [286, 180] },
  { name: 'Long Bridge', short: 'Long Bridge', at: [375, 84] },
  { name: 'Lighthouse Point', short: 'Lighthouse', at: [318, -412] },
  { name: 'Pinewood Edge', short: 'Pinewood', at: [121, -414] },
  { name: 'Chicken Leg Lane', short: 'Chicken Leg', at: [-95, -415] },
  { name: 'Castle Hill', short: 'Castle Hill', at: [-345, -340] },
  { name: 'St. Agnes Cemetery', short: 'Cemetery', at: [-417, -200] },
  { name: 'Maple Crescent', short: 'Maple Cres.', at: [-410, 65] },
];

/** Cross streets with traffic lights, as map positions on the route. */
export const SIGNALS: [number, number][] = [
  [-330, 300],
  [-125, 300],
  [30, 180],
  [198, 180],
  [-417, 205],
];

/** Speed cameras. Limit is 50 past these. */
export const CAMERAS: [number, number][] = [
  [40 + 30, 180],
  [205, -401],
  [10, -417],
  [-222, -414],
  [-423, -60],
];

/** Corner points of the loop with a turning radius for each. */
const CORNERS: [number, number, number][] = [
  [-400, 300, 50],
  [-40, 300, 25],
  [-40, 180, 25],
  [375, 180, 70],
  [375, -380, 70],
  [270, -440, 50],
  [170, -380, 45],
  [70, -450, 50],
  [-40, -390, 50],
  [-150, -440, 50],
  [-290, -390, 60],
  [-400, -290, 60],
  [-430, -130, 60],
  [-390, 0, 60],
  [-430, 130, 60],
];

const HEIGHTS: [number, number, number][] = [
  [-380, 300, 2],
  [-200, 300, 2],
  [-40, 240, 2],
  [100, 180, 2],
  [286, 180, 2],
  [375, 90, 3],
  [375, 40, 4],
  [375, -20, 7],
  [375, -120, 10],
  [375, -220, 8],
  [375, -310, 5],
  [318, -412, 6],
  [170, -385, 10],
  [121, -414, 12],
  [70, -445, 13],
  [-40, -395, 11],
  [-95, -415, 13],
  [-220, -415, 20],
  [-345, -340, 23],
  [-405, -270, 18],
  [-420, -170, 11],
  [-400, -30, 6],
  [-410, 65, 4],
  [-420, 160, 2],
];

export interface Sample {
  x: number;
  y: number;
  z: number;
  /** Unit tangent, pointing the way the bus drives. */
  tx: number;
  tz: number;
  /** Road half-width without lay-bys. */
  hw: number;
  /** Extra width of the lay-by on the right. */
  bay: number;
  /** Signed curvature, positive turning left. */
  curve: number;
}

export interface Projection {
  s: number;
  /** Signed offset, positive to the right of the travel direction. */
  lat: number;
  dist: number;
}

const DS = 2;
export const LANE = 4.4;
export const BAY = 3.4;
export const BRIDGE_Z: [number, number] = [52, -306];

/** An independent timetable can supply its own sampled surface. */
export interface Corridor {
  turns: [number,number,number][];
  altitude(z:number):number;
  width(p:Sample):number;
  stops:[number,number][];
  signals:[number,number][];
}

export class Route {
  readonly pts: Sample[] = [];
  readonly length: number;
  readonly stops: number[] = [];
  readonly signals: number[] = [];
  readonly cameras: number[] = [];
  readonly bridge: [number, number];
  private cells = new Map<number, number[]>();

  constructor(plan?: Corridor) {
    const corners=plan?.turns??CORNERS;
    const raw: [number, number][] = [];
    const n = corners.length;
    for (let i = 0; i < n; i++) {
      const [px, pz] = corners[(i + n - 1) % n];
      const [cx, cz, r] = corners[i];
      const [nx, nz] = corners[(i + 1) % n];
      const al = Math.hypot(px - cx, pz - cz);
      const bl = Math.hypot(nx - cx, nz - cz);
      const ax = (px - cx) / al;
      const az = (pz - cz) / al;
      const bx = (nx - cx) / bl;
      const bz = (nz - cz) / bl;
      const inner = Math.acos(clamp(ax * bx + az * bz, -1, 1));
      const t = r / Math.tan(inner / 2);
      const hx = ax + bx;
      const hz = az + bz;
      const hl = Math.hypot(hx, hz);
      const cd = r / Math.sin(inner / 2);
      const ox = cx + (hx / hl) * cd;
      const oz = cz + (hz / hl) * cd;
      const a0 = Math.atan2(cz + az * t - oz, cx + ax * t - ox);
      const a1 = Math.atan2(cz + bz * t - oz, cx + bx * t - ox);
      let da = a1 - a0;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      const steps = Math.max(4, Math.ceil((Math.abs(da) * r) / 1.5));
      for (let k = 0; k <= steps; k++) {
        const a = a0 + (da * k) / steps;
        raw.push([ox + Math.cos(a) * r, oz + Math.sin(a) * r]);
      }
    }

    // Resample the closed polyline at a constant spacing.
    const cum = [0];
    for (let i = 1; i <= raw.length; i++) {
      const a = raw[i - 1];
      const b = raw[i % raw.length];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = cum[raw.length];
    const count = Math.round(total / DS);
    this.length = count * DS;
    let k = 0;
    for (let i = 0; i < count; i++) {
      const target = (i / count) * total;
      while (cum[k + 1] < target) k++;
      const f = (target - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]);
      const a = raw[k];
      const b = raw[(k + 1) % raw.length];
      this.pts.push({ x: lerp(a[0], b[0], f), z: lerp(a[1], b[1], f), y: 0, tx: 1, tz: 0, hw: LANE, bay: 0, curve: 0 });
    }
    for (let i = 0; i < count; i++) {
      const a = this.pts[(i + count - 1) % count];
      const b = this.pts[(i + 1) % count];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      this.pts[i].tx = (b.x - a.x) / l;
      this.pts[i].tz = (b.z - a.z) / l;
    }
    for (let i = 0; i < count; i++) {
      const a = this.pts[(i + count - 2) % count];
      const b = this.pts[(i + 2) % count];
      this.pts[i].curve = (a.tx * b.tz - a.tz * b.tx) / -(4 * DS);
    }

    for (let i = 0; i < count; i++) {
      const p = this.pts[i];
      const key = this.key(p.x, p.z);
      const list = this.cells.get(key);
      if (list) list.push(i);
      else this.cells.set(key, [i]);
    }

    if (plan) {
      for (const p of this.pts) {
        p.hw=plan.width(p);
        p.y=plan.altitude(p.z);
      }
      for (const [x,z] of plan.stops) this.stops.push(this.project(x,z).s);
      for (const [x,z] of plan.signals) this.signals.push(this.project(x,z).s);
      this.bridge=[Infinity,Infinity];
      return;
    }

    // Elevation: linear between keys, then blurred so slopes are gentle.
    const keys = HEIGHTS.map(([x, z, y]) => ({ s: this.project(x, z).s, y })).sort((a, b) => a.s - b.s);
    let ys = this.pts.map((_, i) => {
      const s = i * DS;
      let j = keys.findIndex((key) => key.s > s);
      if (j < 0) j = 0;
      const b = keys[j];
      const a = keys[(j + keys.length - 1) % keys.length];
      const span = (b.s - a.s + this.length) % this.length;
      const d = (s - a.s + this.length) % this.length;
      return lerp(a.y, b.y, span ? d / span : 0);
    });
    for (let pass = 0; pass < 3; pass++) {
      const R = 11;
      ys = ys.map((_, i) => {
        let sum = 0;
        for (let o = -R; o <= R; o++) sum += ys[(i + o + count) % count];
        return sum / (R * 2 + 1);
      });
    }
    ys.forEach((y, i) => (this.pts[i].y = y));

    for (const st of STOPS) this.stops.push(this.project(st.at[0], st.at[1]).s);
    for (const sg of SIGNALS) this.signals.push(this.project(sg[0], sg[1]).s);
    for (const cm of CAMERAS) this.cameras.push(this.project(cm[0], cm[1]).s);
    this.bridge = [this.project(375, BRIDGE_Z[0]).s, this.project(375, BRIDGE_Z[1]).s];

    this.pts.forEach((p, i) => {
      const s = i * DS;
      // The bridge opens out to two lanes each way.
      const wide = smooth(this.bridge[0] - 22, this.bridge[0] + 10, s) * (1 - smooth(this.bridge[1] - 30, this.bridge[1] + 4, s));
      // Tight corners get extra width for the long wheelbase.
      let bend = 0;
      for (let o = -6; o <= 6; o++) bend = Math.max(bend, Math.abs(this.pts[(i + o + count) % count].curve));
      p.hw = LANE + wide * 4 + smooth(0.022, 0.038, bend) * 0.9;
      for (const st of this.stops) {
        const d = Math.abs(this.delta(st, s));
        p.bay = Math.max(p.bay, BAY * (1 - smooth(13, 25, d)));
      }
    });
  }

  private key(x: number, z: number) {
    return (Math.floor(x / 24) + 200) * 1000 + Math.floor(z / 24) + 200;
  }

  /** Signed shortest distance from a to b along the loop. */
  delta(a: number, b: number) {
    let d = (b - a) % this.length;
    if (d > this.length / 2) d -= this.length;
    if (d < -this.length / 2) d += this.length;
    return d;
  }
  wrap(s: number) {
    return ((s % this.length) + this.length) % this.length;
  }
  onBridge(s: number, pad = 0) {
    return s > this.bridge[0] - pad && s < this.bridge[1] + pad;
  }

  at(s: number, out: Sample = {} as Sample): Sample {
    const f = this.wrap(s) / DS;
    const i = Math.floor(f) % this.pts.length;
    const t = f - Math.floor(f);
    const a = this.pts[i];
    const b = this.pts[(i + 1) % this.pts.length];
    out.x = lerp(a.x, b.x, t);
    out.y = lerp(a.y, b.y, t);
    out.z = lerp(a.z, b.z, t);
    const tx = lerp(a.tx, b.tx, t);
    const tz = lerp(a.tz, b.tz, t);
    const l = Math.hypot(tx, tz) || 1;
    out.tx = tx / l;
    out.tz = tz / l;
    out.hw = lerp(a.hw, b.hw, t);
    out.bay = lerp(a.bay, b.bay, t);
    out.curve = lerp(a.curve, b.curve, t);
    return out;
  }

  /** World position at distance s, offset `lat` metres to the right. */
  offset(s: number, lat: number) {
    const p = this.at(s);
    return { x: p.x - p.tz * lat, y: p.y, z: p.z + p.tx * lat, yaw: Math.atan2(-p.tx, -p.tz), p };
  }

  /** Nearest point on the route. Looks only nearby first, then everywhere. */
  project(x: number, z: number, maxDist = Infinity): Projection {
    let best = Infinity;
    let bi = -1;
    const cx = Math.floor(x / 24) + 200;
    const cz = Math.floor(z / 24) + 200;
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const list = this.cells.get((cx + i) * 1000 + cz + j);
        if (!list) continue;
        for (const idx of list) {
          const p = this.pts[idx];
          const d = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d < best) {
            best = d;
            bi = idx;
          }
        }
      }
    }
    if (bi < 0 || best > 48 * 48) {
      if (maxDist <= 48) return { s: 0, lat: Infinity, dist: Infinity };
      for (let idx = 0; idx < this.pts.length; idx++) {
        const p = this.pts[idx];
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best) {
          best = d;
          bi = idx;
        }
      }
    }
    const p = this.pts[bi];
    const dx = x - p.x;
    const dz = z - p.z;
    const along = dx * p.tx + dz * p.tz;
    const lat = -dx * p.tz + dz * p.tx;
    return { s: this.wrap(bi * DS + along), lat, dist: Math.sqrt(best) };
  }

  /** Centre of the traffic lane at s: +1 with the bus, -1 oncoming. */
  lane(s: number, dir: 1 | -1) {
    return dir * (this.at(s).hw - 2.2);
  }
}
