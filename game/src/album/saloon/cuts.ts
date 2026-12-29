import { clamp } from '../../core/math';
import type { Caption } from '../types';
import markers from './sights.json';
import { miniature, reprises, type Detail } from './inserts';

export type Shot = {
  start: number;
  end: number;
  kind: 'front' | 'bridge' | 'march' | 'portrait' | 'visitor' | 'street' | 'flight' | 'lift' | 'drift' | 'land';
  side: number;
  detail?: Detail;
};
const rhythm = [
  'bridge',
  'visitor',
  'front',
  'march',
  'street',
  'bridge',
  'visitor',
  'march',
  'front',
  'street',
] as const;

// The film is edited on the same absolute clock as the two displays. Keep
// the reading view for most of the trip. Where the song permits, cut on
// the beginning of a new sentence, never just before a word in the same line.
export function edit(number: number, length: number, cues: readonly Caption[], offset: number): Shot[] {
  if (!(length >= 19 && length <= 3600)) return [];
  const plan: Shot[] = [];
  const border = 8.64;
  const peak = clamp((markers[number - 1]?.[0] ?? 0.53) * length, border, length - border);
  const hold = clamp(length * 0.065, 5.45, 8.75) * 0.5;
  const key: Shot = { start: peak - hold, end: peak + hold, kind: 'portrait', side: number % 2 ? 1 : -1 };
  let index = 0;
  let line = 0;
  const snap = (at: number, freedom: number) => {
    const start = at - freedom;
    while (line < cues.length && cues[line].start - offset < start) line++;
    let best = at,
      distance = freedom;
    for (let k = line; k < cues.length; k++) {
      const t = cues[k].start - offset;
      if (t - at > freedom) break;
      if (Math.abs(t - at) < distance) {
        distance = Math.abs(t - at);
        best = t;
      }
    }
    return best;
  };
  function around(from: number, to: number) {
    const span = to - from;
    if (span < 14.3) return;
    const n = Math.max(1, Math.round(span / 23.8));
    const bar = span / n;
    for (let i = 0; i < n; i++, index++) {
      const at = from + (i + 0.5) * bar;
      const kind = rhythm[(number * 3 + index) % rhythm.length];
      const w = clamp(bar * 0.39 + (kind === 'street' ? 0.21 : kind === 'visitor' ? -0.54 : 0), 4.4, 9.85);
      const room = Math.min(1.45, (bar - w) / 2 - 4.16);
      const start = snap(at - w * 0.5, room);
      const end = clamp(snap(at + w * 0.5, room), start + 4.12, start + 10.76);
      plan.push({ start, end, kind, side: (index + number) % 2 === 0 ? -1 : 1 });
    }
  }
  // Match a world and its miniature when the two gestures coincide.
  // Elsewhere, enter on the visitor's face and then cut to their hands.
  // Only the reading intervals may move with a change of subtitle timing.
  const mark = miniature(number, length);
  let separate: Shot | undefined;
  if (mark) {
    const { at, lens } = mark;
    const delta = at - peak;
    if (Math.abs(delta) < 12) {
      // Keep the wide side of the cut at least four seconds long.
      const early = delta < 0;
      const outside = clamp(Math.abs(delta) + 1.92, 5.12, 8.17);
      const inside = Math.min(5.12, 10.8 - outside);
      key.start = peak - (early ? outside : inside);
      key.end = peak + (early ? inside : outside);
      const pivot = early ? key.start + 5.94 : key.end - 5.94;
      key.detail = { start: early ? key.start : pivot, end: early ? pivot : key.end, lens };
    } else {
      const start = at - 5.18,
        end = at + 2.78;
      separate = { start, end, kind: 'visitor', side: key.side, detail: { start: at - 2.59, end, lens } };
    }
  }
  if (separate && separate.end < key.start) {
    around(0, separate.start);
    plan.push(separate);
    around(separate.end, key.start);
  } else around(0, key.start);
  plan.push(key);
  let after = key.end;
  if (separate && separate.start > key.end) {
    around(key.end, separate.start);
    plan.push(separate);
    after = separate.end;
  }
  // These three sights belong to the instrumental passage of this take.
  // They still work after a scrub. A shorter local cut gets the ordinary edit.
  if (number === 119 && length > 248 && length < 264 && key.end < 184) {
    if (key.end < 72) {
      around(key.end, 80.38);
      plan.push({ start: 80.38, end: 88.66, kind: 'flight', side: 1 });
      around(88.66, 191.86);
    } else around(key.end, 191.86);
    plan.push(
      { start: 191.86, end: 197.11, kind: 'lift', side: 1 },
      { start: 201.38, end: 207.42, kind: 'drift', side: 1 },
      { start: 212.84, end: 220.42, kind: 'land', side: 1 },
    );
    around(220.42, length);
  } else around(after, length);
  return plan;
}

/** Retime only the future. The coach does not hold at a light or hurry
 * through a stop to make the picture. A late rider can have a later cut
 * without breaking an exterior highlight, a landing or a reading break. */
export function arrivalEdit(plan: Shot[], number: number, seated: number, length: number): Shot[] {
  const first = plan.find((s) => s.detail);
  if (
    !first?.detail ||
    seated <= first.detail.start ||
    seated >= length - 7 ||
    plan.some((s) => s !== first && s.detail)
  )
    return plan;
  const spare = 4.14;
  for (const at of reprises[number] ?? []) {
    if (at < seated + 3 || at > length - 3.5) continue;
    let from = seated + 0.64,
      to = length - 3.9;
    for (const s of plan) {
      if (
        s.start > seated &&
        s !== first &&
        (s.kind === 'bridge' ||
          s.kind === 'march' ||
          s.kind === 'visitor' ||
          s.kind === 'front' ||
          s.kind === 'street')
      )
        continue;
      if (s.start <= at) from = Math.max(from, s.end + spare);
      else to = Math.min(to, s.start - spare);
    }
    const span = Math.min(7.93, to - from);
    if (span < 6.66) continue;
    const start = clamp(at - 5.16, from, to - span);
    const end = start + span;
    const close = Math.max(start + 2.52, end - 5.11);
    if (at < close + 0.26 || at > end - 0.26) continue;
    const result = plan.filter((s) => s.end <= start - 4 || s.start >= end + 4);
    result.push({
      start,
      end,
      kind: 'visitor',
      side: first.side,
      detail: { start: close, end, lens: first.detail.lens },
    });
    return result.sort((a, b) => a.start - b.start);
  }
  return plan;
}

export function activeShot(plan: readonly Shot[], time: number): Shot | undefined {
  if (!Number.isFinite(time)) return;
  let lo = 0,
    hi = plan.length;
  while (lo < hi) {
    const i = (lo + hi) >>> 1;
    if (time < plan[i].start) hi = i;
    else lo = i + 1;
  }
  const shot = plan[lo - 1];
  return shot && time < shot.end ? shot : undefined;
}
