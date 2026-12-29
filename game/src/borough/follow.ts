import type { Vector3 } from 'three';
import { smooth } from '../core/math';
import type { Duty } from '../manhattan/duty';

/**
 * Keep the normal follow shot on the traffic side of the avenue lights.
 * Individual posts pass several times per block. Following their continuous
 * kerb line avoids weaving between them. Ease out for a deliberate orbit
 * or an off-route manoeuvre, with no changes to the player's drag.
 */
export function followEye(
  eye: Vector3, { route, s, bus }: Pick<Duty, 'route' | 's' | 'bus'>, pan: number, reach: number, height: number,
) {
  const facing = Math.cos(pan);
  if (facing <= .45) return;
  const p = route.at(s);
  const aligned = bus.fx * p.tx + bus.fz * p.tz;
  const weight = smooth(.3, .93, Math.abs(aligned)) * smooth(p.hw + 4, p.hw, Math.hypot(bus.x - p.x, bus.z - p.z));
  if (!weight) return;
  // On a turn the camera and coach may be on different streets. Project
  // the neutral boom onto the road. The guide stays in place as the player
  // pans, so the orbit cannot push its own boundary back on a bend.
  const x = bus.x - reach * bus.fx, z = bus.z - reach * bus.fz;
  let distance = s + (x - p.x) * p.tx + (z - p.z) * p.tz;
  for (let i = 0; i < 4; i++) {
    route.at(distance, p);
    distance += .6 * ((x - p.x) * p.tx + (z - p.z) * p.tz);
  }
  route.at(distance, p);
  // Keep the same side of the coach as the reference after a U-turn.
  const direction = Math.sign(aligned), tx = p.tx * direction, tz = p.tz * direction;
  // Body roll changes the horizontal projection of the boom. Work on a
  // circle of fixed radius, then transfer the rotation to the pitched arm.
  const dx = eye.x - bus.x, dz = eye.z - bus.z;
  const scale = reach / Math.max(.01, Math.hypot(dx, dz));
  const across = (-dx * tz + dz * tx) * scale;
  const aft = -(dx * tx + dz * tz) * scale;
  const limit = p.hw - .62 - 2.43 * smooth(6.84, 8.1, height);
  const pivot = -(bus.x - p.x) * tz + (bus.z - p.z) * tx;
  const offset = across + pivot;
  // Compress the last 80 cm progressively, including the portion of the
  // boom that would otherwise intersect a luminaire on a high-angle view.
  const over = Math.max(0, Math.abs(offset) - limit + .8);
  if (aft <= 0 || !over) return;
  // On a bend a drag away from the kerb can still leave the eye outside
  // it. Releasing the guide too early then pulls against the drag. Hold it
  // longer in that direction, still fading to free orbit at the same yaw.
  const release = smooth(.45, Math.sin(pan) * offset < 0 ? .7 : .932, facing);
  // If a sharp turn puts either end of the neutral boom more than half a
  // radius outside the safe strip, ease the guide's leverage. This depends
  // only on street geometry, so dragging cannot move the threshold.
  const neutral = -(x - p.x) * tz + (z - p.z) * tx;
  const excess = Math.max(Math.abs(pivot), Math.abs(neutral)) - limit;
  const leverage = 1 - .75 * smooth(.5 * reach, reach, excess);
  const bank = weight * release * leverage * smooth(0, 9, aft) * Math.sign(offset) * over * over / (over + .8);
  const next = across - bank;
  const extra = Math.sqrt(Math.max(0, reach * reach - next * next)) - aft;
  eye.x += (bank * tz - extra * tx) / scale;
  eye.z -= (bank * tx + extra * tz) / scale;
}
