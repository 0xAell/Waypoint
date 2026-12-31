import { clamp, Rng } from '../core/math';

export interface SkatePass {
  pan: number;
  pressure: number;
  amount: number;
}
interface Contact {
  grain: AudioBufferSourceNode;
  band: BiquadFilterNode;
  level: GainNode;
  image?: StereoPannerNode;
  sample: number;
  last: number;
  amplitude: number;
  pan: number;
}

/** Rubber on the front panes. A long grain of shaped noise follows
 * angular velocity rather than playing a timed sample. Pulling the
 * switch midway through a stroke cannot create an extra pass. */
export class BladeSound {
  private noise?: AudioBuffer;
  private arm?: Contact;
  get live() {
    return !!this.arm;
  }
  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
    private seed = 43849,
  ) {}

  private start(t: number): Contact {
    const c = this.ctx;
    if (!this.noise) {
      const rand = new Rng(this.seed);
      this.noise = c.createBuffer(1, Math.round(c.sampleRate * 1.71), c.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = rand.range(-1, 1);
    }
    const grain = c.createBufferSource(),
      band = c.createBiquadFilter(),
      level = c.createGain(),
      image = c.createStereoPanner?.();
    grain.buffer = this.noise;
    grain.loop = true;
    band.type = 'bandpass';
    band.frequency.value = 605;
    band.Q.value = 0.84;
    level.gain.value = 0;
    grain.connect(band).connect(level);
    if (image) level.connect(image).connect(this.out);
    else level.connect(this.out);
    grain.onended = () => {
      grain.disconnect();
      band.disconnect();
      level.disconnect();
      image?.disconnect();
    };
    grain.start(t);
    return { grain, band, level, image, sample: -1, last: t, amplitude: 0, pan: 0 };
  }
  update(angular: number, scale: number, wet: boolean, side: number) {
    const v = clamp(Math.abs(angular) / 3.04, 0, 1.35);
    this.rub(
      v * scale < 0.004 ? 0 : scale * Math.sqrt(v) * (angular > 0 ? 0.037 : 0.032),
      (wet ? 388 : 574) + 470 * v + (angular < 0 ? 107 : 0),
      clamp(0.19 - 0.74 * side, -1, 1),
    );
  }
  // Sharper, lighter friction. Silence on leaving the garden. The
  // direction can change with the listener even at constant speed.
  skim(edge?: SkatePass, voice = 1) {
    if (!edge && !this.arm) return;
    const force = edge?.pressure ?? 0;
    this.rub((edge?.amount ?? 0) * voice * (0.009 + 0.017 * force), 1120 + 1320 * force, edge?.pan ?? 0);
  }
  private rub(gain: number, frequency: number, pan: number) {
    const amplitude = gain < 0.00006 ? 0 : gain;
    if (!amplitude && !this.arm) return;
    const t = this.ctx.currentTime;
    const a = (this.arm ??= this.start(t));
    if (t - a.sample < 1 / 120) return;
    a.sample = t;
    if (amplitude) a.last = t;
    else if (t - a.last >= 0.53) return this.stop();
    if (
      Math.abs(amplitude - a.amplitude) < 0.0001 &&
      (amplitude || !a.amplitude) &&
      Math.abs(a.pan - pan) < 0.009
    )
      return;
    a.amplitude = amplitude;
    a.pan = pan;
    a.level.gain.setTargetAtTime(amplitude, t, amplitude ? 0.038 : 0.022);
    if (amplitude) {
      a.band.frequency.setTargetAtTime(frequency, t, 0.036);
      a.image?.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.06);
    }
  }
  stop() {
    const a = this.arm;
    if (!a) return;
    const t = this.ctx.currentTime;
    a.level.gain.setTargetAtTime(0, t, 0.009);
    a.grain.stop(t + 0.066);
    this.arm = undefined;
  }
}
