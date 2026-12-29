/**
 * The original Line 13 file signature is a three-byte publisher code.
 * Only the exact v1 formats may be imported. New saves always use Waypoint.
 * All callers still run their normal schema, size and consistency checks.
 */
const signature = String.fromCharCode(0x6f, 0x77, 0x6c);
const oldLine = signature + '-line-';
const currentLine = 'waypoint-';
export const earlierRating = signature + 's';
export const previousFile = (format: string) => format.replace(/^waypoint-13(?=\/|$)/, oldLine + '13');
export const isTownSlot = (key: string) =>
  (key.startsWith(signature + '-') || key.startsWith(currentLine)) && /^[a-z]{9}-v1$/.test(key.slice(key.indexOf('-') + 1));

const shelves = [
  'profile-v1', 'best', 'story-v2', 'night-album-1', 'avenues-v1', 'relief-v1',
  'controls-v1', 'preferences-v1', 'curb-school-v1', 'driver-v1', 'cab-v1',
  'borough-v1', 'visited-v1', ...Array.from({length:9}, (_, i) => 'week-v1-' + i),
  'postcards-v1', 'photos-v2',
];

/** One-time, origin-local copy. Newer entries always win. Keep every old
 * entry intact. A cleared checkpoint must not come back on the next boot. */
export function continueJourney(store: Pick<Storage,'getItem'|'setItem'>) {
  const stamp = 'waypoint-shelves-v1';
  if (store.getItem(stamp) !== null) return;
  let found = false;
  for (const name of shelves) {
    const from = name === 'night-album-1' ? signature + '-' : oldLine;
    const old = store.getItem(from + name);
    if (old === null) continue;
    found = true;
    const to = currentLine + name;
    if (store.getItem(to) !== null) continue;
    try { JSON.parse(old); } catch { continue; }
    store.setItem(to, old);
  }
  if (found) store.setItem(stamp, '1');
}

/** Reuse an existing on-device photo or sound store in place. Never copy
 * large blobs, send them to a server or open an unused database to probe it. */
type Library = '13' | 'trip-camera' | 'night-album-v1';
const inherited = new Set<Library>();
export const shelfName = (name: Library) => (inherited.has(name) ? oldLine : currentLine) + name;
export function existingLibraries(dbs: readonly IDBDatabaseInfo[]) {
  const names = new Set(dbs.map(({name}) => name));
  for (const name of ['13', 'trip-camera', 'night-album-v1'] as const) {
    if (names.has(oldLine + name) && !names.has(currentLine + name)) inherited.add(name);
    else inherited.delete(name);
  }
}

export async function findLibraries() {
  try {
    if (typeof indexedDB.databases !== 'function') return;
    const list = await Promise.race([
      indexedDB.databases(),
      new Promise<undefined>(resolve => setTimeout(resolve, 500))
    ]);
    if (list) existingLibraries(list);
  } catch {
    // Private windows can deny database enumeration. Do not block play.
  }
}
