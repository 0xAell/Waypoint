import type { Box, Contact, Surface } from './colliders';
import { clamp } from '../core/math';

/** Planar rigid body. Coordinates and velocity are world-space SI units.
 * Positive angular velocity turns the nose towards the driver's left. */
export interface Body extends Box {
  vx: number;
  vz: number;
  spin: number;
  mass: number;
  inertia: number;
}

export interface TrimLoss {
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  rear: boolean;
}

export interface Impact extends Contact {
  trim?: TrimLoss[];
  surface: Surface;
  closing: number;
  impulse: number;
  energy: number;
  broken: boolean;
  /** Approximate change of speed felt at the point of contact. */
  severity: number;
  lx: number;
  lz: number;
}

const materials: Record<Surface, [number, number]> = {
  // restitution, friction
  masonry: [.06, .54], timber: [.12, .38], metal: [.15, .34],
  rail: [.09, .19], glass: [.04, .2], rubber: [.36, .62], car: [.13, .37],
};

/** Solve a contact at its actual lever arm. Relative velocity includes
 * rotation, so a sweeping tail can make contact even at low forward speed.
 * A missing second body represents a fixed obstacle. */
export function resolve(a: Body, hit: Contact, b?: Body): Impact | undefined {
  const { nx, nz, x, z, other } = hit;
  if (other.disabled) return;
  const ax = x - a.x, az = z - a.z;
  const bx = x - other.x, bz = z - other.z;
  const ia = 1 / a.mass, ib = b ? 1 / b.mass : 0;
  const ja = 1 / a.inertia, jb = b ? 1 / b.inertia : 0;
  const ka = az * nx - ax * nz, kb = bz * nx - bx * nz;
  const weight = ia + ib + ka * ka * ja + kb * kb * jb;
  if (weight < 1e-12 || ia + ib === 0) return;
  const relX = () => a.vx + a.spin * az - (b ? b.vx + b.spin * bz : 0);
  const relZ = () => a.vz - a.spin * ax - (b ? b.vz - b.spin * bx : 0);
  const closing = -(relX() * nx + relZ() * nz);
  const energy = Math.max(0, closing) ** 2 / (2 * weight);
  const prop = other.breakable;
  const broken = !!prop && energy >= prop.work;
  if (broken) other.disabled = true;
  else {
    // Split penetration by inverse mass without injecting kinetic energy.
    const correction = (hit.depth + .0001) / (ia + ib);
    a.x += nx * correction * ia;
    a.z += nz * correction * ia;
    if (b) {
      b.x -= nx * correction * ib;
      b.z -= nz * correction * ib;
    }
  }
  if (closing <= 0) return;
  const surface = b ? 'car' : other.surface ?? 'masonry';
  const [restitution, friction] = materials[surface];
  let impulse = (1 + (closing > 1 ? restitution : 0)) * closing / weight;
  if (broken && prop) {
    // Remove fracture work first. Only the freed mass needs accelerating.
    const remaining = Math.sqrt(Math.max(0, closing ** 2 - 2 * prop.work * weight));
    impulse = (closing - remaining) / weight + remaining / (weight + 1 / prop.mass);
  }
  const apply = (jx: number, jz: number) => {
    a.vx += jx * ia;
    a.vz += jz * ia;
    a.spin += (az * jx - ax * jz) * ja;
    if (b) {
      b.vx -= jx * ib;
      b.vz -= jz * ib;
      b.spin -= (bz * jx - bx * jz) * jb;
    }
  };
  apply(nx * impulse, nz * impulse);
  const ta = -az * nz - ax * nx, tb = -bz * nz - bx * nx;
  const tangent = (relX() * nz - relZ() * nx) / (ia + ib + ta * ta * ja + tb * tb * jb);
  const slide = clamp(tangent, -friction * impulse, friction * impulse);
  apply(-nz * slide, nx * slide);
  if (closing < .65 && !broken) return;
  const c = Math.cos(a.yaw), s = Math.sin(a.yaw);
  return { ...hit, surface, closing, impulse, energy, broken,
    severity: impulse * (ia + ka * ka * ja), lx: ax * c - az * s, lz: ax * s + az * c };
}
