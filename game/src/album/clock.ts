import type { AlbumFrame, AlbumTrack, Caption, CaptionFile } from './types';

export type DiscPort = {
  context: AudioContext;
  output: AudioNode;
  silent?: () => boolean;
  focus: (on: boolean) => void;
};
type BufferVoice = { source: AudioBufferSourceNode; fade: GainNode };
const limit = (n: number, high = 1) => (Number.isFinite(n) ? Math.min(high, Math.max(0, n)) : 0);

/** Look up both lines by absolute time. The interline silences are intentional. */
export function cuePair(cues: readonly Caption[], sec: number, adjust = 0): [Caption | null, Caption | null] {
  let lo = 0,
    hi = cues.length;
  while (lo < hi) {
    const k = (lo + hi) >>> 1;
    // Compare in the same domain as onClock. Adding the offset to the
    // seek position instead can round across a boundary by one ULP.
    if (cues[k].start - adjust <= sec) lo = k + 1;
    else hi = k;
  }
  const prev = cues[lo - 1];
  return [prev && prev.end - adjust > sec ? prev : null, cues[lo] ?? null];
}
/** Natural ramps hide the swap of the far scenery. Even a short track has a full view. */
export function appearance(duration: number, time: number) {
  const ramp = Math.min(7.2, duration * 0.24);
  const f = ramp <= 0 ? 0 : limit(Math.min(time, duration - time) / ramp);
  return f * f * (3 - 2 * f);
}

/** Robust normalization keeps quiet recordings responsive without amplifying hiss.
 * Source is a compact, non-reconstructible 10 Hz loudness trace, never notes. */
export function shapeEnvelope(db: readonly number[]) {
  const bins = db.map((d) => (Number.isFinite(d) ? Math.max(-98, d) : -98));
  const sorted = bins.filter((d) => d > -62).sort((a, b) => a - b);
  if (!sorted.length) return bins.map(() => 0);
  const top = Math.min(0, sorted[Math.floor(0.94 * sorted.length)]);
  const floor = Math.max(-65, Math.min(top - 14, (sorted[(0.08 * sorted.length) | 0] ?? top) - 4));
  let k = 0;
  return bins.map((d) => {
    const target = limit((d - floor) / (top - floor));
    k += (target - k) * (target > k ? 0.57 : 0.24);
    return Math.round(255 * k);
  });
}
export function energyAt(envelope: readonly number[] | undefined, time: number) {
  if (!envelope?.length) return 0;
  const i = limit(time * 10, envelope.length - 1);
  const a = Math.floor(i);
  return limit((envelope[a] + ((envelope[a + 1] ?? envelope[a]) - envelope[a]) * (i - a)) / 255);
}

/** One constant, non-boosting gain preserves each song's internal dynamics.
 * Loud material aims for -15.5 LUFS and leaves 2 dB of true peak headroom
 * before the game volume control. Unmeasured sources get a -6 dB pad. */
export function programmeTrim(lufs: number, truePeak: number) {
  if (!Number.isFinite(lufs) || !Number.isFinite(truePeak)) return 0.5;
  return 10 ** (Math.min(0, -15.5 - lufs, -2 - truePeak) / 20);
}

/** Software fader for the single deck. A new session owns its offset immediately:
 * no timer or ended event can complete an unrelated song after a rapid seek.
 * AudioContext time freezes with the rest of the mix on game pause. */
export class RecordPlayer {
  private port: DiscPort | null;
  private fixed: boolean;
  private elapsed = 0;
  private offset = 0;
  private anchor = 0;
  private length = 0;
  private buffer: AudioBuffer | null = null;
  private voice: BufferVoice | null = null;
  private held = true;
  private trim = 1;
  private lastTick = 0;
  private idle = 0;
  private parked = false;
  constructor(port: DiscPort | null, filmClock = false) {
    this.port = port;
    this.fixed = filmClock || !port;
  }
  private get now() {
    return this.fixed ? this.elapsed : this.port!.context.currentTime;
  }
  get duration() {
    return this.length;
  }
  get blocked() {
    return this.parked && !this.held && this.active && !!this.buffer && !this.port?.silent?.();
  }
  get time() {
    return limit(this.offset + (this.held || this.parked ? 0 : Math.max(0, this.now - this.anchor)), this.length);
  }
  get preview() {
    return !this.buffer;
  }
  get paused() {
    return this.held;
  }
  get ended() {
    return this.active && this.time >= this.length;
  }
  get active() {
    return this.length > 0;
  }

