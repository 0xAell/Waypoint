import { shelfName } from '../core/archive.ts';
import { unpack, type TicketCase } from './passport';

export const drawers = [1, 2, 3] as const;
export const undo = 'previous';
export const prior = 'restart';
export const cells = [...drawers, undo, prior] as const;
export type Slot = (typeof cells)[number];
export type Entry = TicketCase | 'unreadable' | undefined;
const shelf = 'journeys';
const stale = 'That copy changed in another tab. Open the cabinet again.';
const noRoom = 'The browser could not save this copy. Export a file to keep it.';

function database() {
  return new Promise<IDBDatabase | null>((resolve) => {
    let done = false;
    const close = (db: IDBDatabase | null) => {
      if (done) {
        db?.close();
        return;
      }
      done = true;
      clearTimeout(timer);
      resolve(db);
    };
    const timer = window.setTimeout(() => close(null), 2800);
    try {
      const request = indexedDB.open(shelfName('13'), 1);
      request.onerror = request.onblocked = () => close(null);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(shelf)) db.createObjectStore(shelf);
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        close(db);
      };
    } catch {
      close(null);
    }
  });
}

function entry(raw: unknown): Entry {
  if (raw === undefined) return;
  try {
    return unpack(raw);
  } catch {
    return 'unreadable';
  }
}
const stamp = (v: Entry) => (typeof v === 'object' ? v.saved : v);

/** The current autosave never contends with manual copies for the small
 * localStorage quota. Keep a recovery copy before changing journeys, with
 * a clearly labelled tab-only fallback if even IndexedDB is unavailable. */
export class Cabinet {
  entries = new Map<Slot, Entry>();
  private durable?: boolean;
  private db?: Promise<IDBDatabase | null>;
  get persistent() {
    return this.durable === true;
  }
  private async connect() {
    const db = await (this.db ??= database());
    this.durable = !!db;
    return db;
  }
  async open() {
    const db = await this.connect();
    if (!db) return;
    const next = new Map<Slot, Entry>();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(shelf, 'readonly');
        for (const cell of cells) {
          const read = tx.objectStore(shelf).get(cell);
          read.onsuccess = () => next.set(cell, entry(read.result));
        }
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject();
      });
      this.entries = next;
    } catch {
      // Never overwrite unknown persisted records via the memory fallback.
      this.db = undefined;
      db.close();
      throw new Error('The cabinet wouldn’t open. Your file export still works.');
    }
  }

  async replace(cell: Slot, data?: TicketCase) {
    const db = await this.connect();
    const validated = data === undefined ? undefined : unpack(data);
    if (db) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(shelf, 'readwrite');
          const store = tx.objectStore(shelf);
          let error = noRoom;
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(new Error(error));
          const read = store.get(cell);
          read.onsuccess = () => {
            if (stamp(entry(read.result)) !== stamp(this.entries.get(cell))) {
              error = stale;
              tx.abort();
              return;
            }
            try {
              if (validated === undefined) store.delete(cell);
              else store.put(validated, cell);
            } catch {
              tx.abort();
            }
          };
        });
      } catch (e) {
        throw new Error(e instanceof Error && e.message === stale ? stale : noRoom);
      }
    }
    this.entries.set(cell, validated);
  }
}
