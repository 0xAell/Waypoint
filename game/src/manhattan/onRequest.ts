import { Rng } from '../core/math';
import type { Fare } from './schedule';

/** Generate the day's actual demand once. Every stop in this set stays in
 * the survey, on its pole and on the working timetable. No passenger is
 * ever asked to wait at a stop the bus has already decided to ignore. */
export function requestList(bookings: Fare[], count: number, seed: number) {
  const dice = new Rng(seed ^ 0x30126357);
  const guest = bookings.find((p) => p.guest);
  // Preserve the terminal, last two pickups, any overnight visitor and
  // the stop either side of every express leg. A driver's next braking
  // point stays unambiguous, including on the short loop.
  const pool = Array.from({ length: count - 3 }, (_, i) => i + 1).filter((i) => i !== guest?.from && i !== guest?.to);
  const quiet = new Set<number>();
  for (const { i } of pool.map((i) => ({ i, k: dice.next() })).sort((a, b) => a.k - b.k)) {
    if (quiet.size >= Math.floor(count * 0.275)) break;
    if (!quiet.has(i - 1) && !quiet.has(i + 1)) quiet.add(i);
  }
  const carry = bookings.filter((p) => !quiet.has(p.from)).map((p) => (quiet.has(p.to) ? { ...p, to: p.to + 1 } : p));
  // Also create real discharge-only calls. A passenger asking to alight
  // matters just as much as a hand on the pavement.
  const arrivals = pool.filter((i) => !quiet.has(i) && carry.some((p) => p.to === i));
  if (!arrivals.length) return carry;
  const setDown = dice.pick(arrivals);
  return carry.filter((p) => p.from !== setDown);
}

/** Comfortable decision distance with margin for the pneumatic lag.
 * A late request stays in the queue for the following signed stop. */
export function requestDistance(v: number, slippery: boolean) {
  const speed = Math.max(0, v);
  return 0.89 + speed * 0.95 + (speed * speed) / (slippery ? 2.66 : 3.12);
}
