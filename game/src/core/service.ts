import { earlierRating } from './archive.ts';
/** The dispatch book keeps personal marks for twelve recently played
 * nights. Older saves only know the all-time best, which still stands. */
export interface Mark {
  night: number;
  money: number;
  stars: number;
  streak: number;
}
export const keeps = 12;
const valid = (n: number, lo: number, hi: number) => Number.isSafeInteger(n) && n >= lo && n <= hi;
export function marks(v: unknown): Mark[] {
  if (!Array.isArray(v) || v.length > keeps) return [];
  const seen = new Set<number>();
  const out: Mark[] = [];
  for (const row of v) {
    if (!row || typeof row !== 'object') return [];
    const { night, money, streak } = row;
    const stars = Object.hasOwn(row, 'stars') ? row.stars : row[earlierRating];
    if (
      seen.has(night) ||
      !valid(night, 1, 99999) ||
      !valid(money, -100000, 100000) ||
      !valid(stars, 1, 5) ||
      !valid(streak, 0, 11)
    )
      return [];
    out.push({ night, money, stars, streak });
    seen.add(night);
  }
  return out;
}

/** Best totals and best ratings can come from separate attempts. A
 * restored slot must never roll back a mark on the same numbered route. */
export function mergeMarks(current: Mark[], older: Mark[]) {
  const byNight = new Map<number, Mark>();
  for (const m of [...current, ...older]) {
    const previous = byNight.get(m.night);
    byNight.set(
      m.night,
      previous
        ? {
            night: m.night,
            money: Math.max(previous.money, m.money),
            stars: Math.max(previous.stars, m.stars),
            streak: Math.max(previous.streak, m.streak),
          }
        : { ...m },
    );
  }
  return [...byNight.values()].slice(0, keeps);
}

export interface Call {
  leg: number;
  offset: number;
  precise: number;
  passed: boolean;
}
export interface Inspector {
  points: number;
  stars: number;
  verdict: string;
  hint: string;
  comfort: number;
  moods: number;
  onTime: number;
  stops: number;
  fines: number;
}

/** Smooth running is worth a quarter of the grade, punctuality another
 * quarter, and special fares the other half. Keep the exact arithmetic
 * in one place so ratings and the inspector's advice always agree. */
export function inspect(comfort: number, moods: number, onTime: number, stops: number, fines: number): Inspector {
  const punctual = (onTime / stops) * 100;
  const score = moods * 0.5 + comfort * 0.25 + punctual * 0.25 - fines * 0.12;
  const stars = 1 + [45, 62, 77, 92].filter((need) => score >= need).length;
  const verdict = [
    'The depot would like a word. The depot is a crypt.',
    'The tea is still warm. The complaints are warmer.',
    'A respectable night. Two complaints, one curse, all minor.',
    'The regulars asked for you by name. It is unclear how they know it.',
    'They’re putting up a small statue. It may move at night.',
  ][stars - 1];
  const advice: [number, string][] = [
    [(100 - moods) * 0.5, 'Regulars count for half your rating. A rider left behind scores zero.'],
    [(100 - comfort) * 0.25, 'Brake before each bend and ease off the pedals to settle the back row.'],
    [(100 - punctual) * 0.25, 'Open the doors less than ten seconds behind schedule to earn the time bonus.'],
    [fines * 0.12, 'Watch your speed at the yellow boxes and leave space to brake. Fines also cost you points.'],
  ];
  const hint =
    stars === 5 ? 'Top marks. A run of perfect stops earns up to $5 per stop.' : advice.sort(([a], [b]) => b - a)[0][1];
  return {
    points: Math.max(0, Math.floor(score)),
    stars,
    verdict,
    hint,
    comfort: Math.round(comfort),
    moods: Math.round(moods),
    onTime,
    stops,
    fines,
  };
}
export const cash = (n: number) => (n < 0 ? '−$' + Math.abs(n) : '$' + n);
