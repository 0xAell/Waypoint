import type { Caption } from './types';

/** One shared, seekable state for the saloon, driver and optional extra
 * subtitles. Everything advances on the deck clock, including pauses and
 * negative offsets. Once built, no parsing or allocation on the frame loop. */
export interface Light {
  key: string;
  tokens: ReadonlySet<number>;
}
export const still: Light = { key: '', tokens: new Set() };
type Change = { at: number; light: Light };
const cache = new WeakMap<Caption, Change[]>();

function score(cue: Caption): Change[] {
  const events = new Map<number, Array<{ first: number; after: number; delta: number }>>();
  const touch = (at: number, first: number, after: number, delta: number) => {
    const edges = events.get(at) ?? [];
    edges.push({ first, after, delta });
    events.set(at, edges);
  };
  if (cue.words) {
    let index = 0;
    for (const w of cue.words) {
      const after = index + w.text.trim().split(/\s+/).length;
      // Apply the translated phrase floor to native clocks too. A shorter
      // mark may flash for a single frame. Keep the full line and advance
      // its index without stretching the artist's word over the next one.
      if (w.end - w.start >= 0.04 - 1e-9) {
        touch(w.start, index, after, 1);
        touch(w.end, index, after, -1);
      }
      index = after;
    }
  } else if (cue.focus) {
    for (const [start, end, first, after] of cue.focus) {
      touch(cue.start + start / 1000, first, after, 1);
      touch(cue.start + end / 1000, first, after, -1);
    }
  }
  const counts = new Map<number, number>(),
    changes: Change[] = [];
  let key = '';
  for (const at of Array.from(events.keys()).sort((a, b) => a - b)) {
    for (const { first, after, delta } of events.get(at)!) {
      for (let i = first; i < after; i++) {
        const n = (counts.get(i) ?? 0) + delta;
        if (n > 0) counts.set(i, n);
        else counts.delete(i);
      }
    }
    const indices = Array.from(counts.keys()).sort((a, b) => a - b);
    const next = indices.join(',');
    if (next === key) continue;
    key = next;
    changes.push({ at, light: key ? { key, tokens: new Set(indices) } : still });
  }
  return changes;
}

export function readLight(cue: Caption | null, time: number): Light {
  if (!cue || !(time >= cue.start && time < cue.end) || !(cue.words || cue.focus)) return still;
  let frames = cache.get(cue);
  if (!frames) {
    frames = score(cue);
    cache.set(cue, frames);
  }
  let lo = 0,
    hi = frames.length;
  // Keep 90.0 + 1.4 and its sample-clock equivalent on the same side.
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (frames[mid].at <= time + 1e-9) lo = mid + 1;
    else hi = mid;
  }
  return lo ? frames[lo - 1].light : still;
}

/** Map a balanced set of lines back onto the original tokens. If a rare
 * unbreakable name spans two lines, both halves retain the same index. */
export function columns(sentence: string, rows: string[]): number[][] {
  const origin: number[] = [];
  for (const [i, word] of sentence.trim().split(/\s+/).entries()) {
    for (let j = 0; j < word.length; j++) origin.push(i);
  }
  let p = 0;
  return rows.map((text) =>
    text.split(/\s+/).map((w) => {
      const token = origin[p];
      p += w.length;
      return token;
    }),
  );
}
