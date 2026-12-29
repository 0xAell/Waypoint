import { clamp, smooth } from '../core/math';
import { clips, editions } from './recordings';
import { revisions, voices, type Cue, type Reel } from '../manhattan/voices';
import type { Voice } from './script';

export interface Listener {
  x: number;
  z: number;
  yaw: number;
  position: 'wheel' | 'aisle' | 'street';
  distance: number;
  inside: boolean;
}

// A short bus is a lively, reflective room. Keep a passenger behind the
// driver's left ear intelligible, even in mono. On the sidewalk the sound
// comes from the open front door and is occluded by the building.
interface Placement {
  x: number;
  z: number;
  soft?: boolean;
}
interface Utterance<V> extends Placement {
  serial: number;
  key: string;
  id: number;
  voice: V;
  elapsed: number;
}
export function acoustics<T extends Placement>(line: T, pose: Listener) {
  const outdoor = pose.position === 'street';
  const x = line.x - pose.x,
    z = line.z - pose.z;
  const range = Math.hypot(x, z);
  const side = (Math.cos(pose.yaw) * x - Math.sin(pose.yaw) * z) / Math.max(0.95, range);
  const far = outdoor ? smooth(1, 13, pose.distance) : 0;
  const pan = outdoor ? 0 : clamp(side * 0.68, -0.56, 0.56);
  const gain = outdoor ? (pose.inside ? 0 : 0.52 * (1 - far)) : 0.99 - 0.27 * smooth(0.6, 8, range);
  const cutoff = outdoor ? 3200 - far * 2450 : 15800 - 9500 * smooth(0.62, 8, range);
  return { pan, gain: line.soft ? gain * 0.86 : gain, cutoff };
}

interface Playing {
  mixed?: number;
  serial: number;
  id: number;
  key: string;
  since: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode;
  pan?: StereoPannerNode;
  horn?: BiquadFilterNode;
}

/** A source belongs to one line and one person on the bus. Asynchronous
 * downloads populate a cache only. An old completion can never start audio.
 * At the next tick the transport selects the correct sample for that line. */
