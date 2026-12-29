import { elevation, half } from '../../manhattan/line';
import type { Lot } from './world';

// Keep this survey independent of the renderer. Both camera modes and the
// scenery use the same stretches of clear water between the two rock faces.
export const sunLot = (p: Lot) => p.i % 6 === 5 || p.i === 78;
export const reedLot = (p: Lot) => p.i % 6 === 2;
export const reedDepth = 13.1;
export const reedOffset = 2.3;
export function reedFocus(p: Lot) {
  const z = p.z + reedOffset;
  return { x: p.centre + p.sign * (half(p.centre) + reedDepth), y: elevation(z) + 1.95, z };
}
