import { Rng } from '../core/math';
import { skies } from './skies';
import { services } from './line';
import type { RecordCard } from './duty';
import { patterned, type Pattern } from './patterns';
import { trip, type Driver } from './recorder';

interface Job {
  day: string;
  title: string;
  line: number;
  sky: number;
  pattern: Pattern;
  seed: number;
  rest: boolean;
  name: string;
  from: string;
  to: string;
  slip: string;
  request: string;
  letter: string;
}
// Each signature belongs to a rider with a real booking. Keep seeds fixed
// so a return visit, the recordings and a mid-route save all refer to the
// same people. A change to a manifest should fail the casting checks.
export const week: readonly Job[] = [
  {
    day: 'Monday',
    title: 'A box of pins',
    line: 0,
    sky: 0,
    pattern: 'local',
    seed: 10530002,
    rest: true,
    name: 'Vera',
    from: 'Reservoir walk',
    to: 'The Met',
    slip: 'Costume fitting at four. Vera has a box of pins on her lap and half a wedding dress over her arm.',
    request: 'Make at least 9 precise stops, including The Met.',
    letter: 'I stepped straight onto the pavement. Didn’t have to lift the hem once.',
  },
  {
    day: 'Tuesday',
    title: 'Room tone',
    line: 1,
    sky: 1,
    pattern: 'limited',
    seed: 10630049,
    rest: true,
    name: 'Kit',
    from: 'Grand Army Plaza',
    to: 'The Carlyle',
    slip: 'Kit is trying to get a clean recording of rain on the roof. He tends to miss his stop with those headphones on.',
    request: 'At the reminder prompt before The Carlyle, press F or tap Remind rider.',
    letter: 'One tire on wet stone, a woman humming and your voice just in time. Keeping all three.',
  },
  {
    day: 'Wednesday',
    title: 'The good china',
    line: 0,
    sky: 0,
    pattern: 'rush',
    seed: 10730039,
    rest: false,
    name: 'Inez',
    from: 'Neue Galerie',
    to: 'Carnegie Hill',
    slip: 'Inez borrowed the café’s best plates. There’s barely room for the stack on the way back from the morning sale.',
    request: 'Keep the number of rough moves down to two or fewer.',
    letter: 'Twenty-four on the way out. Twenty-four on the way home. Next roll is on me.',
  },
  {
    day: 'Thursday',
    title: 'One more dance',
    line: 2,
    sky: 2,
    pattern: 'limited',
    seed: 10830002,
    rest: true,
    name: 'Leon',
    from: 'Armory walk',
    to: 'East 95th Street',
    slip: 'Leon has his good shoes in a paper bag. His wife thinks he’s on nights. He’d like to catch the last dance.',
    request: 'Be on time at East 95th Street and at all but two calls overall.',
    letter: 'We got a slow one. Even my left foot knew what to do.',
  },
  {
    day: 'Friday',
    title: 'Charcoal',
    line: 1,
    sky: 3,
    pattern: 'local',
    seed: 10930000,
    rest: true,
    name: 'June',
    from: 'East 61st Street',
    to: 'The Carlyle',
    slip: 'June draws the park before her museum shift. The first snow makes a white page of the whole avenue.',
    request: 'Stay at or below 25 mph and make ten precise stops.',
    letter: 'I left a rectangle blank in the sketch. That’s where the steam from the road went.',
  },
  {
    day: 'Saturday',
    title: 'A folded map',
    line: 1,
    sky: 1,
    pattern: 'rush',
    seed: 11030007,
    rest: false,
    name: 'Frank',
    from: 'Central Park Zoo',
    to: 'Breuer Building',
    slip: 'Frank is carrying a street map his father marked in pencil. He wants to see if the old repair shop is still there.',
    request: 'Bring this crowded service home with a grade of 90 or higher.',
    letter: 'The shop was where he said. For a minute I could even read the price of a new heel.',
  },
  {
    day: 'Sunday',
    title: 'The last fitting',
    line: 2,
    sky: 0,
    pattern: 'local',
    seed: 11130004,
    rest: true,
    name: 'Vera',
    from: 'Armory walk',
    to: 'East 84th Street',
    slip: 'The dress is finished. Vera is going straight to the wedding. She’s looking for one familiar face behind the wheel.',
    request: 'Serve all 24 calls on time, with at least 20 precise stops.',
    letter: 'They danced until the staff stacked the chairs. I think I saw your night porter.',
  },
  {
    day: 'Cover A',
    title: 'The quiet take',
    line: 0,
    sky: 2,
    pattern: 'limited',
    seed: 11230001,
    rest: true,
    name: 'Kit',
    from: 'Reservoir walk',
    to: 'East 95th Street',
    slip: 'A late extra. Kit has one take left and wants the sound of a bus settling at the curb. Give him a smooth ride.',
    request: 'Make every stop precise. No rough moves.',
    letter: 'That little sigh after the brakes let go is the last sound on the record.',
  },
  {
    day: 'Cover B',
    title: 'The long queue',
    line: 2,
    sky: 3,
    pattern: 'rush',
    seed: 11330006,
    rest: false,
    name: 'Inez',
    from: 'Reservoir walk',
    to: 'The park wall',
    slip: 'A hundred tickets on a snowy morning. Inez is first in the queue with her fare and a bag of warm rolls.',
    request: 'In Operator shift, help with the first fare check at Reservoir walk.',
    letter: 'You had time for me with that queue behind me. The warm one in the paper bag is yours.',
  },
];
export const isSlot = (i: unknown): i is number =>
  typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < week.length;
