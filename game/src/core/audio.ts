import { TravellingSound } from '../voyage/acoustics';
import { SeatMix, CabMix } from '../company/mix';
import type { SoundName } from '../passengers/rules';

import { stopKeys } from '../story/lines';
import { Reels, greeting, type BirdCall } from '../story/reels';
import { Faders, makeReturns, prefs, volume } from './preferences';
export type Effect =
  | BirdCall
  | 'step'
  | 'slush'
  | 'crunch'
  | 'jump'
  | 'flap'
  | 'land'
  | 'splash'
  | 'fence'
  | 'duck'
  | 'press'
  | 'wood'
  | 'held'
  | 'sniff'
  | 'purr'
  | 'paper'
  | 'china'
  | 'pour'
  | 'journal'
  | 'punchCall'
  | 'track'
  | 'gear'
  | 'lamp'
  | 'glass'
  | 'soup'
  | 'bump'
  | 'steam'
  | 'whale'
  | 'arch'
  | 'sail'
  | 'stamp'
  | 'gate'
  | 'clock'
  | 'crystal'
  | 'roll'
  | 'switch'
  | 'water'
  | 'button'
  | 'star'
  | 'wind';
type EffectOnRoad = SoundName | 'door' | 'relay' | 'ticket' | 'horn' | 'crash' | 'fine' | 'airbrake' | 'click';
export type Noise = Effect | EffectOnRoad | 'timberBreak' | 'glassBreak';
/** One output bus, including the local cast recordings and the hall ambience. */
export class Sound {
  motion?: TravellingSound;
  describe?: (name: Noise) => void;
  private ctx: AudioContext | null = null;
  boardingContext?: AudioContext;
  private master!: GainNode;
  private mixer?: Faders;
  private returns?: ReturnType<typeof makeReturns>;
  get turntable() {
    if (!this.ctx || !this.mixer) return null;
    return {
      context: this.ctx,
      output: this.mixer.record,
      silent: () => this.muted || !prefs.mix.overall || !prefs.mix.music || !prefs.ride.song,
      focus: (playing: boolean) => this.mixer?.recording(playing),
    };
  }
  private get effects() {
    return this.mixer?.effects ?? this.master;
  }
  balance() {
    this.mixer?.balance(prefs.ride);
  }
  adjust() {
    this.mixer?.set(prefs.mix);
    if (this.hello && this.greeting)
      this.greeting.gain.setTargetAtTime(this.helloVolume(), this.hello.currentTime, 0.02);
  }
  private helloVolume() {
    return volume(prefs.mix.overall) * volume(prefs.mix.effects);
  }
  /** Some browsers want a real keyboard or pointer gesture for sound after
   * the first gamepad press. Don't wake a paused scene on a menu click. */
  get needsGesture() {
    return !this.muted && !this.paused && this.ctx?.state === 'suspended';
  }
  wake() {
    if (this.needsGesture) void this.ctx?.resume().catch(() => {});
  }
  private noise!: AudioBuffer;
  private engine: {
    osc: OscillatorNode[];
    gain: GainNode;
    filter: BiquadFilterNode;
    rumble: GainNode;
    squeal: GainNode;
  } | null = null;
  private crickets!: GainNode;
  private wind!: GainNode;
  private radio!: GainNode;
  radioOn = true;
  private paused = false;
  private lastDriveMix = -1;
  private nextBeat = 0;
  private beat = 0;
  muted = false;
  announce = true;
  voices = true;
  inside = false;
  reels?: Reels;
  seats?: SeatMix;
  crew?: CabMix;
  streetDistance = 0;
  inBuilding = false;
  private ducking = false;
  private nextSound = new Map<Effect, number>();
  enter(inside: boolean, voices = this.voices) {
    this.inside = inside;
    if(inside||!voices)this.seats?.stop();
    if(inside){this.motion?.stop();this.crew?.stop()}
    this.streetDistance=0;this.inBuilding=false;
    this.voices = voices;
    this.reels?.set(inside, this.radioOn, voices || this.announce, this.muted);
    if (!voices && inside) this.reels?.stop();
    if (!this.ctx) return;
    if (inside) {
      const t = this.ctx.currentTime;
      for (const node of [this.engine?.gain, this.engine?.rumble, this.engine?.squeal, this.wind, this.crickets])
        node?.gain.setTargetAtTime(0, t, 0.13);
    }
    this.radio.gain.setTargetAtTime(!inside && this.radioOn ? 0.34 : 0, this.ctx.currentTime, 0.11);
    this.ducking = false;
  }
  cue(id: string, key: string, priority: 'line' | 'chatter' | 'stop' = 'line') {
    if (!this.muted && (priority === 'stop' ? this.announce : this.voices)) this.reels?.cue(id, key, priority);
  }
  hush() {
    this.motion?.stop();
    this.reels?.stop();
    this.seats?.stop();
    this.crew?.stop();
  }
  prime(id: string) {
    if (this.voices) this.reels?.prime(id);
  }
  get speaking() {
    return !!this.reels?.speaking || !!this.seats?.speaking || !!this.crew?.speaking;
  }

