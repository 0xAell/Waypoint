import type { Service } from './line';
import { volume, prefs } from '../core/preferences';
import type { Sound } from '../core/audio';
import type { Duty } from './duty';
import type { Position } from './reliefDriver';
import { voices, type Call, type MarchCue, type Cue, type Reel } from './voices';

export const spokenName = (name: string) => (name === 'The Met' ? 'The Metropolitan Museum of Art' : name);
export function caller(line: Service, index: number) {
  const stop = line.calls[index % line.calls.length];
  return (index === line.calls.length ? 'Last stop. ' : 'Next stop. ') + spokenName(stop.name) + '.';
}
export function localEnglish(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((v) => v.localService && /^en(?:$|[-_])/i.test(v.lang));
  return english.find((v) => /^en[-_]US$/i.test(v.lang)) ?? english[0];
}
// Use the actual stop and direction, not an ordinal on a specific timetable.
// A limited trip is free to pass any number of poles without calling them.
export function callSign(line: Service, index: number) {
  if (!index || index > line.calls.length) return;
  const last = index === line.calls.length;
  const stop = line.calls[last ? 0 : index];
  const id = (last ? 'last' : stop.uptown ? 'u' : 'd') + stop.cross;
  return Object.hasOwn(voices, id) ? (id as Call) : undefined;
}

export interface CabLine {
  voice: Reel;
  key: Cue;
  serial: number;
  id: number;
  x: number;
  z: number;
  elapsed: number;
  duration: number;
  text: string;
  name: string;
  fallback: boolean;
}

