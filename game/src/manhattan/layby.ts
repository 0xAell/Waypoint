import { stepWell } from '../borough/landing';
import { crossStreet } from '../borough/addresses';
import type { Duty } from './duty';
import { brakingPoint } from './driveline';
import { latitude, width } from './line';

// A private walk is never a passenger call. This is the test for the road
// itself, before checking the bus's actual pose and the space by the door.
export function clearCurb(d: Duty, s: number, z: number, margin = 0) {
  const r = d.route;
  const n = crossStreet(z);
  return (
    Math.abs(r.at(s).tx) <= 0.001 &&
    Math.abs(z - latitude(n)) >= width(n) + 9 + margin &&
    !r.stops.some(stop => Math.abs(r.delta(s, stop)) < 9 + margin) &&
    (!d.works || Math.abs(d.works.progress(s)) > 74)
  );
}

/** Find a comfortable place to draw alongside. A driver already turning or
 * nearing the next regular stop should finish that manoeuvre instead. */
export function nextCurb(d: Duty) {
  const r = d.route,
    b = d.bus;
  if (
    b.v < -0.04 ||
    Math.abs(r.at(d.s).tx) > 0.001 ||
    d.rolling ||
    d.stop.clear
  )
    return;
  const v = Math.max(0, b.v);
  // Leave room to steer in, straighten the back axle and run a graduated
  // brake application. Bad weather or a full load must not force a hard stop.
  const first = Math.max(
    20,
    brakingPoint(v, b.wetness) + 4,
    (v * v) / 2.78 + v * 0.58 + 3,
  );
  const limit = Math.min(105, r.delta(d.s, d.stop.s) - 26);
  for (let metres = first; metres <= limit; metres += 1) {
    const s = r.wrap(d.s + metres);
    const p = r.at(s);
    if (Math.abs(p.tx) > 0.001) break;
    if (!clearCurb(d, s, p.z, 5)) continue;
    if (
      Math.abs(r.at(s - 11).tx) > 0.001 ||
      Math.abs(r.at(s + 11).tx) > 0.001
    )
      continue;
    // A destination on this very stretch of kerb may be just ahead.
    // Place the front step at its entrance if the same safety checks
    // still pass. Never shorten the braking run to make a prettier stop.
    const stop = d.voyage?.performance?.worlds?.outing?.stop;
    if (stop) {
      const ahead = (stop.z - p.z) * p.tz + stepWell + 0.35;
      const along = r.wrap(s + ahead);
      const candidate = r.at(along);
      const atKerb = candidate.x - candidate.tz * candidate.hw;
      if (
        ahead > 0 &&
        ahead <= 9 &&
        metres + ahead <= limit &&
        Math.abs(atKerb - stop.x) < 0.21 &&
        candidate.tz * p.tz > 0.999 &&
        clearCurb(d, along, candidate.z, 5) &&
        Math.abs(r.at(along - 11).tx) <= 0.001 &&
        Math.abs(r.at(along + 11).tx) <= 0.001
      )
        return along;
    }
    return s;
  }
}