  load(buffer: AudioBuffer | null, previewDuration: number, from = 0, auto = true, trim = 1) {
    if (buffer && !this.port) throw new Error('No sound device');
    const length = buffer?.duration ?? previewDuration;
    if (!Number.isFinite(length) || length <= 0) throw new Error('No duration');
    this.stop();
    this.length = length;
    this.offset = limit(from, this.length);
    this.buffer = buffer;
    this.trim = Number.isFinite(trim) && trim > 0 && trim <= 1 ? trim : 0.5;
    this.port?.focus(true);
    if (auto) this.play();
  }
  advance(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.fixed) {
      this.elapsed += dt;
      return;
    }
    if (this.held) return;
    // A sleeping or disconnected output can still report 'running'.
    // Park at the last audible sample. A silent ride follows game time,
    // but a listener keeps their exact place through a device outage.
    const now = this.now;
    if (now !== this.lastTick) {
      this.lastTick = now;
      this.idle = 0;
      if (this.parked && !this.ended) {
        this.held = true;
        this.play();
      }
      return;
    }
    if (!this.parked) {
      this.idle += dt;
      if (this.idle < 0.82) return;
      this.offset = this.time;
      this.parked = true;
      this.release(true);
    }
    if (!this.blocked) this.offset = limit(this.offset + dt, this.length);
  }
  play() {
    if (!this.active || !this.held) return;
    if (this.ended) this.offset = 0;
    this.parked = false;
    this.idle = 0;
    this.lastTick = this.anchor = this.now;
    if (!this.fixed && this.buffer) {
      const { context: c, output } = this.port!;
      const source = c.createBufferSource(),
        fade = c.createGain();
      source.buffer = this.buffer;
      source.connect(fade).connect(output);
      const t = c.currentTime;
      this.anchor = t;
      fade.gain.setValueAtTime(0, t);
      fade.gain.linearRampToValueAtTime(this.trim, t + 0.009);
      this.voice = { source, fade };
      source.onended = () => {
        source.disconnect();
        fade.disconnect();
        if (this.voice?.source === source) this.voice = null;
      };
      source.start(t, this.offset);
    }
    this.held = false;
  }
  private release(offline = false) {
    const voice = this.voice;
    this.voice = null;
    if (!voice) return;
    const { source, fade } = voice;
    if (offline) {
      // An old scheduled fade must never reach a newly attached device.
      source.disconnect();
      fade.disconnect();
      source.stop();
      return;
    }
    const t = this.port!.context.currentTime;
    const g = fade.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
    else {
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
    }
    g.linearRampToValueAtTime(0, t + 0.014);
    source.stop(t + 0.016);
  }
  pause() {
    if (this.held) return;
    this.offset = this.time;
    this.held = true;
    this.release();
  }
  seek(sec: number) {
    if (!this.active || !Number.isFinite(sec)) return;
    const rolling = !this.held;
    this.pause();
    this.offset = limit(sec, this.length);
    if (rolling && !this.ended) this.play();
  }
  stop() {
    this.release();
    if (this.active) this.port?.focus(false);
    this.held = true;
    this.buffer = null;
    this.parked = false;
    this.length = this.offset = this.anchor = this.elapsed = 0;
  }
}
// The physical screens check line and page boundaries on the real audio
// clock. A cue selected with an offset must carry those same bounds. Cache
// one translation per cue, even when several screens show it every frame.
const translated = new WeakMap<Caption, { shift: number; line: Caption }>();
function onClock(cue: Caption | null, shift: number): Caption | null {
  if (!cue || !shift) return cue;
  const cached = translated.get(cue);
  if (cached?.shift === shift) return cached.line;
  const times = <T extends { start: number; end: number }>(item: T): T => ({
    ...item,
    start: item.start - shift,
    end: item.end - shift,
  });
  const line = times(cue);
  if (line.words) line.words = line.words.map(times);
  translated.set(cue, { shift, line });
  return line;
}

export function buildFrame(
  track: AlbumTrack,
  cap: CaptionFile | undefined,
  energy: readonly number[] | undefined,
  clock: RecordPlayer,
  place: { accent: string; name: string },
  adjust = 0,
): AlbumFrame {
  const time = clock.time,
    duration = clock.duration;
  const [cue, next] = cuePair(cap?.cues ?? [], time, adjust);
  return {
    ...track,
    time,
    duration,
    progress: duration ? limit(time / duration) : 0,
    blend: appearance(duration, time),
    energy: clock.preview ? 0 : energyAt(energy, time),
    paused: clock.paused,
    preview: clock.preview,
    cue: onClock(cue, adjust),
    next: onClock(next, adjust),
    timing: cap?.timing ?? 'missing',
    accent: place.accent,
    destination: place.name,
  };
}
