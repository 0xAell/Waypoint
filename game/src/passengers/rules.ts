import { Tumble } from './tumble';
import { lines } from '../story/lines';
import type { Figure } from './figure';
import * as cast from './cast';
import { clamp, clamp01, damp } from '../core/math';
import type { BusPhysics } from '../bus/physics';
import type { BusModel } from '../bus/model';
import type { Cottage, DrainCovers } from '../world/extras';
import type { Signals } from '../world/props';
import type { Route } from '../world/route';

export type SoundName = 'coin' | 'bang' | 'warp' | 'shutter' | 'tick' | 'drop' | 'magic' | 'good' | 'bad' | 'defuse' | 'splash' | 'flutter';

/** What a rule may read and touch. Implemented by the game. */
export interface RuleApi {
  readonly time: number;
  readonly bus: BusPhysics;
  readonly model: BusModel;
  readonly route: Route;
  readonly cottage: Cottage;
  readonly covers: DrainCovers;
  readonly signals: Signals;
  /** Bus position along the line. */
  readonly s: number;
  readonly nextStopS: number;
  readonly commutersAboard: number;
  bark(who: string, text: string): void;
  sound(name: SoundName): void;
  flash(color: string, k: number): void;
  shake(k: number): void;
  rewind(seconds: number): void;
  comfort(delta: number): void;
  earn(amount: number, label: string): void;
  lockDoors(on: boolean): void;
  nextCamera(): { dist: number; index: number };
}

export type RuleEvent = { kind: 'camera' } | { kind: 'crash'; force: number } | { kind: 'drain'; count: number };

export interface RuleView {
  status: string;
  /** Second gauge under the mood bar. */
  meter?: { label: string; value: number; warn?: boolean };
}

export abstract class Rule {
  mood = 80;
  view: RuleView = { status: '' };
  /** Replaces the usual goodbye when the ending was unusual. */
  parting: string | null = null;
  constructor(protected g: RuleApi, protected fig: Figure, protected name: string) {}
  protected shift(d: number) {
    this.mood = clamp(this.mood + d, 0, 100);
  }
  begin() {}
  abstract update(dt: number): void;
  on(_e: RuleEvent) {}
  end() {}
}

/** The toy on the dashboard tops out at about 45 km/h. */
class CottageRule extends Rule {
  private warned = 0;
  begin() {
    this.g.cottage.start();
  }
  update(dt: number) {
    const gap = this.g.cottage.behind;
    if (gap > 48) this.shift(-(gap - 40) * 0.1 * dt);
    else if (gap < 34) this.shift(1.6 * dt);
    this.warned -= dt;
    if (gap > 62 && this.warned < 0) {
      this.warned = 11;
      this.g.bark(this.name, 'Slower! It has two legs. You have six wheels.');
    }
    this.view = {
      status: gap > 48 ? 'Ease off and let the spring unwind.' : 'The cottage is keeping pace.',
      meter: { label: `Clockwork cottage · ${Math.max(0, Math.round(gap))} m behind`, value: clamp01(1 - (gap - 17) / 80), warn: gap > 48 },
    };
  }
  end() {
    this.g.cottage.pack();
  }
}

/** The Count: cabin lights off. */
class DarkRule extends Rule {
  private nag = 3;
  private said = 0;
  private static readonly LINES = [
    lines.count.warning[0],
    'The lights, driver. They are doing nothing for my complexion.',
    'Five hundred years, and this is how I get a tan.',
    'Is this a bus or a dentist?',
  ];
  update(dt: number) {
    const lit = this.g.model.cabinLight;
    this.shift((lit ? -6 : 2.6) * dt);
    if (!lit && this.g.commutersAboard > 0) this.g.comfort(-0.28 * dt);
    if (lit) {
      this.nag -= dt;
      if (this.nag < 0) {
        this.nag = 13;
        this.g.bark(this.name, DarkRule.LINES[this.said++ % DarkRule.LINES.length]);
      }
    }
    this.view = { status: lit ? 'Lights on. Use the lamp to switch them off.' : 'Pleasantly dark. Commuters are uneasy.' };
  }
}

