import { shelfName } from '../core/archive.ts';
/** Twelve negatives, private to this game's origin. Nothing from the
 * story cabinet or driver log is put at risk by an unusually large photo.
 * No rotation or invisible replacement when a roll fills. */
export const stock = 12;
export const emulsions = ['Color', 'Amber', 'Silver'] as const;
export interface Negative {
  id: string;
  created: number;
  subject: string;
  detail: string;
  minute: string;
  jpeg: string;
  route: string;
  /** Present together on film made during an active recording. */
  record?: number;
  at?: number;
  negative: (typeof emulsions)[number];
}

export function decodeShot(raw: unknown): Negative | undefined {
  if (!raw || typeof raw !== 'object') return;
  const o = raw as Negative;
  if (
    !Number.isSafeInteger(o.created) ||
    o.created < 0 ||
    typeof o.id !== 'string' ||
    !/^\d{1,16}-\d{1,12}-\d{1,7}$/.test(o.id)
  )
    return;
  if (
    typeof o.route !== 'string' ||
    !/^13[MLP]$/.test(o.route) ||
    typeof o.minute !== 'string' ||
    !/^\d\d:[0-5]\d$/.test(o.minute)
  )
    return;
  if (!emulsions.includes(o.negative)) return;
  for (const note of [o.detail, o.subject])
    if (typeof note !== 'string' || !note.length || note.length > 180 || /[\u0000-\u001f<>]/.test(note)) return;
  if (
    typeof o.jpeg !== 'string' ||
    o.jpeg.length > 3250000 ||
    !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(o.jpeg)
  )
    return;
  // A legacy photograph remains readable without any album metadata.
  const imprint =
    Number.isSafeInteger(o.record) &&
    o.record! > 0 &&
    o.record! < 1000 &&
    Number.isSafeInteger(o.at) &&
    o.at! >= 0 &&
    o.at! < 36000;
  return {
    ...(imprint ? { record: o.record, at: o.at } : {}),
    id: o.id,
    created: o.created,
    subject: o.subject,
    detail: o.detail,
    minute: o.minute,
    jpeg: o.jpeg,
    route: o.route,
    negative: o.negative,
  };
}

const tab = 'negatives';
function db(): Promise<IDBDatabase | undefined> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    let done = false;
    const finish = (base?: IDBDatabase) => {
      if (done) {
        base?.close();
        return;
      }
      done = true;
      clearTimeout(timer);
      resolve(base);
    };
    const timer = setTimeout(finish, 2400);
    try {
      const load = indexedDB.open(shelfName('trip-camera'), 1);
      load.onupgradeneeded = () => load.result.createObjectStore(tab, { keyPath: 'id' });
      load.onblocked = load.onerror = () => finish();
      load.onsuccess = () => {
        const base = load.result;
        base.onversionchange = () => base.close();
        finish(base);
      };
    } catch {
      finish();
    }
  });
}
const sort = (a: Negative, b: Negative) => b.created - a.created;
type Result = { roll: Negative[]; success: boolean };

// Count, compare and append in a *single* read/write transaction. Two open
// game tabs can never both be promised the 12th frame.
async function change(remove?: string, add?: Negative) {
  const base = await db();
  if (!base) return;
  try {
    return await new Promise<Result>((resolve, reject) => {
      const tx = base.transaction(tab, remove || add ? 'readwrite' : 'readonly');
      const q = tx.objectStore(tab);
      const read = q.getAll(null, stock);
      let roll: Negative[] = [],
        success = false;
      read.onsuccess = () => {
        roll = read.result.map(decodeShot).filter((q): q is Negative => !!q);
        if (remove && roll.some((q) => q.id === remove)) {
          q.delete(remove);
          roll = roll.filter((q) => q.id !== remove);
          success = true;
        }
        if (add && roll.length < stock && !roll.some((q) => q.id === add.id)) {
          q.add(add);
          roll.push(add);
          success = true;
        }
      };
      tx.onabort = tx.onerror = () => reject(tx.error);
      tx.oncomplete = () => resolve({ roll: roll.sort(sort), success });
    });
  } catch {
    return;
  } finally {
    base.close();
  }
}

export class FilmRoll {
  frames: Negative[] = [];
  saved = false;
  private ready?: Promise<void>;
  private durable = new Set<string>();
  reload() {
    // A private session can retain its own shots even without IndexedDB.
    if (!this.ready) this.ready = this.refresh();
    return this.ready;
  }
  private install(result: Result) {
    this.frames = result.roll;
    this.durable = new Set(this.frames.map((q) => q.id));
    this.saved = true;
  }
  private async refresh() {
    const first = await change();
    if (first) this.install(first);
  }
  async keep(q: Negative) {
    await this.reload();
    if (!decodeShot(q) || this.frames.some((f) => f.id === q.id)) return false;
    if (this.saved) {
      const next = await change(undefined, q);
      if (next) {
        this.install(next);
        return next.success;
      }
      this.saved = false;
    }
    if (this.frames.length >= stock) return false;
    this.frames = [q, ...this.frames].sort(sort);
    return true;
  }
  async forget(id: string) {
    await this.reload();
    if (!this.frames.some((f) => f.id === id)) return false;
    if (this.durable.has(id)) {
      const next = await change(id);
      if (!next) return false;
      if (this.saved) {
        this.install(next);
        return next.success;
      }
      this.durable.delete(id);
    }
    this.frames = this.frames.filter((f) => f.id !== id);
    return true;
  }
  /** Read other tabs' edits when opening the contact sheet again. Do not
   * discard any of this tab's temporary negatives on a storage failure. */
  async sync() {
    if (!this.ready) return this.reload();
    await this.ready;
    if (!this.saved) return;
    const latest = await change();
    if (latest) this.install(latest);
  }
}