// March and the address system share the same gap in a conversation.
// The simulation owns the playhead, including on a completely silent device.
export class PublicAddress {
  private talking?: SpeechSynthesisUtterance;
  private last = 0;
  private serial = 0;
  private previous: Position = 'wheel';
  private inTransit = false;
  private said = new Set<Cue>();
  private rest = 0;
  private silence = 0;
  private yieldUntil = 0;
  private casual = 0;
  private swap = 0;
  private off = 0;
  private pending?: { key: MarchCue; by: number };
  private checkAt = 0;
  line: CabLine | null = null;
  get busy() {
    return !!this.line || !!this.talking || this.silence > 0;
  }
  get jaw() {
    const l = this.line;
    if (!l || l.voice !== 'march') return 0;
    const shape = voices[l.key][3];
    const s = (l.elapsed / l.duration) * shape.length;
    const i = Math.floor(s),
      x = s - i;
    return ((1 - x) * parseInt(shape[i] || '0', 16) + x * parseInt(shape[i + 1] || '0', 16)) / 15;
  }
  reset() {
    this.stop();
    this.last = this.rest = this.casual = this.swap = this.off = this.checkAt = 0;
    this.said.clear();
    this.yieldUntil = 0;
    this.previous = 'wheel';
    this.inTransit = false;
  }
  stop() {
    this.line = null;
    this.pending = undefined;
    this.silence = 0;
    this.cancel();
  }
  cancel() {
    if (!this.talking) return;
    this.talking = undefined;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* already torn down */
    }
  }
  private start(key: Cue) {
    const [, duration, text, shape] = voices[key];
    const line: CabLine = (this.line = {
      key,
      serial: ++this.serial,
      id: shape ? -2 : -1,
      voice: shape ? 'march' : 'board',
      elapsed: 0,
      x: shape ? -0.712 : 0,
      z: shape ? -4.207 : -1.2,
      name: shape ? 'Silas March' : 'On board',
      text,
      duration,
      fallback: false,
    });
    this.said.add(key);
    return line;
  }
  // On a cold start a local, installed English voice can cover a missing reel.
  // Never enqueue remote speech or a second copy when a decode completes.
  private fallback(sound: Sound, line: Service, index: number) {
    const level = volume(prefs.mix.overall) * volume(prefs.mix.speech);
    if (!level || sound.muted || sound.crew?.present('board') || !this.line) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance || synth.speaking || synth.pending) return;
      const voice = localEnglish(synth.getVoices());
      if (!voice) return;
      const call = new SpeechSynthesisUtterance(caller(line, index));
      call.voice = voice;
      call.lang = voice.lang;
      call.rate = 0.93;
      call.volume = level * 0.74;
      call.onend = call.onerror = () => {
        if (this.talking === call) this.talking = undefined;
      };
      this.talking = call;
      synth.speak(call);
      this.line.fallback = true;
    } catch {
      this.talking = undefined;
    }
  }
  private movement(d: Duty) {
    const pos = d.relief.position,
      prev = this.previous,
      t = d.roadTime;
    if (pos === prev) return;
    this.previous = pos;
    this.pending = undefined;
    if (pos === 'wheel') {
      if (this.line?.voice === 'march') this.stop();
      return;
    }
    if (pos === 'street') {
      this.off = t;
      if (this.line?.key === 'hands' || this.line?.key === 'cover') this.stop();
      if (!this.said.has('hold') || !this.said.has('walk')) {
        this.pending = { key: this.said.has('hold') ? 'walk' : 'hold', by: t + 4.8 };
      }
    } else if (prev === 'street') {
      if (t - this.off > 6 && !this.said.has('board')) this.pending = { key: 'board', by: t + 3.1 };
    } else if (t >= this.swap && (!this.said.has('hands') || !this.said.has('cover'))) {
      this.pending = { key: this.said.has('hands') ? 'cover' : 'hands', by: t + 4.1 };
      this.swap = t + 51;
      this.casual = t + 37 + (d.seed % 31);
    }
  }
  // Save memories for open stretches. The signal anecdote waits for a
  // real red light and the bike story only plays on the park side of Fifth.
  private observation(d: Duty): MarchCue | undefined {
    const v = d.voyage,
      t = d.roadTime;
    if (d.index === d.stages && d.status === 'loading') return 'terminal';
    if (v.kind) {
      if (v.returning || v.age < (v.kind === 'break' ? 14.67 : v.kind === 'whales' ? 10 : 14)) return;
      if (v.kind === 'tide' && v.adrift < 0.36) return;
      if (!this.said.has(v.kind)) return v.kind;
      return;
    }
    if (this.inTransit && v.spent) {
      this.inTransit = false;
      if (!this.said.has('back')) return 'back';
    }
    if (d.status !== 'approach' || t < this.casual || t < this.checkAt) return;
    this.checkAt = t + 1.5;
    if (d.bus.v < 0.4 && d.guidance.wait && !this.said.has('road')) return 'road';
    if (d.bus.v < 3 || d.guidance.remaining < 64) return;
    if (d.sky === 3 && !this.said.has('winter')) return 'winter';
    if ((d.sky === 1 || d.sky === 2) && !this.said.has('fog')) return 'fog';
    if (!d.stop?.stop.uptown && d.bus.x < 24 && !this.said.has('park')) return 'park';
  }
  step(d: Duty, dt: number, sound: Sound) {
    // Let a queued rider speak on the first free frame. The company
    // already read busy before this update, so allow one clock handoff.
    const yieldBeat = this.silence > 0;
    this.silence = Math.max(0, this.silence - dt);
    this.movement(d);
    const t = d.roadTime,
      walk = d.foot.walk,
      street = d.relief.position === 'street';
    if (walk.inside || (street && walk.distance > 12)) {
      this.stop();
      return;
    }
    if (d.voyage.kind) this.inTransit = true;
    if (this.line) {
      const l = this.line;
      l.elapsed += dt;
      if (l.elapsed < l.duration && (l.voice !== 'board' || sound.announce)) return;
      this.cancel();
      this.line = null;
      this.silence = 0.49;
    }
    if (d.coach.company.line) this.yieldUntil = t + 0.38;
    if (this.busy || yieldBeat || t < this.yieldUntil) return;
    if (d.status === 'approach' && !d.rolling && d.index !== this.last) {
      this.last = d.index;
      const key = callSign(d.line, d.index);
      if (sound.announce && key && d.guidance.remaining > 12) {
        this.start(key);
        this.fallback(sound, d.line, d.index);
        return;
      }
    }
    if (this.pending && t > this.pending.by) this.pending = undefined;
    if (this.pending) {
      this.start(this.pending.key);
      this.pending = undefined;
      this.rest = t + 7;
      return;
    }
    // When Evelyn is driving, March belongs in the back with the spanners.
    if (t < this.rest || street || (d.relief.position === 'wheel' && d.voyage.kind !== 'break')) return;
    const key = this.observation(d);
    if (!key || this.said.has(key)) return;
    const line = this.start(key);
    if (key === 'break' && d.relief.position === 'wheel') {
      line.z = -6.71;
      line.x = 1.18;
    }
    this.rest = t + 18;
    this.casual = t + 127 + (d.seed % 53);
  }
}