/** Mothman: cabin lights on. */
class LampRule extends Rule {
  private nag = 2;
  private said = 0;
  private static readonly LINES = [lines.mothman.warning[0], 'I had a lamp. Now I have only prophecy.', 'Something terrible has happened. To the lamp.'];
  update(dt: number) {
    const lit = this.g.model.cabinLight;
    this.shift((lit ? 2.4 : -5) * dt);
    if (!lit) {
      this.nag -= dt;
      if (this.nag < 0) {
        this.nag = 11;
        this.g.bark(this.name, LampRule.LINES[this.said++ % LampRule.LINES.length]);
      }
    }
    const f = lit ? Math.sin(this.g.time * 26) * 0.35 + 0.55 : Math.sin(this.g.time * 3) * 0.08 + 0.1;
    this.fig.extras.wingL.rotation.y = f;
    this.fig.extras.wingR.rotation.y = -f;
    this.view = { status: lit ? 'Staring at the lamp. Bliss.' : 'Lights off. Use the lamp to switch them on.' };
  }
}

/** Bigfoot: do not trip a speed camera. */
class CameraRule extends Rule {
  private warned = false;
  private shots = 0;
  update(dt: number) {
    this.shift(0.5 * dt);
    const c = this.g.nextCamera();
    const near = c.dist < 170;
    const fast = this.g.bus.kmh > 50;
    if (near && fast && !this.warned) {
      this.warned = true;
      this.g.bark(this.name, 'Camera. Yellow box. Be cool.');
    }
    if (!near) this.warned = false;
    this.view = {
      status: near ? (fast ? 'CAMERA AHEAD. Get under 50.' : 'Camera ahead. You are under 50.') : 'No cameras in sight.',
      meter: near ? { label: `Camera in ${Math.round(c.dist)} m`, value: clamp01(1 - c.dist / 170), warn: fast } : undefined,
    };
  }
  on(e: RuleEvent) {
    if (e.kind !== 'camera') return;
    this.shift(-48);
    this.shots++;
    this.parting = this.shots === 1 ? 'One picture. Blurry. The legend continues, I suppose.' : `${this.shots} pictures. That is a calendar, driver. You made a calendar.`;
    this.g.sound('bad');
    this.g.bark(this.name, 'That will be blurry. It is ALWAYS blurry.');
  }
}

/** Kappa: a dish of water on his head, sensitive to braking and throttle. */
class WaterRule extends Rule {
  private water = 1;
  private said = false;
  update(dt: number) {
    const b = this.g.bus;
    const spill = Math.max(0, Math.abs(b.gLong) - 2.7) * 0.085 + Math.max(0, Math.abs(b.gLat) - 2.9) * 0.075;
    this.water = clamp01(this.water - spill * dt + (Math.abs(b.v) < 0.2 ? 0.006 * dt : 0));
    if (spill > 0.12 && Math.random() < dt * 5) this.g.sound('splash');
    this.mood = this.water * 100;
    if (this.water < 0.45 && !this.said) {
      this.said = true;
      this.g.bark(this.name, 'If the dish runs dry, so does my patience.');
    }
    const w = this.fig.extras.water;
    w.scale.set(0.35 + 0.65 * this.water, 1, 0.35 + 0.65 * this.water);
    w.rotation.set(clamp(b.gLong * 0.06, -0.3, 0.3), 0, clamp(b.gLat * 0.06, -0.3, 0.3));
    this.view = {
      status: spill > 0 ? 'It is slopping over! Gently.' : 'Steady as a pond.',
      meter: { label: `Water ${Math.round(this.water * 100)}%`, value: this.water, warn: spill > 0 },
    };
  }
  on(e: RuleEvent) {
    if (e.kind === 'crash') this.water = clamp01(this.water - e.force * 0.05);
  }
}

/** Headless Horseman: hard corners send the pumpkin down the aisle. */
class HeadRule extends Rule {
  private parcel?: Tumble;
  begin() {
    this.mood = 85;
  }
  private drop() {
    if (this.parcel || this.fig.sit < .804 || this.fig.root.parent !== this.g.model.cabin) return;
    this.parcel = new Tumble(this.fig,this.g.model,()=>this.g.sound('drop'));
    this.shift(-17);
    this.g.bark(this.name,'My head! Nobody kick it!');
  }
  update(dt: number) {
    const b = this.g.bus;
    if (!this.parcel) {
      if (Math.abs(b.gLat) > 3.3) this.drop();
      else {
        this.shift(0.8 * dt);
        const p=this.fig.extras.pumpkin;
        p.rotation.z = damp(p.rotation.z, clamp(b.gLat * 0.09, -0.35, 0.35), 5, dt);
        this.view = { status: 'Head on. Keep corners slow.', meter: { label: 'Cornering force', value: clamp01(Math.abs(b.gLat) / 3.3), warn: Math.abs(b.gLat) > 2.6 } };
      }
      return;
    }
    this.shift(-1.4 * dt);
    const secured=this.parcel.step(dt,b.gLat,b.gLong);
    this.view = { status: 'Head loose! Drive smoothly to reel it in.', meter: { label: 'Winding the line', value: this.parcel.progress, warn: Math.abs(b.gLat)>=1.5 || Math.abs(b.gLong)>=1.9 } };
    if(secured){
      this.parcel=undefined;
      this.g.sound('good');
      this.g.bark(this.name, 'Got it. Slightly bruised. Drive on.');
    }
  }
  on(e: RuleEvent) {
    if (e.kind === 'crash' && e.force > 2) this.drop();
  }
  end() {
    this.parcel?.stow();
    this.parcel=undefined;
  }
}

