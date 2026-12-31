import { clamp, Rng } from '../core/math';

interface Contact {
  grain: AudioBufferSourceNode;
  band: BiquadFilterNode;
  level: GainNode;
  image?: StereoPannerNode;
  sample: number;
  last: number;
  amplitude: number;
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
  ) {}

  private start(t: number): Contact {
    const c = this.ctx;
    if (!this.noise) {
      const rand = new Rng(43849);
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
    return { grain, band, level, image, sample: -1, last: t, amplitude: 0 };
  }
  update(angular: number, scale: number, wet: boolean, side: number) {
    const v = clamp(Math.abs(angular) / 3.04, 0, 1.35);
    const t = this.ctx.currentTime;
    if (v * scale < 0.004 && !this.arm) return;
    const a = (this.arm ??= this.start(t));
    if (t - a.sample < 1 / 120) return;
    a.sample = t;
    if (v * scale >= 0.004) a.last = t;
    else if (t - a.last >= 0.53) return this.stop();
    const amplitude = scale * Math.sqrt(v) * (angular > 0 ? 0.037 : 0.032);
    if (Math.abs(amplitude - a.amplitude) < 0.0001 && (amplitude || !a.amplitude)) return;
    a.amplitude = amplitude;
    a.level.gain.setTargetAtTime(amplitude, t, amplitude ? 0.038 : 0.022);
    if (amplitude) {
      a.band.frequency.setTargetAtTime((wet ? 388 : 574) + 470 * v + (angular < 0 ? 107 : 0), t, 0.036);
      a.image?.pan.setTargetAtTime(clamp(0.19 - 0.74 * side, -1, 1), t, 0.06);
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
