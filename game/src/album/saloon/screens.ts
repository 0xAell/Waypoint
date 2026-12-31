import type { Seat } from '../../bus/model';
import { bench } from '../../bus/saloon';

// Centre of the lit glass in bus-local metres. The left rack is continuous
// above the centre bay. There is no right rack over the door mechanism.
export const screens = [-1, 1].flatMap(side =>
  (side < 0 ? [-2.4, -.645, .94, 3.36] : [-2.4, .94, 3.36])
    .map(z => ({ x: side * .777, y: 2.244, z } as const)),
);

type Place = Pick<Seat, 'x' | 'z'>;

export function screenFor(seat: Place) {
  const side = seat.x > 0 ? 1 : -1;
  let ahead;
  for (const p of screens) {
    if (p.x * side <= 0) continue;
    if (p.z >= seat.z - .24) return ahead ?? p;
    ahead = p;
  }
  return ahead!;
}

const order = new Map<number, number>([4, 6, 2, 9, 10, 1, 5, 3].map((row, i) => [bench[row], i * .4]));

export function windowSeat(seats: Seat[], current?: Seat, side?: -1 | 1, near?: Seat) {
  const preferred = side ?? (near ? -Math.sign(near.x) : -1);
  const rank = (s: Seat) => {
    if (near && s.z === near.z && s.x * preferred > 0) return -1;
    const across = near ? Math.abs(near.z - s.z) * 3 : 0;
    const shared = seats.some(p => p !== s && p.x * s.x > 0 && p.z === s.z && (p.taken || p.visitor));
    return across + (order.get(s.z) ?? 4) + (shared ? 5 : 0) + (preferred * s.x < 0 ? .5 : 0);
  };
  return seats
    .filter(s => Math.abs(s.x) > .7 && s.z > screenFor(s).z && (!side || s.x * side > 0) && !s.taken && !s.stowed && (!s.visitor || s === current))
    .sort((a, b) => rank(a) - rank(b))[0];
}