/** The Professor: reach 88 once and the timetable gains a minute. */
class WarpRule extends Rule {
  private best = 0;
  private done = false;
  begin() {
    this.mood = 45;
  }
  update(dt: number) {
    const v = this.g.bus.v * 3.6;
    if(this.best<76 && v>=76)this.g.bark(this.name,lines.professor.warning[0]);
    this.best = Math.max(this.best, v);
    if (this.done) {
      this.view = { status: 'Done! The clock went back 60 seconds.' };
      return;
    }
    this.shift(-0.12 * dt);
    if (v >= 88) {
      this.done = true;
      this.mood = 100;
      this.g.sound('warp');
      // Only the clock gives the extra minute away.
      this.g.rewind(60);
      this.g.bark(this.name, 'EIGHTY-EIGHT! Check your watch, driver. No, the other way!');
      return;
    }
    this.view = { status: 'The bridge is long and straight. Just saying.', meter: { label: `Best ${Math.round(this.best)} of 88 km/h`, value: clamp01(v / 88) } };
  }
  end() {
    if (!this.done) this.mood = Math.min(this.mood, 25);
  }
}

/** The plumber pays for a survey of loose covers. */
class CoinRule extends Rule {
  private got = 0;
  static readonly GOAL = 16;
  begin() {
    this.mood = 40;
    this.g.covers.spawn(this.g.s + 45, this.g.nextStopS - 42, 8);
  }
  private legs = 0;
  private last = -1;
  update() {
    // A second batch after the next stop, while he is still aboard.
    if (this.last < 0) this.last = this.g.nextStopS;
    if (this.g.nextStopS !== this.last && this.legs === 0) {
      this.legs = 1;
      this.g.covers.spawn(this.g.s + 40, this.g.nextStopS - 40, 8);
    }
    this.view = { status: this.got >= 12 ? 'The survey is nearly done.' : 'Roll a tyre over the brass covers.', meter: { label: `${this.got} of ${CoinRule.GOAL} drains`, value: this.got / CoinRule.GOAL } };
  }
  on(e: RuleEvent) {
    if (e.kind !== 'drain') return;
    this.got += e.count;
    this.mood = clamp(40 + this.got * 5, 0, 100);
    this.g.earn(e.count, '');
    this.g.sound('coin');
    if (this.got === 3) this.g.bark(this.name, lines.plumber.warning[0]);
  }
  end() {
    this.g.covers.clear();
  }
}

/** The off-duty officer: keep above 50 for twenty seconds. */
class BombRule extends Rule {
  private phase: 'idle' | 'armed' | 'done' | 'bang' = 'idle';
  private left = 20;
  private grace = 3;
  private tick = 0;
  begin() {
    this.mood = 60;
  }
  update(dt: number) {
    const v = this.g.bus.kmh;
    if (this.phase === 'idle') {
      this.view = { status: 'It arms at 50 km/h. After that, do NOT drop below 50.', meter: { label: 'Speed', value: clamp01(v / 50) } };
      if (v >= 50) {
        this.phase = 'armed';
        this.g.lockDoors(true);
        this.g.bark(this.name, lines.officer.warning[0]);
      }
      return;
    }
    if (this.phase !== 'armed') {
      this.view = { status: this.phase === 'done' ? 'Defused. He is writing you a thank-you note.' : 'It was full of confetti. He is still shaking.' };
      return;
    }
    const ok = v >= 50;
    if (ok) {
      this.left -= dt;
      this.grace = Math.min(3, this.grace + dt * 0.5);
    } else this.grace -= dt;
    this.tick -= dt;
    if (this.tick < 0) {
      this.tick = ok ? 0.5 : 0.16;
      this.g.sound('tick');
    }
    this.view = {
      status: ok ? `Hold above 50 for ${Math.ceil(this.left)} s` : `TOO SLOW! ${this.grace.toFixed(1)} s`,
      meter: { label: ok ? 'Defusing' : 'Fuse', value: ok ? 1 - this.left / 20 : clamp01(this.grace / 3), warn: !ok },
    };
    if (this.left <= 0) {
      this.phase = 'done';
      this.mood = 100;
      this.g.lockDoors(false);
      this.g.sound('defuse');
      this.g.bark(this.name, 'Red wire. It is always the red wire. Nice driving.');
    } else if (this.grace <= 0) {
      this.phase = 'bang';
      this.mood = 5;
      this.g.lockDoors(false);
      this.g.sound('bang');
      this.g.flash('#ffd27a', 1);
      this.g.shake(2.4);
      this.g.comfort(-14);
      this.g.bark(this.name, 'Confetti. It was CONFETTI. I need a different job.');
    }
  }
  end() {
    this.g.lockDoors(false);
    if (this.phase === 'idle' || this.phase === 'armed') {
      this.mood = Math.min(this.mood, 30);
      this.parting = this.phase === 'idle' ? 'It never even armed. I am going to carry this home on foot. Slowly.' : 'I still hear ticking. Do you hear ticking?';
    }
  }
}

