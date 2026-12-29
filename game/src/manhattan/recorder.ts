import type { RecordCard } from './duty';
import { MPH } from './line';

// Local tachograph. Each row holds peak mph (half steps), accelerator
// and service brake percentages, plus one bit per operator and a work-zone flag. The sample
// period doubles on very long legs; coalescing preserves short peaks.
export type Ribbon = {
  step: number;
  seconds: number;
  metres: [number, number, number];
  tape: string;
};

const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const code = (n: number) => abc[Math.min(63, Math.max(0, Math.round(n)))];
const round = (n: number) => Math.round(100 * n) / 100;
const stepFor = (i: number) => 0.5 * 2 ** i;
const count = 240;

export class Recorder {
  private rows: number[] = [];
  private elapsed = 0;
  private tie = 0;
  private scale = 0;
  private peak = 0;
  private power = 0;
  private brake = 0;
  private bits = 0;
  private distance: [number, number, number] = [0, 0, 0];
  private write() {
    this.rows.push(this.peak, this.power, this.brake, this.bits);
    this.peak = this.power = this.brake = this.bits = 0;
    this.tie = 0;
    if (this.rows.length >= count * 4) {
      const r = this.rows;
      for (let k = 0; k < r.length; k += 8) {
        const j = k / 2;
        for (let i = 0; i < 3; i++) r[j + i] = Math.max(r[k + i], r[k + 4 + i]);
        r[j + 3] = r[k + 3] | r[k + 7];
      }
      r.length /= 2;
      this.scale++;
    }
  }
  add(dt: number, speed: number, power: number, brake: number, who: 0 | 1 | 2, limit = 25) {
    if (dt <= 0) return;
    this.elapsed += dt;
    this.distance[who] += Math.abs(speed) * dt;
    this.tie += dt;
    this.peak = Math.max(Math.abs(speed) * MPH, this.peak);
    this.power = Math.max(power, this.power);
    this.brake = Math.max(brake, this.brake);
    this.bits |= (1 << who) | (limit === 15 ? 8 : 0);
    if (this.tie >= stepFor(this.scale) - 1e-8) this.write();
  }
  take(): Ribbon {
    if (this.tie > 0) this.write();
    let tape = '';
    for (let i = 0; i < this.rows.length; i += 4) {
      const r = this.rows;
      tape += code(r[i] * 2) + code(r[i + 1] * 62) + code(r[i + 2] * 62) + code(r[i + 3]);
    }
    const step = stepFor(this.scale),
      seconds = round(this.elapsed),
      metres = this.distance.map(round) as Ribbon['metres'];
    this.elapsed = this.scale = 0;
    this.distance.fill(0);
    this.rows.length = 0;
    return { step, seconds, metres, tape };
  }
}

export function validRibbon(v: Ribbon) {
  return (
    !!v &&
    Number.isFinite(v.step) &&
    v.step >= 0.5 &&
    v.step <= 65536 &&
    Number.isInteger(Math.log2(v.step)) &&
    Number.isFinite(v.seconds) &&
    v.seconds >= 0 &&
    v.seconds < 1e7 &&
    Array.isArray(v.metres) &&
    v.metres.length === 3 &&
    v.metres.every((n) => Number.isFinite(n) && n >= 0 && n < 1e7) &&
    typeof v.tape === 'string' &&
    v.tape.length <= 4 * count &&
    /^(?:[A-Za-z0-9_-]{3}[B-HJ-P])*$/.test(v.tape) &&
    Math.abs((v.tape.length / 4) * v.step - v.seconds) < v.step + 0.01
  );
}

export function readTape(v: Ribbon) {
  if (!validRibbon(v)) return [];
  const get = (i: number) => abc.indexOf(v.tape[i]);
  return Array.from({ length: v.tape.length / 4 }, (_, n) => {
    const j = n * 4;
    return {
      speed: get(j) / 2,
      gas: Math.round(get(j + 1) / 0.62),
      brake: Math.round(get(j + 2) / 0.62),
      driver: get(j + 3) & 7,
      ...(get(j + 3) & 8 ? { limit: 15 } : {}),
    };
  });
}
const labels = {
  legacy: 'Earlier service',
  solo: 'Full control',
  aided: 'With aids',
  shared: 'Shared driving',
  march: 'Mr. March',
  station: 'Stationary',
} as const;
export type Driver = keyof typeof labels;
export function driverName(k: Driver) {
  return labels[k];
}

export function who(r: Pick<Ribbon, 'metres'>): Driver {
  const [solo, aided, march] = r.metres;
  if (march > 0) return solo + aided > 0 ? 'shared' : 'march';
  return aided > 0 ? 'aided' : solo > 0 ? 'solo' : 'station';
}

export function trip(q: RecordCard) {
  const metres: Ribbon['metres'] = [0, 0, 0];
  let legacy = !Array.isArray(q.detail) || !q.detail.length || q.detail.length !== q.calls;
  for (const t of Array.isArray(q.detail) ? q.detail.slice(0, 24) : []) {
    const r = t?.meter?.road;
    if (!r || !validRibbon(r)) {
      legacy = true;
      continue;
    }
    for (let i = 0; i < 3; i++) metres[i] += r.metres[i];
  }
  const driver: Driver = legacy ? 'legacy' : who({ metres });
  return { metres, driver, total: metres[0] + metres[1] + metres[2] };
}

export function bestSolo(log: RecordCard[]) {
  const rows = log.filter((q) => trip(q).driver === 'solo');
  return rows.length ? Math.max(...rows.map((q) => q.points)) : undefined;
}
