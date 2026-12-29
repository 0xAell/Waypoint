import { cabin } from './keel';
import { approach, clamp01, Rng, smooth } from '../core/math';
import { type Place, destinations } from '../elsewhere/atlas';
import type { CompanyEvent } from '../company/company';

export const diversions = ['whales', 'break', 'tide', 'past', 'future', 'alpine', 'ember'] as const;
export type Detour = (typeof diversions)[number];
export const choices = ['chance', 'local', 'works', ...diversions, 'tour'] as const;
export const journeys = ['past', 'alpine', 'ember', 'tide', 'future'] as const satisfies readonly Place[];
// Reserve the last approach for getting home. Even the six-stop Limited
// has one full leg per destination. Longer routes stay for several stops.
export function section(index: number, stages: number) {
  return Math.min(
    journeys.length - 1,
    Math.floor((Math.max(0, index - 1) * journeys.length) / Math.max(1, stages - 1)),
  );
}
export type Choice = (typeof choices)[number];

export const tickets: Record<Choice, [name: string, summary: string]> = {
  tour: [
    'Grand tour',
    'Five worlds, one timetable. From Fifth in 1936 to the sky gardens of 2316, via the lake, the red moon and the sea.',
  ],
  chance: ['Ordinary timetable', 'Most shifts stay in town. Sometimes the back of the bus has other plans.'],
  local: ['City only', 'A whole circuit on Fifth and Madison. The street stays put.'],
  works: ['Water main', 'A repair crew has closed the curb lane. Ease left and keep to 15 mph between the signs.'],
  whales: ['The lost calf', 'A small passenger slips down the aisle. Listen for the answer overhead.'],
  break: ['Loose work', 'Something in the roof works free. Help March put the coach back together.'],
  tide: ['High water', 'The aisle fills from the back. Steer like a boat and let the water drop at stops.'],
  past: [destinations.past, 'Keep the same service along the avenue before the war.'],
  future: [destinations.future, 'An elevated garden follows the old street grid in the twenty-fourth century.'],
  alpine: [destinations.alpine, 'An unexpected snow line. Brake early along the lake under the ridge.'],
  ember: [destinations.ember, 'Keep a lookout for the low freighters over the copper canyons.'],
};
export const isChoice = (name: unknown): name is Choice => typeof name === 'string' && choices.some((k) => k === name);

// A separate stream keeps passenger selection, clues and city traffic
// identical when replaying the same shift with a different ticket.
export function ticket(choice: Choice, seed: number, stages: number) {
  const draw = new Rng(seed ^ 0x1343a0f5);
  const normal = choice === 'chance';
  const kind = normal
    ? draw.chance(0.36)
      ? draw.pick(diversions)
      : null
    : choice === 'local' || choice === 'works'
      ? null
      : choice === 'tour'
        ? journeys[0]
        : choice;
  const call = normal ? draw.int(3, Math.max(3, stages - 3)) : 1;
  const delay = normal ? draw.int(100, 122) : 0;
  return { kind, call, delay };
}
const durations: Record<Detour, number> = {
  whales: 63,
  break: 35,
  tide: 110,
  past: 158,
  future: 158,
  alpine: 176,
  ember: 164,
};

export type PassageSave = {
  choice: Choice;
  age: number;
  retreat: number;
  spent: boolean;
  lift: number;
  steady?: number;
  part?: number;
  stamp?: number;
  // Once a rider requests a walk, keep this segment in Manhattan.
  stayed?: boolean;
};
export function validPassage(q: PassageSave) {
  const unit = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  return (
    !!q &&
    isChoice(q.choice) &&
    Number.isFinite(q.age) &&
    q.age >= 0 &&
    (q.choice === 'tour'
      ? q.age <= 86400 &&
        Number.isInteger(q.part) &&
        q.part! >= 0 &&
        q.part! < journeys.length &&
        Number.isInteger(q.stamp) &&
        q.stamp! >= 0 &&
        q.stamp! < 1 << (1 + q.part!) &&
        typeof q.stayed === 'boolean' &&
        (!q.stayed || q.age === 0) &&
        (!q.lift || journeys[q.part!] === 'tide')
      : q.age <= 180 && q.stamp === undefined && q.part === undefined && q.stayed === undefined) &&
    (q.steady === undefined || (Number.isFinite(q.steady) && q.steady >= 0 && q.steady <= 4)) &&
    unit(q.retreat) &&
    unit(q.lift) &&
    typeof q.spent === 'boolean'
  );
}

interface Frame {
  index: number;
  time: number;
  progress: number;
  approach: boolean;
  aboard: boolean;
  exit: boolean;
  remaining: number;
  stages: number;
}

/** The only clock for a passage. It runs at simulation rate and never in
 * dispatch or on the pause screen. No scene can change a route coordinate. */