/** The Hermit: no demands. Traffic lights change for you. */
class HermitRule extends Rule {
  private waved = -1;
  begin() {
    this.mood = 90;
  }
  update(dt: number) {
    this.shift(0.3 * dt);
    let near = false;
    this.g.route.signals.forEach((s, i) => {
      const d = this.g.route.delta(this.g.s, s);
      if (d > 0 && d < 120) {
        near = true;
        const red = this.g.signals.state(i) !== 'green';
        this.g.signals.force(i, 2);
        if (this.waved !== i && red) {
          this.waved = i;
          this.fig.talk = 2.2;
          this.g.sound('magic');
          this.g.bark(this.name, lines.hermit.warning[0]);
        }
      }
    });
    this.view = { status: near ? 'He waves a hand. The light is green.' : 'Asks for nothing. Red lights turn green.' };
  }
}

export interface SpecialDef {
  id: string;
  name: string;
  origin: string;
  kind: 'Folklore' | 'Alderwick';
  /** Stop on the first night, and the stops used when later nights are shuffled. */
  home: number;
  homes: number[];
  rides: number;
  fare: number;
  tip: number;
  greet: string;
  ruleTitle: string;
  ruleText: string;
  accept: string;
  refuse: string;
  happy: string;
  sad: string;
  color: string;
  figure: () => Figure;
  rule: new (g: RuleApi, f: Figure, name: string) => Rule;
}

