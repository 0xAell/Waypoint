import { clamp } from '../core/math';
import type { Sound } from '../core/audio';
import type { Hud } from '../ui/hud';
import type { Game } from '../game';
import type { Controls } from '../bus/physics';
import { steering } from '../bus/steering';
import { Paint, half, sign } from '../inside/art';
import { chapters } from './route';
import { lines } from './lines';
import type { Route } from '../world/route';

// Leave the origin bay at the nose and put the doors level with the
// destination kerb. Both the printed waybill and Transit use these marks.
export function legDistance(route: Route, index: number) {
  const chapter = chapters[index];
  const start = route.wrap(route.stops[chapter.from] + 7);
  const finish = route.wrap(route.stops[chapter.to % route.stops.length] - 2.2);
  return { start, finish, length: route.wrap(finish - start) };
}

// Timing posts sit behind the kerb. They use the same route basis as bus
// stops, so the light faces the oncoming coach even on banked bends.
function timingPost() {
  const p = new Paint();
  const b = p.b;
  b.cyl(0.15, 0.2, 0.19, '#51575a', [0, 0.06, 0], undefined, 10);
  b.cyl(0.057, 0.068, 2.95, '#384446', [0, 1.51, 0], undefined, 8);
  for (const y of [0.55, 0.73, 1.7, 2.52]) b.cyl(0.072, 0.072, 0.065, '#dad2ba', [0, y, 0], undefined, 8);
  b.box(0.61, 0.61, 0.36, '#273638', [0, 2.92, 0]);
  b.box(0.68, 0.04, 0.62, '#526261', [0, 3.24, 0.095]);
  b.cyl(0.257, 0.257, 0.063, '#101c21', [0, 2.92, 0.188], [half, 0, 0], 18);
  b.cyl(0.216, 0.216, 0.03, '#884424', [0, 2.92, 0.222], [half, 0, 0], 20);
  b.box(0.66, 0.56, 0.065, '#cfb891', [0, 2.24, 0.09]);
  sign(p.group, { text: '13', pos: [0, 2.24, 0.126], w: 0.62, h: 0.52, bg: '#1b3437' });
  const signal = new Paint();
  signal.l.cyl(0.202, 0.202, 0.02, '#ff9e23', [0, 2.92, 0.238], [half, 0, 0], 20, 2.3);
  for (const y of [-0.12, -0.06, 0, 0.06, 0.12]) signal.b.box(0.28, 0.008, 0.008, '#603815', [0, 2.92 + y, 0.252]);
  const bulb = signal.finish();
  p.group.add(bulb);
  return { root: p.finish(), bulb, lit: false, metres: 0 };
}

let crossings: ReturnType<typeof timingPost>[] | undefined;

