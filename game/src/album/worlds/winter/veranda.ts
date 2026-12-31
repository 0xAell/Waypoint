import * as T from 'three';
import { remember } from '../../../borough/rest';
import { clamp, lerp } from '../../../core/math';
import type { Box } from '../../../world/colliders';
import { pavedReach, type Keepsake } from '../platform';
import { pin } from '../world';
import { point, coords, snowAt } from '../post/grounds';
import { lawn } from '../post/lawns';

// x is along the avenue, positive z towards the bus. One shared datum
// across the boards and the water. The first planks meet the slope at
// each foot of the ramp, including the high end of the block.
export const start = pavedReach,
  landing = 7.18,
  rail = 10.45,
  reach = 10.32;
export const radius = 5.91,
  centre = rail + radius;
export const deck = Math.max(snowAt(lawn.u - reach, 4), snowAt(lawn.u + reach, 4)) + 0.067;
export const surfaceY = deck - 0.063;
export const rampHeight = (x: number, d: number) =>
  lerp(snowAt(lawn.u + x, 4), deck, clamp((d - start) / (landing - start), 0, 1));
export const seats = [-6.8, 6.8] as const;
export const bench = { d: 7.83, half: 1.392, depth: 0.329, height: 0.464 };
export const origin = point(lawn.u, centre);
export const atGarden = (x = 0, y = 0, z = 0, a = 0) =>
  pin(origin.x + z, deck + y, origin.z - x, Math.PI / 2 + a);
export const inGallery = (u: number, d: number) =>
  Math.abs(u - lawn.u) <= reach + 0.132 && d >= start - 0.16 && d <= rail + 0.16;
const obstacle = (x: number, d: number, half: number, depth: number): Box => ({
  ...point(lawn.u + x, d),
  hx: depth,
  hz: half,
  yaw: 0,
  surface: 'timber',
});

export class Veranda {
  readonly walls: Box[] = [obstacle(0, rail, reach + 0.095, 0.097)];
  private readonly bays = seats.map(x => {
    const seat = obstacle(x, bench.d, bench.half, bench.depth);
    this.walls.push(seat);
    remember(seat, -Math.PI / 2, bench.height, bench.half, bench.depth);
    const volume = new T.Box3().setFromCenterAndSize(
      new T.Vector3(seat.x, deck + 0.583, seat.z),
      new T.Vector3(2 * bench.depth, 1.01, 2 * bench.half),
    );
    const target: Keepsake = { visit: 'rink bench', seat };
    return { volume, target };
  });
  private readonly hit = new T.Vector3();
  constructor() {
    const foot = start + 0.36;
    for (const s of [-1, 1])
      this.walls.push(obstacle(s * reach, 0.5 * (rail + foot), 0.106, (rail - foot) * 0.5));
  }
  contains(u: number, d: number) {
    return inGallery(u, d);
  }
  level(x: number, z: number) {
    const u = origin.z - z,
      d = centre + origin.x - x;
    if (inGallery(u + lawn.u, d)) return rampHeight(u, d);
  }
  near(x: number, z: number, pad: number) {
    if (
      Math.abs(z - origin.z) > reach + pad + 0.25 ||
      x < origin.x + radius - pad - 0.25 ||
      x > origin.x + centre - start + pad
    )
      return;
    return this.walls.filter(b => Math.abs(x - b.x) <= pad + b.hx && Math.abs(z - b.z) <= pad + b.hz);
  }
  pick(ray: T.Ray) {
    const { u, d } = coords(ray.origin);
    if (!inGallery(u, d)) return;
    for (const { target, volume } of this.bays) {
      if (
        ray.intersectBox(volume, this.hit) &&
        this.hit.distanceTo(ray.origin) < 2.45 &&
        d > bench.d + bench.depth + 0.216
      )
        return target;
    }
  }
}
