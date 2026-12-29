import { approach, clamp, damp } from '../core/math';
import { roadLock, steeringLock } from './column';
import type { Controls, Traction } from '../bus/physics';

// A fictional city coach with a hydraulic converter and four forward ratios.
// Pressure changes on applications. Holding a treadle does not repeatedly
// drain a reservoir. Governor hysteresis prevents chatter around cut-in.
const shiftUp = [0, 4.65, 8.33, 13.22, Infinity];
const shiftDown = [0, -1, 3.45, 6.65, 10.67];
const revs = [0, 399, 230, 152, 99];

/** Maximum shoe effort before thermal, pressure and axle limits, in newtons. */
export const shoeForce = (mass:number,wet:number) => (67300 + Math.max(0, mass - 10900) * 3.35) * (1 - 0.19 * wet);

export class Driveline implements Traction {
  private steerRate = 0;
  resetRack() {
    this.steerRate = 0;
  }
  /** A brief keypress starts the feed. A driver can wind on lock quickly
   * at walking pace but only with the engine driving the hydraulic pump.
   * A calibrated rim requests a road angle directly at all speeds. */
  rack(current: number, input: Controls, speed: number, dt: number) {
    const wheel = Number.isFinite(input.wheel);
    const aim = wheel ? clamp(input.wheel!, -1, 1) * steeringLock : clamp(input.steer, -1, 1) * roadLock(speed);
    const gap = aim - current;
    if (!gap) {
      this.resetRack();
      return aim;
    }
    const unwind = current * gap < 0;
    const control = wheel ? 1 : 1 - 0.66 * clamp(speed / 19, 0, 1);
    const rate = (this.engine ? 0.635 : 0.133 + 0.18 * clamp(speed / 6, 0, 1)) * control;
    // Settle at the target without overshoot even on an input reversal.
    const limit = unwind && !wheel && aim === 0 ? Math.min(0.665, rate * 1.34) : rate;
    const accel = wheel ? 10 : (unwind ? 9 : 4.15) * control;
    const sign = Math.sign(gap);
    if (this.steerRate * sign < 0) this.steerRate = 0;
    this.steerRate = approach(this.steerRate, sign * limit, dt * accel);
    const result = approach(current, aim, Math.abs(this.steerRate) * dt);
    if (result === aim) this.steerRate = 0;
    return result;
  }
  gear = 1;
  range: Traction['range'] = 'auto';
  psi = 119;
  rearPsi = 119;
  rpm = 680;
  ratio = 1;
  engine = true;
  compressor = false;
  spring = false;
  retarder = 0;
  retardedKJ = 0;
  brakeC = 28;
  oilC = 67;
  airC = 17;
  litres = 0;
  lph = 0;
  extraKW = 0;
  loss = 0;
  grade = 0;
  pedal = 0;
  frontChamber = 0;
  backChamber = 0;
  private supplied = false;
  get cylinder() {
    return 0.58 * this.frontChamber + 0.42 * this.backChamber;
  }
  // The relay valve has a slightly longer route to the rear. Track the
  // reservoirs separately, including a weak circuit during pump-down.
  private chambers(dt: number, pedal: number) {
    const demand = 85 * clamp(pedal, 0, 1);
    const front = Math.min(this.psi, demand),
      back = Math.min(this.rearPsi, demand);
    this.frontChamber = damp(this.frontChamber, front, front > this.frontChamber ? 21.8 : 19, dt);
    this.backChamber = damp(this.backChamber, back, back > this.backChamber ? 15.4 : 15.8, dt);
    if (this.frontChamber < 0.006) this.frontChamber = 0;
    if (this.backChamber < 0.006) this.backChamber = 0;
  }
  brakeKW = 0;
  retardKW = 0;
  private demandKW = 0;
  private last = 0;
  private shifting = 0;
  get available() {
    return Math.min(this.psi, this.rearPsi);
  }
  get warning() {
    return this.available < 76;
  }
  get fade() {
    return 1 - 0.45 * clamp((this.brakeC - 270) / 245, 0, 1);
  }
  door(cycle = 1) {
    this.psi = Math.max(0, this.psi - 1.07 * cycle);
  }
  // Called from the tyre integrator. Forces in N, speed m/s, energies kJ.
  // A partially compensating load valve raises pressure on a heavy bus.
  // Available adhesion and contact load are applied at each axle downstream.
  effort(dt: number, v: number, mass: number, wet: number, power: number, pedal: number, reverse: boolean) {
    const speed = Math.abs(v);
    const legacyReverse = this.range === 'auto' && reverse;
    const service = legacyReverse ? 0 : pedal;
    const open = this.engine && this.range !== 'N' && !this.spring;
    const throttle = open ? (legacyReverse ? pedal : power) * (1 - service) : 0;
    const takeup = 0.75 + 0.25 * clamp(speed / 4.65, 0, 1);
    const wheelN = takeup * Math.min(18400, 173000 / Math.max(1, speed)) * clamp((28.7 - speed) / 3.4, 0, 1);
    const crawl =
      open && this.range !== 'auto'
        ? clamp(1 - speed / 1.8, 0, 1) * (1 - throttle) * clamp(1 - service * 14, 0, 1) * 6300
        : 0;
    const thrust = (reverse ? -clamp((2.9 + v) * 1.45, 0, 1) : 1) * (throttle * wheelN + crawl) * (1 - this.loss);
    this.chambers(dt, service);
    this.supplied = true;
    const shoeN = shoeForce(mass,wet);
    const frontN = (this.frontChamber / 85) * shoeN * this.fade * 0.58;
    const backN = Math.max(this.spring ? mass * 3.3 : 0, (this.backChamber / 85) * shoeN * this.fade * 0.42);
    const friction = frontN + backN;
    // Rear-mounted hydraulic retarder. It fades out at walking speed and
    // cannot apply holding force, nor can it add torque in reverse.
    const retarding =
      open && !reverse && v > 0
        ? this.retarder *
          4050 *
          clamp((speed - 0.85) / 5.7, 0, 1) *
          clamp(1 - power * 6, 0, 1) *
          clamp(1 - service * 1.55, 0, 1) *
          clamp((172 - this.oilC) / 28, 0, 1)
        : 0;
    this.demandKW = (Math.abs(thrust) * Math.max(2.8, speed)) / 1000;
    this.brakeKW = (friction * speed) / 1000;
    this.retardKW = (retarding * speed) / 1000;
    this.retardedKJ += this.retardKW * dt;
    this.brakeC += (this.brakeKW * dt) / 89; // Effective heat capacity of the working surfaces
    this.oilC += (this.retardKW * dt) / 94;
    const total = friction + retarding;
    return {
      drive: thrust / mass,
      braking: (-Math.sign(v) * total) / mass,
      forwardBalance: total ? frontN / total : 0.58,
    };
  }
  update(dt: number, velocity: number, power: number, service: number, reverse: boolean) {
    const speed = Math.abs(velocity);
    const braking = reverse && this.range === 'auto' ? 0 : service;
    this.pedal = braking;
    const application = Math.max(0, braking - this.last);
    this.psi -= application * 4.2;
    this.rearPsi -= application * 3.53;
    this.last = braking;
    // The locked chassis does not advance the tyre integrator, yet the
    // driver must still be able to perform a stationary brake test.
    if (!this.supplied) this.chambers(dt, braking);
    this.supplied = false;
    if (this.available <= 101) this.compressor = true;
    if (this.compressor && this.engine) {
      const step = dt * (1.06 + this.rpm / 2150);
      this.psi = approach(this.psi, 124, step);
      this.rearPsi = approach(this.rearPsi, 124, step);
      if (this.available >= 124) this.compressor = false;
    }
    this.psi = clamp(this.psi, 0, 124);
    this.rearPsi = clamp(this.rearPsi, 0, 124);
    if (this.available < 57) this.spring = true;
    if (this.available >= 93) this.spring = false;
    this.shifting = Math.max(0, this.shifting - dt);
    const previous = this.gear;
    if (reverse || this.range === 'N') this.gear = 1;
    else if (!this.shifting) {
      if (speed > shiftUp[this.gear] + power * 1.48) this.gear++;
      else if (speed < shiftDown[this.gear]) this.gear--;
    }
    if (this.gear !== previous) this.shifting = 0.39;
    const rpm = clamp(
      Math.max(676 + power * 1000, (this.range === 'N' ? 0 : speed) * revs[this.gear] + power * 173),
      670,
      2490,
    );
    this.rpm = this.engine ? damp(this.rpm, rpm, 7.3, dt) : approach(this.rpm, 0, dt * 1720);
    this.ratio =
      (1 - 0.56 * Math.sin((Math.PI * this.shifting) / 0.39)) * (1 - 0.37 * clamp((this.rpm - 2220) / 270, 0, 1));
    // Brake cooling continues at rest. Retarder heat goes to a separate
    // loop with a pump and forced cooling while the engine turns.
    this.brakeC = damp(this.brakeC, this.airC, 0.0017 + speed * 0.00048, dt);
    this.oilC = damp(this.oilC, this.engine ? 74 : this.airC, this.engine ? 0.013 + speed * 0.0005 : 0.0011, dt);
    const auxiliaries = (this.compressor ? 3.15 : 0) + this.extraKW;
    this.lph = this.engine ? 1.35 + (this.demandKW + auxiliaries) * 0.323 + Math.max(0, this.rpm - 700) * 0.0005 : 0;
    this.litres += (this.lph * dt) / 3600;
    this.brakeKW = this.retardKW = this.demandKW = 0;
  }
}

// Driver cue for a comfortable stop, including time to move to the brake.
export function brakingPoint(v: number, wet: number) {
  const speed = Math.max(0, v);
  return (speed * speed) / (4.14 - 0.75 * wet) + 0.62 * speed + 1.35;
}
