// Everything in this file works without a scene, a screen or a clock.
// The toy, its numbered diagram and the non-spatial controls use the same
// points. X increases to the right. Z increases towards the long front lip.
export const stations = ['Mill', 'Bakery', 'Clock', 'Lighthouse'] as const;
export type Stop = (typeof stations)[number];
export type Lever = 0 | 1 | 2;
export type Peg = Lever | -1;
export const levers = [0, 1, 2] as const;
export const forks = ['Central', 'West', 'East'];
export const settings = [
  ['West', 'East'],
  ['Bakery', 'Mill'],
  ['Clock', 'Lighthouse'],
] as const;
export const timetable: { name: string; stops: Stop[]; initial: number; peg: Peg }[] = [
  { name: 'The keeper', stops: ['Lighthouse'], initial: 0, peg: -1 },
  { name: 'First loaves', stops: ['Mill', 'Clock', 'Bakery'], initial: 5, peg: -1 },
  { name: 'High water', stops: ['Lighthouse', 'Bakery', 'Lighthouse', 'Mill'], initial: 2, peg: 1 },
  { name: 'Sunday service', stops: [], initial: 5, peg: -1 },
];
export const turned = (mask: number, lever: Lever) => Boolean(mask & (1 << lever));
export const pointsTo = (mask: number, lever: Lever) => settings[lever][Number(turned(mask, lever))];
export const toggle = (mask: number, lever: Lever) => mask ^ (1 << lever);
export function depart(mask: number, peg: Peg) {
  const branch = turned(mask, 0) ? 2 : 1;
  const stop = settings[branch][Number(turned(mask, branch))];
  const afterCentral = peg === 0 ? mask : toggle(mask, 0);
  const after = peg === branch ? afterCentral : toggle(afterCentral, branch);
  return { branch, stop, afterCentral, after } as const;
}
export function itinerary(mask: number, peg: Peg, count: number) {
  const stops: Stop[] = [];
  for (let i = 0; i < count; i++) {
    const turn = depart(mask, peg);
    stops.push(turn.stop);
    mask = turn.after;
  }
  return stops;
}
export function pegs(round: number): Peg[] {
  if (round === 2) return [1, 2];
  if (round === 3) return [-1, 1, 0, 2];
  return [-1];
}

// Minimise changes to the player's arrangement. Never move the west arrow
// for a trip that only visits the east side.
export function tip(round: number, mask: number, peg: Peg) {
  const target = timetable[round].stops;
  if (!target.length) return 'Try a peg at Central to run one side of town all day.';
  let cost = Infinity;
  let text = 'Ready for departure. Wind the key.';
  for (const p of pegs(round))
    for (let m = 0; m < 8; m++) {
      const stops = itinerary(m, p, target.length);
      if (stops.some((s, i) => target[i] !== s)) continue;
      const changes = levers.filter((i) => turned(m, i) !== turned(mask, i));
      const moves = changes.length + Number(p !== peg);
      if (moves >= cost) continue;
      cost = moves;
      const key = changes[0];
      if (peg !== p) text = 'Move the peg to East. Both trips need the lighthouse.';
      else if (changes.length) text = `Point ${forks[key]} towards ${pointsTo(m, key)}.`;
    }
  return text;
}
export const hinge = [
  [0, 1.12],
  [-1.84, -0.32],
  [1.84, -0.32],
] as const;
export const sign: Record<Stop, readonly [number, number]> = {
  Mill: [-3.49, -2.09],
  Bakery: [-3.475, -0.32],
  Clock: [3.475, -0.32],
  Lighthouse: [3.49, -2.09],
};
export const phase = { central: 0.147, side: 0.329, arrive: 0.45, leave: 0.597, dwell: 0.93 };
export const lapSeconds = 4.25;

export class Winding {
  round = 0;
  mask = 0;
  peg: Peg = -1;
  active = false;
  at = 0;
  lap = 0;
  visited: Stop[] = [];
  misses = 0;
  fast = false;
  event = '';
  done = false;
  assist = false;
  start(round: number) {
    this.round = round;
    this.misses = 0;
    this.mask = timetable[round].initial;
    this.peg = timetable[round].peg;
    this.fast = false;
    this.reset();
  }
  get free() {
    return this.round === 3;
  }
  get target() {
    return timetable[this.round].stops;
  }
  get locked() {
    return this.active || this.done;
  }
  get advice() {
    return tip(this.round, this.mask, this.peg);
  }
  get step() {
    // The set of used arrows repeats after at most four laps. Keep
    // Sunday service constant-cost even if it's been running all day.
    let state = this.mask;
    for (let k = 0; k < this.at % 4; k++) state = depart(state, this.peg).after;
    return { start: state, ...depart(state, this.peg) };
  }
  get display() {
    if (!this.active) return this.mask;
    const { start, afterCentral, after } = this.step;
    if (this.lap < phase.central) return start;
    if (this.lap < phase.side) return afterCentral;
    return after;
  }
  get waiting() {
    return this.active && this.lap >= phase.arrive && this.lap < phase.leave;
  }
  get wrong() {
    const n = this.visited.length - 1;
    return !this.free && n >= 0 && this.visited[n] !== this.target[n];
  }
  private reset() {
    this.active = false;
    this.at = this.lap = 0;
    this.visited = [];
    this.event = '';
    this.done = this.assist = false;
  }
  turn(i: Lever) {
    if (this.locked) return;
    this.reset();
    this.mask = toggle(this.mask, i);
  }
  pin() {
    if (this.locked || this.round < 2) return;
    this.reset();
    const choices = pegs(this.round);
    this.peg = choices[(choices.indexOf(this.peg) + 1) % choices.length];
  }
  wind() {
    if (this.locked) return;
    this.reset();
    this.active = true;
  }
  rewind() {
    if (this.active) this.reset();
  }
  tick(dt: number, onHit?: (event: 'fork' | 'visit' | 'end' | 'miss') => void) {
    if (!this.active || !(dt > 0) || !Number.isFinite(dt)) return;
    let remaining = (dt / lapSeconds) * (this.fast ? 2 : 1);
    while (remaining > 0 && this.active) {
      const take = Math.min(1 - this.lap, remaining);
      const before = this.lap;
      this.lap += take;
      remaining -= take;
      if (before < phase.central && this.lap >= phase.central && this.peg !== 0) onHit?.('fork');
      if (before < phase.side && this.lap >= phase.side && this.peg !== this.step.branch) onHit?.('fork');
      if (before < phase.arrive && this.lap >= phase.arrive) {
        this.visited.push(this.step.stop);
        if (this.free && this.visited.length > 4) this.visited.shift();
        onHit?.('visit');
      }
      if (this.lap < 1) break;
      this.lap = 0;
      this.at++;
      if (this.free) continue;
      if (this.wrong) {
        this.misses++;
        this.active = false;
        this.event = `Reached ${this.visited.at(-1)}. Needed ${this.target[this.at - 1]}.`;
        onHit?.('miss');
      } else if (this.at >= this.target.length) {
        this.done = true;
        this.active = false;
        onHit?.('end');
      }
    }
  }
}
