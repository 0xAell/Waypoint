import { shelfName } from '../core/archive.ts';
import { validCues } from './programme';
import type { Caption } from './types';

/** An explicit, private import for the offline edition. Saved additions never
 * change the distributed files. Keep no file paths, original names or handles.
 * Sound and text are separate keys so saving a caption does not silently save
 * a temporary recording (or the other way round). */
type Pair = { id: string; n: number };
export type SavedPart = Pair &
  ({ kind: 'sound'; content: Blob; length: number } | { kind: 'words'; cues: Caption[] });
const store = 'parts';
const key = (n: number, kind: SavedPart['kind']) => n + '-' + kind;

function known(part: SavedPart) {
  if (!part || typeof part.id !== 'string' || !Number.isInteger(part.n) || part.n < 1 || part.n > 999) return false;
  if (part.kind === 'words') return validCues(part.cues) && part.cues.length > 0;
  return (
    part.kind === 'sound' &&
    part.content instanceof Blob &&
    part.content.size > 0 &&
    part.content.size <= 180 * 1024 * 1024 &&
    Number.isFinite(part.length) &&
    part.length >= 1 &&
    part.length <= 3600
  );
}

export class Drawer {
  private get name() { return shelfName('night-album-v1'); }
  private async transact<T>(mode: IDBTransactionMode, write: (db: IDBObjectStore) => () => T) {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(this.name, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(store);
      };
      req.onblocked = () => reject(new Error('The saved collection is open in another tab.'));
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    db.onversionchange = () => db.close();
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        tx.onabort = () => reject(tx.error ?? new Error('Local storage unavailable.'));
        try {
          const reply = write(tx.objectStore(store));
          tx.oncomplete = () => resolve(reply());
        } catch (e) {
          tx.abort();
          reject(e);
        }
      });
    } finally {
      db.close();
    }
  }
  async load(): Promise<SavedPart[]> {
    // A first-time visit does not create a database when enumeration is available.
    if (
      typeof indexedDB.databases === 'function' &&
      !(await indexedDB.databases()).some((s) => s.name === this.name)
    )
      return [];
    const data = await this.transact('readonly', (s) => {
      const query = s.getAll();
      return () => query.result as SavedPart[];
    });
    return data.filter(known);
  }
  async save(parts: SavedPart[]) {
    if (!parts.length) return;
    if (!parts.every(known)) throw new Error('Cannot keep an incomplete file.');
    await this.transact('readwrite', (s) => {
      for (const item of parts) s.put(item, key(item.n, item.kind));
      return () => undefined;
    });
  }
  async forget(n?: number) {
    await this.transact('readwrite', (s) => {
      if (n === undefined) s.clear();
      else {
        s.delete(key(n, 'sound'));
        s.delete(key(n, 'words'));
      }
      return () => undefined;
    });
  }
}
