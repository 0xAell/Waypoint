import type { Ray } from 'three';
import type { Box } from '../world/colliders';
import { elevation } from '../manhattan/line';
import type { Point } from './addresses';

// Clip the line from the viewer to the paintwork against an oriented
// street fixture. A bench can mask a wheel without hiding a window.
export function screened(ray: Ray, reach: number, b: Box, height = Infinity) {
  if (b.disabled) return false;
  const { origin: o, direction: v } = ray;
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw);
  const x = o.x - b.x,
    z = o.z - b.z;
  let first = 0.035,
    last = reach - 0.018;
  if (height < Infinity) {
    const cap = elevation(b.z) + height;
    if (v.y < -0.0001) first = Math.max(first, (cap - o.y) / v.y);
    else if (v.y > 0.0001) last = Math.min(last, (cap - o.y) / v.y);
    else if (o.y > cap) return false;
  }
  const slab = (at: number, delta: number, size: number) => {
    if (Math.abs(delta) < 1e-8) return Math.abs(at) <= size;
    const a = (-size - at) / delta,
      z = (size - at) / delta;
    first = Math.max(first, Math.min(a, z));
    last = Math.min(last, Math.max(a, z));
    return first <= last;
  };
  return (
    first <= last &&
    slab(x * c - z * s, v.x * c - v.z * s, b.hx) &&
    slab(x * s + z * c, v.x * s + v.z * c, b.hz)
  );
}

export function silhouette(ray: Ray, reach: number, p: Point) {
  const dx = p.x - ray.origin.x,
    dz = p.z - ray.origin.z,
    v = ray.direction;
  const t = (dx * v.x + dz * v.z) / Math.max(1e-6, v.x * v.x + v.z * v.z);
  if (t < 0.08 || t > reach || Math.abs(v.x * dz - v.z * dx) > 0.248) return false;
  const y = ray.origin.y + v.y * t - elevation(p.z);
  return y < 1.934 && y > 0;
}
export function streetHeight(b: Box) {
  switch (b.breakable?.kind) {
    case 'cone':
      return 0.81;
    case 'hydrant':
      return 1.09;
    case 'bin':
    case 'barrier':
    case 'crate':
    case 'bollard':
      return 1.43;
  }
  return b.surface === 'rail' ? 1.36 : Infinity;
}
