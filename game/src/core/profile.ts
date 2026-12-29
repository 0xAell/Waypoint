import { cityStrip, envelope } from '../excursion/negatives';
import { marks, mergeMarks, type Mark } from './service';
import { writeProgress } from './shelf';
export const profileSlot = 'waypoint-profile-v1';

const defaults = () => ({
  assist: true,
  touch: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
  muted: false,
  radio: true,
  announce: true,
  voices: true,
  rain: true,
  eco: false,
  reduced: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
});
export type Setting = keyof ReturnType<typeof defaults>;

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

const number = (v: unknown, max: number) =>
  Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max ? Number(v) : 0;

/** Only finished shifts count. If storage is blocked, keep playing in memory. */
export class Profile {
  settings = defaults();
  unlocked = 1;
  best = 0;
  stars = 0;
  records: Mark[] = [];
  city = cityStrip();
  harbour = false;
  stamps = new Set<string>();
  saved = true;

  constructor() {
    const p = read(profileSlot);
    this.best = Math.max(number(p?.best, 100000), number(read('waypoint-best'), 100000));
    this.unlocked = number(p?.unlocked, 99999) || 1;
    this.stars = number(p?.stars, 5);
    this.city = cityStrip(p?.city);
    this.harbour = this.city.every(Boolean) && p?.harbour === true;
    this.records = marks(p?.records).filter((m) => m.night <= this.unlocked);
    if (Array.isArray(p?.stamps)) {
      for (const id of p.stamps) if (typeof id === 'string' && /^[a-z]{1,24}$/.test(id)) this.stamps.add(id);
    }
    for (const key of Object.keys(this.settings) as Setting[]) {
      const value = p?.settings?.[key];
      if (typeof value === 'boolean') this.settings[key] = value;
    }
  }

  finish(night: number, money: number, stars: number, stamps: string[], streak = 0) {
    this.records = mergeMarks(marks([{ night, money, stars, streak }]), this.records);
    this.best = Math.max(this.best, money);
    this.stars = Math.max(this.stars, stars);
    this.unlocked = Math.max(this.unlocked, Math.min(99999, night + 1));
    for (const id of stamps) this.stamps.add(id);
    this.save();
  }

  snapshot() {
    const { unlocked, best, stars, stamps } = this;
    return {
      unlocked,
      best,
      stars,
      stamps: [...stamps],
      ...envelope(this.city),
      ...(this.records.length ? { records: marks(this.records) } : {}),
    };
  }
  save() {
    try {
      writeProgress(
        profileSlot,
        JSON.stringify({ settings: this.settings, ...(this.harbour ? { harbour: true } : {}), ...this.snapshot() }),
      );
      this.saved = true;
    } catch {
      this.saved = false;
    }
  }
}
