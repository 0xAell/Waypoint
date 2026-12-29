import type { BusPhysics } from '../bus/physics';
import { clamp } from '../core/math';
import type { Duty } from './duty';
import { shoeForce } from './driveline';
import { FT } from './line';

// A cue for a human, separate from the instructor's pedal envelope.
// 0.8 s to move a foot and let the air chambers fill. Aim for a 31%
// treadle application. Don't count on the auxiliary retarder or regen.
export function brakeCue(b: Pick<BusPhysics, 'v' | 'wetness' | 'mass' | 'pitch'>, fade: number) {
  const v = Math.max(0, b.v);
  const available = (0.31 * shoeForce(b.mass, b.wetness) * fade) / b.mass;
  const deceleration = clamp(available + Math.sin(b.pitch) * 9.81, 0.75, 2.35);
  return (v * v) / (2 * deceleration) + v * 0.8 + 0.9;
}

function inches(m: number) {
  if (m < -0.07) return 'Over';
  if (m > 2.5) return '>8 ft';
  if (m > 1) return (m * FT).toFixed(1) + ' ft';
  return Math.max(0, Math.round(m * FT * 12)) + ' in';
}

// Match the landing test at both passenger thresholds. A good length
// alone says nothing about the step gap or an obstruction at the door.
export function approachCard(g: Duty['gap']) {
  const m = g.longitudinal;
  if (m > 17 || m < -9) return;
  const ft = Math.round(Math.abs(m) * FT);
  const mark = ft === 0 ? 'At mark' : ft + (m < 0 ? ' ft past' : ' ft to go');
  const shade = g.blocked ? 'blocked' : !g.parallel ? 'wide' : !g.aligned ? 'outside' : g.exact ? 'exact' : 'in';
  return {
    mark,
    shade,
    front: inches(g.f),
    rear: inches(g.q),
    pointer: Math.round(100 * clamp(50 - m * 4, 1, 99)) / 100,
  };
}

// The second door press is an instruction to close as soon as the
// step is clear. Leave it to the driver but flag the timetable risk
// before the last person sits, even during a boarding report.
export function departureAdvice(
  d: Pick<Duty, 'queued' | 'holdUntil' | 'report' | 'reportTime' | 'coach'>,
  touch: boolean,
) {
  const use = touch ? 'Doors' : 'E';
  if (d.holdUntil) {
    if (d.queued) return 'Early close · ' + use + ' to cancel';
    if (d.coach.clear) return 'Wait · ' + use + ' would close early';
    return 'Hold ' + d.holdUntil + 's before closing';
  }
  if (d.reportTime > 0) return d.report;
  if (d.queued) return 'Will close when clear';
  return d.coach.clear ? use + ' to close · ' + (touch ? 'Aisle' : 'B') + ' to walk' : use + ' to queue closing';
}
