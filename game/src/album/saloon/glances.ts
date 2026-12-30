import { clamp, smooth } from '../../core/math';
import type { Caption } from '../types';
import markers from './sights.json';

type Turn = { open: number; end: number; quiet: boolean };

/**
 * One reserved moment at the world's main action. Fill long stretches to
 * either side with natural instrumental breaks where possible. If a record
 * has wall-to-wall vocals, the subtitle moves with the passenger's gaze.
 * Compile on a record or timing change, never while moving the lens.
 */
export function passages(number: number, length: number, cues: readonly Caption[], adjust: number): Turn[] {
  if (!(length >= 17 && length <= 3600)) return [];
  const peak = clamp(length * (markers[number - 1]?.[0] ?? 0.47), 9, length - 7);
  const marks: { time: number; freedom: number }[] = [{ time: peak, freedom: 0 }];
  function between(start: number, end: number) {
    const n = Math.ceil((end - start) / 58);
    const step = (end - start) / n;
    const freedom = clamp((step - 23.1) * 0.49, 0, 8.4);
    for (let k = 1; k < n; k++) marks.push({ time: start + k * step, freedom });
  }
  between(0, peak);
  between(peak, length);
  // Clipped to the period in which the scenery is fully visible. Keep
  // a few beats in the seat at both ends of a trip, even without vocals.
  const gaps: { a: number; b: number }[] = [];
  let cursor = 5;
  for (const cue of cues) {
    const at = Math.min(length - 3, cue.start - adjust - 0.25);
    if (at - cursor >= 6.2) gaps.push({ a: cursor, b: at });
    cursor = Math.max(cursor, cue.end - adjust + 0.23);
  }
  if (length - 3 - cursor >= 6.2) gaps.push({ a: cursor, b: length - 3 });
  const plan = marks
    .sort((a, b) => a.time - b.time)
    .map(({ time, freedom }) => {
      let best = -Infinity;
      let pick: Turn = { open: time - 4, end: time + 4, quiet: false };
      for (const { a, b } of gaps) {
        if (a > time + freedom) break;
        if (time - freedom > b) continue;
        const half = Math.min(5.4, (b - a) / 2, freedom ? 5.4 : time - a, freedom ? 5.4 : b - time);
        if (half < 3.08) continue;
        const mid = clamp(time, a + half, b - half);
        const miss = Math.abs(mid - time);
        if (miss > freedom + 0.0001) continue;
        const score = half * 1.5 - miss;
        if (score > best) {
          best = score;
          pick = { open: mid - half, end: mid + half, quiet: true };
        }
      }
      return pick;
    });

  // The first view used to arrive up to a minute after boarding. Let
  // the listener see the TV and the first line, then reveal the world
  // while it is still new. Keep twelve seconds between separate turns.
  const room = Math.min(plan[0].open - 12, 21);
  if (room >= 16) {
    const lead = 8.85;
    const quiet = gaps.find(({a,b})=>Math.min(room,b) - Math.max(lead,a) >= 6.4);
    const open = quiet ? Math.max(lead, quiet.a) : lead;
    const end = Math.min(open + 8.1, room, quiet?.b ?? Infinity);
    plan.unshift({open,end,quiet:!!quiet});
  }
  return plan;
}

export function vista(plan: readonly Turn[], time: number) {
  for (const { open, end } of plan) {
    if (time <= open) return 0;
    if (time >= end) continue;
    return smooth(open, open + 2.36, time) * smooth(end, end - 2.36, time);
  }
  return 0;
}
