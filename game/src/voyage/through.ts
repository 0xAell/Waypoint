import type * as T from 'three';
import { Passage, type Choice, tickets } from './events';
import { smooth } from '../core/math';
import { LooseWork } from './loose';
import { Nursery } from './nursery';
import { Visitors } from './visitors';
import { Backwash } from './backwash';
import { Keel } from './keel';
import { Landscape } from '../elsewhere/landscape';
import type { AlbumFrame } from '../album/types';
import type { AlbumWorlds } from '../album/worlds';
import { StopView } from '../album/worlds/platform';
import type { Duty } from '../manhattan/duty';
import { skies } from '../manhattan/district';
import type { Box } from '../world/colliders';
import { FIFTH, MADISON, half } from '../manhattan/line';

/** Share one vehicle, one set of fares and one timetable even when the
 * streets change out from under them. Built once per active duty. */
export class Voyage extends Passage {
  private readonly scenery: Landscape;
  performance?:{worlds:AlbumWorlds;frame:AlbumFrame|null};
  get landscape() { return this.active ? this.scenery : this.performance?.worlds ?? this.scenery; }
  readonly sceneryChoice = new StopView();
  override get canLeave() { return super.canLeave; }
  get away() { return this.performance?.frame?.blend ?? (this.place?this.blend:0); }
  visitors?: Visitors;
  private waterline?: Backwash;
  private pod?: Nursery;
  private repair?: LooseWork;
  private dormant?: Box[];
  private readonly surface: number;
  constructor(
    private readonly d: Duty,
    choice: Choice,
  ) {
    super(choice, d.seed, d.stages);
    this.scenery = new Landscape(d.district);
    this.surface = d.bus.wetness;
    if (choice==='tour'||this.plan.kind === 'tide') d.bus.keel = new Keel();
  }
  get rain() {
    return skies[this.d.sky].rain && (!this.landscape.substituted || this.place === 'past' || this.place === 'future');
  }
  get snow() {
    return this.landscape.substituted ? (this.place === 'alpine' ||
      (this.d.district.winter && (this.place === 'past'||this.place==='future'))) : this.d.district.winter;
  }
  // Weather seen through the glass is local. A record change never changes
  // tyre grip, the road schedule or the brake calculation under a moving bus.
  get falling() {
    const air=this.performance?.worlds.weather?.air;
    return air ?? (this.snow ? 'snow' : this.rain ? 'rain' : undefined);
  }
  get precip() {
    const weather=this.performance?.worlds.weather;
    if (weather) {
      const wet=weather.wet??.65;
      if(weather.air==='snow')return .17+.40*wet;
      return weather.air === 'rain' ? .51 + .48*wet : 0;
    }
    if (this.landscape.substituted && this.place==='alpine')return .38
    return this.d.district.forecast.precip * (this.snow?.46:1);
  }
  get label() {
    const kind = this.kind;
    if (kind === 'break' && this.age > 2.5) {
      if (this.age >= 29) return 'Full power';
      if (this.assisted) return 'March · steady hands';
      if (this.age < 20 && !this.d.relief.operating) return 'Under 15 mph · ' + Math.ceil(4 - this.steady) + 's';
      return 'Repair in progress';
    }
    return kind && this.blend > 0.48 ? tickets[kind][0] : '';
  }
  before(dt: number, reduced: boolean) {
    const d = this.d;
    // Keep a chance encounter for a city interval. A record and an
    // unscheduled trip must never paint the same stretch of road together.
    if (!this.plan.kind || this.spent || this.performance?.frame) return;
    const { index, time, stages, route, relief, bus: b } = d;
    const approach = d.status === 'approach';
    const progress = index ? route.delta(d.timetable[index - 1].s, d.s) : 0;
    const was = this.kind,
      prev = this.cue,
      returning = this.returning;
    const secured = this.assisted;
    // Hold a settled wheel with the driver's hands. March can also finish
    // the job on his own, but it takes a little longer.
    if (was === 'break' && this.age > 2.5 && this.age < 20 && !secured) {
      const gentle = !relief.operating && Math.abs(b.v) < 6.7 && Math.abs(b.gLat) < 1.53 && Math.abs(b.gLong) < 1.57;
      this.steady = Math.min(4, Math.max(0, this.steady + (gentle ? dt : -2 * dt)));
    }
    this.tick(was === 'break' && secured && this.age > 14 ? dt * 1.36 : dt, {
      index,
      time,
      stages,
      approach,
      progress,
      remaining: route.delta(d.s, d.stop.s),
      aboard: relief.position !== 'street',
      exit: relief.exitRequested,
    });
    const kind = this.kind;
    if (this.plan.kind === 'break') {
      d.gear.loss = kind ? 0.335 * smooth(1.11, 5.95, this.age) * (1 - smooth(22, 29, this.age)) : 0;
      if (!kind && was)
        d.notice(this.assisted ? 'Full power · March tips his cap' : 'Full power · all parts secure', 2.87);
      else if (this.assisted && !secured) d.notice('Steady hands · March has a good grip', 2.43);
    }
    if (kind && kind !== was) {
      d.notice(
        kind === 'break'
          ? 'A rattle above the doors'
          : kind === 'whales'
            ? 'A low call from the aisle'
            : kind === 'tide'
              ? 'Water under the back seats'
              : 'The air changes beyond the next light',
        3.15,
      );
    } else if (!returning && this.returning) d.notice(this.choice==='tour' && !relief.exitRequested && index<stages?'Next stretch · watch the skyline':'Returning to Manhattan',2.27);
    else if (this.cue !== prev && kind && this.cue !== 'ordinary') {
      const line =
        this.cue === 'break'
          ? 'Ease below 15 mph · steady for 4 seconds'
          : this.cue === 'boat'
            ? 'Afloat · ease into turns'
            : this.cue === 'land'
              ? 'Let the stepwell drain'
              : this.cue === 'repair'
                ? 'March is gathering the pieces'
                : tickets[kind][0];
      d.notice(line, 3.34);
    }
    const traction = kind === 'alpine' ? 0.98 : kind === 'tide' ? 0.76 : kind === 'ember' ? 0.29 : this.surface;
    b.keel?.flood(b, this.lift, d.roadTime, reduced);
    b.wetness = this.surface + (traction - this.surface) * this.blend;
    const ice=d.district.winter?.53:0;
    const there=kind==='alpine'?.78:kind==='tide'||kind==='ember'?0:ice;
    b.ice = ice+(there-ice)*this.blend;
  }
  private backdrop(away: boolean) {
    const d = this.d;
    if (away === !!this.dormant) return;
    d.foot.walk.suspend(away);
    if (away) {
      const p = this.place;
      if (p && p !== 'alpine') this.visitors = new Visitors(d, p);
      d.district.wet.forget();
      // The alternate towns share every real curb post. Hide contacts
      // belonging to facades and objects that have no alternate twin.
      this.dormant = [];
      for (const b of d.district.col.all) {
        if (b.disabled) continue;
        const center = b.x < 70 ? FIFTH : MADISON;
        const offset = Math.abs(b.x - center) - half(center);
        if (
          b.hx <= 0.56 &&
          b.hz <= 0.56 &&
          b.surface !== 'glass' &&
          b.surface !== 'masonry' &&
          offset >= 0.18 &&
          offset <= 4.04
        )
          continue;
        this.dormant.push(b);
        b.disabled = true;
      }
    } else {
      this.visitors?.dispose();
      this.visitors = undefined;
      for (const b of this.dormant!) b.disabled = false;
      this.dormant = undefined;
    }
  }
  view(dt: number, small: boolean, reduced: boolean) {
    const d = this.d;
    if (this.performance) {
      const { worlds, frame } = this.performance;
      const walk = d.foot.walk;
      const view = this.sceneryChoice.update(frame, walk.active, worlds.substituted, dt);
      worlds.update(view, d.bus, d.roadTime, small, reduced, walk.active ? walk : d.bus);
    }
    // A site turns invisible several ticks before it is disposed. Give it
    // the final null update so its sky, meshes and saved lights can retire.
    if (!this.performance || this.active || this.scenery.place)
      this.scenery.update(this.place, this.blend, d.bus, d.roadTime, small, reduced);
    this.backdrop(this.landscape.substituted);
    if (this.kind === 'tide') {
      this.waterline ??= new Backwash(d);
      this.waterline.update(dt, reduced);
    } else if (this.waterline) {
      this.waterline.dispose();
      this.waterline = undefined;
    }
    const ctx = d.coach.company.context;
    if (this.kind === 'whales') {
      this.pod ??= new Nursery(d);
      this.pod.update(this.age, reduced);
    } else if (this.pod) {
      this.pod.dispose();
      this.pod = undefined;
    }
    if (this.kind === 'break') {
      this.repair ??= new LooseWork(d);
      this.repair.update(this.age, reduced);
    } else if (this.repair) {
      this.repair.dispose();
      this.repair = undefined;
    }
    ctx.focus = this.pod?.focus ?? this.repair?.focus;
    ctx.event = this.cue;
    ctx.water = this.water;
    ctx.rain = this.rain;
  }
  render(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, eco: boolean) {
    this.landscape.render(renderer, camera, eco);
    this.waterline?.render(renderer, camera, eco);
  }
  dispose() {
    this.backdrop(false);
    this.repair?.dispose();
    this.repair = undefined;
    this.d.gear.loss = 0;
    this.pod?.dispose();
    this.pod = undefined;
    this.waterline?.dispose();
    this.waterline = undefined;
    this.performance?.worlds.dispose();
    this.performance=undefined;
    this.scenery.dispose();
  }
}
