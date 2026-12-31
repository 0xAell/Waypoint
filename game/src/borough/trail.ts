import type { Point } from './addresses';

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

// The bus waits, so the route the driver actually walked is a valid way
// back. Discard small loops, retaining both sides of every tight corner.
export class Trail {
  private path: Point[] = [];
  private expected = { x: 0, z: 0, passed: 0 };
  reset(p: Point) {
    this.expected.passed = 0;
    this.path = [{ x: p.x, z: p.z }];
  }
  remember(p: Point) {
    this.expected.passed = 0;
    const path = this.path,
      n = path.length;
    if (distance(path[n - 1], p) < 0.18) return;
    for (let j = n - 3; j >= Math.max(0, n - 64); j--) {
      if (distance(path[j], p) < 0.13) {
        path.length = j + 1;
        return;
      }
    }
    path.push({ x: p.x, z: p.z });
  }
  nearby(p: Point, range: number) {
    const list: Point[] = [];
    for (const v of this.path.slice(-128)) if (distance(p, v) < range) list.push(v);
    if (this.path.length > 128 && distance(p, this.path[0]) < range) list.unshift(this.path[0]);
    return list;
  }
  rejoin(goal: Point, via: Point[]) {
    this.expected.passed = 0;
    const i = this.path.lastIndexOf(goal);
    // A newly clear spot on the same step can replace the old endpoint.
    this.path.length = Math.max(0, i);
    for (let k = via.length - 1; k >= 0; k--) this.path.push(via[k]);
  }
  // Preview without consuming the trail. A walker stopped by a passer-by
  // will still have exactly the same corners to negotiate on the next tick.
  preview(p: Point, reach: number, out: Point) {
    out.x = p.x;
    out.z = p.z;
    for (let i = this.path.length - 1; i >= 0 && reach > 0; i--) {
      const goal = this.path[i],
        len = distance(out, goal);
      if (len > reach) {
        out.x += (goal.x - out.x) * (reach / len);
        out.z += (goal.z - out.z) * (reach / len);
        return;
      }
      out.x = goal.x;
      out.z = goal.z;
      reach -= len;
    }
  }
  // Distance to the first usable spot on the route. A shelter can hide
  // the outer part of the door, in which case the feet should not stop
  // at a fixed radius and start up again a few centimetres later.
  until(p: Point, max: number, accept: (q: Point) => boolean) {
    let a = p,
      travel = 0;
    const mid = { x: 0, z: 0 };
    for (let i = this.path.length - 1; i >= 0 && travel < max; i--) {
      const b = this.path[i],
        len = distance(a, b);
      if (accept(b)) {
        let lo = 0,
          hi = 1;
        for (let j = 0; j < 13; j++) {
          const k = (lo + hi) / 2;
          mid.x = a.x + (b.x - a.x) * k;
          mid.z = a.z + (b.z - a.z) * k;
          if (accept(mid)) hi = k;
          else lo = k;
        }
        return travel + hi * len;
      }
      travel += len;
      a = b;
    }
    return Infinity;
  }
  // Spend the unused part of a stride on the next straight. Do not
  // advance the breadcrumb index until collision resolution has succeeded.
  stride(p: Point, length: number) {
    let dx = 0,
      dz = 0;
    this.expected.passed = 0;
    for (let i = this.path.length - 1; i >= 0 && length > 0; i--) {
      const goal = this.path[i];
      const x = goal.x - p.x - dx,
        z = goal.z - p.z - dz;
      const len = Math.hypot(x, z);
      if (len < 0.00001) continue;
      if (dx * x + dz * z < 0.965 * len * Math.hypot(dx, dz)) break;
      const t = Math.min(1, length / len);
      dx += x * t;
      dz += z * t;
      length -= len;
      if (length >= 0) this.expected.passed++;
    }
    this.expected.x = p.x + dx;
    this.expected.z = p.z + dz;
    return [dx, dz];
  }
  next(p: Point) {
    const path = this.path;
    if (this.expected.passed && distance(p, this.expected) < 0.046)
      path.length = Math.max(1, path.length - this.expected.passed);
    this.expected.passed = 0;
    while (path.length > 1 && distance(p, path[path.length - 1]) < 0.046) path.pop();
    return path[path.length - 1];
  }
}
