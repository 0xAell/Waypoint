import { clamp, clamp01, smooth } from '../core/math';
import type { Detour } from './events';
import { orchestra } from './sounds';
import { SkyRoll, type DistantRoll } from './skyRoll';
import { BladeSound, type SkatePass } from './blades';

export { orchestra };
type Reel = keyof typeof orchestra;
type Cue = { file: Reel; start: number; end: number; at: number; pan: number; gain: number; rate: number };
const calves: Cue[] = [
  // The little one sounds from the luggage end before the mother answers.
  { file: 'singing', start: 0.57, end: 5.77, at: 1.08, pan: 0.09, gain: 0.47, rate: 1.08 },
  { file: 'singing', start: 6.2, end: 13.24, at: 8.87, pan: -0.23, gain: 0.49, rate: 0.96 },
  { file: 'singing', start: 13.99, end: 20.8, at: 16.45, pan: 0.37, gain: 0.38, rate: 1.11 },
  { file: 'singing', start: 6.2, end: 13.24, at: 26.11, pan: 0.09, gain: 0.26, rate: 0.76 },
  { file: 'singing', start: 0.62, end: 5.77, at: 35.7, pan: 0.49, gain: 0.32, rate: 0.93 },
  { file: 'singing', start: 13.96, end: 20.8, at: 47.9, pan: -0.28, gain: 0.29, rate: 0.83 },
  { file: 'singing', start: 6.2, end: 13.24, at: 53.52, pan: 0.16, gain: 0.22, rate: 0.91 },
];
const repairs: Cue[] = [
  { file: 'spindrift', start: 0.23, end: 2.67, at: 0.79, pan: -0.19, gain: 0.54, rate: 0.95 },
  { file: 'spindrift', start: 3.09, end: 6.77, at: 2.41, pan: 0.22, gain: 0.42, rate: 0.92 },
  { file: 'spindrift', start: 4.45, end: 6.7, at: 6.52, pan: -0.33, gain: 0.32, rate: 0.82 },
  { file: 'spindrift', start: 0.2, end: 2.67, at: 7.68, pan: 0.27, gain: 0.28, rate: 1.22 },
  { file: 'spindrift', start: 8.01, end: 10.44, at: 15.41, pan: 0.1, gain: 0.33, rate: 0.83 },
  { file: 'spindrift', start: 10.48, end: 11.89, at: 19.96, pan: -0.37, gain: 0.39, rate: 0.91 },
  { file: 'spindrift', start: 8.05, end: 11.81, at: 23.64, pan: 0.31, gain: 0.46, rate: 1.02 },
  { file: 'spindrift', start: 10.48, end: 11.89, at: 27.41, pan: 0.04, gain: 0.49, rate: 0.78 },
];

export interface InteriorSound {
  speed: number;
  rpm: number;
  throttle: number;
  active: boolean;
  open: number;
  wet: boolean;
  sweep?: number;
  skates?: SkatePass;
  sky?: DistantRoll;
  voice: boolean;
  seat: number;
  distance: number;
  inside: boolean;
  side: number;
  kind: Detour | null;
  ticket: Detour | null;
  age: number;
  lift: number;
  blend: number;
  view: number;
}

interface Stem {
  mixed?: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
  pan?: StereoPannerNode;
  file: Reel;
  level: number;
  rate: number;
  side: number;
  last: number;
}
interface Entry {
  job: Promise<AudioBuffer | undefined>;
  buffer?: AudioBuffer;
  until?: number;
}

// Stitch *decoded* samples. MP3 encoder delays and overshoot vary between
// decoders. Overlap the tail into the head and loop just the stable middle.
function seam(ctx: BaseAudioContext, src: AudioBuffer) {
  const hz = src.sampleRate;
  const trim = Math.round(0.091 * hz),
    fade = Math.round(0.316 * hz);
  const length = src.length - 2 * trim - fade;
  if (length < fade) throw Error('Incomplete loop');
  const target = ctx.createBuffer(1, length, hz);
  const result = target.getChannelData(0),
    data = src.getChannelData(0);
  result.set(data.subarray(trim, trim + length));
  for (let i = 0; i < fade; i++) {
    const w = (i * Math.PI * 0.5) / (fade - 1);
    result[i] = data[i + trim + length] * Math.cos(w) + result[i] * Math.sin(w);
  }
  return target;
}

/** The bus clock supplies all one-shot cues. A late decode can join a
 * long sound mid-call, but it cannot play an old valve after a restart. */
export class TravellingSound {
  private bank = new Map<Reel, Entry>();
  private voices = new Set<Stem>();
  private beds = new Map<Reel, Stem>();
  private scene: Detour | null = null;
  private played = new Set<Cue>();
  private level: number = 1;
  private busy = false;
  private brakeAt = -1;
  private passingAt = -1;
  private cut: BiquadFilterNode;
  private cutAt = -1;
  private blades: BladeSound;
  private skates: BladeSound;
  private sky: SkyRoll;

