import { clamp } from '../core/math';

/** Only an explicitly mounted, non-standard Gamepad API device is eligible.
 * The standard pad stays with Controller. Never read names or save device
 * data. A different physical device requires a fresh setup. */
type Devices = ReadonlyArray<Gamepad | null>;
type Channel = { slot: number; axis: boolean; index: number; axes: number; buttons: number };
type Anchor = Channel & { base: number };
type Reading = Anchor & { peak: number };
type Rig = { left: Reading; right: Reading; power?: Reading; brake?: Reading };
export type Sample = { rim: number; power: number; brake: number };

export function devices(): Devices {
  try {
    return navigator.getGamepads?.() ?? [];
  } catch {
    return [];
  }
}
const eligible = (d: Gamepad | null): d is Gamepad =>
  !!d?.connected && d.mapping !== 'standard' && d.mapping !== 'xr-standard';
function sample(list: Devices, i: Channel) {
  const d = list.find((p) => p?.index === i.slot);
  if (!d || !eligible(d) || i.axes !== d.axes.length || i.buttons !== d.buttons.length) return;
  const value = i.axis ? d.axes[i.index] : d.buttons[i.index]?.value;
  return Number.isFinite(value) && Math.abs(value) <= 1.001 ? value : undefined;
}
function identify(list: Devices) {
  const baseline: Anchor[] = [];
  for (const device of list) {
    if (!eligible(device)) continue;
    const shape = { slot: device.index, axes: device.axes.length, buttons: device.buttons.length };
    for (const axis of [true, false]) {
      const n = axis ? shape.axes : shape.buttons;
      for (let index = 0; index < Math.min(n, 128); index++) {
        const channel = { ...shape, axis, index };
        const base = sample(list, channel);
        if (base !== undefined) baseline.push({ ...channel, base });
      }
    }
  }
  return baseline;
}
const same = (a: Channel, b: Channel) => a.slot === b.slot && a.axis === b.axis && a.index === b.index;
const span = (r: Reading) => r.peak - r.base;
function from(a: Reading, reading: number, dead: number) {
  const u = (reading - a.base) / span(a);
  return clamp((u - dead) / (1 - dead * 1.42), 0, 1);
}
export function readRig(spec: Rig, list: Devices): Sample | undefined {
  const x = sample(list, spec.left);
  if (x === undefined) return;
  const rim = from(spec.left, x, 0.021) - from(spec.right, x, 0.021);
  if (!spec.power || !spec.brake) return { rim, power: 0, brake: 0 };
  const pos = sample(list, spec.power),
    neg = sample(list, spec.brake);
  if (pos === undefined || neg === undefined) return;
  return { rim, power: from(spec.power, pos, 0.034), brake: from(spec.brake, neg, 0.034) };
}
const blank = 'Press a button on the wheel, release it and try again. Your browser needs to expose a steering axis.';
export class Calibration {
  step = 0;
  message = '';
  done?: Rig;
  private baseline: Anchor[] = [];
  private left?: Reading;
  private right?: Reading;
  private power?: Reading;
  private brake?: Reading;
  keys() {
    if (this.step !== 3 && this.step !== 4) return false;
    this.power = this.brake = undefined;
    this.message = '';
    this.step = 5;
    return true;
  }
  get rig(): Rig | undefined {
    return this.right && this.left
      ? { left: this.left, right: this.right, power: this.power, brake: this.brake }
      : undefined;
  }
  private reject(message: string) {
    this.message = message;
    return false;
  }
  record(devices: Devices) {
    this.message = '';
    if (!this.step) {
      this.baseline = identify(devices);
      if (!this.baseline.some((c) => c.axis)) return this.reject(blank);
    } else if (this.step === 5) {
      const data = this.rig,
        live = data && readRig(data, devices);
      if (!live) return this.reject('Device missing. Reconnect and begin again.');
      if (Math.abs(live.rim) > 0.067 || live.power > 0.035 || live.brake > 0.035)
        return this.reject('Release both pedals and return the wheel to center.');
      this.done = data;
    } else {
      const picks: Reading[] = [];
      for (const a of this.baseline) {
        const peak = sample(devices, a);
        if (peak !== undefined && Math.abs(peak - a.base) > 0.39) picks.push({ ...a, peak });
      }
      if (!picks.length) return this.reject('Hold the control at full travel while you take the reading.');
      if (picks.length > 1) return this.reject('Move just the highlighted control. Return the others to rest.');
      const p = picks[0];
      if (this.step === 1) {
        if (!p.axis) return this.reject('Use the steering axis. Release any buttons.');
        this.left = p;
      } else if (this.step === 2) {
        if (!same(p, this.left!) || span(p) * span(this.left!) >= 0)
          return this.reject('Use the same wheel turned to the opposite stop.');
        this.right = p;
      } else {
        const center = sample(devices, this.left!);
        if (center === undefined || same(p, this.left!) || Math.abs(center - this.left!.base) > 0.09)
          return this.reject('Keep the wheel centered and press one pedal.');
        if (this.step === 3) this.power = p;
        else if (this.power && same(p, this.power) && span(p) * span(this.power) > 0)
          return this.reject('Release the accelerator and press only the brake.');
        else this.brake = p;
      }
    }
    this.step++;
    return true;
  }
}

export class WheelKit {
  private held = true;
  constructor(readonly rig: Rig) {}
  secure() {
    this.held = true;
  }
  sample(devices: Devices) {
    const d = readRig(this.rig, devices);
    if (!d) {
      this.secure();
      return;
    }
    if (this.held && d.power < 0.025) this.held = false;
    if (this.held) d.power = 0;
    return d;
  }
  get blocked() {
    return this.held;
  }
  has(index: number) {
    return this.rig.left.slot === index || this.rig.power?.slot === index || this.rig.brake?.slot === index;
  }
}
