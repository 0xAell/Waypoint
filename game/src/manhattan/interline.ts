import { damp, Rng } from '../core/math';
import type { RecordCard } from './duty';
import { fromRecord, indexOfService, type Pattern } from './patterns';
import { validMachine, type MachineState } from './plant';
import { skies } from './skies';

// Both Reservoir services use the same southbound flag. Park & Plaza
// starts farther down Fifth and can only turn back onto its own route.
const successor = [2, 1, 0];
export interface Turn {
  from: number;
  departure: number;
  wait: number;
  pressure: number;
  plant: MachineState;
  aboard: number;
  metres: number;
  points: number;
  time: number;
}

export function validNext(t: Turn, line: number, sky: number) {
  const count = (n: number, limit: number) => Number.isInteger(n) && n >= 0 && n <= limit;
  const hour = skies[sky]?.hour * 3600;
  return (
    !!t &&
    count(t.from, 2) &&
    successor[t.from] === line &&
    count(t.wait, 179) &&
    t.wait >= 120 &&
    count(t.departure, 26 * 3600) &&
    t.departure % 60 === 0 &&
    t.departure > hour &&
    t.departure <= hour + 3 * 3600 &&
    Number.isFinite(t.pressure) &&
    t.pressure >= 0 &&
    t.pressure <= 125 &&
    !!t.plant &&
    validMachine(t.plant) &&
    count(t.aboard, 200) &&
    count(t.metres, 20000) &&
    count(t.points, 100) &&
    count(t.time, 7200)
  );
}

export function eligible(q: RecordCard) {
  const line = fromRecord(q);
  return (
    !!line &&
    !!q.plant &&
    !q.turn &&
    q.slot === undefined &&
    q.tows === 0 &&
    q.crashes === 0 &&
    q.calls === line.calls.length + 1 &&
    q.detail?.length === q.calls &&
    !q.detail[q.calls - 1]?.miss &&
    q.time <= 7200 &&
    q.metres !== undefined &&
    q.metres <= 20000
  );
}

export function second(q: RecordCard, pressure: number) {
  if (!eligible(q)) return;
  const from = indexOfService(fromRecord(q)!),
    line = successor[from];
  const off = q.start! + q.time;
  const departure = Math.ceil(off / 60) * 60 + 120;
  const turn: Turn = {
    from,
    departure,
    wait: departure - off,
    pressure,
    plant: q.plant!,
    aboard: q.aboard,
    metres: q.metres!,
    points: q.points,
    time: q.time,
  };
  if (!validNext(turn, line, q.sky)) return;
  const seed = new Rng(q.seed ^ 0x1495d1).int(1, 2147483646);
  const pattern: Pattern =
    q.pattern === 'request' ? 'local' : q.pattern === 'limited' ? 'rush' : q.pattern === 'rush' ? 'limited' : 'request';
  // No two impossible events on the same working. A quiet ticket
  // stays quiet even when the next run changes its service pattern.
  const ticket = q.ticket === 'chance' && !q.passage ? 'chance' : 'local';
  return { line, turn, seed, pattern, ticket } as const;
}

// The bus is parked with engine off between trips. Retain residual
// heat and the switch positions. Totals on the new farebox start at
// zero and are combined on the two-run receipt at sign-off.
export function restart(t: Turn, outside: number): MachineState {
  const m = t.plant,
    wait = t.wait;
  return {
    ...m,
    litres: 0,
    retarded: 0,
    assisted: 0,
    oil: damp(m.oil, outside, 0.0011, wait),
    brake: damp(m.brake, outside, 0.0017, wait),
    saloon: damp(m.saloon, outside, 0.00155, wait),
    climate: m.climate && { ...m.climate, pane: damp(m.climate.pane, outside, 0.0023, wait) },
  };
}
