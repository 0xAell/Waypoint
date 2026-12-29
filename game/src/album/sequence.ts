/** A dozen sleeves, each with a deliberate opening, turn and last record. */
import { previousFile } from '../core/archive.ts';
import sets from './sets.json' with { type: 'json' };
export const sides: { name: string; description: string; tracks: number[] }[] = sets;
export const runningOrder = sides.flatMap((s) => s.tracks);
const onBoard = new Set(runningOrder);
export function sideFor(n: number) {
  return sides.findIndex((s) => s.tracks.includes(n));
}
export type Programme = 'all' | 'radio' | 'once' | 'side' | 'favourites' | 'tour' | 'mix';
export const gaps = [18, 60, 120, 300, 600] as const;
export type Gap = (typeof gaps)[number];
export function isGap(value: unknown): value is Gap {
  return gaps.some((v) => v === value);
}

export const maxMixLength = runningOrder.length + 240;
// Leave room for the song in progress. A Continue order can become an
// editable mix again without dropping its first or last song.
export const pendingLimit = (mode: Programme) => maxMixLength - Number(mode === 'mix');
export const valid = (n: unknown): n is number => typeof n === 'number' && onBoard.has(n);
const safe = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(valid))] : []);
const storageKey = 'waypoint-night-album-1';

interface Order {
  current: number;
  gap?: Gap;
  mode: Programme;
  source: number[];
  bag: number[];
  history: number[];
}
function isOrder(o?: Order | null): o is Order {
  const seats = (v: number[], limit: number) => Array.isArray(v) && v.length <= limit && v.every(valid);
  return (
    !!o &&
    valid(o.current) &&
    ['all', 'radio', 'side', 'favourites', 'once', 'tour', 'mix'].includes(o.mode) &&
    (o.mode === 'mix' ? isGap(o.gap) && o.source?.length === 0 : o.gap === undefined) &&
    seats(o.history, 240) &&
    seats(o.source, runningOrder.length) &&
    seats(o.bag, pendingLimit(o.mode)) &&
    new Set(o.source).size === o.source.length
  );
}

/** Radio draws without replacement from the available recordings. No
 * repeats until every available disc has come up. Forward and back remember
 * the actual order, even after someone has put a request in. */