export const SPECIALS: SpecialDef[] = [
  {
    id: 'professor', name: 'Professor Tock', origin: 'Clock Market', kind: 'Alderwick',
    home: 1, homes: [1, 2, 3], rides: 4, fare: 3, tip: 24, color: '#8fd8ff',
    greet: lines.professor.greet[0],
    ruleTitle: 'Hit 88 km/h, once', ruleText: 'Do it anywhere before he gets off and your timetable gains a full minute.',
    accept: 'Hold on to your hair', refuse: 'This is a bus, sir',
    happy: lines.professor.happy[0], sad: lines.professor.sad[0],
    figure: cast.professor, rule: WarpRule,
  },
  {
    id: 'plumber', name: 'Gus Reed', origin: 'A pipe behind the market', kind: 'Alderwick',
    home: 2, homes: [2, 5, 6, 9], rides: 2, fare: 3, tip: 10, color: '#ffd04a',
    greet: lines.plumber.greet[0],
    ruleTitle: 'Check the drains', ruleText: 'Run a tyre over each brass drain cover on the next two legs. Gus pays a dollar per loose lid.',
    accept: 'I’ll listen for them', refuse: 'No tools on the bus',
    happy: lines.plumber.happy[0], sad: lines.plumber.sad[0],
    figure: cast.plumber, rule: CoinRule,
  },
  {
    id: 'kappa', name: 'Kappa', origin: 'Japanese rivers', kind: 'Folklore',
    home: 3, homes: [2, 3, 6, 7], rides: 3, fare: 4, tip: 22, color: '#5fd0ff',
    greet: lines.kappa.greet[0],
    ruleTitle: 'Do not spill the dish', ruleText: 'Hard braking, hard throttle and fast corners all slosh water off his head.',
    accept: 'Smooth as a river', refuse: 'No open liquids',
    happy: lines.kappa.happy[0], sad: lines.kappa.sad[0],
    figure: cast.kappa, rule: WaterRule,
  },
  {
    id: 'officer', name: 'Officer Jac', origin: 'Lantern Arcade', kind: 'Alderwick',
    home: 4, homes: [4], rides: 2, fare: 3, tip: 26, color: '#ff6a4a',
    greet: lines.officer.greet[0],
    ruleTitle: 'Stay above 50', ruleText: 'It arms at 50 km/h. Then hold 50 or more for twenty seconds. Doors stay locked until it is done.',
    accept: 'Pop quiz: sit down', refuse: 'Take the next one',
    happy: lines.officer.happy[0], sad: lines.officer.sad[0],
    figure: cast.officer, rule: BombRule,
  },
  {
    id: 'mothman', name: 'Mothman', origin: 'Point Pleasant, West Virginia', kind: 'Folklore',
    home: 5, homes: [3, 5, 6, 7], rides: 4, fare: 2, tip: 20, color: '#ff5a48',
    greet: lines.mothman.greet[0],
    ruleTitle: 'Leave the cabin lights on', ruleText: 'He is happy as long as the lamps are lit. Use the lamp button or L.',
    accept: 'It is a lamp', refuse: 'Moths ride outside',
    happy: lines.mothman.happy[0], sad: lines.mothman.sad[0],
    figure: cast.mothman, rule: LampRule,
  },
  {
    id: 'bigfoot', name: 'Bigfoot', origin: 'Pacific Northwest', kind: 'Folklore',
    home: 6, homes: [2, 5, 6, 8], rides: 2, fare: 4, tip: 22, color: '#d99a62',
    greet: lines.bigfoot.greet[0],
    ruleTitle: 'No photographs', ruleText: 'Speed cameras flash above 50 km/h. Pass every yellow box slowly.',
    accept: 'Welcome aboard, Dave', refuse: 'No pets, Dave',
    happy: lines.bigfoot.happy[0], sad: lines.bigfoot.sad[0],
    figure: cast.bigfoot, rule: CameraRule,
  },
  {
    id: 'yaga', name: 'Baba Yaga', origin: 'Slavic forests', kind: 'Folklore',
    home: 7, homes: [5, 7, 8], rides: 3, fare: 5, tip: 28, color: '#ff8f6a',
    greet: lines.yaga.greet[0],
    ruleTitle: 'Mind the clockwork', ruleText: 'Stay below 45 km/h to let the cottage on your dashboard keep pace. Switch to the cab camera to see it run.',
    accept: 'Pensioners ride half price', refuse: 'Too much luggage',
    happy: lines.yaga.happy[0], sad: lines.yaga.sad[0],
    figure: cast.babaYaga, rule: CottageRule,
  },
  {
    id: 'count', name: 'The Count', origin: 'Transylvania', kind: 'Folklore',
    home: 8, homes: [8, 9], rides: 2, fare: 6, tip: 30, color: '#ff5670',
    greet: lines.count.greet[0],
    ruleTitle: 'Cabin lights off', ruleText: 'He sulks while the lamps are lit. Ordinary passengers dislike the dark. Use the lamp button or L.',
    accept: 'Do come in, Count', refuse: 'I do not invite you',
    happy: lines.count.happy[0], sad: lines.count.sad[0],
    figure: cast.count, rule: DarkRule,
  },
  {
    id: 'horseman', name: 'Headless Horseman', origin: 'Sleepy Hollow, New York', kind: 'Folklore',
    home: 9, homes: [1, 6, 9], rides: 2, fare: 3, tip: 24, color: '#ffa03a',
    greet: lines.horseman.greet[0],
    ruleTitle: 'Slow through corners', ruleText: 'Corner hard and his head rolls down the aisle until you drive smoothly again.',
    accept: 'Mind your head', refuse: 'Full fare per piece',
    happy: lines.horseman.happy[0], sad: lines.horseman.sad[0],
    figure: cast.horseman, rule: HeadRule,
  },
  {
    id: 'hermit', name: 'The Old Hermit', origin: 'The original terminus', kind: 'Alderwick',
    home: 10, homes: [9, 10], rides: 1, fare: 0, tip: 12, color: '#7fe0ff',
    greet: lines.hermit.greet[0],
    ruleTitle: 'Nothing asked, something given', ruleText: 'Red lights ahead turn green while he rides. Do not think about it too hard.',
    accept: 'Welcome back', refuse: 'Next bus, please',
    happy: lines.hermit.happy[0], sad: lines.hermit.sad[0],
    figure: cast.hermit, rule: HermitRule,
  },
];
