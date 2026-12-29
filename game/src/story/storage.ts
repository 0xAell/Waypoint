import { isTownSlot } from '../core/archive.ts';
// Story and photo slots used to be named after a town. Migrate just the
// corresponding v1 slots on this origin. Keep the originals for older builds.
export const storySlot = 'waypoint-story-v2';
export const albumSlot = 'waypoint-photos-v2';
export function readStorySlot(slot: string): string | null {
  const current = localStorage.getItem(slot);
  if (current !== null) return current;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !isTownSlot(key)) continue;
    try {
      const raw = localStorage.getItem(key);
      const save = JSON.parse(raw || 'null');
      if (
        save?.version !== 1 ||
        typeof save.boarded !== 'boolean' ||
        !Number.isInteger(save.stage) ||
        !Array.isArray(save.met) ||
        !Array.isArray(save.served) ||
        !Array.isArray(save.arches)
      )
        continue;
      const entry = slot === storySlot ? raw : localStorage.getItem(key.slice(0, -3) + '-album-v1');
      if (entry) {
        try {
          localStorage.setItem(slot, entry);
        } catch {
          /* Read-only or full. */
        }
        return entry;
      }
    } catch {
      /* Skip malformed data. */
    }
  }
  return null;
}
