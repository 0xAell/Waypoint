import type { Hit } from './courier';

/** A strip records what happened at the thirteen pairs of flags. C and S
 * earn a stamp, E caught a line, M missed the flags altogether. Store no
 * input history. Time stops on the last crossing, before the automatic berth. */
export interface Run {
  strip: string;
  ticks: number; // elapsed hundredths of a second
  guided: boolean;
}
export type Pair = { solo?: Run; glide?: Run };
export type Flights = [Pair, Pair, Pair];

export function receipt(marks: readonly Hit[], elapsed: number, guided: boolean): Run {
  return {
    strip: marks.map((m) => ({ centre: 'C', stamp: 'S', edge: 'E', miss: 'M' })[m]).join(''),
    ticks: Math.round(elapsed * 100),
    guided,
  };
}

export function seconds(ticks: number) {
  return (ticks / 100).toFixed(2) + ' s';
}

export function marks(result: Run) {
  let score = 0,
    centres = 0,
    chain = 0,
    best = 0;
  for (const symbol of result.strip) {
    if (symbol === 'C' || symbol === 'S') {
      ++score;
      if (symbol === 'C') ++centres;
      best = Math.max(best, ++chain);
    } else chain = 0;
  }
  return { score, centres, best };
}

export function stronger(run: Run, record: Run | undefined) {
  if (!record) return true;
  const now = marks(run),
    was = marks(record);
  if (now.score !== was.score) return now.score > was.score;
  if (now.centres !== was.centres) return now.centres > was.centres;
  return run.ticks < record.ticks;
}

function clean(raw: unknown, guided: boolean, max: number) {
  const v = raw as Partial<Run> | undefined;
  if (v?.guided !== guided || typeof v.strip !== 'string' || v.strip.length !== 13 || !/^[CSEM]{13}$/.test(v.strip))
    return;
  // Even full thrust on the midnight run takes over thirty seconds.
  if (typeof v.ticks !== 'number' || !Number.isSafeInteger(v.ticks) || v.ticks < 3000 || v.ticks > 7000) return;
  const run: Run = { strip: v.strip, ticks: v.ticks, guided };
  if (marks(run).score <= max) return run;
}
export function clearFlights(): Flights {
  return [{}, {}, {}];
}

export function recoverFlights(raw: unknown, max: number[]): Flights {
  const pages = clearFlights();
  if (!Array.isArray(raw) || raw.length !== 3) return pages;
  pages.forEach((entry, i) => {
    const solo = clean(raw[i]?.solo, false, max[i]);
    const glide = clean(raw[i]?.glide, true, max[i]);
    if (solo) entry.solo = solo;
    if (glide) entry.glide = glide;
  });
  return pages;
}

export function post(page: Pair, run: Run, score: number) {
  const entry = clean(run, run.guided, score);
  if (!entry || marks(entry).score !== score) return false;
  const kind = entry.guided ? 'glide' : 'solo';
  if (!stronger(entry, page[kind])) return false;
  page[kind] = entry;
  return true;
}
