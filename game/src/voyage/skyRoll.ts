import { Rng } from '../core/math';

export interface DistantRoll {
  pan: number;
  amount: number;
}

// A soft low-frequency pressure wave with two much weaker returns.
// Keep it on the street bus so the windows and the ambient fader still
// work, and so no change to the record or its master gain is needed.
export class SkyRoll {
  private sound?: AudioBuffer;
  private live = new Map<AudioBufferSourceNode, GainNode>();
  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
  ) {}

  private make() {
    const c = this.ctx;
    const rate = c.sampleRate;
    const buffer = c.createBuffer(1, Math.ceil(rate * 1.164), rate);
    const samples = buffer.getChannelData(0);
    const dice = new Rng(827146);
    let cone = 0,
      body = 0,
      slow = 0;
    const low = 1 - Math.exp((-2 * Math.PI * 235) / rate);
    const high = 1 - Math.exp((-2 * Math.PI * 59) / rate);
    const snap = 1 - Math.exp((-2 * Math.PI * 913) / rate);
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const x = dice.range(-1, 1),
        t = i / rate;
      cone += snap * (x - cone);
      body += low * (cone - body);
      slow += high * (body - slow);
      const rising = 1 - Math.exp(-138 * t);
      const roll = (body - slow) * (Math.exp(-6 * t) + 0.26 * Math.exp(-2.83 * t));
      const rumble =
        (body - slow) *
        (0.18 * Math.exp(-18 * Math.abs(t - 0.183)) + 0.12 * Math.exp(-15 * Math.abs(t - 0.47)));
      const grain = (cone - body) * 0.19 * Math.exp(-22 * t);
      samples[i] = rising * (roll + rumble + grain) * Math.min(1, (1.164 - t) * 12);
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    for (let i = 0; i < samples.length; i++) samples[i] *= 0.089 / Math.max(0.001, peak);
    return buffer;
  }

  play(hit: DistantRoll, level = 1) {
    if (level * hit.amount < 0.001) return;
    const c = this.ctx,
      source = c.createBufferSource(),
      gain = c.createGain(),
      ear = c.createStereoPanner?.();
    source.buffer = this.sound ??= this.make();
    source.playbackRate.value = 0.95 + 0.117 * hit.amount;
    gain.gain.value = level * hit.amount;
    source.connect(gain);
    if (ear) {
      ear.pan.value = hit.pan;
      gain.connect(ear).connect(this.out);
    } else gain.connect(this.out);
    this.live.set(source, gain);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      ear?.disconnect();
      this.live.delete(source);
    };
    source.start();
  }

  stop() {
    const t = this.ctx.currentTime;
    for (const [source, gain] of this.live) {
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.023);
      source.stop(t + 0.026);
    }
    this.live.clear();
  }
}