  // Prime Nell on the first press so that her opening line isn't queued
  // behind the music and water. A previous journey may have paused speech
  // pending, so only do this with a fresh graph.
  reserveSeat() {
    if (this.ctx || this.muted || !this.voices || !prefs.mix.overall || !prefs.mix.speech) return;
    this.start();
    this.prime('nell');
  }
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    try {
      const early = this.boardingContext;
      this.boardingContext = undefined;
      this.ctx = early && early.state !== 'closed' ? early : new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    } catch {
      return;
    }
    const c = this.ctx;
    this.returns = makeReturns(c, this.muted);
    this.master = this.returns.street;
    this.mixer = new Faders(c, this.master, prefs.mix, this.returns.turntable);
    this.mixer.balance(prefs.ride, true);
    this.seats = new SeatMix(c,this.mixer.speech);
    this.crew = new CabMix(c,this.mixer.speech);
    this.motion = new TravellingSound(c,this.mixer.ambient,this.mixer.effects);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Engine: three detuned saws through a moving low-pass.
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    filter.Q.value = 2;
    const gain = c.createGain();
    gain.gain.value = 0;
    const osc = [1, 1.005, 0.5].map((m) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 38 * m;
      const g = c.createGain();
      g.gain.value = m === 0.5 ? 0.5 : 0.26;
      o.connect(g).connect(filter);
      o.start();
      return o;
    });
    filter.connect(gain).connect(this.mixer.ambient);
    const rumble = this.loop('lowpass', 170, 0.7);
    const squeal = this.loop('bandpass', 1500, 9);
    this.engine = { osc, gain, filter, rumble, squeal };
    this.wind = this.loop('bandpass', 420, 0.8);
    // Crickets: a gated high tone.
    this.crickets = c.createGain();
    this.crickets.gain.value = 0;
    const co = c.createOscillator();
    co.frequency.value = 4300;
    const cg = c.createGain();
    cg.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 17;
    const lg = c.createGain();
    lg.gain.value = 0.5;
    lfo.connect(lg).connect(cg.gain);
    co.connect(cg).connect(this.crickets).connect(this.mixer.ambient);
    co.start();
    lfo.start();

    // The driver's radio: narrow band, like a small speaker.
    this.radio = c.createGain();
    this.radio.gain.value = this.radioOn ? 0.34 : 0;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 130;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2900;
    this.radio.connect(hp).connect(lp).connect(this.mixer.music);
    this.nextBeat = c.currentTime + 0.3;
    this.reels = new Reels(c, this.mixer.speech, this.mixer.music, this.mixer.ambient);
    this.enter(this.inside);
  }

  private loop(type: BiquadFilterType, freq: number, q: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.mixer!.ambient);
    s.start();
    return g;
  }

  pause(on: boolean) {
    this.paused = on;
    if(on){this.seats?.stop();this.crew?.stop()}
    if (!this.ctx) return;
    if (on) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  // Leave the suspended road mixer asleep. Resuming it for the greeting
  // could replay a passenger's unfinished line over the title.
  private hello?: AudioContext;
  private greeting?: GainNode;
  greet() {
    this.describe?.('punchCall');
    if (this.muted || this.hello || typeof AudioContext === 'undefined') return;
    let c: AudioContext;
    try {
      c = new AudioContext();
    } catch {
      return;
    }
    this.hello = c;
    const bus = (this.greeting = c.createGain());
    bus.gain.value = this.helloVolume();
    bus.connect(c.destination);
    const release = () => {
      if (this.hello !== c) return;
      this.hello = undefined;
      this.greeting = undefined;
      void c.close().catch(() => {});
    };
    void c.resume().catch(release);
    greeting(c, bus, () => this.hello === c && !this.muted, 1, release);
    window.setTimeout(release, 2350);
  }

  setMuted(m: boolean) {
    if (m && this.hello) {
      void this.hello.close().catch(() => {});
      this.hello = undefined;
      this.greeting = undefined;
    }
    this.muted = m;
    if(m){this.seats?.stop();this.crew?.stop();this.motion?.stop()}
    this.returns?.mute(m);
    this.reels?.set(this.inside, this.radioOn, this.voices || this.announce, m);
  }
  toggleRadio() {
    this.radioOn = !this.radioOn;
    this.enter(this.inside);
    return this.radioOn;
  }

  update(v: number, throttle: number, slip: number, forest: number, night: number, active: boolean, motorRpm?: number) {
    if (!this.ctx || !this.engine || this.paused || this.inside || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // A resume can be pending even after AudioContext reports 'running'.
    // Never queue one envelope per simulation step on a stopped clock.
    if (t - this.lastDriveMix < 1 / 120) return;
    this.lastDriveMix = t;
    if (this.ducking !== this.speaking) {
      this.ducking = this.speaking;
      this.radio.gain.setTargetAtTime(this.radioOn ? (this.ducking ? 0.105 : 0.34) : 0, t, 0.13);
    }
    const speed = Math.abs(v);
    // Four-speed gearbox: the revs drop at each change.
    const gears = [0, 5.5, 11, 18, 31];
    let g = 1;
    while (g < 4 && speed > gears[g]) g++;
    const span = (speed - gears[g - 1]) / (gears[g] - gears[g - 1]);
    const rpm = motorRpm !== undefined && active ? motorRpm / 2670 : active ? 0.24 + (g === 1 ? span * 0.6 : 0.36 + span * 0.46) + throttle * 0.08 : 0;
    const f = 26 + rpm * 74;
    this.engine.osc.forEach((o, i) => o.frequency.setTargetAtTime(f * [1, 1.006, 0.5][i], t, 0.09));
    this.engine.filter.frequency.setTargetAtTime(140 + rpm * 460 + throttle * 420, t, 0.09);
    const obstruction=this.inBuilding?.045:1/(1+this.streetDistance*.216)
    const cab=obstruction*(this.ducking?.57:1)
    const synth = this.motion?.motor ? 0.24 : 1;
    this.engine.gain.gain.setTargetAtTime(active ? cab*synth*(0.13 + throttle * 0.1) : 0, t, 0.12);
    this.engine.rumble.gain.setTargetAtTime(active ? cab*Math.min(0.3, speed * 0.014) : 0, t, 0.12);
    this.engine.squeal.gain.setTargetAtTime(obstruction*Math.min(0.09, slip * 0.03), t, 0.06);
    this.wind.gain.setTargetAtTime(this.inBuilding?.002:0.018 + speed * 0.0016, t, 0.3);
    this.crickets.gain.setTargetAtTime(0.012 * forest * night * Math.max(0, 1 - speed / 16), t, 0.4);
    this.music();
  }

  /** A slow lounge loop: electric piano, bass and brushes. */
  private music() {
    const c = this.ctx!;
    const step = 60 / 66 / 2;
    const chords = [
      [50, 53, 57, 60, 64],
      [43, 53, 57, 59, 64],
      [48, 52, 55, 59, 62],
      [45, 49, 55, 58, 64],
      [50, 53, 57, 60, 67],
      [46, 50, 53, 57, 60],
      [52, 55, 58, 62, 65],
      [45, 49, 55, 58, 61],
    ];
    if (this.nextBeat < c.currentTime - 1) this.nextBeat = c.currentTime + 0.1;
    while (this.nextBeat < c.currentTime + 0.25) {
      const b = this.beat++;
      const t = this.nextBeat + (b % 2 ? step * 0.22 : 0);
      this.nextBeat += step;
      if (!this.radioOn) continue;
      const bar = Math.floor(b / 8) % chords.length;
      const k = b % 8;
      const ch = chords[bar];
      if (k === 0 || (k === 5 && bar % 2))
        ch.slice(1).forEach((n, i) => this.keys(n + 12, t + i * 0.014, k ? 0.9 : 2.4, 0.05));
      if (k === 0 || k === 4 || (k === 7 && bar % 3 === 1))
        this.tone(
          440 * 2 ** ((ch[0] - (k === 7 ? 1 : 0) - 69 - (k === 4 ? -7 : 0)) / 12),
          t,
          0.55,
          0.2,
          'triangle',
          this.radio,
        );
      if (k % 2 === 1) this.hiss(t, 0.09, 0.03, 5200, this.radio);
      if (k === 2 || k === 6) this.hiss(t, 0.2, 0.045, 2300, this.radio);
    }
  }
  private keys(n: number, t: number, len: number, vol: number) {
    const f = 440 * 2 ** ((n - 69) / 12);
    this.tone(f * 0.5, t, len * 0.58, vol * 0.86, 'triangle', this.radio);
  }

  private tone(
    f: number,
    t: number,
    len: number,
    vol: number,
    type: OscillatorType = 'sine',
    out: AudioNode = this.effects,
    to?: number,
  ) {
    // Exponential amplitude ramps require positive gains. A quiet beat
    // should create neither a node nor a zero endpoint.
    if (!(vol > 0)) return;
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  private hiss(
    t: number,
    len: number,
    vol: number,
    freq: number,
    out: AudioNode = this.effects,
    type: BiquadFilterType = 'bandpass',
  ) {
    if (!(vol > 0)) return;
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random());
    s.stop(t + len + 0.02);
  }

  private lastWheel = -1;
  joint(strength: number, rear: boolean) {
    const c = this.ctx;
    if (!c || this.paused || this.muted || c.currentTime-this.lastWheel < .11) return;
    const t = this.lastWheel = c.currentTime;
    const vol = strength * (rear ? .66 : 1);
    this.hiss(t, .15, vol * .34, rear ? 198 : 245, this.effects, 'lowpass');
    this.tone(rear ? 75 : 94, t, .166, vol * .072, 'sine', this.effects, 43);
    this.hiss(t + .032, .064, vol * .018, 920);
  }

  impact(surface: string, closing: number, broken: boolean) {
    if (!this.paused && (closing > 2 || broken))
      this.describe?.(
        broken && surface === 'timber' ? 'timberBreak' : broken && surface === 'glass' ? 'glassBreak' : 'crash',
      );
    if (!this.ctx || this.paused || this.muted) return;
    const t = this.ctx.currentTime;
    const gain = Math.min(0.88, 0.15 + closing * 0.05);
    this.tone(surface === 'rubber' ? 150 : 80, t, 0.28, gain * 0.46, 'triangle', this.effects, 36);
    this.hiss(t, 0.33, gain * 0.69, 720, this.effects, 'lowpass');
    if (surface === 'rubber') return;
    if (surface === 'timber') {
      for (let i = 0; i < (broken ? 6 : 2); i++) {
        this.hiss(t + i * 0.042, 0.049 + i * 0.011, gain * 0.31, 1850 + (i % 3) * 630);
        this.tone(205 - i * 22, t + i * 0.056, 0.13, gain * 0.14, 'triangle', this.effects, 70);
      }
    } else if (surface === 'glass') {
      this.hiss(t, 0.31, gain * 0.35, 5800);
      for (let i = 0; i < 12; i++) this.tone(1600 + ((i * 751) % 3200), t + 0.019 * i, 0.14, gain * 0.04);
    } else {
      this.hiss(t + 0.015, 0.36, gain * 0.5, 2340);
      for (const hz of [162, 383, 810]) this.tone(hz, t, 0.29, gain * 0.096, 'triangle', this.effects, hz * 0.69);
    }
  }

  play(name: EffectOnRoad, opening = true) {
    if (!this.paused) this.describe?.(name);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    if (!this.paused && (name === 'door' || name === 'airbrake') && this.motion?.valve(name,opening)) return;
    switch (name) {
      case 'door':
        this.hiss(t, 0.55, 0.32, 2600);
        this.tone(90, t + 0.42, 0.16, 0.2, 'triangle');
        break;
      case 'airbrake':
        this.hiss(t, 0.4, 0.2, 3600);
        break;
      case 'relay':
        this.hiss(t, 0.064, 0.152, 1470);
        this.tone(190, t, 0.057, 0.093, 'triangle', this.effects, 92);
        this.hiss(t + 0.104, 0.052, 0.086, 834);
        break;
      case 'ticket':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.035, 0.025, 0.14, 3200);
        this.tone(183, t + 0.161, 0.109, 0.083, 'triangle', this.effects, 69);
        break;
      case 'click':
        this.hiss(t, 0.03, 0.2, 1800);
        break;
      case 'horn':
        for (const f of [220, 277, 330]) this.tone(f, t, 0.65, 0.1, 'sawtooth');
        break;
      case 'crash':
        this.hiss(t, 0.45, 0.6, 700, this.effects, 'lowpass');
        this.tone(80, t, 0.35, 0.4, 'triangle', this.effects, 38);
        break;
      case 'coin':
        for (const offset of [0, 0.082, 0.126]) {
          const k = 1 - offset * 4.8;
          this.hiss(t + offset, 0.054, 0.153 * k, 1140, this.effects, 'lowpass');
          this.tone(119, t + offset, 0.095, 0.161 * k, 'triangle', this.effects, 54);
        }
        break;
      case 'shutter':
        this.hiss(t, 0.05, 0.5, 4200);
        this.hiss(t + 0.09, 0.07, 0.4, 2600);
        break;
      case 'tick':
        this.hiss(t, 0.041, 0.144, 1390);
        break;
      case 'bang':
        this.hiss(t, 0.9, 0.8, 900, this.effects, 'lowpass');
        for (let i = 0; i < 5; i++) this.hiss(t + 0.094 * i, 0.185, 0.161 / (i + 1), 790 + i * 366);
        break;
      case 'warp':
        this.hiss(t, 0.42, 0.153, 438);
        this.tone(133, t, 0.28, 0.082, 'triangle', this.effects, 88);
        this.hiss(t + 0.216, 0.136, 0.093, 1190);
        break;
      case 'defuse':
      case 'good':
        this.fx('stamp');
        break;
      case 'bad':
      case 'fine':
        this.tone(165, t, 0.26, 0.092, 'triangle', this.effects, 90);
        this.hiss(t + 0.077, 0.158, 0.063, 438);
        break;
      case 'magic':
        this.hiss(t, 0.34, 0.13, 667);
        this.hiss(t + 0.15, 0.3, 0.116, 1577);
        break;
      case 'drop':
        this.tone(170, t, 0.16, 0.36, 'sine', this.effects, 70);
        this.tone(140, t + 0.2, 0.12, 0.2, 'sine', this.effects, 66);
        break;
      case 'splash':
        this.hiss(t, 0.22, 0.16, 1500);
        break;
      case 'flutter':
        for (let i = 0; i < 6; i++) this.hiss(t + i * 0.05, 0.03, 0.08, 900);
        break;
    }
  }

  /** Short gestures use the same mixer as the cast. */
  fx(kind: Effect, pitch = 1) {
    if (!this.paused) this.describe?.(kind);
    if (!this.ctx || this.muted || this.paused) return;
    const t = this.ctx.currentTime;
    if (t < (this.nextSound.get(kind) ?? 0)) return;
    this.nextSound.set(kind, t + (kind === 'step' ? 0.08 : kind === 'roll' ? 0.12 : 0.024));
    const p = Math.min(3, Math.max(0.4, pitch));
    const drop = (hz: number, to: number, volume: number, length: number, d = 0) =>
      this.tone(hz * p, t + d, length, volume, 'sine', this.effects, to * p);
    const air = (hz: number, v: number, l: number, d = 0) => this.hiss(t + d, l, v, hz * p);
    // Fast, damped contact transients. The three keys are different lengths
    // of wood with a softer thud from the cabinet after each knock.
    const knock = (hz: number, gain: number, delay = 0) => {
      air(1500, gain * 0.71, 0.043, delay);
      drop(hz * 1.31, hz, gain, 0.083, delay);
      drop(hz * 0.632, hz * 0.379, gain * 0.512, 0.114, delay + 0.021);
    };
    switch (kind) {
      case 'track':
        // The two axles run over the same joint on each length of rail.
        // One metre between axles. Keep the return clack inside a beat.
        for(const d of [0,0.218/Math.max(.68,p)]){
          this.tone(116*p,t+d,.105,.086,'triangle',this.effects,61*p);
          this.hiss(t+d,.052,.074,1420*p);
          this.tone(488*p,t+d+.012,.057,.036,'sine',this.effects,315*p);
        }
        break;
      case 'crunch':
        // Wool-lined boots compress the new layer, then grind against grit.
        air(485, .071, .145);
        drop(114, 58, .027, .124);
        air(1800, .022, .059, .018);
        air(1310, .041, .105, .057);
        air(2130, .024, .10, .108);
        break;
      case 'slush':
        air(680, .076, .196);
        air(2330, .034, .139, .033);
        drop(261, 110, .021, .117, .053);
        break;
      case 'step':
        air(635, 0.057, 0.097);
        drop(155, 77, 0.041, 0.092);
        air(1600, 0.026, 0.058, 0.06);
        break;
      case 'jump':
      case 'flap':
        for (let i = 0; i < 3; i++) {
          air(370 + 400 * i, 0.12 - i * 0.02, 0.24, 0.06 * i);
          air(2300, 0.04, 0.12, 0.075 * i);
        }
        if (kind === 'jump') drop(320, 630, 0.046, 0.21);
        break;
      case 'land':
        drop(195, 66, 0.089, 0.16);
        air(510, 0.094, 0.24);
        break;
      case 'fence':
      case 'bump':
        drop(360, 160, 0.092, 0.2);
        air(1270, 0.08, 0.055);
        break;
      case 'splash':
        air(1130, 0.22, 0.6);
        air(3100, 0.14, 0.47, 0.09);
        drop(391, 134, 0.14, 0.36);
        drop(430, 930, 0.08, 0.16, 0.26);
        break;
      case 'pour':
        // The hollow chamber gets smaller as the stream fills the cup.
        air(1820,.054,1.206);
        air(4070,.032,.824,.155);
        for(let i=0;i<14;i++){
          const h=313+191*i/13+65*Math.sin(i*7.23);
          const when=i*.081+.014*Math.cos(i*9)+.014;
          air(h*2.1,.038,.084,when);
          drop(h,h*1.7,.027,.05,when);
        }
        break;
      case 'water':
      case 'soup':
        for (let i = 0; i < 5; i++) drop(298 + 80 * Math.sin(i), 655 + 75 * i, 0.064, 0.09, i * 0.048);
        if (kind === 'soup') air(3500, 0.058, 0.48);
        break;
      case 'duck':
        drop(1103, 1750, 0.055, 0.085);
        drop(1563, 720, 0.05, 0.17, 0.055);
        drop(1380, 1030, 0.04, 0.15, 0.21);
        break;
      case 'press':
        air(890, 0.123, 0.168);
        knock(188, 0.137, 0.169);
        air(2820, 0.123, 0.058, 0.18);
        knock(289, 0.089, 0.274);
        air(1820, 0.088, 0.179, 0.354);
        break;
      case 'held':
        knock(328, 0.196);
        // A padded lever catches, after the wood has resonated.
        drop(328, 305, 0.115, 0.423, 0.017);
        drop(191, 145, 0.069, 0.479, 0.031);
        air(865, 0.047, 0.069, 0.443);
        break;
      case 'wood':
        knock(328, 0.223);
        break;
      case 'purr':
        for (let i = 1; i < 30; i++) {
          const shape = Math.pow(Math.sin((Math.PI * i) / 30), 0.72),
            d = i * 0.043;
          drop(93 + 12 * shape, 79, 0.072 * shape, 0.049, d);
          air(375, 0.038 * shape, 0.044, d);
        }
        air(750, 0.046, 0.61, 1.06);
        break;
      case 'paper':
        air(2060, 0.041, 0.093);
        air(1720, 0.052, 0.203, 0.13);
        air(871, 0.087, 0.224, 0.23);
        air(3160, 0.045, 0.081, 0.351);
        knock(126, 0.055, 0.612);
        break;
      case 'china':
        knock(275, 0.12, 0.35);
        knock(381, 0.051, 0.404);
        air(751, 0.044, 0.196, 0.42);
        break;
      case 'sniff':
        air(1750, 0.076, 0.136);
        air(2020, 0.064, 0.139, 0.138);
        air(1160, 0.192, 0.169, 0.327);
        air(3400, 0.103, 0.255, 0.381);
        drop(511, 165, 0.051, 0.156, 0.328);
        break;
      case 'peep':
      case 'doublet':
      case 'trill':
      case 'sneeze':
        void this.reels?.call(kind,this.effects,p);
        break;
      case 'punchCall': {
        const c = this.ctx;
        const mix = this.effects;
        greeting(c, mix, () => this.ctx === c && !this.muted && !this.paused, p);
        // Leave room for the answer even with a held control or a double-tap.
        this.nextSound.set(kind, t + .82);
        break;
      }
      case 'whale':
        drop(161, 286, 0.041, 2.1);
        drop(161.7, 283, 0.04, 2.1);
        drop(288, 119, 0.052, 2.32, 1.14);
        air(210, 0.085, 2.8);
        break;
      case 'journal':
        air(1720, 0.12, 0.22);
        air(2550, 0.088, 0.17, 0.095);
        drop(181, 116, 0.093, 0.16, 0.169);
        break;
      case 'wind':
        air(380, 0.049 * p, 1.48);
        air(890, 0.014 * p, 1.14, 0.482);
        break;
      case 'roll':
        air(256, 0.09, 0.17);
        drop(132, 90, 0.034, 0.099);
        break;
      case 'gear':
      case 'switch':
        for (let i = 0; i < (kind === 'gear' ? 4 : 2); i++) {
          air(2500, 0.078, 0.045, i * 0.037);
          drop(658 - i * 80, 210, 0.073, 0.072, i * 0.037);
        }
        break;
      case 'steam':
        air(3900, 0.069, 1.17);
        air(630, 0.067, 0.824, 0.23);
        break;
      case 'clock':
        air(1450, 0.066, 0.035);
        drop(802, 620, 0.042, 0.046);
        break;
      case 'button':
        air(1480, 0.058, 0.033);
        drop(274, 154, 0.064, 0.046);
        break;
      case 'stamp':
        air(830, 0.171, 0.105);
        drop(220, 65, 0.16, 0.159);
        knock(228, 0.068, 0.128);
        break;
      case 'lamp':
        air(1287, 0.115, 0.061);
        knock(201, 0.07, 0.056);
        break;
      case 'arch':
      case 'star':
        knock(211, 0.093);
        knock(287, 0.074, 0.091);
        air(1920, 0.078, 0.144, 0.098);
        break;
      case 'crystal':
      case 'glass':
        air(1190, 0.052, 0.057);
        knock(329, 0.067, 0.052);
        break;
      case 'sail':
      case 'gate':
        drop(72, 108, 0.085, 0.89);
        air(528, 0.114, 0.974);
        air(1011, 0.113, 0.642, 0.189);
        break;
    }
  }

  say(leg: number) {
    const key = stopKeys[leg - 1];
    if (key) this.cue('stops', key, 'stop');
    return key;
  }
}
