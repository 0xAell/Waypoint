import type { Caption } from './types';

export interface Line {
  cue: Caption;
  time: number;
  end: number;
}

/** One row per appearance, even when two singers repeat a line.
 * Cut a cue off when the next one takes over, as on the actual television.
 * A subtitle offset can push the first or last row outside the recording.
 */
export function pages(cues: readonly Caption[], length: number, shift: number) {
  const result: Line[] = [];
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    const time = Math.max(0, cue.start - shift);
    const end = Math.min(length, cue.end - shift, (cues[i + 1]?.start ?? Infinity) - shift);
    if (time < end) result.push({ cue, time, end });
  }
  return result;
}

/** Find the visible row, including after a backward seek. Gaps stay quiet. */
export function lineIndex(sheet: readonly Line[], time: number) {
  let lo = 0,
    hi = sheet.length;
  while (lo < hi) {
    const i = (lo + hi) >>> 1;
    if (sheet[i].time <= time) lo = i + 1;
    else hi = i;
  }
  return lo && sheet[lo - 1].end > time ? lo - 1 : -1;
}
