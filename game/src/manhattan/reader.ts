import type { Fare } from './schedule';

export type FareCheck = { paid: boolean; by: 'rider' | 'march' | 'driver'; tenths: number };
export const validFare = (event: FareCheck) =>
  !!event &&
  typeof event.paid === 'boolean' &&
  ['rider', 'march', 'driver'].includes(event.by) &&
  Number.isInteger(event.tenths) &&
  event.tenths >= 0 &&
  event.tenths <= 60;

// The same person's card catches twice on a replay, independent of driver,
// traffic and frame rate. Nobody is charged a second time or refused a seat.
export function needsHelp(q: Fare) {
  const h = Math.imul(q.style ^ (q.style >>> 11), 0x7feb352d) >>> 0;
  return !q.guest && h % 1000 < (q.paid ? 33 : 58);
}
export const cause = (q: Fare) => (q.paid ? 'Two cards in the sleeve' : 'Transfer folded over the date');
export const accepted = (pass: FareCheck) =>
  (pass.paid ? 'Card reread' : 'Transfer checked') +
  (pass.by === 'driver' ? ' · thank you' : pass.by === 'march' ? ' · March' : ' · second try');
export const fareDetail = (pass: FareCheck) =>
  (pass.paid ? 'Card' : 'Transfer') +
  ' · ' +
  (pass.by === 'rider' ? 'second try' : pass.by === 'march' ? 'March helped' : 'you helped') +
  ' · ' +
  (pass.tenths / 10).toFixed(1) +
  's';

export class FaultReader {
  active?: Fare;
  record?: FareCheck;
  elapsed = 0;
  private done?: () => void;
  private handling?: FareCheck['by'];
  private release = 0;
  get label() {
    return this.handling ? 'Checking…' : this.active?.paid ? 'Ask for one card' : 'Check date';
  }
  get prompt() {
    return this.active && !this.handling;
  }
  offer(fare: Fare, detailed: boolean, done: () => void) {
    if (!detailed || this.record || this.active || !needsHelp(fare)) return false;
    this.done = done;
    this.active = fare;
    this.elapsed = 0;
    return true;
  }
  help() {
    if (!this.prompt) return false;
    this.handling = 'driver';
    this.release = this.elapsed + 0.37;
    return true;
  }
  step(dt: number, march: boolean) {
    const q = this.active;
    if (!q) return;
    this.elapsed += dt;
    if (!this.handling) {
      if (march && this.elapsed >= 1.22) {
        this.handling = 'march';
      } else if (this.elapsed >= (q.paid ? 3.25 : 4.14)) {
        this.handling = 'rider';
      }
      if (this.handling) this.release = this.elapsed + 0.4;
    }
    if (this.handling && this.elapsed >= this.release) {
      this.record = { by: this.handling, paid: q.paid, tenths: Math.min(60, Math.round(this.elapsed * 10)) };
      const done = this.done;
      this.active = this.done = this.handling = undefined;
      done?.();
    }
  }
  clear() {
    this.active = this.record = this.done = this.handling = undefined;
    this.elapsed = this.release = 0;
  }
}
