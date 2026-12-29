import { clamp } from '../core/math';

export type Surface = 'masonry' | 'timber' | 'metal' | 'rail' | 'glass' | 'rubber' | 'car';
export interface Fracture {
  /** Irreversible work to detach a prop, in joules, and its loose mass in kg. */
  work: number;
  mass: number;
  kind: 'crate' | 'barrier' | 'cone' | 'bin' | 'hydrant' | 'lamp' | 'pane' | 'bollard';
}
export interface Box {
  surface?: Surface;
  breakable?: Fracture;
  disabled?: boolean;
  x: number;
  z: number;
  hx: number;
  hz: number;
  yaw: number;
}
export interface Hit {
  nx: number;
  nz: number;
  depth: number;
}

const CELL = 20;

/** Rotated boxes and posts on the ground plane, in a coarse grid. */
export class Colliders {
  private grid = new Map<number, Box[]>();
  readonly all: Box[] = [];

  add(b: Box) {
    this.all.push(b);
    const r = Math.hypot(b.hx, b.hz);
    for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++)
      for (let j = Math.floor((b.z - r) / CELL); j <= Math.floor((b.z + r) / CELL); j++) {
        const k = i * 4096 + j;
        const list = this.grid.get(k);
        if (list) list.push(b);
        else this.grid.set(k, [b]);
      }
  }
  // Transient highway works share the district's collision grid. Do
  // not leave invisible walls (or stale proxies) on the following run.
  remove(b: Box) {
    const index = this.all.indexOf(b);
    if (index < 0) return;
    this.all.splice(index, 1);
    const r = Math.hypot(b.hx, b.hz);
    for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++)
      for (let j = Math.floor((b.z - r) / CELL); j <= Math.floor((b.z + r) / CELL); j++) {
        const k = i * 4096 + j;
        const list = this.grid.get(k);
        if (!list) continue;
        const at = list.indexOf(b);
        if (at >= 0) list.splice(at, 1);
        if (!list.length) this.grid.delete(k);
      }
  }
  post(x: number, z: number, r: number, surface: Surface = 'metal') {
    const post: Box = { x, z, hx: r, hz: r, yaw: 0, surface };
    this.add(post);
    return post;
  }

  near(x: number, z: number, r: number) {
    const out = new Set<Box>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
        const list = this.grid.get(i * 4096 + j);
        if (list) for (const b of list) if (!b.disabled) out.add(b);
      }
    return out;
  }

  /** The oriented body has no gaps between the wheels or at the bumpers. */
  contacts(body: Box) {
    const hits: Contact[] = [];
    for (const other of this.near(body.x, body.z, Math.hypot(body.hx, body.hz))) {
      const hit = contact(body, other);
      if (hit) hits.push(hit);
    }
    return hits.sort((a, b) => b.depth - a.depth);
  }

  /** Deepest overlap between a circle and the boxes around it. */
  circle(x: number, z: number, r: number, tallOnly = false): Hit | null {
    let best: Hit | null = null;
    for (const b of this.near(x, z, r)) {
      if (tallOnly && b.breakable && b.breakable.kind !== 'pane' && b.breakable.kind !== 'lamp') continue;
      const hit = discContact(x, z, r, b);
      if (hit && (!best || hit.depth > best.depth)) best = hit;
    }
    return best;
  }

  /** Fraction of the way from a to b that is clear, for the chase camera. */
  sweep(ax: number, az: number, bx: number, bz: number, r: number) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (this.circle(ax + (bx - ax) * t, az + (bz - az) * t, r, true)) return (i - 1) / steps;
    }
    return 1;
  }

  overlaps(a: Box, pad = 0) {
    for (const b of this.near(a.x, a.z, Math.hypot(a.hx, a.hz) + pad + 1)) if (boxesTouch(a, b, pad)) return true;
    return false;
  }
}

/** Circle against an oriented rectangle. Also handles a centre already
 * inside the box by selecting the closest exit face. */
