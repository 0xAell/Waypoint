import type { Box, Contact } from './colliders';
import type { Route } from './route';

const rail: Box = { x: 0, z: 0, hx: 0, hz: 0, yaw: 0, surface: 'rail' };

/** Follow the bridge continuously, testing actual corners. Each correction
 * moves the body, so compute subsequent points after solving the last one. */
export function guardRail(body: Box, route: Route, respond: (hit: Contact) => void) {
  const pr = route.project(body.x, body.z, 40);
  if (!route.onBridge(pr.s, 12) || pr.dist > 20) return;
  const c = Math.cos(body.yaw), s = Math.sin(body.yaw);
  for (const z of [-body.hz, body.hz]) for (const x of [-body.hx, body.hx]) {
    const px = body.x + x * c + z * s, pz = body.z - x * s + z * c;
    const q = route.project(px, pz, 40);
    if (!route.onBridge(q.s, 4)) continue;
    const r = route.at(q.s);
    const depth = Math.abs(q.lat) - (r.hw + .22);
    if (depth <= 0) continue;
    const sign = Math.sign(q.lat);
    respond({ x: px, z: pz, nx: r.tz * sign, nz: -r.tx * sign, depth, other: rail });
  }
}
