import { previousFile } from '../core/archive.ts';
import { isGap, maxMixLength, valid, type Gap } from './sequence';

export interface RouteMix {
  readonly songs: readonly number[];
  readonly gap: Gap;
}
// The offline atlas can send a selection to the bus. Only compiled
// catalogue numbers are allowed in a fragment, never titles or paths.
export function rideLink(songs: readonly number[]) {
  if (!songs.length || songs.length > maxMixLength || !Array.from(songs).every(valid)) return;
  return 'Play.html#ride/' + songs.join('.');
}

export function rideFrom(fragment: string): RouteMix | undefined {
  if (fragment.length > 6 + 4 * maxMixLength || !fragment.startsWith('#ride/')) return;
  const songs = fragment.slice(6).split('.').map(Number);
  if (rideLink(songs) === 'Play.html' + fragment) return { songs, gap: 18 };
}
const format = 'waypoint-13/mixtape-1';
export const limit = 4096;
export function gapName(seconds: Gap) {
  return seconds === 18 ? '18 sec' : seconds / 60 + ' min';
}
function same(a: RouteMix, b: RouteMix) {
  return a.gap === b.gap && a.songs.length === b.songs.length && a.songs.every((v, i) => v === b.songs[i]);
}
function check(songs: unknown, gap: unknown) {
  if (!isGap(gap) || !Array.isArray(songs) || songs.length > maxMixLength || !Array.from(songs).every(valid))
    throw Error('This mix includes an unknown stop or time.');
}
export function mixFrom(s: string): RouteMix {
  if (typeof s !== 'string' || s.length > limit) throw Error('Choose a small Waypoint mix.');
  let value;
  try {
    value = JSON.parse(s);
  } catch {
    throw Error('This is not a mixtape file.');
  }
  if ((value?.format !== format && value?.format !== previousFile(format)) || Object.keys(value).length !== 3 || !value.songs?.length)
    throw Error('Choose a Waypoint mixtape.');
  check(value.songs, value.gap);
  return { songs: value.songs, gap: value.gap };
}
export function mixFile(plan: RouteMix) {
  check(plan.songs, plan.gap);
  if (!plan.songs.length) throw Error('Choose a song first.');
  return JSON.stringify({ format, gap: plan.gap, songs: plan.songs.slice() });
}

/** The editor owns a copy. Merely looking at a shuffle, cancelling edits or
 * saving a separate file can never move the live playhead. */
export class Tape implements RouteMix {
  private readonly initial: RouteMix;
  private present: RouteMix;
  private readonly past: RouteMix[] = [];
  constructor(songs: readonly number[] = [], gap: Gap = 18) {
    check(songs, gap);
    this.initial = this.present = { songs: songs.slice(), gap };
  }
  get gap() {
    return this.present.gap;
  }
  get songs() {
    return this.present.songs;
  }
  get canUndo() {
    return this.past.length > 0;
  }
  get changed() {
    return !same(this.initial, this.present);
  }
  total(duration: (n: number) => number) {
    return this.songs.reduce((sum, n) => sum + duration(n), 0) + Math.max(0, this.songs.length - 1) * this.gap;
  }
  private record(songs: readonly number[], gap = this.gap) {
    check(songs, gap);
    if (same({ songs, gap }, this.present)) return false;
    this.past.push(this.present);
    if (this.past.length > 100) this.past.shift();
    this.present = { songs, gap };
    return true;
  }
  restore(plan: RouteMix) {
    return this.record(plan.songs.slice(), plan.gap);
  }
  space(gap: Gap) {
    return this.record(this.songs, gap);
  }
  undo() {
    this.present = this.past.pop() ?? this.present;
  }
  wipe() {
    return this.record([]);
  }
  add(numbers: readonly number[]) {
    const songs = [...new Set(numbers)].filter((n) => !this.songs.includes(n));
    if (!songs.length) return 0;
    this.record([...this.songs, ...songs]);
    return songs.length;
  }
  remove(i: number) {
    if (this.songs[i] === undefined) return false;
    return this.record(this.songs.filter((_, j) => i !== j));
  }
  move(i: number, dest: number) {
    if (this.songs[i] === undefined || this.songs[dest] === undefined || i === dest) return false;
    const tracks = this.songs.slice();
    tracks.splice(dest, 0, ...tracks.splice(i, 1));
    return this.record(tracks);
  }
}
