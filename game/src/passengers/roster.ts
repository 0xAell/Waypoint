import { Rng } from '../core/math';
import { SPECIALS, type SpecialDef } from './rules';
import { STOPS } from '../world/route';

export interface Booking {
  def: SpecialDef;
  leg: number;
  to: number;
}

/** Deal one encounter to each outward stop. A rider with only one possible
 * platform can bump somebody with alternatives, even if they draw last. */
export function bookings(night: number): Booking[] {
  const random = new Rng(1000 + 77 * night);
  const choices = SPECIALS.map((r) => night === 1 ? [r.home] : random.shuffle([...r.homes]));
  const platform = new Map<number, number>();
  const place = (id: number, checked: Set<number>): boolean => {
    for (const stop of choices[id]) {
      if (checked.has(stop)) continue;
      checked.add(stop);
      const previous = platform.get(stop);
      if (previous === undefined || place(previous, checked)) {
        platform.set(stop, id);
        return true;
      }
    }
    return false;
  };
  for (const id of random.shuffle(SPECIALS.map((_, i) => i))) {
    if (!place(id, new Set())) throw new Error(`No platform for ${SPECIALS[id].name}`);
  }
  return [...platform].sort(([a], [b]) => a - b).map(([leg, id]) => {
    const def = SPECIALS[id];
    const rides = night === 1 ? def.rides : random.int(Math.min(2, def.rides), def.rides + 1);
    // The Professor needs the bridge straight before he alights at the lighthouse.
    const to = Math.min(STOPS.length, Math.max(leg + rides, def.id === 'professor' ? 5 : 0));
    return { def, leg, to };
  });
}
