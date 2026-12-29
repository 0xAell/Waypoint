import { sessionOnly } from '../core/shelf';
import type { Passport } from './passport';

type Cache = Pick<Storage, 'getItem' | 'setItem'>;
function local(): Cache | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * A completed stamp is a souvenir, independent of a rolling service log or
 * replaying a chapter. The ledger only stores one fixed bit per authored
 * stamp. No copy of a save, imported file, clock, picture or user text.
 * Never replace a record from a later version. Tabs punch separate holes,
 * so a driver in one tab cannot unstamp a trip finished in another.
 */
export class Postmarks {
  private readonly punched = new Set<string>();
  constructor(private readonly shelf: Cache | null = local()) {}

  collect(raw: Passport, temporary = sessionOnly()): Passport {
    let saved = raw.saved && !!this.shelf && !temporary;
    const milestones = Object.freeze(
      raw.milestones.map((item) => {
        const key = 'waypoint-stamp-v1:' + item.id;
        const found = this.punched.has(item.id);
        if (item.earned) this.punched.add(item.id);
        if (this.shelf) {
          try {
            const stamp = this.shelf.getItem(key);
            if (stamp === '1') this.punched.add(item.id);
            else if (stamp !== null) saved = false;
            // Only file currently satisfied objectives. A user who disables
            // writes or clears storage can keep previous stamps in this tab.
            else if (item.earned && !temporary) this.shelf.setItem(key, '1');
            else if (found) saved = false;
          } catch {
            saved = false;
          }
        }
        if (item.earned || !this.punched.has(item.id)) return item;
        return Object.freeze({ ...item, current: item.target, earned: true });
      }),
    );
    const same = milestones.find((m) => m.id === raw.next.id && !m.earned);
    const next = same ?? milestones.find((m) => !m.earned) ?? milestones.find((m) => m.id === 'home') ?? raw.next;
    return Object.freeze({ milestones, next, saved, completed: milestones.filter((m) => m.earned).length });
  }
}
