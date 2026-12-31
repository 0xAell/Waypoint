import { lerp, smooth } from './math.ts';

/** A footfall is still in progress when the last row passes behind us.
 * Positive along goes towards the pantry. Positive across is the right
 * side of the carpet when facing that way. */
export interface Stride {
  along: number;
  across: number;
  metres: number;
  heel: number;
}

export const bob = (distance: number, speed: number) =>
  Math.sin(distance * 5.1) * .012 * Math.min(1, speed * .64);

// Keep the same glass on both sides of the last seat, even on tablets
// where adding or hiding a browser bar can change the aspect quite a bit.
const narrowLens = (aspect: number) => smooth(1.12, .78, aspect);
export const aisleLens = (aspect: number) => lerp(73, 91, narrowLens(aspect));