  constructor(
    private ctx: BaseAudioContext,
    ambient: AudioNode,
    private effects: AudioNode,
  ) {
    this.cut = ctx.createBiquadFilter();
    this.cut.type = 'lowpass';
    this.cut.frequency.value = 9600;
    this.cut.Q.value = -1;
    this.cut.connect(ambient);
    this.sky = new SkyRoll(ctx, this.cut);
    this.blades = new BladeSound(ctx, this.cut);
    this.skates = new BladeSound(ctx, this.cut, 81673);
  }
  get firing() {
    return this.voices.size;
  }
  get motor() {
    return this.beds.has('diesel') && this.beds.has('governor');
  }
  private async read(k: Reel) {
    const inline = document.getElementById('waypoint-mp3-' + k)?.textContent;
    let bytes: ArrayBuffer;
    if (inline) {
      const raw = atob(inline),
        a = new Uint8Array(raw.length);
      for (let i = 0; i < a.length; i++) a[i] = raw.charCodeAt(i);
      bytes = a.buffer;
    } else {
      const r = await fetch(import.meta.env.BASE_URL + 'sound/' + k + '.mp3?v=' + orchestra[k].hash);
      if (!r.ok) throw Error('Cannot load ' + k);
      bytes = await r.arrayBuffer();
    }
    const buffer = await this.ctx.decodeAudioData(bytes);
    return orchestra[k].loop ? seam(this.ctx, buffer) : buffer;
  }
  get(k: Reel) {
    const hit = this.bank.get(k);
    if (hit && (!hit.until || hit.until > performance.now())) return hit.job;
    const entry: Entry = {
      job: this.read(k)
        .then((b) => (entry.buffer = b))
        .catch(() => {
          entry.until = performance.now() + 60000;
          return undefined;
        }),
    };
    this.bank.set(k, entry);
    return entry.job;
  }
  private start(file: Reel, loop: boolean, gain: number, rate: number, side: number, from = 0, length = 0) {
    const buffer = this.bank.get(file)?.buffer;
    if (!buffer || from >= buffer.duration) return;
    const c = this.ctx;
    const source = c.createBufferSource(),
      level = c.createGain(),
      pan = c.createStereoPanner?.();
    const playing: Stem = { file, source, gain: level, pan, level: gain, rate, side, last: c.currentTime };
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    source.connect(level);
    level.gain.value = 0;
    const out = loop ? this.cut : this.effects;
    if (pan) {
      pan.pan.value = side;
      level.connect(pan).connect(out);
    } else level.connect(out);
    source.onended = () => {
      this.voices.delete(playing);
      source.disconnect();
      level.disconnect();
      pan?.disconnect();
      source.onended = null;
    };
    this.voices.add(playing);
    const t = c.currentTime;
    if (loop) {
      this.beds.set(file, playing);
      level.gain.setTargetAtTime(gain, t, 0.096);
      source.start(t);
    } else {
      const span = Math.min(buffer.duration - from, length) / rate;
      level.gain.linearRampToValueAtTime(gain, t + Math.min(0.014, span * 0.18));
      level.gain.setValueAtTime(gain, t + span - Math.min(0.122, span * 0.33));
      level.gain.linearRampToValueAtTime(0, t + span);
      source.start(t, from, length);
    }
    return playing;
  }
  private release(n: Stem) {
    this.voices.delete(n);
    if (this.beds.get(n.file) === n) this.beds.delete(n.file);
    const now = this.ctx.currentTime;
    const f = n.gain.gain;
    if (this.ctx.state === 'suspended') {
      n.source.stop();
      return;
    }
    if (typeof f.cancelAndHoldAtTime === 'function') f.cancelAndHoldAtTime(now);
    else f.cancelScheduledValues(now);
    f.setTargetAtTime(0, now, 0.009);
    n.source.stop(now + 0.072);
  }
  private loop(k: Reel, gain: number, rate: number, side: number) {
    const current = this.beds.get(k);
    const t = this.ctx.currentTime;
    if (!current) {
      if (gain > 0.00001) this.start(k, true, gain, rate, side);
      return;
    }
    if (current.mixed !== undefined && t - current.mixed < 1 / 120) return;
    current.mixed = t;
    if (gain <= 0.00001) {
      gain = 0;
      if (t - current.last > 0.8) {
        this.release(current);
        return;
      }
    } else current.last = t;
    if (Math.abs(gain - current.level) > 0.0002 || (!gain && current.level)) {
      current.gain.gain.setTargetAtTime(gain, t, 0.065);
      current.level = gain;
    }
    if (Math.abs(rate - current.rate) > 0.001) {
      current.source.playbackRate.setTargetAtTime(rate, t, 0.041);
      current.rate = rate;
    }
    if (current.pan && Math.abs(side - current.side) > 0.005) {
      current.pan.pan.setTargetAtTime(side, t, 0.035);
      current.side = side;
    }
  }
  update(f: InteriorSound) {
    this.busy = true;
    const t = this.ctx.currentTime;
    // The saloon muffles the street. The engine is at the back. Looking
    // down the aisle or moving to a window changes the stereo perspective.
    const outside = f.view === 1 || f.view === 2 || f.distance > 0;
    const open = outside ? 1 : f.open;
    const house = f.inside ? 0.069 : 1;
    const far = f.inside ? 0 : 1 / (1 + 0.193 * f.distance);
    const voice = f.voice ? 0.48 : 1;
    this.level = far * (f.voice ? 0.62 : 1);
    const air = house * voice;
    const side = clamp(f.side, -1, 1);
    const cab = voice * far * (outside ? 1.22 : 1 + 0.31 * smooth(-3.5, 3.8, f.seat));
    const pane = voice * far * (outside ? 0.51 : 1 - 0.85 * smooth(-4.12, 1.26, f.seat));
    this.blades.update(f.sweep ?? 0, pane, f.wet, side);
    this.skates.skim(f.skates, air);
    if (f.sky) this.sky.play(f.sky, air * (0.24 + 0.66 * open));
    const speed = Math.abs(f.speed);
    const rpm = clamp(f.rpm, 435, 2620);
    const load = clamp01(f.throttle);
    const power = f.active ? cab : 0;
    const pull = smooth(740, 1520, rpm);
    const water = f.lift;
    const city = 1 - (f.kind === 'alpine' || f.kind === 'ember' || f.kind === 'tide' ? f.blend : 0);
    for (const k of ['diesel', 'governor', 'avenue', 'pneumatic', 'overtake'] as const) void this.get(k);
    if (f.ticket === 'whales') void this.get('singing');
    if (f.ticket === 'break') void this.get('spindrift');
    if (f.ticket === 'tide') void this.get('bowwave');
    if (f.wet) void this.get('precipitation');
    const corner = f.inside ? 665 : 3800 + open * 4700 + load * 820 + pull * 1400;
    if (t - this.cutAt >= 1 / 120 && Math.abs(this.cut.frequency.value - corner) > 42) {
      this.cutAt = t;
      this.cut.frequency.setTargetAtTime(corner, t, 0.128);
    }
    this.loop('diesel', power * (0.202 - 0.149 * pull + 0.052 * load), clamp(rpm / 665, 0.72, 1.79), -0.15 * side);
    this.loop('governor', power * (0.031 + 0.16 * pull + 0.091 * load), clamp(rpm / 1720, 0.62, 1.61), -0.21 * side);
    this.loop(
      'avenue',
      air * city * (0.082 + 0.153 * open),
      f.kind === 'past' ? 0.885 : f.kind === 'future' ? 1.105 : 1,
      0.12,
    );
    this.loop('precipitation', f.wet ? air * (0.161 + 0.0038 * speed + 0.061 * open) : 0, 0.955 + 0.003 * speed, -0.06);
    this.loop(
      'bowwave',
      air * water * (0.32 + 0.338 * smooth(0, 8.45, speed)),
      0.89 + Math.min(0.34, 0.041 * speed),
      side * 0.37,
    );

    if (f.kind !== this.scene) {
      for (const n of this.voices) if (n.file === 'singing' || n.file === 'spindrift') this.release(n);
      this.played.clear();
      this.scene = f.kind;
    }
    const timing = this.scene === 'break' ? repairs : this.scene === 'whales' ? calves : null;
    if (!timing) return;
    for (const q of timing) {
      if (f.age < q.at || this.played.has(q)) continue;
      const pos = q.start + (f.age - q.at) * q.rate;
      if (pos > q.end - 0.14 || this.level < 0.01) {
        this.played.add(q);
        continue;
      }
      if (this.start(q.file, false, this.level * q.gain, q.rate, q.pan, pos, q.end - pos)) this.played.add(q);
    }
  }
  valve(key: 'door' | 'airbrake', opening: boolean) {
    if (!this.busy || this.level <= 0.001) return false;
    if (key === 'airbrake') {
      if (this.ctx.currentTime < this.brakeAt) return true;
      this.brakeAt = this.ctx.currentTime + 0.416;
      return !!this.start('pneumatic', false, 0.21 * this.level, 0.96, -0.19, 8.047, 3.49);
    }
    return opening
      ? !!this.start('pneumatic', false, 0.397 * this.level, 1.61, 0.37, 0.081, 2.43)
      : !!this.start('pneumatic', false, 0.41 * this.level, 1.715, 0.358, 4.026, 2.85);
  }
  pass(side: number, van: boolean, pace: number, gain: number) {
    if (!this.busy || this.ctx.currentTime < this.passingAt || gain < 0.01) return;
    this.passingAt = this.ctx.currentTime + 4.87;
    this.start(
      'overtake',
      false,
      gain,
      clamp(0.77 + pace * 0.026, 0.76, 1.31),
      clamp(side * 0.69, -0.75, 0.75),
      van ? 12.86 : 2.047,
      van ? 6.8 : 5.9,
    );
  }
  stop() {
    this.blades.stop();
    this.skates.stop();
    this.sky.stop();
    for (const q of this.voices) this.release(q);
    this.played.clear();
    this.busy = false;
    this.brakeAt = this.passingAt = -1;
    this.scene = null;
  }
}
