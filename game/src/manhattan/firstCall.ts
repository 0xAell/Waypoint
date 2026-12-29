import type { Duty } from './duty';
import { TrainingBay } from './trainingBay';
import { dock, FT } from './line';
import { pace, score, Sequence, stations, tolerance, type Trial } from './shunting';

const key = 'waypoint-curb-school-v1';
export function highWater() {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isInteger(n) && n > 0 && n <= 100 ? n : 0;
  } catch {
    return 0;
  }
}

/** A live first departure. Only the public timetable waits. Everything
 * between the wheel and the road is the regular operator shift. */
export class FirstCall {
  readonly bay: TrainingBay;
  live = true;
  sequence = new Sequence();
  slip?: Trial;
  look = 0;
  private said = false;
  private d: Duty;
  constructor(d: Duty) {
    this.d = d;
    this.bay = new TrainingBay(d.route, d.stop.s);
    d.district.scene.add(this.bay.root);
    this.begin();
  }
  begin() {
    const d = this.d;
    this.sequence = new Sequence();
    this.bay.reset();
    this.said = false;
    d.status = 'parked';
    d.setBrake = true;
    d.turn = 0;
    d.s = d.route.wrap(d.stop.s + stations.initial);
    d.lat = dock(d.route, d.s);
    d.bus.place(d.s, d.lat);
    d.bus.locked = true;
    d.gear.range = 'N';
    d.model.setBlind('IN TRAINING', d.line.code);
    d.meter.arrive();
    d.clearance.hold = false;
    d.model.sync(d.bus, 1 / 60, d.district.sky.night, d.gear);
    d.model.root.updateMatrixWorld(true);
    d.flashTime = 0;
  }
  arrive() {
    if (!this.live) return;
    const d = this.d;
    this.slip = this.sequence.result(d.gap.exact, d.gap.longitudinal);
    const grade = score(this.slip);
    if (grade > highWater()) {
      try {
        localStorage.setItem(key, String(grade));
      } catch {
        /* Optional personal best. */
      }
    }
    this.end();
    d.notice('Curb school · ' + grade + ' / 100 · details in Log', 4.1);
  }
  end() {
    const d = this.d;
    if (!this.live) return;
    d.model.setBlind(d.line.pattern === 'limited' ? 'LIMITED' : d.line.name.toUpperCase(), d.line.code);
    if (d.status === 'parked') d.status = 'approach';
    this.live = false;
  }
  step(dt: number, reduced: boolean) {
    const d = this.d;
    if (!this.live) return;
    if (d.index !== 0 || d.relief.operating) {
      this.end();
      return;
    }
    const seq = this.sequence;
    if (d.status === 'parked' && d.operation.canOperate) {
      d.status = 'approach';
      d.operation.panel = false;
      d.notice('Brake checked · doors stay shut until C', 2.75);
    }
    const g = d.gap,
      k = seq.step;
    const count = this.bay.step(dt, d.bus, reduced);
    if (count) {
      seq.cones += count;
      d.notice('Cone touched · ease away', 1.63);
    }
    seq.sample(dt, {
      at: -g.longitudinal,
      speed: d.bus.v,
      front: g.f,
      rear: g.q,
      gear: d.gear.range,
      look: this.look,
      signal: d.operation.hazards ? 0 : d.turn,
      brake: d.setBrake || d.operation.airService > 0.14,
    });
    if (k !== seq.step) d.notice(k === 0 ? 'A · front recorded' : 'B · rear recorded', 1.56);
    if (!this.said && g.longitudinal > 31.5) {
      d.notice('End of practice lane · R to start over', 4);
      this.said = true;
    }
    if (g.longitudinal > 35 || g.longitudinal < -6) {
      this.end();
      d.notice('Left practice lane · regular service', 3);
    }
  }
  get distance() {
    return this.sequence.target + this.d.gap.longitudinal;
  }
  get title() {
    return ['A · Front bumper', 'B · Rear bumper', 'C · First pickup'][this.sequence.step];
  }
  get mark() {
    const d = this.distance;
    const left = Math.abs(d) * FT;
    return left < 0.25 ? 'On line' : left.toFixed(left < 10 ? 1 : 0) + (d < 0 ? ' ft back' : ' ft ahead');
  }
  hint(touch: boolean): [string, string] | undefined {
    const d = this.d,
      b = d.bus,
      g = d.gear,
      s = this.sequence;
    if (d.operation.waiting || g.spring || g.warning) {
      if (touch && !g.engine && !d.operation.cranking) return ['Engine off', 'Cab · Start'];
      if (touch && g.engine && !d.operation.checked && !d.operation.test && !g.warning && !g.spring)
        return ['Test service brake', 'Cab · Test brake'];
      return;
    }
    const delta = this.distance,
      v = Math.abs(b.v),
      gap = d.gap;
    const slow = touch ? 'Hold Brake' : 'Hold S';
    const lined = gap.parallel && gap.f < 0.91 && gap.q < 0.91;
    const correcting = s.step === 1 ? delta > tolerance : delta < -tolerance;
    const reverse = s.step === 1 ? !correcting : correcting;
    if (d.clearance.hold)
      return [
        'Rear brake engaged',
        d.clearance.person ? 'Wait for the crossing to clear' : 'Release the pedal and check the mirror',
      ];
    if (v > pace + 0.07) return ['Above 5 mph', 'Ease off and brake gently'];
    if (s.watching && s.eye !== 3 && v < 0.12) {
      const look = s.eye === 1 ? 'right' : s.eye === 2 ? 'left' : 'both ways';
      return [
        'Before reversing',
        touch ? 'Drag to look ' + look : 'Check ' + look + ' · ' + (s.eye === 1 ? ']' : s.eye === 2 ? '[' : '[ and ]'),
      ];
    }
    if (s.step === 2 && gap.can && Math.abs(delta) < 1.55)
      return [
        gap.blocked ? 'Step obstructed' : 'At the pole',
        gap.blocked ? 'Inch ahead to clear the plate' : touch ? 'Doors to start service' : 'E to start service',
      ];
    if (s.step < 2 && Math.abs(delta) <= tolerance) {
      if (!lined) return ['Line up both doors', 'Ease in from a little farther back'];
      return [v < 0.09 ? 'Hold for a moment' : 'Brake at the line', slow + ' · ' + this.mark];
    }
    if (g.range !== (reverse ? 'R' : 'D')) {
      if (v > 0.11) return ['Bring the bus to rest', slow + ' before changing gear'];
      const select = reverse ? (touch ? 'Select R' : '4 for reverse') : touch ? 'Select D' : '6 for drive';
      return [
        correcting
          ? 'Correct the stop'
          : reverse
            ? s.eye === 3
              ? 'Both mirrors checked'
              : 'Watch the rear'
            : 'Ready to pull ahead',
        d.setBrake ? select : slow + ' · ' + select,
      ];
    }
    if (d.setBrake) return ['Parking brake set', slow + (touch ? ' · release Park' : ' · release with T')];
    if (s.step === 2 && !s.ready && delta > 3 && d.turn !== 1)
      return ['Signal to the curb', touch ? 'Tap ▶ beside Fifth Ave' : '2 · right indicator'];
    const approaching = (b.v < 0 ? -1 : 1) * delta;
    if (v > 0.25 && approaching >= 0 && approaching < v * 0.46 + (v * v) / 3.21 + 0.38)
      return ['Begin braking', this.mark + ' · ' + (touch ? 'brake' : 'S')];
    return [
      reverse ? 'Back up at walking pace' : 'Roll up at walking pace',
      touch ? 'Power to move · brake to stop' : 'Shift + W · S to brake',
    ];
  }
}
