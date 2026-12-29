import { CabAir, validAir } from './air';
import type { MachineState } from './plant';
import { approach, clamp, damp } from '../core/math';
import type { Controls } from '../bus/physics';
import type { Sound } from '../core/audio';
import type { Duty } from './duty';
import { BridgePlate, obstructed } from './plate';

export {validMachine,type MachineState} from './plant';

export const circuitKeys = [
  'desk',
  'starter',
  'selectR',
  'selectN',
  'selectD',
  'knee',
  'ramp',
  'retard',
  'wiper',
  'demist',
  'hazards',
  'beam',
  'vent',
  'brakeTest',
];
export const wipers = ['Off', 'Auto', 'Intermittent', 'Fast'];
export const ventilation = ['Auto', 'Fresh air', 'Heat', 'Off', 'Demist'];
export const lamps = ['Auto', 'Low', 'High', 'Off'];

/** Operator shift adds manual actions to the same brake, interlocks and
 * passenger work as quick service. A change of driver never resets a system. */
export class Operation {
  readonly plate;
  detailed = false;
  panel = false;
  checked = true;
  wiper = 1;
  beam = 0;
  hazards = false;
  mode = 0;
  readonly air;
  saloon = 18;
  target = 20;
  assisted = 0;
  seconds = 0;
  cranking = 0;
  test = 0;
  private applied = 0;
  private passed = false;
  private boarded = false;
  private touched = false;
  private pressed = 0;
  private gas = 0;
  private bridgeOut = false;
  private low = false;
  private opening = -1;
  private registered = -1;
  ramp = 0;
  constructor(
    private d: Duty,
    private sound: Sound,
  ) {
    this.plate = new BridgePlate(d.model);
    this.saloon = Math.max(11, d.gear.airC + 1);
    this.air = new CabAir(d.gear.airC, this.saloon);
  }
  begin() {
    const d = this.d,
      m = d.gear;
    this.detailed = this.panel = d.setBrake = true;
    this.checked = false;
    m.range = 'N';
    m.engine = false;
    m.rpm = 0;
    m.psi = 94;
    m.rearPsi = 90;
    m.oilC = m.airC;
    d.flashTime = 0;
  }
  get access() {
    const { coach, index, calls } = this.d;
    const rider = coach.company.access;
    if (!rider) return false;
    // A passenger whose stop was missed remains aboard until the next landing.
    return (
      rider.from === index ||
      (rider.to <= index &&
        !calls[rider.from]?.miss &&
        (rider.to === index || calls.slice(rider.to, index).every((call) => call.miss)))
    );
  }
  get edge() {
    return this.low || this.d.bus.kneel > 0 || this.ramp > 0 || this.bridgeOut;
  }
  get ready() {
    return !this.access || this.boarded || this.ramp === 1;
  }
  get stepClear() {
    return this.d.coach.clear && this.ready;
  }
  get canClose() {
    return this.stepClear && !this.edge;
  }
  get stand() {
    return this.detailed && this.d.status === 'parked';
  }
  get display() {
    const { gear: m, bus: b } = this.d;
    return !m.engine
      ? 'Off'
      : m.range === 'N'
        ? 'N'
        : m.range === 'R'
          ? 'R'
          : m.range === 'auto' && b.backing
            ? 'R'
            : 'D' + m.gear;
  }
  get appliedBrake() {
    return this.pressed;
  }
  get down() {
    return this.low;
  }
  get extended() {
    return this.bridgeOut;
  }
  get hazard() {
    return this.hazards && this.d.roadTime % 0.8 < 0.4;
  }
  get waiting() {
    return this.detailed && (!this.checked || !this.d.gear.engine || this.cranking > 0);
  }
  get canOperate() {
    return !this.waiting && this.d.gear.available >= 76 && !this.d.gear.spring;
  }
  get hint(): [string, string] | undefined {
    const d = this.d,
      g = d.gear;
    if (this.cranking) return ['Starter turning', 'Wait for idle'];
    if (!g.engine) return ['Engine off', 'Start the engine · 3'];
    if (g.spring || g.warning)
      return ['Building air · ' + Math.floor(g.available) + ' psi', 'Leave the engine running'];
    if (this.test > 0) return ['Automatic brake test', 'Applying and releasing the service brake'];
    if (!this.checked)
      return this.passed
        ? ['Release the pedal', 'Watch the cylinder pressure fall']
        : ['Test service brake', 'Hold Space for one second, then release'];
    if (d.lockedStep) return [d.stepRequest, 'Open the requested door · E'];
    if (d.status === 'loading' && this.access && !this.ready) {
      if (d.model.stepwells.front < 0.99) return ['Assisted boarding', 'Wait for the doors'];
      if (!this.low) return ['Boarding assistance', 'Lower the bus · 7'];
      if (d.bus.kneel < 1) return ['Lowering the bus', 'Wait for the suspension'];
      if (!this.bridgeOut) return ['Front step lowered', 'Extend the bridge plate · 8'];
      return ['Extending the plate', 'Keep the step clear'];
    }
    if (d.status === 'loading' && this.stepClear && this.edge) {
      if (this.bridgeOut) return ['Step clear', 'Stow the plate · 8'];
      if (this.ramp) return ['Stowing the plate', 'Wait for the latch'];
      if (this.low) return ['Plate secured', 'Raise the suspension · 7'];
      return ['At the curb', 'Returning to road height'];
    }
    if (d.status === 'approach') {
      if (g.range === 'N')
        return ['Neutral', d.setBrake ? 'Select drive · 6' : 'Stop and hold the brake before selecting D'];
      if (d.setBrake) return ['Parking brake set', 'Check the mirror · release with T'];
      if (g.range === 'R') return ['Reverse selected', 'W to back up · S to brake'];
      if (g.fade < 0.92) return ['Hot brakes', 'Ease off and use the retarder · 9'];
      if (this.access && d.gap.blocked)
        return ['Plate blocked by stop pole', 'Check ahead · creep forward until clear'];
      if (this.air.film > 0.34 && this.mode !== 0 && this.mode !== 4)
        return ['Glass misting', 'Use Demist · period key'];
      if (this.access && d.guidance.remaining < 95) return ['Assistance requested', 'Pull in close to the curb'];
    }
    return undefined;
  }
  private say(msg: string) {
    this.d.notice(msg, 2.4);
  }
  private start() {
    this.cranking = 1.33;
    this.sound.play('relay');
  }
  private lower(down: boolean) {
    this.low = down;
    this.d.gear.psi = Math.max(0, this.d.gear.psi - (down ? 0.71 : 2.4));
    this.sound.play('airbrake');
  }
  private bridge(out: boolean) {
    this.bridgeOut = out;
    this.sound.play('relay');
  }
  action(key: string) {
    const d = this.d,
      m = d.gear,
      b = d.bus;
    const still = Math.abs(b.v) < 0.05 && Math.abs(b.side) < 0.05 && Math.abs(b.spin) < 0.05;
    if (key === 'desk') {
      this.panel = !this.panel;
      return;
    }
    if (key === 'wiper') {
      this.wiper = (this.wiper + 1) % wipers.length;
      this.say('Wipers · ' + wipers[this.wiper]);
    } else if (key === 'demist') {
      this.mode = this.mode === 4 ? 0 : 4;
      this.say(!m.engine ? 'Start engine for heat' : this.mode ? 'Demisting windscreen' : 'Air · Auto');
    } else if (key === 'vent') {
      this.mode = (this.mode + 1) % ventilation.length;
      this.say('Air · ' + ventilation[this.mode]);
    } else if (key === 'beam') {
      this.beam = (this.beam + 1) % lamps.length;
      this.say('Headlights · ' + lamps[this.beam]);
    } else if (key === 'hazards') {
      this.hazards = !this.hazards;
      this.say(this.hazards ? 'Hazards on' : 'Hazards off');
    } else if (key === 'retard') {
      m.retarder = (m.retarder + 1) % 3;
      this.say('Retarder · ' + ['Off', 'Low', 'High'][m.retarder]);
    } else if (!this.detailed) return;
    else if (key === 'starter') {
      if (this.cranking) return;
      if (!still || !d.setBrake || m.range !== 'N' || d.model.doorTarget || d.status === 'closing')
        return this.say('Stop · set park · select N · close doors');
      if (m.engine) {
        m.engine = false;
        this.say('Engine stopped');
      } else this.start();
      return;
    } else if (key === 'brakeTest') {
      if (d.status !== 'parked' || !m.engine || m.available < 82 || this.checked) return;
      this.test = 1.2;
      return;
    } else if (key.startsWith('select')) {
      if (!still || (!d.setBrake && this.pressed < 0.22)) return this.say('Stop and hold the service brake');
      if (this.gas > 0.04) return this.say('Release the accelerator first');
      const to = key.slice(-1);
      if (to === 'N') {
        m.range = 'N';
      } else if (!this.canOperate || this.edge || d.status !== 'approach' || d.model.doors)
        return this.say(this.waiting ? 'Complete startup first' : 'Check doors, step and air pressure');
      else if (to === 'R' || to === 'D') m.range = to;
      this.say(m.range === 'R' ? 'Reverse · check both sides' : m.range === 'D' ? 'Drive selected' : 'Neutral');
    } else if (key === 'knee' || key === 'ramp') {
      if (d.status !== 'loading' || !still || d.model.stepwells.front < 0.99) return this.say('Open the front doors at a stop first');
      if ((this.ready || this.boarded) && !d.coach.clear) return this.say('People on the step');
      if (key === 'knee') {
        if (this.ramp || this.bridgeOut) return this.say('Stow the plate first');
        this.lower(!this.low);
      } else {
        if (b.kneel < 1 || !this.low) return this.say('Lower the suspension first');
        if (!this.bridgeOut && obstructed(d.route, d.stop.s, b)) return this.say('Plate blocked by stop pole');
        this.bridge(!this.bridgeOut);
      }
      return;
    }
    this.sound.play('relay');
  }
  sample(h: Controls) {
    this.gas = h.throttle;
    this.pressed = h.brake;
  }
  release() {
    if (!this.detailed) return true;
    if (this.gas > 0.04) {
      this.say('Release the accelerator before releasing park');
      return false;
    }
    if (!this.canOperate) {
      this.say('Wait for engine and air pressure');
      return false;
    }
    return true;
  }
  // Take over a stopped, powered-down or reversing vehicle through the same
  // hardware. The starter, air supply and every door must finish their cycle.
  prepare(dt: number, human: Controls, relief: boolean, checking: boolean) {
    const d = this.d,
      m = d.gear,
      b = d.bus;
    this.seconds += dt;
    const stopped = Math.abs(b.v) < 0.045;
    if (relief && this.detailed) {
      if (!m.engine && !this.cranking && stopped) {
        d.setBrake = true;
        m.range = 'N';
        this.start();
      }
      if (m.engine && !this.checked && !this.test && !this.passed && m.available >= 83) this.test = 1.18;
      if (this.canOperate && d.status === 'approach' && stopped && m.range !== 'D') m.range = 'D';
    }
    if (this.cranking) {
      this.cranking = approach(this.cranking, 0, dt);
      if (!this.cranking) {
        m.engine = true;
        this.sound.play('relay');
        d.flashTime = 0;
      }
    }
    this.gas = relief ? 0 : human.throttle;
    this.test = approach(this.test, 0, dt);
    this.pressed = this.test > 0 ? 1 : relief ? 0 : human.brake;
    if (checking) this.pressed = 0;
    if (!this.checked && m.engine && m.available >= 76) {
      if (this.pressed > 0.72) this.applied += dt;
      else if (!this.passed) this.applied = 0;
      if (this.applied > 0.67) this.passed = true;
      if (this.passed && this.pressed < 0.06) {
        this.checked = true;
        d.notice('Service brake checked · ready for boarding', 1.8);
        this.sound.play('airbrake');
      }
    }
    if (d.status === 'loading') {
      if (this.opening !== d.index) {
        this.opening = d.index;
        this.boarded = false;
      }
      if ((!this.detailed || relief) && d.model.stepwells.front > 0.99) {
        if (this.access && !this.boarded) {
          if (!this.low) this.lower(true);
          if (b.kneel === 1 && !this.bridgeOut) this.bridge(true);
        } else if (this.stepClear) {
          if (this.bridgeOut) this.bridge(false);
          if (!this.ramp && this.low) this.lower(false);
        }
      }
      b.kneel = approach(b.kneel, +this.low, dt * 0.75);
      this.ramp = approach(this.ramp, +this.bridgeOut, dt * 0.59);
      if (this.ready && d.model.stepwells.front > 0.99) {
        this.boarded = true;
        if (this.access && this.registered !== d.index && d.coach.clear) {
          this.assisted++;
          this.registered = d.index;
        }
      }
    } else this.boarded = false;
    if (this.hazards && this.touched !== this.hazard) this.sound.play('relay');
    this.touched = this.hazard;
    b.headlamps = this.beam;
    const outdoors = m.airC;
    const mode = relief ? 0 : this.mode;
    const wet = d.voyage.rain ? 0.79 + 0.21 * d.district.forecast.precip : d.voyage.snow ? 0.67 : 0;
    this.air.update(dt, mode, this.saloon, outdoors, d.coach.seated, wet, d.model.stepwells.airGap, m.engine, b.v);
    const heat =
      (mode === 4 || mode === 2 || mode === 0) && m.engine
        ? clamp((mode === 2 ? 25 : this.target) - this.saloon, -4, 6)
        : 0;
    m.extraKW = Math.abs(heat) * 0.63 + (mode === 3 || !m.engine ? 0 : 0.72) + d.model.stepwells.airGap * 0.25 + this.air.demand;
    this.saloon += dt * (heat * 0.024 + d.coach.seated * 0.00078);
    this.saloon = damp(this.saloon, outdoors, 0.0016 + (mode === 1 ? 0.009 : 0) + 0.04 * d.model.stepwells.airGap, dt);
  }
  get reliefReady() {
    return !this.detailed || (this.canOperate && (this.d.status !== 'approach' || this.d.gear.range === 'D'));
  }
  get airService() {
    return this.detailed ? this.pressed : 0;
  }
  snapshot(): MachineState {
    const m = this.d.gear;
    return {
      measured: this.detailed,
      litres: m.litres,
      brake: m.brakeC,
      oil: m.oilC,
      retarded: m.retardedKJ,
      rear: m.rearPsi,
      assisted: this.assisted,
      saloon: this.saloon,
      climate: {
        mode: this.mode,
        wiper: this.wiper,
        film: this.air.film,
        pane: this.air.pane,
        moisture: this.air.moisture,
      },
      retarder: m.retarder,
    };
  }
  restore(s: MachineState, atTerminal = false) {
    const d = this.d,
      m = d.gear;
    this.detailed = s.measured;
    m.litres = s.litres;
    m.brakeC = s.brake;
    m.oilC = s.oil;
    m.retardedKJ = s.retarded;
    m.rearPsi = s.rear;
    m.retarder = s.retarder;
    this.saloon = s.saloon;
    if (s.climate && validAir(s.climate)) {
      const { mode, wiper, film, pane, moisture } = s.climate;
      this.mode = mode;
      this.wiper = wiper;
      Object.assign(this.air, { film, pane, moisture });
    }
    this.assisted = s.assisted;
    if(atTerminal)return
    this.registered = this.opening = d.index;
    this.boarded = true;
    if (this.detailed) {
      m.range = 'D';
      d.setBrake = true;
      this.panel = true;
    }
  }
  dispose() {
    this.plate.dispose();
  }
}
