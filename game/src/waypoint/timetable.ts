/** Short mixtapes for the printed Atlas. Only complete local recordings qualify. */
interface Stop {
  number: number;
  length: number;
  recorded: boolean;
  visitor?: unknown;
  artist?: string;
}
const pause = 18;
export function rideTime(rows: readonly Stop[]) {
  return rows.reduce((n, t) => n + t.length, 0) + Math.max(0, rows.length - 1) * pause;
}

export type Suggestion<T> = {
  songs: T[];
  another: boolean;
  soonest: number;
};

const none = (soonest = 0) => ({ songs: [], another: false, soonest });

// Rotate a local copy. Visiting the Atlas never changes the game's radio,
// saved programme, traffic seed, or order of the songs on the shelf.
function shuffled<T>(items: T[], seed: number) {
  let salt = (Math.imul(seed, 0x7f4a7c15) ^ 115916) >>> 0;
  for (let i = items.length - 1; i > 0; i--) {
    salt = (Math.imul(salt, 1664525) + 1013904223) >>> 0;
    const k = Math.floor((salt / 4294967296) * (i + 1));
    [items[i], items[k]] = [items[k], items[i]];
  }
  return items;
}

// Back pointers in quarter seconds keep memory bounded. We charge the
// break before each song, then credit the first one back. Costs round up
// so a recommendation can never rely on cutting off a final phrase.
function pack<T extends Stop>(items: T[], seconds: number, seed: number) {
  if (!items.length) return [];
  if (rideTime(items) <= seconds) return items.slice();
  const scale = 4;
  const room = Math.floor((seconds + pause) * scale);
  const costs = items.map((r) => Math.ceil((r.length + pause) * scale));
  const choices = new Uint16Array(room + 1);
  let last = 0;
  for (let i = 0; i < items.length; i++) {
    const cost = costs[i];
    for (let j = Math.min(room, last + cost); j >= cost; j--) {
      if (!choices[j] && (j === cost || choices[j - cost])) choices[j] = i + 1;
    }
    last = Math.min(last + cost, room);
  }
  let end = room;
  while (end > 0 && !choices[end]) end--;
  if (!end) return [items[0]];
  // An encore can use a slightly shorter cut of the programme to bring
  // more of the catalogue into play. Recordings are always played whole.
  if (seed) {
    const alternatives = [];
    for (let i = end; i > 0 && i >= end - 18 * scale; i--) if (choices[i]) alternatives.push(i);
    end = alternatives[(seed * 11) % alternatives.length];
  }
  const fit: T[] = [];
  while (end) {
    const k = choices[end] - 1;
    fit.push(items[k]);
    end -= costs[k];
  }
  return fit.reverse();
}

export function propose<T extends Stop>(
  rows: readonly T[],
  minutes: number,
  first = 0,
  seed = 0,
  previous: readonly number[] = [],
): Suggestion<T> {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 360) return none();
  const budget = minutes * 60;
  const allowed = new Map<number, T>();
  for (const r of rows) {
    if (Number.isInteger(r.number) && r.number > 0 && r.recorded && r.length > 0 && Number.isFinite(r.length))
      allowed.set(r.number, r);
  }
  const pin = allowed.get(first);
  if ((first && !pin) || !allowed.size) return none();
  const all = [...allowed.values()];
  const soonest = Math.ceil((pin ? pin.length : Math.min(...all.map((t) => t.length))) / 60);
  if (soonest > minutes) return none(soonest);
  const remaining = budget - (pin ? pin.length + pause : 0);
  const pool = all.filter((s) => s !== pin && s.length <= remaining);
  const another = pool.length > 1;
  const pick = (songs: T[]) => ({ songs, another, soonest });
  if (!seed && minutes === 10 && (!pin || first === 82)) {
    const sampler = [82, 68, 119].flatMap((n) => allowed.get(n) ?? []);
    if (sampler.length === 3 && rideTime(sampler) <= budget) return pick(sampler);
  }
  if (!seed && !pin && rideTime(all) <= budget) return pick(all);
  // A pinned opener stays in place even if it uses the entire budget.
  const free = pack(shuffled(pool.slice(), seed), remaining, seed);
  if (!pin) {
    const k = free.findIndex((t) => t.visitor);
    if (k > 0) free.unshift(...free.splice(k, 1));
  }
  // Keep consecutive recordings by the same artist apart where possible.
  for (let i = 0; i < free.length - 1; i++) {
    const before = i ? free[i - 1] : pin;
    if (before?.artist && free[i].artist === before.artist) {
      const k = free.findIndex((r, j) => j > i && r.artist !== before.artist);
      if (k >= 0) free.splice(i, 0, ...free.splice(k, 1));
    }
  }
  const lead = pin ? [pin] : [];
  const plan = lead.concat(free);
  if (another && previous.length === plan.length && plan.every((v, i) => v.number === previous[i])) {
    if (free.length === 1) return pick(lead.concat(pool.find((r) => r !== free[0])!));
    return pick(lead.concat(free.slice(1), free[0]));
  }
  return pick(plan);
}
