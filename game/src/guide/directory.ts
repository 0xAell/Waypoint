import { walks, type Place } from './outside';
import { lots, at, type Kind, type Point } from '../borough/addresses';
import { person } from '../borough/neighbours';
import type { Duty } from '../manhattan/duty';
import type { Stop } from '../manhattan/line';
import { sidewalks, distanceAlong } from './walkway';

const topics: Record<Kind, string> = {
  books: 'Bookshop',
  tailor: 'Tailor',
  cafe: 'Café',
  florist: 'Florist',
  music: 'Records',
  market: 'Market',
  bakery: 'Bakery',
  workshop: 'Workshop',
  apartment: 'Residence',
  hotel: 'Hotel',
  gallery: 'Gallery',
  post: 'Post office',
};
export const label = (entry: Place) => (entry.kind === 'walk' ? entry.label : topics[entry.kind]);
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/(\d)(?:th|st|nd|rd)\b/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const metres = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1) + ' km' : Math.round(n) + ' m');
export const position = (d: Duty) => (d.foot.walk.active ? d.foot.walk : d.bus);
export type Filter = 'near' | 'walks' | 'landmarks' | 'errands' | 'visits' | 'repairs';
export function needsRepair(d: Duty, id: number) {
  const log = d.foot.walk.journal;
  return !!(log.damage(id) || log.scars(id).length);
}
export function openTask(d: Duty, id: number) {
  const work = d.foot.walk.favor(id);
  return work === 'ready' || work === 'asked';
}

const index = new Map<number, string>();
export class Entries {
  private items: Place[];
  constructor(private d: Duty) {
    if (!index.size) {
      for (const { entry: e } of lots)
        index.set(
          e.id,
          normalize(
            [
              e.name,
              e.kind,
              label(e),
              person(e).name,
              'East',
              e.street,
              'Street',
              e.landmark ? (e.kind === 'gallery' ? 'landmark museum' : 'landmark') : '',
              e.kind === 'cafe' ? 'coffee diner' : e.kind === 'market' ? 'food grocery' : '',
            ].join(' '),
          ),
        );
      for (const e of walks)
        index.set(e.id, normalize([e.name, e.label, 'East', e.street, 'Street', e.tags].join(' ')));
    }
    const p = position(d);
    this.items = [...lots.map((l) => l.entry), ...walks].sort((a, b) => distance(a, p) - distance(b, p));
  }
  search(query = '', tab: Filter = 'near') {
    const words = normalize(query).split(' ');
    const w = this.d.foot.walk;
    return this.items.filter((e) => {
      const description = index.get(e.id)!;
      if (!words.every((part) => description.includes(part))) return false;
      if (e.kind === 'walk') return tab === 'walks' || (tab === 'near' && !!words[0]);
      if (tab === 'walks') return false;
      switch (tab) {
        case 'landmarks':
          return e.landmark;
        case 'errands':
          return openTask(this.d, e.id);
        case 'visits':
          return w.journal.visited(e.id);
        case 'repairs':
          return needsRepair(this.d, e.id);
        default:
          return true;
      }
    });
  }
}

export interface Directions {
  entry: Place;
  steps: Point[];
  distance: number;
  stop: Stop;
  call: number;
}
const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
export function bearing(p: Point & { yaw: number }, to: Point) {
  const angle = p.yaw - Math.atan2(p.x - to.x, p.z - to.z);
  return arrows[(8 + Math.round((angle * 4) / Math.PI)) % 8];
}

// Project onto the nearest leg, then sight along it. Don't point backwards
// when a walker cuts a corner or steps aside to let another shopper pass.
function ahead(p: Point, path: Point[]) {
  let best = Infinity,
    left = 0,
    index = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const x = b.x - a.x,
      z = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
    const span = Math.hypot(x, z);
    left += span;
    const gap = Math.hypot(p.x - a.x - t * x, p.z - a.z - t * z);
    if (gap <= best) {
      best = gap;
      left = gap + (1 - t) * span;
      index = i;
    }
  }
  while (index < path.length - 1 && distance(p, path[index]) < 2.25) index++;
  return { gap: best, left, target: path[index] };
}

export class Book {
  private route?: ReturnType<typeof sidewalks>;
  pin?: Place;
  call = -1;
  get due() {
    return this.pin && this.d.index === this.call ? this.pin : undefined;
  }
  private trail?: Directions;
  private last?: Point;
  private next?: ReturnType<typeof ahead>;
  constructor(readonly d: Duty) {}
  preview(entry: Place): Directions {
    const { d } = this,
      walk = d.foot.walk;
    this.route ??= sidewalks(d.district.col.all, walk.fixtures, walk.platforms, walk.shoppers);
    const goal = entry.kind === 'walk' ? entry : at(entry, 0, -0.8);
    // Choose a stop still on this circuit, measured from its actual curb.
    const r = d.route;
    const calls = [...d.line.calls, d.line.calls[0]].map((stop, i) => {
      const s = r.stops[i % r.stops.length],
        p = r.offset(s, r.at(s).hw + 1.7);
      return { stop, p, i, cost: distance(p, goal) };
    });
    const { stop, p, i } =
      calls.slice(d.index + (d.status === 'closing' || d.tooCloseToCall ? 1 : 0)).sort((a, b) => a.cost - b.cost)[0] ?? calls.at(-1)!;
    const from = walk.active ? (walk.current ? at(walk.current, 0, -0.8) : walk) : p;
    const steps = this.route(from, goal);
    return { entry, steps, distance: steps.length ? distanceAlong(steps) : distance(from, goal), stop, call: i };
  }
  mark(entry?: Place) {
    this.pin = entry;
    this.last = this.next = undefined;
    this.trail = entry ? this.preview(entry) : undefined;
    this.call = this.trail?.call ?? -1;
    if (!this.d.foot.walk.active) this.trail = undefined;
  }
  // New street fittings may exist after a stop or a repair.
  refresh() {
    this.route = undefined;
    this.last = this.trail = this.next = undefined;
  }
  hint() {
    if (!this.pin) return;
    const walk = this.d.foot.walk;
    if (!walk.active) {
      this.last = this.trail = this.next = undefined;
      return;
    }
    if (walk.current?.id === this.pin.id) {
      this.mark();
      return;
    }
    if (walk.inside || walk.returning || walk.seated) return;
    if (!this.last || distance(walk, this.last) > 0.28) {
      this.last = { x: walk.x, z: walk.z };
      this.trail ??= this.preview(this.pin);
      this.next = ahead(walk, this.trail.steps);
      if (this.next.gap > 4.5 && this.trail.steps.length > 1) {
        this.trail = this.preview(this.pin);
        this.next = ahead(walk, this.trail.steps);
      }
    }
    const dist = distance(walk, this.pin);
    if (this.pin.kind === 'walk' && dist <= 1.45) {
      const facing = { x: walk.x - Math.sin(this.pin.yaw), z: walk.z - Math.cos(this.pin.yaw) };
      return bearing(walk, facing) + ' ' + this.pin.tip;
    }
    const turn = dist > 2 && this.next?.target ? this.next.target : this.pin;
    return (
      this.pin.name +
      ' ' +
      bearing(walk, turn) +
      ' ' +
      metres(dist > 2 && this.next?.target && Number.isFinite(this.next.gap) ? this.next.left : dist)
    );
  }
}
