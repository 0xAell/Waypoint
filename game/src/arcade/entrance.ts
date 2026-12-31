import { gallery } from './course.ts';
import { smooth } from '../core/math.ts';
import { aisleX, bendStart, harbourEnd } from '../inside/layout.ts';

// The arcade is indexed by print number. The back of the first bay
// coincides with the far end of the original twelve-row coach's bend.
export const galleryZ = 6;
export const depth = harbourEnd - galleryZ;
export const entranceZ = bendStart - depth;
export const arcadeX = -aisleX(bendStart);

export const depthWeight = (gap: number) => smooth(.012,.68,Math.abs(gap));
export const centreX = (z: number) => aisleX(z + depth) + arcadeX;
export const pathX = (z: number, side: number) => centreX(z) + side;
export const tangent = (z: number) => Math.atan2(centreX(z + .01) - centreX(z - .01), .02);

// A standing eye reads the next metre of the runner as well as the
// one underfoot. A chord eases the shoulders through both ends of a bend.
// Sample by distance, not by time, so a pause or a reversal never drifts.
export function bearing(metres:number) {
  if(metres<0){
    const z=-metres, reach=.85;
    return smooth(-.205,.44,entranceZ-z)*
      Math.atan2(centreX(z+reach)-centreX(z-reach),2*reach);
  }
  const a=gallery(metres-.98),b=gallery(metres+.98);
  return Math.atan2(a.x-b.x,a.z-b.z);
}

// Lateral reach is measured from the carpet, not the coach's rigid axis.
// Keep the walking line inside the toe kicks, flaring into the gallery only
// after the last pot and both sides of the wooden door lining are clear.
export function laneWidth(z: number) {
  const at = entranceZ - z;
  const coach = .105 * (1 - smooth(-.26, .14, at));
  return coach + .155 + .047 * smooth(.15, .68, at) + .155 * smooth(1.64, 2.42, at)
    + .33 * smooth(5.43, 6.44, at) + .843 * smooth(7.16, 9.1, at);
}

// The pin is the middle of the illuminated front, with the walnut shell
// recessed into the left alcove. Its face looks down the aisle at row 11.
export const cabinetX = -1.092;
export const cabinetZ = entranceZ - 1.235;
export const cabinetYaw = .98;
