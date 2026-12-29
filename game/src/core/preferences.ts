/** These belong to the person holding the controller, not to the story.
 * An imported journey never changes how their screen or speakers behave. */
export const channelNames = ['overall', 'speech', 'effects', 'music', 'ambient'] as const;
export type Channel = (typeof channelNames)[number];
export type Levels = Record<Channel, number>;
export const factoryMix = (): Levels => ({ overall: 100, speech: 100, effects: 100, music: 100, ambient: 100 });
export interface RideLevels {
  song: number;
  street: number;
}
/** Relative to the ordinary game faders. The song gets its own listening
 * level. Street is a percentage of the regular coach, only during songs. */
export function normaliseRide(value?: Partial<RideLevels> | null): RideLevels {
  const choice = (x: number | undefined, defaultValue: number) =>
    x !== undefined && Number.isInteger(x) && x >= 0 && x <= 100 ? x : defaultValue;
  return { song: choice(value?.song, 100), street: choice(value?.street, 20) };
}
const preferenceKey = 'waypoint-preferences-v1';
export type Comfort = 'contrast' | 'wait' | 'hints' | 'steady' | 'captions';
export type CaptionSize = 'normal' | 'large' | 'extra';
export const sizes: CaptionSize[] = ['normal', 'large', 'extra'];
export const accessDefaults = () => ({
  contrast: false,
  wait: false,
  hints: true,
  steady: false,
  captions: false,
  size: 'normal' as CaptionSize,
});

export class Preferences {
  readonly mix = factoryMix();
  readonly ride = normaliseRide();
  readonly access = accessDefaults();
  saved = true;
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(preferenceKey) || 'null');
      if (data?.version === 1) {
        Object.assign(this.ride, normaliseRide(data.ride));
        for (const k of channelNames) {
          const n = data.mix?.[k];
          if (Number.isInteger(n) && n >= 0 && n <= 100) this.mix[k] = n;
        }
        for (const k of ['contrast', 'wait', 'hints', 'steady', 'captions'] as const) {
          const b = data.access?.[k];
          if (typeof b === 'boolean') this.access[k] = b;
        }
        if (sizes.includes(data.access?.size)) this.access.size = data.access.size;
      }
    } catch {
      this.saved = false;
    }
  }
  display() {
    const root = document.documentElement;
    root.classList.toggle('legible', this.access.contrast);
    root.classList.toggle('quiet-hud', !this.access.hints);
    root.classList.toggle('steady', this.access.steady);
    root.classList.toggle('manual-dialogue', this.access.wait);
    root.classList.toggle('caption-fx', this.access.captions);
    root.dataset.textSize = this.access.size;
  }
  save() {
    this.display();
    try {
      localStorage.setItem(
        preferenceKey,
        JSON.stringify({ version: 1, mix: this.mix, access: this.access, ride: this.ride }),
      );
      this.saved = true;
    } catch {
      this.saved = false;
    }
  }
}
export const prefs = new Preferences();

/** Road and dialogue share the original compressor. A mastered record
 * takes a separate linear path so a horn cannot change a singer's level.
 * The summed output is transparent to ±0.92. Only accidental overloads
 * bend into the last 6% of headroom. The same master mute gates both. */
export function makeReturns(context: BaseAudioContext, muted: boolean) {
  const street = context.createGain();
  const turntable = context.createGain();
  const compressor = context.createDynamicsCompressor();
  const guard = context.createWaveShaper();
  guard.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1;
    const d = Math.abs(x) - 0.92;
    return d <= 0 ? x : Math.sign(x) * (0.92 + 0.06 * Math.tanh(d / 0.06));
  });
  street.gain.value = turntable.gain.value = muted ? 0 : 0.75;
  street.connect(compressor).connect(guard);
  turntable.connect(guard);
  guard.connect(context.destination);
  return {
    street,
    turntable,
    mute(off: boolean) {
      const now = context.currentTime;
      for (const fader of [street, turntable]) fader.gain.setTargetAtTime(off ? 0 : 0.75, now, 0.05);
    },
  };
}

/** Four separate submixes, and an overall volume control before the
 * game's existing limiter. A change cannot exceed the authored gain. */
export const volume = (value: number) => (Math.max(0, Math.min(100, value)) / 100) ** 2;
export class Faders {
  readonly overall: GainNode;
  readonly ambient: GainNode;
  readonly effects: GainNode;
  readonly speech: GainNode;
  readonly music: GainNode;
  readonly record: GainNode;
  private recordLevel: GainNode;
  private recordTrim: GainNode;
  private streetRatio = 0.2;
  private selected = false;
  private road: GainNode;
  private dial: GainNode;
  private context: BaseAudioContext;
  constructor(context: BaseAudioContext, master: AudioNode, mix: Levels, turntable?: AudioNode) {
    this.context = context;
    const send = (destination: AudioNode, level: number) => {
      const fader = context.createGain();
      fader.gain.value = volume(level);
      fader.connect(destination);
      return fader;
    };
    this.overall = send(master, mix.overall);
    this.road = send(this.overall, 100);
    this.dial = send(this.overall, 100);
    this.ambient = send(this.road, mix.ambient);
    this.effects = send(this.road, mix.effects);
    this.speech = send(this.road, mix.speech);
    this.music = send(this.dial, mix.music);
    this.recordLevel = turntable ? send(turntable, mix.overall) : this.overall;
    this.recordTrim = send(this.recordLevel, 100);
    this.record = send(this.recordTrim, mix.music);
  }
  balance(levels: RideLevels, initial = false) {
    const { song, street } = normaliseRide(levels);
    const now = this.context.currentTime;
    if (initial) this.recordTrim.gain.value = volume(song);
    else this.recordTrim.gain.setTargetAtTime(volume(song), now, 0.021);
    this.streetRatio = street / 100;
    if (this.selected) this.road.gain.setTargetAtTime(this.streetRatio, now, 0.037);
  }

  /** Keep the street audible, and never superimpose a radio tune on a record.
   * Automate the bus returns, leaving individual accessibility levels alone. */
  recording(on: boolean) {
    this.selected = on;
    const now = this.context.currentTime;
    this.dial.gain.setTargetAtTime(on ? 0 : 1, now, on ? 0.012 : 0.22);
    // With a fully isolated recording, finish the fade in the lead-in.
    this.road.gain.setTargetAtTime(
      on ? this.streetRatio : 1,
      now,
      on ? (this.streetRatio === 0 ? 0.026 : 0.18) : 0.54,
    );
  }
  set(levels: Levels) {
    if (this.recordLevel !== this.overall)
      this.recordLevel.gain.setTargetAtTime(volume(levels.overall), this.context.currentTime, 0.017);
    this.record.gain.setTargetAtTime(volume(levels.music), this.context.currentTime, 0.017);
    for (const bus of channelNames)
      this[bus].gain.setTargetAtTime(volume(levels[bus]), this.context.currentTime, 0.017);
  }
}
