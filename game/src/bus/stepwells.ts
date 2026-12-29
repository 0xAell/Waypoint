import { approach } from '../core/math';

export type Entrance = 'front' | 'rear';
export type DoorLever = Entrance | 'both';

// Two pneumatic valves with separate end switches. The common handle,
// original story sequences and pre-trip inspection work both at once.
export class Stepwells {
  front = 0;
  rear = 0;
  frontTarget = 0;
  rearTarget = 0;
  get open() {
    return Math.max(this.front, this.rear);
  }
  get target() {
    return Math.max(this.frontTarget, this.rearTarget);
  }
  private last = 3;
  get selection() {
    return this.frontTarget + this.rearTarget * 2 || this.last;
  }
  resume(selection = 3) {
    this.front = this.frontTarget = selection & 1;
    this.rear = this.rearTarget = (selection >> 1) & 1;
    this.last = selection;
  }
  get airGap() {
    return (this.front + this.rear) * 0.5;
  }
  get settled() {
    return this.front === this.frontTarget && this.rear === this.rearTarget;
  }
  get sealed() {
    return !this.open && !this.target;
  }

  // Air draw expressed as a fraction of one paired cycle. Repeating a
  // command costs nothing. Reversing a valve in motion still draws air.
  set(which: DoorLever, value: number) {
    if (this.target) this.last = this.selection;
    let cost = 0;
    if (which !== 'rear' && this.frontTarget !== value) {
      this.frontTarget = value;
      cost += 0.5;
    }
    if (which !== 'front' && this.rearTarget !== value) {
      this.rearTarget = value;
      cost += 0.5;
    }
    return cost;
  }
  step(dt: number) {
    this.front = approach(this.front, this.frontTarget, dt * (this.frontTarget ? 1.42 : 1.61));
    this.rear = approach(this.rear, this.rearTarget, dt * (this.rearTarget ? 1.42 : 1.61));
  }
}
