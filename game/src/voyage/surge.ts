import type { BusPhysics } from '../bus/physics';
import { smooth } from '../core/math';
import { FIFTH, MADISON, latitude, width } from '../manhattan/line';

/** Floodwater runs along the two avenues and up their cross streets.
 * Sample the same footprint for tyres, causeways and foot passengers. */
export function crossCut(z: number) {
  let best = Infinity;
  for (let n = 57; n <= 97; n++) {
    const delta = latitude(n) - z;
    if (delta < -30) break;
    if (delta > 30) continue;
    best = Math.min(best, Math.abs(delta) - width(n));
  }
  return Math.min(16, best);
}
export function shore(x: number, cut: number) {
  const avenues = Math.min(Math.abs(x - FIFTH) - 7, Math.abs(x - MADISON) - 8);
  return Math.min(avenues, Math.max(cut, FIFTH - x - 7, x - MADISON - 8));
}
export function floodAt(bus: BusPhysics, x: number, z: number) {
  const k = bus.keel;
  if (!k || k.depth < 0.001) return 0;
  const r = Math.hypot(x - bus.x, z - bus.z);
  if (r > 69) return 0;
  const road = 1 - smooth(-0.03, 0.12, shore(x, crossCut(z)));
  const volume = road * (1 - smooth(36, 69, r));
  return k.depth * volume;
}
