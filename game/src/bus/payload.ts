import { smooth } from '../core/math';

// One fare, with clothes and a bag. Identical design loads keep the
// simulated weight independent of the appearance of each passenger.
export const fareKg = 76;

/** First moments in kg·m and polar moment in kg·m², around the body
 * datum between the axles. Walkers contribute only the share actually
 * borne by the coach. A deployed plate is supported at its other end. */
export class Payload {
  total = 0;
  across = 0;
  aft = 0;
  inertia = 0;
  reset() {
    this.total = this.across = this.aft = this.inertia = 0;
  }
  add(x: number, z: number, share = 1) {
    const kg = share * fareKg;
    this.total += share;
    this.across += kg * x;
    this.aft += kg * z;
    this.inertia += kg * (x * x + z * z);
  }
  walker(x: number, z: number, onBridge: boolean) {
    const share = onBridge ? 1 - smooth(1.17, 2.51, x) : 1 - smooth(0.983, 1.53, x);
    if (share > 0) this.add(x, z, share);
  }
}