export class NightQueue {
  private roll: () => number;
  private bag: number[] = [];
  private gap: Gap = 18;
  private history: number[] = [];
  private source: number[] = [];
  current = 0;
  mode: Programme = 'once';
  constructor(random = Math.random) {
    this.roll = random;
  }
  plan(first: number, mode: Programme, pool: readonly number[]) {
    this.current = first;
    this.mode = mode;
    this.source = mode === 'mix' ? [] : safe(pool);
    this.gap = 18;
    const i = this.source.indexOf(first);
    this.history = [];
    this.bag =
      mode === 'once' ? [] : i < 0 ? this.source.slice() : this.source.slice(i + 1).concat(this.source.slice(0, i));
    if (mode === 'radio') this.shuffle();
  }
  snapshot(next = false): Order {
    // An interval belongs to the next departure. Take a copy without consuming it.
    const onward = next && this.next;
    const history = this.history.slice();
    if (onward && valid(this.current)) history.push(this.current);
    return {
      current: onward || this.current,
      ...(this.mode === 'mix' ? { gap: this.gap } : {}),
      mode: this.mode,
      history: history.slice(-240),
      source: this.source.slice(),
      bag: this.bag.slice(onward ? 1 : 0),
    };
  }
  restore(order: Order | undefined, available: readonly number[]) {
    if (!isOrder(order) || order.current !== this.current || order.mode !== this.mode) return false;
    if (order.source.length !== this.source.length || !this.source.every((n, i) => order.source[i] === n))
      return false;
    if (![order.current, ...order.history, ...order.bag, ...order.source].every((n) => available.includes(n)))
      return false;
    this.gap = order.gap ?? 18;
    this.bag = order.bag.slice();
    this.history = order.history.slice();
    return true;
  }
  // Hand programming ends with the chosen sequence. Back still follows
  // actual plays, including anything heard before the listener edited it.
  arrange(songs: readonly number[], gap: Gap) {
    if (
      !isGap(gap) ||
      !Array.isArray(songs) ||
      songs.length > pendingLimit('mix') ||
      !Array.from(songs).every(valid)
    )
      throw Error('Unknown ride or interval');
    this.mode = 'mix';
    this.source = [];
    this.bag = songs.slice();
    this.gap = gap;
  }
  // Reconcile the unplayed part only. A manually queued record from
  // outside the collection and the actual history belong to this ride.
  reviseFavourites(pool: readonly number[]) {
    if (this.mode !== 'favourites') return;
    const next = safe(pool);
    this.bag = this.bag.filter((n) => !this.source.includes(n) || next.includes(n));
    for (const n of next) {
      if (!this.source.includes(n) && n !== this.current && !this.bag.includes(n) && !this.history.includes(n))
        if (this.canRequest(n)) this.bag.push(n);
    }
    this.source = next;
  }
  private shuffle() {
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(this.roll() * (i + 1)));
      [this.bag[j], this.bag[i]] = [this.bag[i], this.bag[j]];
    }
  }
  private reload() {
    if (this.bag.length || this.mode !== 'radio' || this.source.length < 2) return;
    this.bag = this.source.slice();
    this.shuffle();
    if (this.bag[0] === this.current) this.bag.push(this.bag.shift()!);
  }
  /** A request may come from another set. Changing seats doesn't change the source. */
  get sideHome() {
    return this.mode === 'side' ? this.source[0] : undefined;
  }
  get remaining() {
    return this.bag.length;
  }
  get next() {
    this.reload();
    return this.bag[0] ?? null;
  }
  get previousNumber() {
    return this.bag.length >= pendingLimit(this.mode) ? null : (this.history.at(-1) ?? null);
  }
  get upcoming() {
    this.reload();
    return this.bag.slice(0, 6);
  }
  previous() {
    if (this.previousNumber !== null) {
      this.bag.unshift(this.current);
      this.current = this.history.pop()!;
    }
    return this.current;
  }
  canRequest(id: number) {
    return valid(id) && (this.bag.length < pendingLimit(this.mode) || this.bag.includes(id));
  }
  putNext(id: number) {
    if (!this.canRequest(id)) return;
    // Move one occurrence only. Repeated encores in an imported mix are intentional.
    const i = this.bag.indexOf(id);
    if (i >= 0) this.bag.splice(i, 1);
    this.bag.unshift(id);
  }
  proceed() {
    this.reload();
    if (!this.bag.length) return null;
    if (valid(this.current)) this.history.push(this.current);
    if (this.history.length > 240) this.history.shift();
    this.current = this.bag.shift()!;
    return this.current;
  }
  rest() {
    return this.mode === 'radio' ? 90 + Math.floor(this.roll() * 86) : this.gap;
  }
}
interface Mark {
  number: number;
  time: number;
  length: number;
}
type Row = [number, number];
type PartialListen = [number, number, Row[]];

function heardRanges(item: unknown): item is PartialListen {
  if (!Array.isArray(item) || item.length !== 3) return false;
  const [n, duration, ranges] = item;
  if (
    !valid(n) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration >= 3600 ||
    !Array.isArray(ranges) ||
    !ranges.length ||
    ranges.length > 120
  )
    return false;
  let prev = -1;
  for (const row of ranges) {
    if (!Array.isArray(row) || row.length !== 2) return false;
    const [from, to] = row;
    if (!(Number.isFinite(from) && Number.isFinite(to) && from >= 0 && from > prev && from < to && to <= duration))
      return false;
    prev = to;
  }
  return true;
}
function isMark(m: Mark) {
  return (
    m &&
    valid(m.number) &&
    Number.isFinite(m.length) &&
    m.length > 0 &&
    m.length < 3600 &&
    Number.isFinite(m.time) &&
    m.time >= 0 &&
    m.time < m.length
  );
}
// Read only the fields understood by this edition. A saved address never
// gets to carry a path, lyric or a hand-written URL through to a backup.
function cleanMark({ number, time, length }: Mark) {
  return { number, time, length };
}
function cleanOrder({ current, mode, source, bag, history, gap }: Order) {
  return {
    current,
    mode,
    ...(mode === 'mix' ? { gap } : {}),
    history: history.slice(),
    source: source.slice(),
    bag: bag.slice(),
  };
}
function decode(payload: string | null) {
  const s = payload === null ? { v: 1 } : JSON.parse(payload);
  if (s?.v !== 1) throw Error('Album log belongs to a different edition');
  const mark = isMark(s.bookmark) ? cleanMark(s.bookmark) : null;
  const resumeOrder = mark && isOrder(s.order) && s.order.current === mark.number ? cleanOrder(s.order) : undefined;
  const complete = safe(s.complete);
  const spans = new Map<number, PartialListen>();
  const positions = new Map<number, Mark>();
  const offsets: Record<number, number> = {};
  if (Array.isArray(s.partial)) {
    for (const p of s.partial.slice(0, runningOrder.length)) {
      if (heardRanges(p) && !complete.includes(p[0])) spans.set(p[0], p);
    }
  }
  for (const m of Array.isArray(s.positions) ? s.positions.slice(0, runningOrder.length) : []) {
    if (isMark(m)) positions.set(m.number, cleanMark(m));
  }
  for (const [key, v] of Object.entries(s.offsets ?? {})) {
    if (valid(+key) && typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 30) offsets[+key] = v;
  }
  return { visits: safe(s.visits), complete, hearts: safe(s.hearts), mark, resumeOrder, spans, positions, offsets };
}