export class Transit {
  readonly chapter;
  private lights = (crossings ??= Array.from({ length: 3 }, timingPost));
  private start: number;
  private finish: number;
  private manual = 0;
  private stationary = 0;
  private dwell = 0;
  private parkCue = false;
  private stalled = 0;
  private travelled = 0;
  private announced = 0;
  private lastLine = 0;
  patrol = false;
  packed = false;
  private reversing = false;
  private returning = false;
  private arrival = 0;
  readonly length: number;
  get remaining() {
    return this.length - this.travelled;
  }
  get hits() {
    return this.lights.filter((l) => l.lit).length;
  }
  get progress() {
    return clamp(this.travelled / this.length, 0, 1);
  }
  get ready() {
    return (
      this.g.bus.kmh < 1.5 && Math.abs(this.remaining) < 6.3 && this.g.lat > this.g.route.at(this.finish).hw - 0.36
    );
  }
  get opening() {
    return this.returning;
  }
  constructor(
    private g: Game,
    private hud: Hud,
    private audio: Sound,
    readonly stage: number,
    public ride: boolean,
    readonly complete: (hits: number) => void,
    readonly heard?: (key: string) => void,
  ) {
    const c = (this.chapter = chapters[stage]),
      r = g.route;
    const leg = legDistance(r, stage);
    this.start = leg.start;
    this.finish = leg.finish;
    this.length = leg.length;
    this.place(this.start);
    this.announced = c.from;
    this.lights.forEach((l, i) => {
      l.lit = false;
      l.bulb.visible = true;
      l.root.visible = true;
      l.root.scale.setScalar(1);
      const s = this.start + (l.metres = [0.165, 0.491, 0.788][i] * this.length);
      const a = r.offset(s, r.at(s).hw + 0.52);
      l.root.position.set(a.x, a.y, a.z);
      l.root.rotation.y = a.yaw;
      g.scene.add(l.root);
    });
    hud.setTrip(stage, ride);
    if (this.audio.announce) this.audio.reels?.prime('stops');
    this.line('start' + (stage + 1));
  }
  private line(key: string) {
    this.heard?.(key);
    this.audio.cue('dawn', key);
    this.hud.say('Nell', lines.dawn[key][0], '#ffcc71', lines.dawn[key][2]);
  }
  private place(s: number) {
    const g = this.g;
    g.s = g.route.wrap(s);
    g.lat = 2.2;
    g.bus.place(g.s, g.lat);
    g.traffic.clear(g.s, 63);
    g.traffic.update(0, g.bus, g.s, g.lat);
    this.stalled = this.stationary = this.dwell = this.manual = 0;
  }
  recover() {
    if (this.returning) return;
    this.travelled = clamp(this.travelled, 0, this.length - 50);
    this.place(this.start + this.travelled);
    this.parkCue = false;
  }
  remove() {
    for (const l of this.lights) l.root.removeFromParent();
    this.hud.setPrompt('');
    this.hud.advice('', '');
  }
  takeWheel(ride = !this.ride) {
    if (this.returning || this.ride === ride) return;
    this.ride = ride;
    this.manual = 0;
    this.stationary = 0;
    this.hud.setTrip(this.stage, this.ride);
    this.audio.play('click');
    this.hud.toast(ride ? 'Nell has the wheel' : 'Your turn to drive', 'info');
    if (ride && (this.needsRecovery || (Math.abs(this.g.lat) > 5 && !this.ready))) this.g.resetBus();
  }
  doors() {
    if (this.returning) return;
    if (this.ready) {
      this.returning = true;
      this.g.model.doorTarget = 1;
      this.g.bus.locked = true;
      this.hud.leaveTrip();
      this.audio.play('door');
      this.hud.setPrompt(this.chapter.destination);
    } else if (this.needsRecovery) this.g.resetBus();
    else this.hud.toast('Stop in the bay at ' + this.chapter.destination);
  }
  private get needsRecovery() {
    return this.remaining < -5 || this.travelled < -12 || (this.remaining < 2 && this.stationary > 1.3 && !this.ready);
  }
  controls(dt: number, c: Controls): Controls {
    const g = this.g,
      r = g.route,
      bus = g.bus;
    if (this.returning) return { brake: 1, throttle: 0, steer: 0 };
    // Nell's dispatch clears the signal blocks. Traffic, wheel grip, mass,
    // vehicle contacts and breakable scenery all stay in the simulation.
    r.signals.forEach((_, i) => g.signals.force(i, 3));
    if (this.ride && (c.throttle || c.brake || c.steer)) this.takeWheel(false);
    this.reversing = Boolean(c.reverse);
    this.manual = c.steer || c.reverse ? 0.44 : Math.max(0, this.manual - dt);
    if (this.manual || bus.v < -0.1) return c;
    const steer = steering(r, bus, g.s, this.finish);
    if (!this.ride && (!c.throttle || c.brake)) return { ...c, steer };
    const v = bus.v;
    let bend = 0.002;
    for (let d = 0; d < 8 + Math.max(0, v) * 2.2; d += 4) bend = Math.max(bend, Math.abs(r.at(g.s + d).curve));
    let top = Math.min(19, Math.sqrt(3.12 / bend));
    for (const car of g.traffic.cars) {
      if (car.cross || car.dir < 0) continue;
      const d = r.delta(g.s, car.s) - 11;
      if (d > -5 && d < 62 && Math.abs(car.lat - g.lat) < 2.65)
        top = Math.min(top, Math.sqrt(Math.max(0, car.v * car.v + 3.8 * (d - 2.5))));
    }
    top = Math.min(top, Math.sqrt(Math.max(0, 3.4 * (this.remaining - 0.45))));
    const e = top - v;
    return {
      steer,
      throttle: clamp(e * 0.8, 0, 1),
      brake: e < -0.25 ? clamp(-e * 0.32, 0, 1) : top < 0.4 ? 0.6 : 0,
    };
  }
  step(dt: number, moved: number) {
    const g = this.g;
    if (this.returning) {
      this.arrival += dt;
      if (this.arrival > 1.39) {
        const hits = this.hits;
        this.remove();
        g.tour = undefined;
        this.complete(hits);
      }
      return;
    }
    const previous = this.travelled;
    this.travelled += moved;
    this.stationary = g.bus.kmh < 1.5 ? this.stationary + dt : 0;
    // A pass-through announcement is keyed to the real stop on the
    // street. Never interrupt a passenger or the instruction to park.
    const leg = this.announced + 1;
    if (!this.patrol && leg < this.chapter.to && g.shift - this.lastLine > 7.6 && this.remaining > 145) {
      const ahead = g.route.delta(g.s, g.route.stops[leg]);
      if (ahead < 99 && ahead > -45 && !this.audio.speaking) {
        this.announced = leg;
        this.lastLine = g.shift;
        const key = this.audio.say(leg);
        if (key) this.hud.say('Nell', lines.stops[key][0], '#ffcc71', lines.stops[key][2]);
      } else if (ahead <= -45 && ahead > -500) this.announced = leg;
    }
    if (this.remaining < 68 && !this.parkCue) {
      this.parkCue = true;
      if (!this.patrol) this.line('park');
    }
    for (const l of this.lights) {
      if (!l.lit && previous < l.metres && this.travelled >= l.metres && Math.abs(g.lat - 2.15) < 2.51) {
        l.lit = true;
        l.bulb.visible = false;
        this.audio.fx('arch', [1, 1.26, 1.5][this.hits - 1]);
        this.hud.toast('Amber lights  ·  ' + this.hits + ' / 3', 'good');
      }
      l.root.visible = l.metres >= this.travelled - 45 && l.metres < this.travelled + 208;
    }
    if (this.ready) {
      this.dwell += dt;
      if (this.ride && this.dwell > 1.06) this.doors();
    } else this.dwell = 0;
    this.stalled = this.ride && !this.ready && g.bus.kmh < 2 ? this.stalled + dt : 0;
    if (this.ride && (this.needsRecovery || this.stalled > 4.6)) g.resetBus();
  }
  hint() {
    this.hud.showBags(this.ride && !this.packed && this.remaining > 65 && !this.returning);
    const touch = this.g.profile.settings.touch;
    const hold = touch ? 'Hold Drive' : 'Hold <kbd>W</kbd>';
    const doors = touch ? 'Tap Doors' : '<kbd>E</kbd> Open doors';
    this.hud.setPrompt(
      this.returning
        ? this.chapter.destination
        : this.ready
          ? this.ride
            ? 'Doors opening…'
            : doors + ' · Return to town'
          : this.needsRecovery
            ? touch
              ? 'Tap Doors to reposition'
              : '<kbd>R</kbd> Reposition at the bay'
            : this.ride
              ? this.g.shift < 5
                ? 'Nell is driving'
                : ''
              : !this.reversing && (this.g.shift < 5 || this.stationary > 1.5)
                ? hold + ' for guided driving'
                : '',
    );
    const next = this.lights.find((l) => l.metres >= this.travelled);
    if (this.ready || this.returning) this.hud.advice('At the bay', 'green');
    else if (this.remaining < 80)
      this.hud.advice(
        this.needsRecovery ? 'Bay missed' : 'Pull in · ' + Math.max(0, Math.round(this.remaining)) + ' m',
        'bay',
      );
    else if (next) this.hud.advice('Light · ' + Math.ceil(next.metres - this.travelled) + ' m', 'bay');
    else this.hud.advice('', '');
  }
}
