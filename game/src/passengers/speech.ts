import { clamp01, lerp } from '../core/math';
import { cues } from './visemes';

const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const channel = (curve: string, i: number) => alphabet.indexOf(curve[i]) / 63;

/** One clock per listener. The mixer may be muted, unavailable or a little
 * late to start after a download. Timed lines still have their own motion
 * and can lock to the buffer clock once decoded. */
export class LipSync {
  private curve = '';
  private live = false;
  private time = 0;
  private id = '';
  private key = '';
  jaw = 0;
  rounding = 0;
  teeth = 0;
  get active() {
    return this.live || !!this.curve;
  }
  // A live line can share the face rig without taking the clock away
  // from its conversation. Precomputed story curves continue as before.
  articulate(jaw: number, rounding: number, teeth: number) {
    this.curve = '';
    this.live = true;
    this.jaw = jaw;
    this.rounding = rounding;
    this.teeth = teeth;
  }
  start(id: string, key: string) {
    this.live = false;
    this.id = id;
    this.key = key;
    this.curve = cues[id + '.' + key] ?? '';
    this.time = this.jaw = this.teeth = this.rounding = 0;
  }
  stop() {
    this.live = false;
    this.curve = '';
    this.jaw = this.teeth = this.rounding = 0;
  }
  match(mixer?: { elapsed: (id: string, key: string) => number | undefined }) {
    if (this.curve && mixer) this.time = mixer.elapsed(this.id, this.key) ?? this.time;
  }
  sample(dt: number) {
    if (!this.curve) return;
    const pos = this.time * 25;
    const i = Math.floor(pos) * 3;
    const end = this.curve.length;
    if (i >= end) return this.stop();
    const j = Math.min(end - 3, i + 3);
    const t = clamp01(pos - i / 3);
    const c = this.curve;
    this.jaw = lerp(channel(c, i), channel(c, j), t);
    this.rounding = 1 - 2 * lerp(channel(c, i + 1), channel(c, j + 1), t);
    this.teeth = lerp(channel(c, i + 2), channel(c, j + 2), t);
    this.time += dt;
  }
}
