import { Vector3 } from 'three';
import { FRONT_DOOR, MID_DOOR, type BusModel, type Seat } from '../bus/model';
import { bench, deck } from '../bus/saloon';
import { aisleBends, saloonLine as center } from '../bus/runner';
import type { Rider } from './rider';
import type { Route } from '../world/route';

export const usesFront = (seat: Seat, access = false) => access || seat.z < -1.6;
// The fully extended plate ends at 2.51 m. Keep the moving surface
// active under the heels until the last step is safely on the pavement.
export const plateEnd = (model?: BusModel) => model?.cabin.userData.ramp === 1 ? 2.69 : undefined;
export interface FrontExit {
  x: number;
  z: number;
  path: Vector3[];
}
// Riders from the third row turn towards the middle doors here. Stay
// between the two seat backs until both shoulders are past them.
export const exitTurn = -.592;

/** Leave room for the queue between the two streams. From the front
 * step pass behind the stop pole. From the centre keep kerbside of
 * the shelter posts. The paving follows the road around the bend. */
export function pavement(route: Route, start: Vector3, front: boolean) {
  const { s } = route.project(start.x, start.z);
  const point = (walk: number, inset: number) => {
    const u = s + (front ? walk : -walk);
    const p = route.at(u);
    const q = route.offset(u, p.hw + p.bay + inset);
    return new Vector3(q.x, q.y + .17, q.z);
  };
  return [
    point(.24, front ? 1.264 : .412),
    point(3.8, front ? 1.28 : .454),
    point(8, front ? 1.327 : 1.097),
    point(13, 1.532),
  ];
}

/** Call the nearest row first at each exit. A quick walker cannot
 * catch a slower one where the aisles merge, even if they stand up
 * on different sides of the centre steps. Preserve time for goodbyes. */
export function departures(riders: Rider[], model?: BusModel) {
  const turns = riders.map(rider => {
    const seat = rider.seat!;
    const front = usesFront(seat, rider.access);
    const path = tripToSeat(seat, front);
    let length = (front ? plateEnd(model) ?? 1.9 : 1.9) - path[0].x;
    for (let i = 1; i < path.length; i++) length += path[i - 1].distanceTo(path[i]);
    return { rider, front, length, delay: 0 };
  }).sort((a, b) => Number(b.front) - Number(a.front) || a.length - b.length);
  let release = .8, next = 0, boarding = .9 + turns.length * .55;
  for (const [i, turn] of turns.entries()) {
    if (turn.front !== turns[i - 1]?.front) next = 0;
    const walk = turn.length / turn.rider.speed;
    turn.delay = Math.max(release, next - walk);
    // Allow a full stride after the first step down. A slower rider
    // must have time to make the turn onto the pavement, too.
    next = turn.delay + walk + Math.max(.64, 1.32 / turn.rider.speed);
    release = turn.delay + .75;
    // Even the quickest new passenger needs over two seconds to
    // reach the centre from the pavement. By then the last rear row
    // must have turned out of the aisle, 1.25 m short of the kerb.
    if (!turn.front) boarding = Math.max(boarding,
      turn.delay + Math.max(0, (turn.length - 1.25) / turn.rider.speed - 2));
  }
  return { turns, boarding };
}

// An open bay beside the luggage on the rear axle takes the aisle a
// handspan to the right. The same path works both ways, including row 11.
export function tripToSeat(seat: Seat, front = true) {
  const { x, z } = seat;
  // Step diagonally out of the window seat behind the centre doors.
  // The first boot clears the rear jamb and its recessed bottom runner.
  const window = z === bench[5] && x > .7;
  const tight = seat.vip || z === bench[6] || z === bench[10];
  const cut = z - (window ? .277 : z === bench[1] ? .241 : z === bench[0] ? .298 : tight ? .216 : .257);
  const step = (x: number, z: number) => new Vector3(x, deck, z);
  const door = front ? FRONT_DOOR : MID_DOOR;
  const corridor = [step(1.032, door.z)];
  if (front) {
    // Pass the register on the door side, then straighten up early
    // enough to miss the knees in the two single seats.
    corridor.push(step(.445, -4.2), step(.303, -3.89), step(.052, -3.637));
    if (cut > -3.281) corridor.push(step(0, -3.388));
  } else if (Math.abs(cut) > 0.29) corridor.push(step(0.087, 0));
  if (!front && cut < -.85) corridor.push(step(0, exitTurn));
  for (const u of aisleBends) if (u + .04 < cut) corridor.push(step(center(u), u));
  corridor.push(step(center(cut), cut));
  // Step across the gap in front of the cushion, facing down the coach,
  // before lowering onto the seat. Never travel along a line of seat backs.
  if (Math.abs(x - center(cut)) > 0.025) corridor.push(step(window ? x - .13 : x, cut));
  corridor.push(step(x, z));
  return corridor;
}