class SpeechBus<V extends string> {
  private buffers = new Map<V, { job: Promise<AudioBuffer | undefined>; buffer?: AudioBuffer; retry?: number }>();
  private playing?: Playing;
  private ended = -1;
  private closed = false;
  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
    private catalogue: Record<V, string>,
    private find: (key: string) => { voice: V; offset: number; length: number } | undefined,
    private limit: number,
  ) {}
  get cached() {
    return this.buffers.size;
  }
  get speaking() {
    return !!this.playing;
  }
  present(voice: V) {
    return !!this.buffers.get(voice)?.buffer;
  }
  load(voice: V): Promise<AudioBuffer | undefined> {
    if (!this.catalogue[voice] || this.closed) return Promise.resolve(undefined);
    const hit = this.buffers.get(voice);
    if (hit && (!hit.retry || performance.now() < hit.retry)) {
      this.buffers.delete(voice);
      this.buffers.set(voice, hit);
      return hit.job;
    }
    this.buffers.delete(voice);
    const slot: { job: Promise<AudioBuffer | undefined>; buffer?: AudioBuffer; retry?: number } = {
      job: this.decode(voice)
        .then((buffer) => {
          if (!this.closed) slot.buffer = buffer;
          return buffer;
        })
        .catch(() => {
          slot.retry = performance.now() + 45000;
          return undefined;
        }),
    };
    this.buffers.set(voice, slot);
    while (this.buffers.size > this.limit) this.buffers.delete(this.buffers.keys().next().value!);
    return slot.job;
  }
  private async decode(voice: V) {
    const inline = document.getElementById('waypoint-mp3-' + voice)?.textContent;
    let raw: ArrayBuffer;
    if (inline) {
      const text = atob(inline);
      const bytes = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
      raw = bytes.buffer;
    } else {
      const r = await fetch(import.meta.env.BASE_URL + 'sound/' + voice + '.mp3?v=' + this.catalogue[voice]);
      if (!r.ok) throw new Error('Unable to read ' + voice);
      raw = await r.arrayBuffer();
    }
    return await this.ctx.decodeAudioData(raw);
  }

  private release(p: Playing) {
    p.source.disconnect();
    p.gain.disconnect();
    p.filter.disconnect();
    p.pan?.disconnect();
    p.horn?.disconnect();
    if (this.playing === p) this.playing = undefined;
  }
  stop() {
    const p = this.playing;
    this.ended = -1;
    if (!p) return;
    this.playing = undefined;
    const t = this.ctx.currentTime;
    if (this.ctx.state === 'suspended') {
      p.source.stop();
      this.release(p);
      return;
    }
    p.gain.gain.cancelScheduledValues(t);
    p.gain.gain.setTargetAtTime(0, t, 0.0035);
    p.source.stop(t + 0.021);
  }
  hear(line: Utterance<V> | null, pose: Listener, enabled: boolean) {
    if (!line || !enabled || this.closed) {
      if (this.playing || !line) this.stop();
      return;
    }
    const address = line.voice === 'board';
    const heard = acoustics(line, pose);
    const gain = address ? (pose.position === 'street' ? heard.gain : 0.95) : heard.gain;
    const pan = address ? 0 : heard.pan;
    const cutoff = address ? Math.min(heard.cutoff, 4750) : heard.cutoff;
    if (!gain) {
      if (this.playing) this.stop();
      return;
    }
    let p = this.playing;
    const ctx = this.ctx,
      t = ctx.currentTime;
    if (p && (p.serial !== line.serial || p.key !== line.key || p.id !== line.id)) {
      this.stop();
      p = undefined;
    }
    if (!p) {
      if (this.ended === line.serial) return;
      const cue = this.find(line.key);
      if (!cue || cue.voice !== line.voice) return;
      const file = this.buffers.get(line.voice);
      if (!file?.buffer) {
        if (!file || (file.retry && performance.now() >= file.retry)) void this.load(line.voice);
        return;
      }
      if (line.elapsed > cue.length - 0.083) return;
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = -2.4;
      const level = ctx.createGain();
      const stereo = ctx.createStereoPanner?.();
      source.buffer = file.buffer;
      const horn = address ? ctx.createBiquadFilter() : undefined;
      if (horn) {
        horn.type = 'highpass';
        horn.frequency.value = 245;
        horn.Q.value = -0.7;
        filter.Q.value = 0.7;
        source.connect(horn).connect(filter);
      } else source.connect(filter);
      filter.connect(level);
      if (stereo) level.connect(stereo).connect(this.out);
      else level.connect(this.out);
      filter.frequency.value = cutoff;
      level.gain.value = 0;
      if (stereo) stereo.pan.value = pan;
      const live = (this.playing = {
        source,
        filter,
        horn,
        gain: level,
        pan: stereo,
        id: line.id,
        since: t - line.elapsed,
        serial: line.serial,
        key: line.key,
      });
      p = live;
      source.onended = () => {
        if (this.playing === live) this.ended = live.serial;
        this.release(live);
      };
      source.start(t, cue.offset + line.elapsed, cue.length - line.elapsed);
    }
    if (p.mixed !== undefined && t - p.mixed < 1 / 120) return;
    p.mixed = t;
    p.gain.gain.setTargetAtTime(gain, t, 0.022);
    p.pan?.pan.setTargetAtTime(pan, t, 0.047);
    p.filter.frequency.setTargetAtTime(cutoff, t, 0.065);
  }
  close() {
    this.closed = true;
    this.stop();
    this.buffers.clear();
  }
}

export class SeatMix extends SpeechBus<Voice> {
  constructor(ctx: BaseAudioContext, out: AudioNode) {
    super(ctx, out, editions, (key) => clips[key], 4);
  }
}

export class CabMix extends SpeechBus<Reel> {
  constructor(ctx: BaseAudioContext, out: AudioNode) {
    super(
      ctx,
      out,
      revisions,
      (key) => {
        const entry = voices[key as Cue];
        if (!entry) return;
        const [offset, length, , motion] = entry;
        return { voice: motion ? 'march' : 'board', offset, length };
      },
      2,
    );
  }
}
