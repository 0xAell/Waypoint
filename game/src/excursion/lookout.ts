import { Vector3, type PerspectiveCamera } from 'three';
import type { Game } from '../game';
import { type Route, STOPS } from '../world/route';
import { landmarkPlots } from '../world/landmarks';
import type { Strip } from './negatives';

// At cruising speed this gives over seven seconds to put the brake on.
// The nearest stops are 134 m apart. Always choose the nearest signed bay.
export const zone = 57;
export function atStop(route: Route, s: number) {
  let near = -1,
    limit = zone;
  route.stops.forEach((stop, i) => {
    const delta = Math.abs(route.delta(s, stop));
    if (delta <= limit) {
      near = i;
      limit = delta;
    }
  });
  return near;
}
export function nextStop(route: Route, s: number, strip: Strip, here = -1) {
  let leg = 0,
    metres = Infinity;
  route.stops.forEach((stop, i) => {
    if (i === here || strip[i]) return;
    const d = route.wrap(stop - s);
    if (d < metres) {
      leg = i;
      metres = d;
    }
  });
  return { leg, metres: Math.round(metres) };
}
export const timeOfDay = [
  { label: 'Midnight', light: 0.16, clock: '00:13' },
  { label: 'First light', light: 0.778, clock: '04:31' },
  { label: 'Sunrise', light: 0.911, clock: '05:15' },
  { label: 'Morning', light: 1, clock: '05:45' },
];
export const placeNames = STOPS.map((s) => s.name);
export const ink = 6;
export const lookouts = [
  'Station steps',
  'The climber',
  'Market hall',
  'Down to the wharf',
  'Across the water',
  'Lookout tower',
  'Ranger’s stamp',
  'The fence',
  'Above the treetops',
  'The chapel',
  'The crescent',
];
export const perspectives = ['Street', 'Coach', 'Overhead'] as const;
export type Framing = { angle: number; rise: number; zoom: number };
export const neutralFrame = (): Framing => ({ angle: 0, rise: 0, zoom: 1 });

type Seat = [eye: Vector3, target: Vector3, fov: number];
/** Compose each place from its actual road coordinates. The camera is
 * allowed an elevated view. The bus, traffic and clock hands stay put. */
function viewOf(g: Game, i: number): Seat {
  const route = g.route,
    s = route.stops[i];
  const plots = landmarkPlots(route);
  function way(along: number, right: number, up: number) {
    const { x, y, z } = route.offset(s + along, right);
    return new Vector3(x, y + up, z);
  }
  function roof(site: { x: number; z: number }, up: number) {
    return new Vector3(site.x, route.at(s).y + up, site.z);
  }
  switch (i) {
    case 0:
      return [way(22, -6, 5.5), roof(plots.station, 5.95), 55];
    case 1:
      return [way(16, -5.6, 24), roof(plots.clock, 29), 72];
    case 2:
      return [way(-20, -7, 8.5), way(0, 8, 2.5), 45];
    case 3:
      return [new Vector3(353, 22, 0), new Vector3(292, 5, 57), 37];
    case 4:
      return [way(-14, 17, 24), new Vector3(369, 14, -30), 46];
    case 5:
      return [new Vector3(353, 24, -406), new Vector3(402, 32, -452), 48];
    case 6:
      return [way(-14, -4, 11), way(-2, 21, 3.5), 37];
    case 7:
      return [way(-16, 7.1, 2.4), way(8, 17, 2.9), 35];
    case 8:
      return [new Vector3(-326, 59, -371), new Vector3(-395, 69, -445), 51];
    case 9:
      return [way(17, -4, 12), way(6, 32, 4.6), 35];
    default:
      return [way(37, -5, 15), way(-22, 0, 7), 50];
  }
}

export function frameFor(g: Game, c: PerspectiveCamera, i: number, view: number, { angle, rise, zoom }: Framing) {
  const b = g.bus;
  let [eye, target, fov]: Seat =
    i >= 0 && view === 0 ? viewOf(g, i) : [new Vector3(b.x, b.y, b.z), new Vector3(b.x, b.y + 1.43, b.z), 41];
  if (view === 1 || view === 2 || i < 0) {
    const high = view === 2;
    const a = b.yaw + (high ? -0.39 : -2.66);
    const span = high ? 17 : 13.52;
    eye.x += Math.sin(a) * span;
    eye.z += Math.cos(a) * span;
    eye.y += high ? 18.6 : 2.42;
    target.x += b.fx * 0.57;
    target.z += b.fz * 0.57;
    fov = high ? 44 : 33.3;
  }
  const turn = (angle * Math.PI) / 180;
  if (view === 0 && i >= 0) {
    // Pan from the chosen place on the pavement. Orbiting around a high
    // tower instead can put the camera on the wrong side of a roof.
    const aim = target.sub(eye);
    const phi = Math.atan2(aim.x, aim.z) + turn;
    const span = Math.hypot(aim.x, aim.z);
    aim.x = span * Math.sin(phi);
    aim.z = span * Math.cos(phi);
    target.add(eye);
    c.position.copy(eye);
    c.position.y += rise * 0.18;
  } else {
    const offset = eye.sub(target);
    const flat = Math.hypot(offset.x, offset.z);
    const azimuth = Math.atan2(offset.x, offset.z) + turn;
    offset.x = flat * Math.sin(azimuth);
    offset.z = flat * Math.cos(azimuth);
    offset.y += rise * (view === 1 ? 0.097 : 0.18);
    c.position.copy(target).add(offset);
    // Pull in before a building or lamp. Gain height as the arm shortens
    // so that a coach tight against a wall cannot swallow the camera.
    const space = g.col.sweep(target.x, target.z, c.position.x, c.position.z, 0.29);
    if (space < 1) {
      c.position.lerp(target, 1 - space);
      const d = flat * space;
      const y = Math.sqrt(Math.max(0, flat * flat - d * d));
      c.position.y = target.y + Math.hypot(y, offset.y);
    }
  }
  c.position.y = Math.max(c.position.y, g.terrain.ground(c.position.x, c.position.z) + 0.66);
  c.aspect = 1.6;
  c.fov = (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) / zoom);
  c.lookAt(target);
  c.updateProjectionMatrix();
}
