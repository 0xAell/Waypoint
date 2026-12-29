import { printJpeg } from '../core/print';
import { clamp } from '../core/math';
import { writeProgress } from '../core/shelf';
import type { Passage } from './route';

/** The pictures come from the game renderer. Taking one never needs a
 * browser camera permission or a connection to the internet. */
export const commissions = [
  {
    title: 'A little boat',
    place: 'Clock Market',
    caption: 'Going to school by water',
    action: 'To the canal',
    key: 'boat',
  },
  {
    title: 'A parcel trolley',
    place: 'The sorting line',
    caption: 'Round three times since Tuesday',
    action: 'Meet a porter',
    key: 'parcel',
  },
  {
    title: 'The station clock',
    place: 'Central Station',
    caption: 'Five minutes fast',
    action: 'See the clock',
    key: 'clock',
  },
  {
    title: 'Pip',
    place: 'Nina’s print shop',
    caption: 'Someone to ride home with',
    action: 'Pose for Nina',
    key: 'still',
  },
] as const;
export const views = ['Clock Market', 'Lantern Arcade', 'Foundry Hill', 'Central Station', 'Aboard Nell'] as const;
export const stocks = [
  { name: 'Daylight', filter: 'none' },
  { name: 'Ember', filter: 'sepia(.32) saturate(1.32) contrast(1.07)' },
  { name: 'Jade', filter: 'hue-rotate(-20deg) saturate(.83) contrast(1.095) brightness(1.08)' },
  { name: 'Newsprint', filter: 'grayscale(1) sepia(.16) contrast(1.175)' },
] as const;
export type Subject = 0 | 1 | 2 | 3;
export const self = 3;
export function subject(k: number): k is Subject {
  return Number.isInteger(k) && k >= 0 && k < commissions.length;
}
export const feel = ['Sunday best', 'Salute', 'Curious', 'First flight'];
export const district = (z: number) => (z >= 7.36 ? 4 : z < -54.05 ? 3 : z < -34 ? 2 : z < -13.35 ? 1 : 0);
export const stockLabel = (i: number) => stocks[i]?.name ?? stocks[0].name;
export function canHunt(pass: Passage, i: number) {
  return pass.served.has(5) && pass.press.invited && subject(i) && (i !== self || pass.press.reviewed);
}
export const bookSlot = 'waypoint-postcards-v1';
export const exposures = 10,
  firstLoose = 4,
  cap = 192_000;
export interface Negative {
  data: string;
  stock: number;
  town: number;
}
export interface Take extends Negative {
  /** The reply sheet only accepts an actual, framed subject. */
  matches: Subject | undefined;
}
const image = /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/;
export function validShot(value: unknown): value is Negative {
  if (!value || typeof value !== 'object') return false;
  const { data, stock, town } = value as Negative;
  return (
    typeof data === 'string' &&
    data.length <= cap &&
    image.test(data) &&
    Number.isInteger(stock) &&
    !!stocks[stock] &&
    Number.isInteger(town) &&
    !!views[town]
  );
}

/** Four reserved spaces and six loose prints. Keep this separate from
 * the journey so saving a footstep never rewrites a full photograph. */
export class Roll {
  private frames: (Negative | undefined)[] = Array(exposures).fill(undefined);
  safe = true;
  constructor(record?: unknown) {
    try {
      const saved = record === undefined ? JSON.parse(localStorage.getItem(bookSlot) ?? 'null') : record;
      if (!Array.isArray(saved) || saved.length !== exposures) return;
      this.frames = saved.map((s) => (validShot(s) ? { data: s.data, stock: s.stock, town: s.town } : undefined));
    } catch {
      this.safe = false;
    }
  }
  snapshot() {
    return this.frames.map((shot) => (shot ? { ...shot } : null));
  }
  at(i: number) {
    return this.frames[i];
  }
  get firstVacancy() {
    return this.frames.findIndex((f, i) => i >= firstLoose && !f);
  }
  get progress() {
    return this.frames.slice(0, 3).filter(Boolean).length;
  }
  get personal() {
    return this.frames.slice(firstLoose).filter(Boolean).length;
  }
  /** A full browser must never discard the only saved print during a retake. */
  private commit(list: (Negative | undefined)[]) {
    try {
      writeProgress(bookSlot, JSON.stringify(list));
      this.safe = true;
    } catch {
      this.safe = false;
    }
    this.frames = list;
  }
  mount(i: number, shot: Take) {
    if (!Number.isInteger(i) || i < 0 || i >= exposures || (i < firstLoose && shot.matches !== i) || !validShot(shot))
      return false;
    const next = this.frames.slice();
    next[i] = { data: shot.data, stock: shot.stock, town: shot.town };
    this.commit(next);
    return true;
  }
  remove(i: number) {
    if (!Number.isInteger(i) || i < firstLoose || !this.frames[i]) return;
    const next = this.frames.slice();
    next[i] = undefined;
    this.commit(next);
  }
  clear() {
    this.commit(Array(exposures).fill(undefined));
  }
}

/** Bound the whole roll, including mobile Safari's string storage.
 * Leave the full-resolution proof available separately for the player
 * to save before closing the workbench. */
export function smallPrint(canvas: HTMLCanvasElement, budget = cap) {
  const frame = document.createElement('canvas');
  const ctx = frame.getContext('2d');
  if (!ctx) return '';
  for (const width of budget < cap ? [608, 480, 384, 320, 224] : [960, 768, 528, 320]) {
    frame.width = Math.min(width, canvas.width);
    frame.height = Math.round(frame.width * 0.625);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, frame.width, frame.height);
    for (const quality of [0.89, 0.79, 0.682]) {
      const data = printJpeg(frame, quality);
      if (data.length <= budget && image.test(data)) return data;
    }
  }
  return '';
}

export function filmName(stock: number, stop: number) {
  const filter = stocks[stock]?.filter ?? 'none';
  if (!stop) return filter;
  return (
    (filter === 'none' ? '' : filter + ' ') + 'brightness(' + Math.pow(2, 0.33 * clamp(stop, -2, 2)).toFixed(3) + ')'
  );
}