export class Passage {
  readonly plan;
  age = 0;
  spent = false;
  lift = 0;
  private retreat = 0;
  private part = 0;
  private stayed = false;
  marks = 0;
  get chapter() {
    return this.part;
  }
  protected steady = 0;
  get assisted() {
    return this.steady === 4;
  }
  constructor(
    readonly choice: Choice,
    seed: number,
    stages: number,
  ) {
    this.plan = ticket(choice, seed, stages);
  }
  snapshot(): PassageSave {
    const { choice, age, retreat, spent, lift } = this;
    const tour = choice === 'tour' ? { part: this.part, stamp: this.marks, stayed: this.stayed } : undefined;
    return { choice, age, retreat, spent, lift, steady: this.steady, ...tour };
  }
  restore(q: PassageSave) {
    if (!validPassage(q) || q.choice !== this.choice || !this.plan.kind) return;
    if (this.choice === 'tour') {
      this.part = q.part!;
      this.plan.kind = journeys[this.part];
      this.marks = q.stamp!;
      this.stayed = q.stayed!;
    }
    this.age = Math.min(q.age, this.duration);
    this.spent = q.spent || this.age >= this.duration;
    this.retreat = q.retreat;
    this.steady = q.steady ?? 0;
    this.lift = this.kind === 'tide' ? q.lift : 0;
  }
  get duration() {
    return this.choice === 'tour' ? 86400 : this.plan.kind ? durations[this.plan.kind] : 0;
  }
  get active() {
    return this.age > 0 && !this.spent && !!this.plan.kind;
  }
  get kind() {
    return this.active ? this.plan.kind : null;
  }
  get place(): Place | null {
    const k = this.kind;
    return k === 'whales' || k === 'break' ? null : k;
  }
  get blend() {
    return this.active
      ? smooth(0, 7, this.age) * smooth(0, 8, this.duration - this.age) * (1 - smooth(0, 1, this.retreat))
      : 0;
  }
  get returning() {
    return this.retreat > 0 || (this.active && this.duration - this.age < 8);
  }
  get canLeave() {
    return !this.place;
  }
  get water() {
    return this.kind === 'tide' ? cabin * this.lift : 0;
  }
  get adrift() {
    return this.kind === 'tide' ? smooth(0.42, 0.95, this.lift) : 0;
  }
  get moored() {
    return this.lift < 0.002;
  }
  get cue(): CompanyEvent {
    switch (this.kind) {
      case 'break':
        return this.age < 1.34 ? 'ordinary' : this.age < 14 ? 'break' : 'repair';
      case 'whales':
        return this.age > 5.34 && this.age < 57.4 ? 'whales' : 'ordinary';
      case 'tide':
        return this.returning || (this.age > 15 && this.lift < 0.19) ? 'land' : this.adrift > 0.45 ? 'boat' : 'flood';
      case 'past':
      case 'future':
        return this.blend > 0.43 ? this.kind : 'ordinary';
      case 'alpine':
        return this.blend > 0.43 ? 'snow' : 'ordinary';
      case 'ember':
        return this.blend > 0.43 ? 'space' : 'ordinary';
      default:
        return 'ordinary';
    }
  }
  tick(dt: number, f: Frame) {
    if (!this.plan.kind || this.spent) return;
    const tour = this.choice === 'tour';
    const part = tour ? section(f.index, f.stages) : 0;
    if (!this.active) {
      if (tour) {
        if (f.index >= f.stages) {
          this.spent = true;
          return;
        }
        if (part > this.part) {
          this.part = part;
          this.plan.kind = journeys[part];
          this.stayed = false;
        }
        if (this.stayed) return;
      }
      if (
        !f.approach ||
        !f.aboard ||
        f.exit ||
        f.progress < 2.8 ||
        f.remaining < 58 ||
        f.index < this.plan.call ||
        f.time < this.plan.delay ||
        f.index >= f.stages
      )
        return;
    }
    if (this.place && (part > this.part || f.exit || f.index >= f.stages || !f.aboard || this.retreat > 0)) {
      this.retreat = Math.min(1, this.retreat + dt / 6);
    }
    this.age = Math.min(this.duration, this.age + dt);
    if (tour && this.blend > 0.75) this.marks |= 1 << this.part;
    if (this.kind === 'tide') {
      // First the leak, then displacement, then the tyres take the weight
      // again. Drain on the approach so the doors can never open underwater.
      const wave =
        smooth(0.4, 8.4, this.age) * smooth(0, 7, this.duration - this.age) * (1 - smooth(0, 0.83, this.retreat));
      const depth = f.approach ? wave * smooth(14, 53, f.remaining) * smooth(0.05, 9, f.progress) : 0;
      this.lift = clamp01(approach(this.lift, depth, dt * 0.32));
    }
    if (this.age >= this.duration || this.retreat >= 1) {
      this.lift = 0;
      if (tour && f.index < f.stages && this.age < this.duration) {
        // Complete the landing before the next departure. The bare tick
        // with place=null also gives the visitor and water rigs a clean exit.
        this.age = 0;
        this.retreat = 0;
        this.stayed = true;
      } else this.spent = true;
    }
  }
}
