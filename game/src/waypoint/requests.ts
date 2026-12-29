import { Rng } from '../core/math';
import type { Duty } from '../manhattan/duty';
import routes from './routes.json';

/** A regular may tell Evelyn about a stop on a different timetable. One
 * independent draw per dispatch. Never draw again because a curb was missed.
 * All four piles contain actual boarding guests. They are filed by the
 * *city's* conditions, so the setting changes as the passenger gets on. */
export const piles = [
  [82, 85, 75, 14, 36, 63, 68], // Afternoon errands and connections
  [98, 1, 90, 101, 107, 71, 65], // Wet windows, ferries, the sea
  [119, 9, 5, 39, 105, 93, 114], // Night sky and the last dance
  [120, 117, 109, 52, 47, 78, 88, 43], // Morning snow, food, calendars
] as const;
const portraits = new Set(routes.filter((r) => r.visitor).map((r) => r.number));
type Run = Pick<Duty, 'seed' | 'sky' | 'rest' | 'connection' | 'slot'> & {
  notes: { kind: string };
  voyage: { choice: string; plan: { kind: string | null } };
};
export interface Request {
  readonly call: number;
  readonly rank: readonly number[];
}
export function passengerRequest(run: Run): Request | undefined {
  if (
    run.rest ||
    run.connection ||
    run.slot !== undefined ||
    run.notes.kind !== 'quiet' ||
    run.voyage.choice !== 'chance' ||
    run.voyage.plan.kind !== null
  )
    return;
  const draw = new Rng(run.seed ^ 0x330de73b);
  const candidates = piles[run.sky];
  if (!candidates || !draw.chance(0.27)) return;
  const first = draw.int(0, candidates.length - 1);
  return {
    call: draw.int(1, 2),
    rank: [...candidates.slice(first), ...candidates.slice(0, first)].filter((n) => portraits.has(n)),
  };
}

/** Do not start a long record at a short headway. Allow a reserve for the
 * fade, a miss, the bus running early and a passenger walking to a seat.
 * One familiar short request can make the Limited timetable as well. */
export function pickRequest(
  offer: Request,
  remaining: number,
  visits: readonly number[],
  length: (n: number) => number,
  available: (n: number) => boolean,
) {
  if (!Number.isFinite(remaining)) return;
  const plays = (n: number) => {
    if (!available(n)) return false;
    const duration = length(n);
    return Number.isFinite(duration) && duration > 0 && duration + 37 <= remaining * 0.88;
  };
  const options = offer.rank.filter(plays);
  return options.find((n) => !visits.includes(n)) ?? options[0] ?? (plays(82) ? 82 : undefined);
}
