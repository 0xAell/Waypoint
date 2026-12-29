// The active journey uses the same keys as earlier releases. They must
// remain readable even when IndexedDB is absent (notably local HTML files).
// A file explicitly opened for one session must never partially replace
// the previous autosave if disk space becomes available again.
let visiting = false;
let shared = false;
const expected = new Map<string, string | null>();
let warn = () => {};

/** Other tabs can be halfway through a different journey. Guard against
 * resuming from a stale title or overwriting a newer print on returning
 * from the back/forward cache. Manual copies have their own transactions. */
export function monitorSlots(keys: string[], stale: () => void) {
  let store: Storage;
  try {
    store = localStorage;
    for (const key of keys) expected.set(key, store.getItem(key));
  } catch {
    expected.clear();
    return;
  }
  warn = stale;
  const refresh = () => {
    try {
      for (const [key] of expected) verify(store, key);
    } catch {
      // Loss of access is handled at the next write.
    }
  };
  addEventListener('storage', (event) => {
    if (event.storageArea === store && (!event.key || expected.has(event.key))) refresh();
  });
  addEventListener('pageshow', (event) => {
    if (event.persisted) refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}
function verify(store: Storage, key: string) {
  if (shared || !expected.has(key) || expected.get(key) === store.getItem(key)) return;
  shared = true;
  warn();
}
export const anotherTab = () => shared;

export function writeProgress(key: string, value: string) {
  if (visiting) throw new Error('Visiting another journey');
  const store = localStorage;
  verify(store, key);
  if (shared) throw new Error('Another tab saved first');
  store.setItem(key, value);
  if (expected.has(key)) expected.set(key, value);
}

export function replaceActive(entries: Record<string, string>, temporary = false) {
  if (!temporary) {
    const store = localStorage;
    for (const key in entries) verify(store, key);
    if (shared) throw new Error('Another tab saved first');
    const plan = Object.entries(entries)
      .map(([key, value]) => {
        const old = store.getItem(key);
        return { key, value, old, delta: value.length - (old?.length ?? 0) };
      })
      .filter(({ old, value }) => old !== value)
      .sort((a, b) => a.delta - b.delta);
    // Shrink first for browsers with a small localStorage quota. A single
    // setItem is all-or-nothing. Roll back a multi-key change in reverse order.
    let changed = 0;
    try {
      for (const { key, value } of plan) {
        store.setItem(key, value);
        changed++;
      }
    } catch (error) {
      let failed = false;
      for (let i = changed - 1; i >= 0; --i) {
        const { key, old } = plan[i];
        try {
          if (old === null) store.removeItem(key);
          else store.setItem(key, old);
        } catch {
          failed = true;
        }
      }
      if (failed) throw new Error('Recovery copy needed');
      throw error;
    }
    for (const { key, value } of plan) if (expected.has(key)) expected.set(key, value);
  }
  visiting = temporary;
}

export function sessionOnly() {
  return visiting || shared;
}