const progressFormat = 'waypoint-13/night-album';
export const fileLimit = 768 * 1024;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

// Browser storage is read tolerantly for backwards compatibility. A file
// is all or nothing. Check each *expected* field so unknown or corrupted
// material never makes it into the shelf. Recursion is bounded by our schema.
function sameShape(actual: unknown, expected: unknown): boolean {
  if (actual === expected) return true;
  if (!expected || typeof expected !== 'object' || !actual || typeof actual !== 'object') return false;
  if (Array.isArray(expected) !== Array.isArray(actual)) return false;
  const keys = Object.keys(expected);
  return (
    Object.keys(actual).length === keys.length &&
    keys.every(
      (k) =>
        Object.hasOwn(actual, k) &&
        sameShape((actual as Record<string, unknown>)[k], (expected as Record<string, unknown>)[k]),
    )
  );
}
const union = (a: readonly number[], b: readonly number[]) => [...new Set([...a, ...b])];

/** State for this listener only. No files, lyric text, track URLs, seats or city checkpoints. */
export class Sleeve {
  static readonly key = storageKey;
  visits: number[] = [];
  complete: number[] = [];
  hearts: number[] = [];
  saved = true;
  mark: Mark | null = null;
  resumeOrder?: Order;
  private offsets: Record<number, number> = {};
  private spans = new Map<number, PartialListen>();
  private positions = new Map<number, Mark>();
  private dirty = false;
  private storage?: Store;
  private latest: string | null = null;
  // Retain only the listener’s actual edits since the last successful save.
  // An old window adding a heart has no opinion about another window's queue.
  private readonly heartEdits = new Map<number, boolean>();
  private readonly timingEdits = new Set<number>();
  private readonly positionEdits = new Set<number>();
  private readonly listens = new Set<number>();
  private headEdit = 0;
  private lastSample = '';
  constructor(storage?: Store) {
    try {
      this.storage = storage ?? localStorage;
      this.read();
    } catch {
      this.saved = false;
    }
  }
  private read() {
    if (!this.storage) return false;
    const raw = this.storage.getItem(storageKey) ?? null;
    if (raw === this.latest) return false;
    const remote = decode(raw);
    this.visits = union(remote.visits, this.visits);
    this.complete = union(remote.complete, this.complete);
    this.hearts = remote.hearts;
    for (const [n, liked] of this.heartEdits) {
      if (!liked) this.hearts = this.hearts.filter((k) => k !== n);
      else if (!this.hearts.includes(n)) this.hearts.push(n);
    }
    for (const n of this.timingEdits) remote.offsets[n] = this.offsets[n];
    this.offsets = remote.offsets;
    for (const n of this.positionEdits) {
      const position = this.positions.get(n);
      if (position) remote.positions.set(n, position);
      else remote.positions.delete(n);
    }
    this.positions = remote.positions;
    if (!this.headEdit || (!this.mark && this.headEdit !== remote.mark?.number)) {
      this.mark = remote.mark;
      this.resumeOrder = remote.resumeOrder;
    }
    const local = this.spans;
    this.spans = remote.spans;
    for (const n of this.complete) this.spans.delete(n);
    for (const n of this.listens) {
      const item = local.get(n);
      if (item && !this.finished(n)) {
        for (const [a, b] of item[2]) this.heard(n, a, b, item[1]);
      }
    }
    this.latest = raw;
    return true;
  }
  /** Refresh before showing a shelf that may have been open behind a film. */
  refresh() {
    try {
      return this.read();
    } catch {
      this.saved = false;
      return false;
    }
  }
  private changed() {
    this.dirty = true;
  }
  private encode() {
    return {
      v: 1,
      visits: this.visits,
      complete: this.complete,
      hearts: this.hearts,
      bookmark: this.mark,
      order: this.resumeOrder,
      positions: [...this.positions.values()],
      partial: [...this.spans.values()],
      offsets: this.offsets,
    };
  }
  toFile() {
    this.refresh();
    return JSON.stringify({ format: progressFormat, ...this.encode() });
  }
  private static unpack(text: string) {
    if (typeof text !== 'string' || text.length > fileLimit)
      throw Error('Choose a small Waypoint progress file.');
    const raw = JSON.parse(text);
    if ((raw?.format !== progressFormat && raw?.format !== previousFile(progressFormat)) || raw.v !== 1) throw Error('Unknown progress file.');
    // Run the normal reader in an isolated store. No external reads,
    // path resolution or writes to the real profile before confirmation.
    raw.format = progressFormat;
    const copy = new Sleeve({ getItem: () => text, setItem: () => {} });
    if (!copy.saved || !sameShape(raw, JSON.parse(copy.toFile()))) throw Error('Invalid progress file.');
    return copy;
  }
  static inspectFile(text: string) {
    const s = Sleeve.unpack(text);
    return { complete: s.complete.length, visits: s.visits.length, hearts: s.hearts.length, bookmark: s.mark };
  }
  /** Add what is missing, taking no location, audio or subtitle data.
   * Preserve local edits. Replacing a current journey is opt-in. */
  mergeFile(text: string, takeJourney = false) {
    const other = Sleeve.unpack(text);
    this.refresh();
    this.visits = union(this.visits, other.visits);
    this.complete = union(this.complete, other.complete);
    for (const n of this.complete) this.spans.delete(n);
    for (const n of other.hearts)
      if (!this.hearts.includes(n)) {
        this.hearts.push(n);
        this.heartEdits.set(n, true);
      }
    for (const [id, v] of Object.entries(other.offsets)) {
      if (Object.hasOwn(this.offsets, id)) continue;
      this.offsets[+id] = v;
      this.timingEdits.add(+id);
    }
    for (const [n, m] of other.positions)
      if (!this.positions.has(n)) {
        this.positions.set(n, m);
        this.positionEdits.add(n);
      }
    for (const [n, length, ranges] of other.spans.values()) {
      const recorded = this.spans.get(n);
      if (this.finished(n) || (recorded && Math.abs(recorded[1] - length) >= 0.05)) continue;
      for (const [a, b] of ranges) this.heard(n, a, b, recorded?.[1] ?? length);
    }
    if (other.mark && (takeJourney || !this.mark)) {
      this.mark = other.mark;
      this.resumeOrder = other.resumeOrder;
      this.headEdit = other.mark.number;
      this.lastSample = '';
      const position = other.positions.get(other.mark.number);
      if (position) {
        this.positions.set(position.number, position);
        this.positionEdits.add(position.number);
      }
    }
    this.changed();
    this.flush();
  }
  flush() {
    if (!this.dirty || !this.storage) return;
    try {
      this.read();
      const data = JSON.stringify(this.encode());
      if (this.latest !== data) this.storage.setItem(storageKey, data);
      this.latest = data;
      this.dirty = false;
      this.saved = true;
      this.heartEdits.clear();
      this.timingEdits.clear();
      this.positionEdits.clear();
      this.listens.clear();
      this.headEdit = 0;
    } catch {
      this.saved = false;
    }
  }
  favourite(n: number) {
    if (!valid(n)) return;
    this.heartEdits.set(n, !this.hearts.includes(n));
    this.hearts = this.hearts.includes(n) ? this.hearts.filter((k) => k !== n) : this.hearts.concat(n);
    this.changed();
    this.flush();
  }
  watched(n: number) {
    if (valid(n) && !this.visits.includes(n)) {
      this.visits.push(n);
      this.changed();
    }
  }
  adjust(n: number, sec: number) {
    if (!valid(n) || !Number.isFinite(sec)) return;
    this.timingEdits.add(n);
    this.offsets[n] = Math.round(Math.max(-30, Math.min(30, sec)) * 100) / 100;
    this.changed();
    this.flush();
  }
  offset(n: number) {
    return this.offsets[n] ?? 0;
  }
  clearStop(previous: number) {
    if (this.mark?.number !== previous || this.mark.time !== 0) return;
    this.mark = null;
    this.resumeOrder = undefined;
    this.lastSample = '';
    this.headEdit = previous;
    this.changed();
  }
  atStop(queue: NightQueue, length: number) {
    const number = queue.next;
    if (!number || !isMark({ number, time: 0, length })) return;
    const order = queue.snapshot(true);
    if (!this.newSample(number, 0, length, order)) return;
    this.headEdit = number;
    this.mark = { number, time: 0, length };
    this.resumeOrder = order;
    this.changed();
  }
  // A repeated flush from a paused player, closing tab or sleeping device
  // cannot claim the Continue slot from a newer ride in another window.
  private newSample(number: number, time: number, length: number, order?: Order) {
    const sample = JSON.stringify([number, time, length, order]);
    if (this.lastSample === sample) return false;
    this.lastSample = sample;
    return true;
  }
  bookmark(number: number, time: number, length: number, preview: boolean, queue?: NightQueue) {
    if (preview || !valid(number) || !Number.isFinite(length) || length <= 0 || !Number.isFinite(time)) return;
    const order = queue?.current === number ? queue.snapshot() : undefined;
    // Keep the queue right up to the first and last sample. They are not
    // useful per-track bookmarks, but losing a pending request is costly.
    const resume =
      order && time >= 0 && time < length ? (time < 2 ? 0 : Math.min(time, Math.max(0, length - 0.12))) : undefined;
    if (!this.newSample(number, resume ?? time, length, order)) return;
    if (resume !== undefined && (time < 2 || time >= length - 1.2)) {
      this.headEdit = number;
      this.mark = { number, time: resume, length };
      this.resumeOrder = order;
      this.positions.delete(number);
    } else if (time >= length - 1.2 || time < 2) {
      const old = this.positions.delete(number);
      if (this.mark?.number === number) {
        this.headEdit = number;
        this.mark = null;
        this.resumeOrder = undefined;
      } else if (!old) return;
    } else {
      this.headEdit = number;
      this.mark = { number, time, length };
      this.positions.set(number, this.mark);
      this.resumeOrder = order;
    }
    this.positionEdits.add(number);
    this.changed();
  }
  position(n: number) {
    return this.positions.get(n)?.time ?? 0;
  }
  finished(n: number) {
    return this.complete.includes(n);
  }
  /** Merge only actual spans traversed by the recording. Seeking to the
   * last line can earn a visit, never a complete playback stamp. */
  heard(n: number, a: number, b: number, length: number) {
    if (!valid(n) || !Number.isFinite(a + b + length) || length <= 0 || a >= b || this.finished(n)) return;
    const lo = Math.max(0, a),
      hi = Math.min(length, b);
    if (hi <= lo) return;
    this.listens.add(n);
    const saved = this.spans.get(n);
    // Decode durations can differ by a fraction of an AAC frame across platforms.
    const spans = saved && Math.abs(saved[1] - length) < 0.05 ? saved[2] : [];
    while (spans.length && spans[spans.length - 1][0] >= length) spans.pop();
    if (spans.length) spans[spans.length - 1][1] = Math.min(spans[spans.length - 1][1], length);
    this.changed();
    let i = 0;
    while (i < spans.length && spans[i][1] < lo - 0.005) i++;
    const current = spans[i];
    if (!current || current[0] > hi + 0.005) spans.splice(i, 0, [lo, hi]);
    else {
      current[0] = Math.min(lo, current[0]);
      current[1] = Math.max(hi, current[1]);
      while (i + 1 < spans.length && current[1] + 0.005 >= spans[i + 1][0]) {
        current[1] = Math.max(spans[i + 1][1], current[1]);
        spans.splice(i + 1, 1);
      }
    }
    if (spans.length === 1 && spans[0][0] <= 0.05 && spans[0][1] >= length - 0.05) {
      this.complete.push(n);
      this.spans.delete(n);
    } else {
      if (spans.length > 120) spans.splice(1, spans.length - 120);
      this.spans.set(n, [n, length, spans]);
    }
  }
}