export function discContact(x: number, z: number, r: number, b: Box): Hit | null {
  if (b.disabled) return null;
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  const dx = x - b.x, dz = z - b.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  let ox = lx - clamp(lx, -b.hx, b.hx), oz = lz - clamp(lz, -b.hz, b.hz);
  const d2 = ox * ox + oz * oz;
  if (d2 >= r * r) return null;
  let depth: number;
  if (d2 < 1e-10) {
    const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
    ox = px < pz ? Math.sign(lx) || 1 : 0;
    oz = px < pz ? 0 : Math.sign(lz) || 1;
    depth = r + Math.min(px, pz);
  } else {
    const d = Math.sqrt(d2);
    depth = r - d;
    ox /= d;
    oz /= d;
  }
  return { nx: ox * c + oz * s, nz: -ox * s + oz * c, depth };
}

const boxesTouch = (a: Box, b: Box, pad: number) => {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const rel = q.yaw - p.yaw;
    const rc = Math.abs(Math.cos(rel));
    const rs = Math.abs(Math.sin(rel));
    if (Math.abs(dx * c - dz * s) > p.hx + pad + q.hx * rc + q.hz * rs) return false;
    if (Math.abs(dx * s + dz * c) > p.hz + pad + q.hx * rs + q.hz * rc) return false;
  }
  return true;
};

export interface Contact extends Hit {
  x: number;
  z: number;
  other: Box;
}

/** Separating axes of both rectangles. The normal points from b to a.
 * Use the incident corner (or the midpoint of the two clipped contact
 * faces), rather than the body centre, to obtain the torque arm. */
export function contact(a: Box, b: Box): Contact | null {
  if (a.disabled || b.disabled) return null;
  const dx = a.x - b.x, dz = a.z - b.z;
  const ac = Math.cos(a.yaw), as = Math.sin(a.yaw);
  const bc = Math.cos(b.yaw), bs = Math.sin(b.yaw);
  let depth = Infinity, nx = 0, nz = 0, face = 0;
  const axis = (x: number, z: number) => {
    const ra = Math.abs(x * ac - z * as) * a.hx + Math.abs(x * as + z * ac) * a.hz;
    const rb = Math.abs(x * bc - z * bs) * b.hx + Math.abs(x * bs + z * bc) * b.hz;
    const sep = x * dx + z * dz;
    const d = ra + rb - Math.abs(sep);
    if (d <= 1e-7) return false;
    if (d < depth) {
      depth = d;
      const sign = sep < 0 ? -1 : 1;
      nx = x * sign;
      nz = z * sign;
      face = a.x * nx + a.z * nz - ra + d * .5;
    }
    return true;
  };
  if (!axis(ac, -as) || !axis(as, ac) || !axis(bc, -bs) || !axis(bs, bc)) return null;
  const tx = -nz, tz = nx;
  const ta = a.x * tx + a.z * tz, tb = b.x * tx + b.z * tz;
  const ra = Math.abs(tx * ac - tz * as) * a.hx + Math.abs(tx * as + tz * ac) * a.hz;
  const rb = Math.abs(tx * bc - tz * bs) * b.hx + Math.abs(tx * bs + tz * bc) * b.hz;
  const lo = Math.max(ta - ra, tb - rb), hi = Math.min(ta + ra, tb + rb);
  const corner = (p: Box, t: number, c: number, s: number, side: number) => {
    const u = nx * c - nz * s, v = nx * s + nz * c;
    if (Math.abs(u * v) < .006) return;
    return t + side * (Math.sign(u) * p.hx * (tx * c - tz * s) + Math.sign(v) * p.hz * (tx * s + tz * c));
  };
  const t = clamp(corner(a, ta, ac, as, -1) ?? corner(b, tb, bc, bs, 1) ?? (lo + hi) / 2, lo, hi);
  return { x: nx * face + tx * t, z: nz * face + tz * t, nx, nz, depth, other: b };
}