export const shiftLine = (i: number) => patterned(services[week[i].line], week[i].pattern);
export const jobTime = (i: number) => skies[week[i].sky].hour * 3600 + new Rng(week[i].seed + 164).int(0, 11) * 300;
export function validSlot(
  i: unknown,
  line: number,
  q: { seed: number; pattern?: Pattern; rest?: boolean; sky: number },
) {
  if (!isSlot(i)) return false;
  const w = week[i];
  return (
    line === w.line && w.sky === q.sky && w.seed === q.seed && w.pattern === (q.pattern ?? 'local') && w.rest === q.rest
  );
}
export function objective(i: number, r: RecordCard) {
  const keep = shiftLine(i).calls.findIndex((c) => c.name === week[i].to);
  const landing = r.detail?.[keep];
  switch (i) {
    case 0:
      return r.exact >= 9 && !!landing?.exact;
    case 1:
      return !!r.helped;
    case 2:
      return r.rough <= 2;
    case 3:
      return (
        r.onTime >= r.calls - 2 &&
        !!landing &&
        !landing.miss &&
        landing.early >= -80 &&
        landing.early - landing.dwell <= 35
      );
    case 4:
      return !r.speeding && r.exact >= 10 && !!r.detail?.every((x) => (x.meter?.mph ?? 26) <= 25);
    case 5:
      return r.points >= 90;
    case 6:
      return r.onTime === r.calls && r.exact >= 20;
    case 7:
      return r.exact === r.calls && !r.rough;
    case 8:
      return !!r.manual && r.detail?.[0]?.meter?.check?.by === 'driver';
    default:
      return false;
  }
}
export function evaluate(q: RecordCard) {
  const { metres, driver, total } = trip(q);
  const wheel = total > 0 && driver !== 'legacy' && metres[0] + metres[1] >= metres[2];
  const all = isSlot(q.slot) && shiftLine(q.slot).calls.length + 1 === q.calls;
  const good = !q.red && !q.crashes && !q.missed && !q.tows;
  const goal = all && objective(q.slot!, q);
  const star = wheel && good && goal;
  return {
    driver,
    star,
    wheel,
    goal,
    reason: !good
      ? 'Serve every stop without a contact, red signal or recovery.'
      : !wheel
        ? 'Drive at least half the route yourself. Both aids are welcome.'
        : !goal
          ? 'Check the passenger’s request on the roster.'
          : '',
  };
}

export const slotKey = (i: number) => 'waypoint-week-v1-' + i;
type Signed = { star: boolean; best: number; driver: Driver; solo?: number; helped: boolean };
const ranked: Driver[] = ['march', 'shared', 'aided', 'solo'];
const point = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100;
function read(i: number): Signed | undefined {
  try {
    const raw = localStorage.getItem(slotKey(i));
    if (!raw || raw.length > 180) return;
    const q = JSON.parse(raw);
    if (
      !q ||
      typeof q.star !== 'boolean' ||
      typeof q.helped !== 'boolean' ||
      !point(q.best) ||
      !ranked.includes(q.driver)
    )
      return;
    if (q.solo !== undefined && (!point(q.solo) || q.solo > q.best)) return;
    return { star: q.star, helped: q.helped, best: q.best, driver: q.driver, solo: q.solo };
  } catch {
    /* Private window */
  }
}
function merge(a: Signed | undefined, b: Signed) {
  if (!a) return b;
  const first = a.best > b.best || (a.best === b.best && ranked.indexOf(a.driver) > ranked.indexOf(b.driver));
  const solo = Math.max(a.solo ?? -1, b.solo ?? -1);
  return {
    star: a.star || b.star,
    helped: a.helped || b.helped,
    best: Math.max(a.best, b.best),
    driver: first ? a.driver : b.driver,
    solo: solo >= 0 ? solo : undefined,
  };
}
export class Week {
  readonly slips = week.map((_, i) => read(i));
  temporary = false;
  get completed() {
    return this.slips.slice(0, 7).filter(Boolean).length;
  }
  get stars() {
    return this.slips.filter((q) => q?.star).length;
  }
  get enamel() {
    return this.completed < 7 ? 0 : this.stars === 9 ? 2 : 1;
  }
  next() {
    const empty = this.slips.findIndex((q) => !q);
    return empty >= 0
      ? empty
      : Math.max(
          0,
          this.slips.findIndex((q) => !q?.star),
        );
  }
  refresh() {
    for (let i = 0; i < week.length; i++) {
      const signed = read(i);
      if (signed) this.slips[i] = merge(this.slips[i], signed);
    }
  }
  // Only invoked after the terminal doors have cycled. A file is a
  // recognition of the whole crew. A commendation needs real wheel time.
  file(q: RecordCard) {
    const i = q.slot;
    if (
      !isSlot(i) ||
      !validSlot(
        i,
        services.findIndex((x) => x.code === q.code),
        q,
      ) ||
      q.ticket !== 'chance' ||
      !point(q.points)
    )
      return false;
    if (q.calls !== shiftLine(i).calls.length + 1 || q.detail?.length !== q.calls) return false;
    const { star, driver } = evaluate(q);
    if (!ranked.includes(driver)) return false;
    const d = read(i);
    const result = merge(this.slips[i], {
      star,
      driver,
      helped: !!q.helped,
      best: q.points,
      solo: driver === 'solo' ? q.points : undefined,
    });
    this.slips[i] = d ? merge(d, result) : result;
    try {
      localStorage.setItem(slotKey(i), JSON.stringify(this.slips[i]));
    } catch {
      this.temporary = true;
    }
    return true;
  }
}
