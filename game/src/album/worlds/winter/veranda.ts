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

// The bench faces the water. Follow the same walkable boards as the
// player, around the nearest end, and use the ordinary seat interaction.
const approach = (x: number, settle: Keepsake): Keepsake => ({
  visit: settle.visit,
  walk(from) {
    const { u, d } = coords(from),
      delta = u - lawn.u - x;
    const end = point(lawn.u + x, bench.d + 1.08),
      via = [];
    if (d < bench.d + 0.601) {
      const turn = lawn.u + x + Math.sign(delta || -x) * (bench.half + 0.684);
      if (d < bench.d - 0.58 && Math.abs(delta) < bench.half + 0.68)
        via.push(point(turn, Math.min(bench.d - 0.786, Math.max(bench.d - 1.36, d))));
      via.push(point(turn, bench.d + 1.08));
    }
    via.push(end);
    return { end, via, settle };
  },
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
    return { volume, target, approach: approach(x, target) };
  });
  private readonly views: Keepsake[] = Array.from({ length: 9 }, (_, i) => {
    const end = point(lawn.u + i - 4, rail - 0.87);
    return { visit: 'ice garden', walk: () => ({ end, via: [end], look: Math.PI / 2 }) };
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
    const x = u - lawn.u;
    if (d < 0.2 || d >= rail || Math.abs(x) > reach - 0.36) return;
    for (const { target, approach, volume } of this.bays) {
      if (!ray.intersectBox(volume, this.hit) || this.hit.distanceTo(ray.origin) > 9.65) continue;
      const seat = target.seat!;
      if (d > bench.d + 0.596 && d < bench.d + 1.85 && Math.abs(ray.origin.z - seat.z) < 1.38) return target;
      return approach;
    }
    if (d >= rail - 1.61 || Math.abs(x) > 4.56 || ray.direction.x > -0.44) return;
    const t = (d - rail) / ray.direction.x;
    const rim = x - t * ray.direction.z;
    const y = ray.origin.y + t * ray.direction.y - deck;
    if (Math.abs(rim) > 5.13 || y < -0.12 || y > 1.26) return;
    return this.views[clamp(Math.round(rim) + 4, 0, 8)];
  }
}
