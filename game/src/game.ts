import * as THREE from 'three';
import type { Sound } from './core/audio';
import { clamp, damp, lerp, Rng, smooth, wrapAngle } from './core/math';
import { Profile } from './core/profile';
import { cash, inspect, type Call } from './core/service';
import { roofEye } from './bus/cockpit';
import { berth, steering } from './bus/steering';
import { bookings, type Booking } from './passengers/roster';
import { BusModel, FRONT_DOOR } from './bus/model';
import { BusPhysics, type Controls } from './bus/physics';
import { Rider } from './passengers/rider';
import { departures, usesFront } from './passengers/boarding';
import type { RuleApi, SoundName, SpecialDef } from './passengers/rules';
import type { Hud, Report } from './ui/hud';
import { Weather } from './world/weather';
import { WetRoad } from './world/wetRoad';
import { Roadside } from './world/roadside';
import type { Impact } from './world/impact';
import { Colliders } from './world/colliders';
import { Cottage, DrainCovers } from './world/extras';
import { landmarkPlots, Landmarks } from './world/landmarks';
import { buildNature, type Nature } from './world/nature';
import { Lamps, Signals, SpeedCameras, StopProps } from './world/props';
import { buildRoad } from './world/road';
import { BAY, Route, STOPS } from './world/route';
import { Sky } from './world/sky';
import { Terrain } from './world/terrain';
import { buildTown, type TownResult } from './world/town';
import { Traffic } from './world/traffic';
import { Platform } from './inside/platform';
import { NightShift } from './world/nightShift';

const LEGS = STOPS.length; // The last leg returns to Central Station.
const COMFORT_START = 88;

import { lines as script } from './story/lines';
import { Transit } from './story/transit';

/** What ordinary passengers mutter when somebody unusual sits down. */
const REACTIONS: Record<string, string[]> = {
  professor: ['He asked me what year it is. Then he wrote it down.'],
  plumber: ['Is he... jumping between the seats?'],
  kappa: ['Don’t bow back. He’ll spill the water.'],
  officer: ['Why is that box ticking?'],
  mothman: ['He’s counted every streetlight since the bridge.', 'I think he is in love with the lamp.'],
  bigfoot: ['His boots take up an entire seat.'],
  yaga: ['Is that house following us?', 'My gran has the same broom.'],
  count: ['He counted my change without looking at it.'],
  horseman: ['Somebody should tell him. Somebody braver.'],
  hermit: ['I had a question for him, but I no longer remember it.'],
};

type Phase = 'approach' | 'open' | 'done';
export type Mode = 'title' | 'drive' | 'dialog' | 'paused' | 'report' | 'inside';
export type View = 'chase' | 'cab' | 'cabin' | 'wheel';

interface LogEntry {
  def: SpecialDef;
  mood: number;
  tip: number;
  line: string;
}

export class Game implements RuleApi {
  readonly scene = new THREE.Scene();
  readonly platform = new Platform(this.scene);
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.12, 2200);
  readonly mirrorCam = new THREE.PerspectiveCamera(40, 3.3, 0.1, 40);
  readonly route = new Route();
  readonly terrain = new Terrain(this.route);
  readonly col = new Colliders();
  readonly sky = new Sky();
  readonly bus: BusPhysics;
  readonly model = new BusModel();
  readonly cottage: Cottage;
  readonly covers: DrainCovers;
  signals!: Signals;
  traffic!: Traffic;
  private street!: NightShift;
  roadside!: Roadside;
  readonly pavement = new WetRoad();
  readonly weather = new Weather(this.terrain);
  tour?: Transit;
  freeDrive = false;
  freeLight = .16;
  course: 'city' | 'bridge' = 'city';
  private strikeSpeed = 0;
  private strikeImpulse = 0;
  private get testStart() { return this.route.bridge[0] + 32; }
  private get testTarget() { return this.testStart + 116; }
  slowMotion = false;
  peakSpeed = 0;
  private impactUntil = 0;
  private soundUntil = 0;
  private lamps!: Lamps;
  private stopsProps!: StopProps;
  private speedCams!: SpeedCameras;
  private landmarks!: Landmarks;
  private town!: TownResult;
  private nature!: Nature;

  private readonly streetParts = this.buildStreet();
  private prepared = false;
  get streetReady() {
    return this.prepared;
  }
  /** Advance one landmark, block or company. Nothing is attached to
   * the scene until the last part is ready. The first drive can also
   * finish these same steps immediately, without a second copy. */
  prepareStreet() {
    return this.prepared ||= !!this.streetParts.next().done;
  }
  private openRoad() {
    while (!this.prepareStreet()) { /* ready before the first physics step */ }
  }

  mode: Mode = 'title';
  view: View = 'chase';
  time = 0;
  s = 0;
  lat = 0;
  night = 1;
  leg = 0;
  phase: Phase = 'approach';
  shift = 0;
  money = 0;
  comfortValue = COMFORT_START;
  private fares = 0;
  private tips = 0;
  private bonus = 0;
  private fines = 0;
  private coinsGot = 0;
  private onTime = 0;
  private served = 0;
  private streak = 0;
  private bestStreak = 0;
  private berths = 0;
  private precision = 0;
  private queued = false;
  private override = 0;
  private adviceTimer = 0;
  private comfortSum = 0;
  private comfortN = 0;
  private log: LogEntry[] = [];
  private calls: Call[] = [];
  private sched: number[] = [];
  private riders: Rider[] = [];
  private queue: Rider[] = [];
  private queueWait = 0;
  private boarding: Rider | null = null;
  private pending: Booking[] = [];
  private doorsLocked = false;
  private lockHint = 0;
  private rng = new Rng(1);
  private flashEl = document.getElementById('flash')!;
  private flashK = 0;
  private shakeK = 0;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private camYaw = 0;
  private camSnap = true;
  snapCamera() { this.camSnap = true; }
  private reactTimer = 0;
  private reactTo: Rider | null = null;
  private comfortCause = 0;
  private approached = false;
  private talkingTo: Rider | null = null;
  private hintedLights = false;
  readonly profile = new Profile();
  selected = this.profile.unlocked;
  private get options() { return this.profile.settings; }
  get aboard() {
    return this.riders.flatMap((r) => r.def && r.rule ? [{
      id: r.def.id, mood: Math.round(r.rule.mood), stop: STOPS[r.to % LEGS].name, status: r.rule.view.status,
    }] : []);
  }
  /** Overrides the keyboard, for the test driver. */
  autopilot: ((g: Game) => Controls) | null = null;
  /** Overrides the camera, for inspection. */
  freeCam: ((cam: THREE.PerspectiveCamera, g: Game) => void) | null = null;

  constructor(private hud: Hud, private audio: Sound) {
    this.bus = new BusPhysics(this.route, this.terrain, this.col);
    this.cottage = new Cottage(this.model.body);
    this.covers = new DrainCovers(this.route);
    this.model.body.add(this.mirrorCam);
    this.aimMirror();
  }

  private *buildStreet(): Generator<string, void> {
    const plots = landmarkPlots(this.route);
    this.town = yield* buildTown(this.route, this.terrain, this.col, Object.values(plots));
    this.landmarks = new Landmarks(this.terrain);
    yield* this.landmarks.place(this.route, this.col);
    this.lamps = new Lamps(this.route, this.terrain, this.col);
    this.signals = new Signals(this.route, this.col);
    this.stopsProps = new StopProps(this.route, this.col);
    this.speedCams = new SpeedCameras(this.route, this.terrain, this.col);
    yield 'signals';
    this.traffic = new Traffic(this.route, this.signals, this.col);
    yield 'traffic';
    this.nature = yield* buildNature(this.route, this.terrain, this.col);
    this.roadside = new Roadside(this.route, this.terrain, this.col);
    this.street = yield* NightShift.arrive(this.route, this.lamps.group);
    const road = yield* buildRoad(this.route, this.pavement);
    this.scene.fog = this.sky.fog;
    this.scene.add(
      this.sky.group,
      this.terrain.mesh,
      road,
      this.town.group,
      this.nature.group,
      this.landmarks.group,
      this.lamps.group,
      this.signals.group,
      this.stopsProps.group,
      this.speedCams.group,
      this.covers.group,
      this.traffic.group,
      this.roadside.group,
      this.street.group,
      this.weather.group,
      this.model.root,
    );
    this.sky.group.traverse((o) => {
      if (o instanceof THREE.Light) o.layers.enableAll();
    });
    this.lamps.group.traverse((o) => {
      if (o instanceof THREE.Light) o.layers.enableAll();
    });
    this.speedCams.group.traverse((o) => {
      if (o instanceof THREE.Light) o.layers.enableAll();
    });
  }

  // ---------------------------------------------------------------- shift

  private setup(night: number, freeDrive = false, course: 'city' | 'bridge' = 'city') {
    this.tour?.remove();
    this.tour=undefined;
    if (!freeDrive) this.freeLight = .16;
    this.freeDrive = freeDrive;
    this.course = freeDrive ? course : 'city';
    const bridge = this.course === 'bridge';
    this.strikeSpeed = this.strikeImpulse = 0;
    this.slowMotion = false;
    this.peakSpeed = this.impactUntil = this.soundUntil = 0;
    this.roadside.reset(freeDrive && !bridge);
    this.weather.reset();
    this.lamps.reset();
    this.stopsProps.reset();
    this.model.damage.reset();
    this.bus.passengers = 0;
    this.hud.setPractice(freeDrive, bridge);
    for (const r of this.riders) {
      r.rule?.end();
      r.dispose();
    }
    this.time = this.flashK = this.shakeK = 0;
    this.lockHint = this.comfortCause = this.reactTimer = this.queueWait = 0;
    this.streak = this.bestStreak = this.berths = this.precision = 0;
    this.adviceTimer = this.override = 0;
    this.queued = this.hintedLights = false;
    this.night = night;
    this.rng = new Rng(1000 + night * 77);
    this.riders = [];
    this.queue = [];
    this.timers = [];
    this.reactTo = null;
    this.boarding = null;
    this.talkingTo = null;
    this.pending = bookings(night);
    this.calls = [];
    this.log = [];
    this.leg = 0;
    this.phase = 'approach';
    this.shift = this.money = this.fares = this.tips = this.bonus = this.fines = this.coinsGot = 0;
    this.onTime = this.served = this.comfortSum = this.comfortN = 0;
    this.comfortValue = COMFORT_START;
    this.doorsLocked = false;
    this.approached = true;
    this.covers.clear();
    this.hud.clearTickets();
    this.hud.closeDialog();
    this.hud.setPrompt('');
    this.cottage.pack();
    this.signals.reset();
    this.traffic.reset(bridge ? this.testTarget : undefined);
    this.model.cabinLight = true;
    this.model.doorTarget = 0;

    this.sched = [22];
    for (let i = 1; i <= LEGS; i++) {
      const d = (this.stopS(i) - this.stopS(i - 1) + this.route.length) % this.route.length;
      this.sched.push(this.sched[i - 1] + d / 10.5 + 17);
    }
    this.lat = bridge ? 2.1 : freeDrive ? 2.2 : berth(this.route, this.stopS(0));
    this.s = bridge ? this.testStart : freeDrive ? this.stopS(0) + 9 : this.bayCentre(0);
    this.bus.place(this.s, this.lat);
    this.bus.locked = false;
    this.traffic.clear(this.s, freeDrive ? 138 : 40);
    this.traffic.update(0, this.bus, this.s, this.lat);
    if (!freeDrive) this.spawnWaiting(0);
    else this.leg = bridge ? 5 : 1;
    this.model.finish.harbourCoat(freeDrive && this.profile.harbour);
    this.model.setBlind(freeDrive ? this.excursionBlind() : STOPS[1].name);
    this.camSnap = true;
    this.refreshLine();
  }

  start(night = this.night, freeDrive = false, course: 'city' | 'bridge' = 'city') {
    this.openRoad();
    this.selected = night;
    this.audio.enter(false);
    this.audio.pause(false);
    this.audio.hush();
    this.traffic.group.visible = true;
    this.stopsProps.showDepotSign(true);
    this.setup(night, freeDrive, course);
    this.mode = 'drive';
    this.view = this.course === 'bridge' ? 'wheel' : 'chase';
    this.hud.hideScreen();
    this.hud.showDrive(true);
    if (freeDrive) {this.updateLineText();this.hud.showBags(this.canWalk);}
    else this.openDoors();
  }
  dispatch(stage:number,ride:boolean,arrive:(hits:number)=>void, heard?:(key:string)=>void){
    this.start(this.selected,true);
    this.roadside.reset(false);
    this.tour=new Transit(this,this.hud,this.audio,stage,ride,arrive,heard);
    this.leg=this.tour.chapter.to;
    this.model.setBlind(this.tour.chapter.destination);
    this.updateLineText();
    this.tour.hint();
  }
  showTitle() {
    this.openRoad();
    if (this.mode !== 'title' || !this.sched.length) this.setup(1);
    this.mode = 'title';
    this.view = 'chase';
    this.traffic.group.visible = false;
    this.stopsProps.showDepotSign(false);
    this.audio.pause(true);
    this.hud.showDrive(false);
    this.hud.title(this.profile, this.selected, (n) => {
      this.selected = n;
      this.showTitle();
    }, (fromBook) => {
      this.audio.start();
      this.start(fromBook ?? this.selected);
    }, () => {
      this.audio.start();
      this.start(this.selected, true);
    });
  }

  private stopS(leg: number) {
    return this.route.stops[leg % LEGS];
  }
  private bayCentre(leg: number) {
    return this.stopS(leg) - 2.2;
  }

  private spawnWaiting(leg: number) {
    const w = this.stopsProps.wait[leg % LEGS];
    const list: Rider[] = [];
    if (leg < LEGS) {
      const n = leg === 0 ? 3 : this.rng.int(1, 3);
      for (let i = 0; i < n; i++) list.push(new Rider(null, Math.min(LEGS, leg + this.rng.int(2, 6)), this.rng));
      for (const p of this.pending) if (p.leg === leg) list.splice(this.rng.int(0, 1), 0, new Rider(p.def, p.to, this.rng));
    }
    const s = this.stopS(leg);
    list.forEach((r, i) => {
      const q = this.route.offset(s + 0.9 - i * 1.15, this.route.at(s).hw + BAY + 1.05 + (i % 2) * 0.35);
      r.standAt(this.scene, q.x, w.y, q.z, w.yaw + Math.PI / 2 + this.rng.range(-0.3, 0.3), this.route);
      this.riders.push(r);
      this.queue.push(r);
    });
  }

  // ---------------------------------------------------------------- input

  private excursionBlind() {
    return this.course === 'bridge' ? 'Test run' : this.profile.harbour ? 'Picture run' : 'Out of service';
  }

  changeCoat() {
    if (!this.freeDrive || this.tour || !this.profile.city.every(Boolean)) return;
    this.profile.harbour = !this.profile.harbour;
    this.model.finish.harbourCoat(this.profile.harbour);
    this.model.setBlind(this.excursionBlind());
    this.pavement.forget();
    this.profile.save();
  }

  get roadMinutes() {
    return this.freeLight===.16 ? 13 + this.shift / 60 % 60 : 13 + 332 * this.freeLight;
  }

  // Relight the current position without advancing physics or the clock.
  // The driver keeps this light until they return to the main timetable.
  lightForPrint(light:number) {
    this.freeLight=light;
    const {x,y,z,fx,fz}=this.bus;
    this.landmarks.setClock(this.roadMinutes);
    this.sky.update(0,light,this.tmp.set(x,y,z));
    const night=this.sky.night, sight=2.35/this.sky.fog.density;
    this.lamps.update(0,this.tmp.set(x+fx*7,y,z+fz*7),night);
    this.terrain.cull(x,z,sight);
    this.nature.update(x,z,sight);
    this.town.update(night,x,z);
    this.model.sync(this.bus,0,night);
    this.pavement.forget();
    this.model.finish.forget();
    this.camSnap=true;
  }

  get mirrorOn() {
    return !this.tour?.opening && (this.mode === 'drive' || this.mode === 'paused') && this.view !== 'cabin' && this.view !== 'wheel';
  }

  /** Reverse and practice use the rear camera. On a shift, keep the
   * passenger mirror so the driver can check on the back row. */
  aimMirror() {
    const rear = this.freeDrive || this.bus.v < -.08;
    this.mirrorCam.layers.set(rear ? 0 : 1);
    this.mirrorCam.position.set(rear ? 0 : .08, rear ? 2.72 : 2.34, rear ? 5.74 : -4.3);
    this.mirrorCam.rotation.set(0, Math.PI, 0);
    this.mirrorCam.rotateX(rear ? -.29 : -.34);
    this.mirrorCam.updateMatrixWorld(true);
    return rear;
  }

  restart() {
    if(this.tour)this.dispatch(this.tour.stage,this.tour.ride,this.tour.complete,this.tour.heard);
    else this.start(this.night, this.freeDrive, this.course);
  }

  get canWalk(){
    return this.mode==='drive' && this.freeDrive && !this.tour && this.course==='city' &&
      Math.abs(this.bus.v)<.105 && Math.abs(this.bus.side)<.23 && Math.abs(this.bus.spin)<.1;
  }
  changeCourse() {
    if(this.tour)return;
    if (!this.freeDrive || this.mode !== 'drive') return;
    this.start(this.night, true, this.course === 'city' ? 'bridge' : 'city');
  }

  toggleDoors() {
    if (this.mode !== 'drive') return;
    if(this.tour){this.tour.doors();return;}
    if (this.freeDrive) { this.restart(); return; }
    if (this.phase === 'open') {
      if (this.settled()) this.closeDoors();
      else {
        this.queued = !this.queued;
        this.hud.toast(this.queued ? 'Will close after boarding' : 'Auto-close cancelled');
      }
      return;
    }
    if (this.doorsLocked) {
      if (this.time > this.lockHint) this.hud.toast('Doors are locked until the box stops ticking', 'bad');
      this.lockHint = this.time + 2;
      return;
    }
    if (this.inBay()) this.openDoors();
    else if (this.bus.kmh > 1.5) this.hud.toast('Stop the bus first', 'info');
    else this.hud.toast('Pull into the marked bay at the next stop');
  }
  toggleLights() {
    if (this.mode !== 'drive' && this.mode !== 'dialog') return;
    this.model.cabinLight = !this.model.cabinLight;
    this.audio.play('click');
  }
  horn() {
    if (this.mode !== 'drive') return;
    this.model.pressHorn();
    this.audio.play('horn');
  }
  toggleSpeed() {
    if(this.tour)return;
    if (!this.freeDrive || this.mode !== 'drive') return;
    this.slowMotion = !this.slowMotion;
    this.hud.practiceSpeed(this.slowMotion);
    this.hud.toast(this.slowMotion ? 'Slow motion · ¼ speed' : 'Normal speed', 'info');
  }
  nextView() {
    if (this.mode !== 'drive') return;
    this.view = this.view === 'chase' ? 'cab' : this.view === 'cab' ? (this.freeDrive ? 'wheel' : 'cabin') : 'chase';
    this.camSnap = true;
  }
  resetBus() {
    if (this.mode !== 'drive' || this.phase === 'open') return;
    if(this.tour){
      this.tour.recover();this.model.damage.reset();this.camSnap=true;
      return;
    }
    const near = Math.abs(this.route.delta(this.s, this.bayCentre(this.leg))) < 40;
    if (near && !this.freeDrive) this.s = this.bayCentre(this.leg) - 24;
    if (this.freeDrive) this.model.damage.reset();
    if (this.course === 'bridge') this.s = this.testStart;
    this.lat = this.course === 'bridge' ? 2.1 : 2.2;
    this.bus.place(this.s, this.lat);
    this.traffic.clear(this.s, 24);
    this.traffic.update(0, this.bus, this.s, this.lat);
    this.camSnap = true;
  }
  greetRider() {
    const r = this.talkingTo;
    if (this.mode !== 'dialog' || !r?.def) return;
    r.fig.talk = 1.6;
    r.fig.lips.start(r.def.id, 'greet');
    this.audio.cue(r.def.id, 'greet');
  }
  choose(yes: boolean) {
    if (this.mode !== 'dialog' || !this.talkingTo) return;
    const r = this.talkingTo;
    const d = r.def!;
    this.audio.hush();
    r.fig.lips.stop();
    r.fig.talk = 0;
    this.talkingTo = null;
    this.mode = 'drive';
    this.hud.closeDialog();
    if (yes) {
      r.rule = new d.rule(this, r.fig, d.name);
      this.hud.addTicket(r);
      r.rule.begin();
      this.boardRider(r);
      this.reactTo = r;
      this.reactTimer = 7;
    } else {
      this.log.push({ def: d, mood: 0, tip: 0, line: 'Left standing at the stop.' });
      this.hud.say(d.name, 'Noted.', d.color);
      this.audio.play('bad');
      r.walkAway(this.bus);
      this.boarding = null;
      this.queueWait = 0.4;
    }
  }

  // ---------------------------------------------------------------- stops

  private aligned() {
    const stop = this.stopS(this.leg);
    const curb = this.route.at(stop).hw;
    return Math.abs(this.route.delta(this.bayCentre(this.leg), this.s)) < 5.5 &&
      this.lat > curb + 0.35 && this.lat < curb + BAY + 0.35;
  }
  private inBay() {
    return this.aligned() && this.bus.kmh < 1.5;
  }
  private precise() {
    const target = this.bayCentre(this.leg);
    return Math.abs(this.route.delta(this.s, target)) < 1.6 &&
      Math.abs(this.lat - berth(this.route, target)) < 0.8 &&
      Math.abs(wrapAngle(this.bus.yaw - this.route.offset(target, 0).yaw)) < 0.22;
  }

  /** Collect the fare on the step. Keep the door interlocked until the
   * rider has rounded the rear leaf and turned into the central aisle. */
  private get arrivals() {
    let n = this.queue.length + Number(!!this.boarding);
    for (const r of this.riders) if (r !== this.boarding && r.state === 'boarding' &&
      r.fig.root.position.z < FRONT_DOOR.z + .75) n++;
    return n;
  }

  /** Everyone who is moving through the doors has finished. */
  private settled() {
    return !this.arrivals && !this.riders.some((r) => (r.to === this.leg && r.state === 'seated') || r.state === 'leaving');
  }

  private openDoors() {
    this.phase = 'open';
    this.queued = false;
    this.hud.advice('', '');
    this.bus.locked = true;
    this.model.doorTarget = 1;
    this.queueWait = 1;
    this.audio.play('airbrake');
    this.audio.play('door');
    if (this.leg > 0) {
      const late = this.shift - this.sched[this.leg];
      const call = {leg:this.leg, offset:late, precise:0, passed:false};
      this.calls.push(call);
      this.served++;
      if (late < 10) {
        this.onTime++;
        this.bonus += 5;
        this.money += 5;
      }
      if (this.precise()) {
        const extra = Math.min(5, ++this.streak + 1);
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        call.precise = extra;
        this.precision += extra;
        this.money += extra;
        this.berths++;
        this.hud.toast(`Perfect stop${this.streak > 1 ? ' ×' + this.streak : ''}  +$${extra}`, 'good');
      } else this.streak = 0;
      this.hud.toast(late < 10 ? 'On time  +$5' : `${Math.round(late)} s late`, late < 10 ? 'good' : 'bad');
    }
    const w = this.stopsProps.wait[this.leg % LEGS];
    const leaving = departures(this.riders.filter(r =>
      r.state === 'seated' && (r.to === this.leg || this.leg === LEGS)));
    for (const { rider: r, delay } of leaving.turns) {
      this.later(delay, () => {
        this.farewell(r);
        r.leave(this.model, this.scene, this.bus, w.y, () => {});
      });
      r.to = this.leg;
    }
    this.queueWait = leaving.boarding;
  }

  private timers: { t: number; f: () => void }[] = [];
  private later(t: number, f: () => void) {
    this.timers.push({ t, f });
  }

  private farewell(r: Rider) {
    if (!r.rule || !r.def) return;
    r.rule.end();
    const mood = Math.round(r.rule.mood);
    const tip = Math.round((r.def.tip * mood) / 100);
    const line = r.rule.parting ?? (mood >= 50 ? r.def.happy : r.def.sad);
    this.tips += tip;
    this.money += tip;
    this.log.push({ def: r.def, mood, tip, line });
    this.hud.say(r.def.name, line, r.def.color);
    if (!r.rule.parting) {
      const key = mood >= 50 ? 'happy' : 'sad';
      r.fig.lips.start(r.def.id, key);
      this.audio.cue(r.def.id, key, 'chatter');
    }
    this.hud.toast(tip ? `+$${tip} tip from ${r.def.name}` : `No tip from ${r.def.name}`, mood >= 50 ? 'good' : 'bad');
    this.audio.play(mood >= 50 ? 'good' : 'bad');
    this.hud.removeTicket(r);
    r.rule = null;
  }

  private boardRider(r: Rider) {
    this.boarding = r;
    r.board(
      this.model,
      () => {},
      () => {
        const fare = r.def ? r.def.fare : 2;
        this.fares += fare;
        this.money += fare;
        this.audio.play('ticket');
        if (this.boarding === r) this.boarding = null;
        this.queueWait = 0.25;
      },
    );
  }

  private closeDoors() {
    this.model.doorTarget = 0;
    this.queued = false;
    this.audio.play('door');
    if (this.leg === LEGS) {
      this.finish();
      return;
    }
    this.bus.locked = false;
    this.phase = 'approach';
    this.advance();
    this.later(0.9, () => this.audio.play('relay'));
    const leg = this.leg;
    this.later(1.9, () => this.audio.say(leg));
  }

  private advance() {
    this.leg++;
    this.approached = false;
    this.spawnWaiting(this.leg);
    this.model.setBlind(STOPS[this.leg % LEGS].name);
    this.refreshLine();
  }

  private missStop() {
    this.calls.push({leg:this.leg, offset:this.shift-this.sched[this.leg],precise:0,passed:true});
    this.hud.toast(`You drove past ${STOPS[this.leg % LEGS].name}`, 'bad');
    this.audio.play('bad');
    this.comfort(-12);
    for (const r of this.queue) {
      if (r.def) this.log.push({ def: r.def, mood: 0, tip: 0, line: 'Watched the bus go past.' });
      r.state = 'gone';
    }
    this.queue = [];
    for (const r of this.riders)
      if (r.to === this.leg && r.state === 'seated') {
        r.to = Math.min(LEGS, this.leg + 1);
        r.rule && (r.rule.mood = Math.max(0, r.rule.mood - 25));
      }
    this.streak = 0;
    if (this.leg === LEGS) this.finish();
    else this.advance();
  }

  private finish() {
    for (const r of this.riders) if (r.rule) this.farewell(r);
    this.phase = 'done';
    this.mode = 'report';
    this.bus.locked = true;
    this.hud.showDrive(false);
    this.hud.setPrompt('');
    const comfort = this.comfortN ? this.comfortSum / this.comfortN : 100;
    const moods = this.log.length ? this.log.reduce((a, l) => a + l.mood, 0) / this.log.length : 50;
    const inspector = inspect(comfort, moods, this.onTime, LEGS, this.fines);
    const previous = this.profile.records.find(m => m.night === this.night);
    const { stars } = inspector;
    const best = this.money > this.profile.best && !this.autopilot;
    const stamps = this.log.filter((r) => r.mood >= 80).map((r) => r.def.id);
    const newStamps = stamps.filter((id) => !this.profile.stamps.has(id));
    if (!this.autopilot) {
      this.profile.finish(this.night, this.money, stars, stamps, this.bestStreak);
      this.selected = this.profile.unlocked;
    }
    this.audio.pause(true);
    const rep: Report = {
      night: this.night,
      ...inspector,
      calls: this.calls.slice(),
      previous,
      rows: [
        ['Fares', `$${this.fares}`],
        ['Tips', `$${this.tips}`],
        ['Drain survey', `$${this.coinsGot}`],
        [`Perfect stops · ${this.berths}`, `$${this.precision}`],
        [`On time at ${this.onTime} of ${LEGS} stops`, `$${this.bonus}`],
        ['Fines', this.fines ? `−$${this.fines}` : '$0'],
      ],
      total: cash(this.money),
      money: this.money,
      streak: this.bestStreak,
      served: this.served,
      stamps: newStamps.length,
      saved: this.profile.saved,
      log: this.log.map((l) => ({ id: l.def.id, name: l.def.name, mood: l.mood, tip: l.tip, line: l.line, stamp: newStamps.includes(l.def.id) })),
      best,
    };
    this.hud.report(rep, () => this.start(Math.min(99999, this.night + 1)), () => this.start(this.night), () => this.showTitle());
  }

  // ---------------------------------------------------------------- RuleApi

  get nextStopS() {
    return this.stopS(this.phase === 'open' ? this.leg + 1 : this.leg);
  }
  get commutersAboard() {
    return this.riders.filter((r) => !r.def && r.state === 'seated').length;
  }
  bark(who: string, text: string) {
    const r = this.riders.find((q) => q.role === who);
    if (r) r.fig.talk = Math.max(r.fig.talk, 1);
    if (r?.def && script[r.def.id].warning[0] === text) {
      r.fig.lips.start(r.def.id, 'warning');
      this.audio.cue(r.def.id, 'warning', 'chatter');
    }
    this.hud.say(who, text, r?.def?.color);
  }
  sound(n: SoundName) {
    this.audio.play(n);
  }
  flash(color: string, k: number) {
    if (this.options.reduced) return;
    this.flashEl.style.background = `radial-gradient(ellipse, transparent 34%, ${color} 138%)`;
    this.flashK = Math.min(.32, k);
  }
  shake(k: number) {
    if (!this.options.reduced) this.shakeK = Math.max(this.shakeK, k);
  }
  rewind(seconds: number) {
    this.shift = Math.max(0, this.shift - seconds);
    this.hud.toast(`Clock turned back ${seconds} seconds`, 'good');
  }
  comfort(d: number) {
    this.comfortValue = clamp(this.comfortValue + d, 0, 100);
  }
  earn(amount: number, label: string) {
    this.money += amount;
    this.coinsGot += amount;
    if (label) this.hud.toast(label, 'good');
  }
  lockDoors(on: boolean) {
    this.doorsLocked = on;
  }
  nextCamera() {
    let dist = Infinity;
    let index = -1;
    this.route.cameras.forEach((c, i) => {
      const d = this.route.delta(this.s, c);
      if (d > 0 && d < dist) {
        dist = d;
        index = i;
      }
    });
    return { dist, index };
  }
  private fine(amount: number, text: string) {
    this.fines += amount;
    this.money -= amount;
    this.hud.toast(`−$${amount}, ${text}`, 'bad');
    this.audio.play('fine');
  }

  // ---------------------------------------------------------------- loop

  update(dt: number, controls: Controls) {
    if (this.mode === 'paused' || this.mode === 'report') return;
    this.time += dt;
    this.bus.wetness = this.options.rain ? .64 : .08;
    const live = this.mode === 'drive' || this.mode === 'dialog';
    if (live) {
      this.override = controls.steer !== 0 ? 0.45 : Math.max(0, this.override - dt);
      if (this.tour) controls = this.tour.controls(dt,controls);
      else if (this.autopilot) controls = this.autopilot(this);
      else if (this.options.assist && !this.override && this.phase === 'approach' && !(controls.reverse && this.bus.v < 0.1)) {
        controls = { ...controls, steer: steering(this.route, this.bus, this.s, this.freeDrive ? this.s + 145 : this.bayCentre(this.leg)) };
      }
      if (this.phase === 'done') return;
      this.step(dt, controls);
      if ((this.mode as Mode) === 'report' || (this.mode as Mode) === 'inside') return;
    } else {
      this.bus.update(dt, { throttle: 0, brake: 1, steer: 0 });
      this.updateRiders(dt);
    }

    this.signals.update(dt);
    if (this.traffic.honk && this.mode === 'drive' && this.phase !== 'open') this.audio.play('horn');
    this.cottage.update(dt, this.bus.v, this.options.reduced);
    this.landmarks.update(dt);
    const trip = this.tour;
    const elapsed = trip ? (trip.stage + trip.progress)/3 : 0;
    const minutes = trip ? 13 + elapsed*332 : this.freeDrive ? this.roadMinutes : 13 + this.shift * (332 / this.sched[LEGS]);
    this.landmarks.setClock(minutes);
    const progress = trip ? .08+elapsed*.9 : this.mode === 'title' ? 0.16 : this.freeDrive ? this.freeLight : clamp(this.shift / (this.sched[LEGS] * 0.91), 0, 1);
    this.sky.update(dt, progress, this.tmp.set(this.bus.x, this.bus.y, this.bus.z));
    this.lamps.update(dt, this.tmp.set(this.bus.x + this.bus.fx * 7, this.bus.y, this.bus.z + this.bus.fz * 7), this.sky.night);
    this.speedCams.update(dt);
    const sight = 2.35 / this.sky.fog.density;
    this.terrain.cull(this.bus.x, this.bus.z, sight);
    this.nature.update(this.bus.x, this.bus.z, sight);
    this.town.update(this.sky.night, this.bus.x, this.bus.z);
    this.street.update(this.time, this.bus, this.traffic.cars, this.options.rain, this.options.reduced, this.options.eco || this.options.touch);
    if (this.traffic.group.visible) this.traffic.syncWheels(dt, this.bus);
    this.model.sync(this.bus, dt, this.sky.night);
    this.model.windshield.update(this.time, this.options.rain, this.options.reduced);
    this.weather.update(dt, this.time, this.bus, this.options.rain, this.options.reduced, this.options.eco || this.options.touch);
    this.stopsProps.mark(this.leg % LEGS, this.inBay(), dt, live && (!this.freeDrive || !!trip) && this.phase === 'approach');
    this.flashK = damp(this.flashK, 0, 3.2, dt);
    this.flashEl.style.opacity = this.flashK > 0.01 ? String(this.flashK) : '0';
    this.shakeK = damp(this.shakeK, 0, 4, dt);

    if (live) {
      if(this.freeDrive&&!trip)this.hud.showBags(this.canWalk);
      this.adviceTimer -= dt;
      if (this.adviceTimer <= 0) {
        this.adviceTimer = 0.1;
        this.roadAdvice();
      }
      const h = Math.floor(minutes / 60);
      const m = Math.floor(minutes % 60);
      const cam = !this.freeDrive && this.nextCamera().dist < 120;
      this.hud.frame({
        dt,
        clock: `${h}:${String(m).padStart(2, '0')}`,
        night: this.night,
        money: trip ? trip.hits : this.course === 'bridge' ? this.traffic.carsDamaged : this.freeDrive ? this.roadside.broken : this.money,
        comfort: this.freeDrive ? 100 - this.model.damage.wear : this.comfortValue,
        kmh: this.bus.kmh,
        reverse: this.bus.v < -0.1,
        assist: trip ? !this.override : this.options.assist && !this.override,
        doors: this.model.doorTarget > 0,
        cabin: this.model.cabinLight,
        limit: cam ? (this.bus.kmh > 50 ? 'over' : 'near') : 'off',
      });
      this.updateLineText();
    }
  }
  private tmp = new THREE.Vector3();

  private impact(event: Impact, direct: boolean) {
    this.roadside.hit(event);
    if (event.broken) {
      this.lamps.hit(event);
      this.stopsProps.hit(event);
    }
    if (this.time >= this.soundUntil && (event.broken || event.closing > 1.1)) {
      this.audio.impact(event.surface, event.closing * (direct ? 1 : .57), event.broken);
      this.soundUntil = this.time + .09;
    }
    if (!direct) return;
    if (this.course === 'bridge' && event.surface === 'car' && event.impulse > this.strikeImpulse) {
      this.hud.advice('', '');
      this.strikeSpeed = event.closing * 3.6;
      this.strikeImpulse = event.impulse;
    }
    const damage = this.model.damage.hit(event, this.bus.yaw);
    const force = event.severity;
    if (force < 1.2 && damage < 1.5 && !event.broken) return;
    this.shake(Math.min(1.45, force * .18 + damage * .018 + (event.broken ? .08 : 0)));
    if (this.time < this.impactUntil) return;
    this.impactUntil = this.time + .42;
    if (this.freeDrive) {
      if (damage > 7 && (this.course !== 'bridge' || event.surface !== 'car')) {
        this.hud.toast(`${Math.round(event.closing * 3.6)} km/h impact · ${(event.impulse / 1000).toFixed(1)} kN·s`, 'bad');
      }
      return;
    }
    this.comfort(-Math.min(16, 1 + force * 1.5 + damage * .18));
    if (damage >= 4) this.fine(Math.min(24, Math.ceil(damage * .6)), 'body repairs');
    else if (force > 1.2) this.hud.toast('Bump', 'bad');
    if (force > 1.2) for (const r of this.riders) r.rule?.on({ kind: 'crash', force });
  }

  private step(dt: number, controls: Controls) {
    const talking = this.mode === 'dialog';
    if (!talking) this.shift += dt;
    const before = this.s;
    this.bus.passengers = this.riders.reduce((n, r) => n + Number(r.state === 'seated'), 0);
    if (!talking) this.traffic.update(dt, this.bus, this.s, this.lat);
    this.bus.update(dt, talking ? { throttle: 0, brake: 1, steer: 0 } : controls);
    if (!talking) this.traffic.contact(this.bus);

    const pr = this.route.project(this.bus.x, this.bus.z);
    this.s = pr.s;
    this.lat = pr.lat;
    const moved = this.route.delta(before, this.s);

    for (const hit of this.bus.hits) this.impact(hit, true);
    if (!talking) for (const hit of this.traffic.chain) this.impact(hit, false);
    const wrecks = this.traffic.wrecks;
    this.roadside.debris.update(dt, this.bus, wrecks);
    if (!talking) this.weather.skiddingCars(wrecks);

    // Too far off the line, or in the water.
    const wet = this.terrain.ground(this.bus.x, this.bus.z) < 0.35 && !this.route.onBridge(this.s, 8);
    if (pr.dist > 62 || wet) {
      this.hud.toast(wet ? 'A rusalka put you back on the road' : 'Something large carried you back to the road', 'info');
      this.resetBus();
      this.shake(0.8);
      if(this.tour)return;
    }
    if(this.tour){this.tour.step(dt,moved);return;}

    if (this.freeDrive) {
      this.peakSpeed = Math.max(this.peakSpeed, this.bus.kmh);
      let best = Infinity;
      for (const [i, s] of this.route.stops.entries()) {
        const d = this.route.delta(this.s, s);
        if (d >= 0 && d < best) {
          this.leg = i || LEGS;
          best = d;
        }
      }
      return;
    }
    // Red lights and speed cameras trigger as the line is crossed.
    if (moved > 0 && moved < 20) {
      this.route.signals.forEach((g, i) => {
        const line = g - 11;
        if (this.crossed(before, moved, line) && this.signals.state(i) === 'red') this.fine(10, 'red light');
      });
      this.route.cameras.forEach((c, i) => {
        if (!this.crossed(before, moved, c) || this.bus.kmh <= 50.5) return;
        this.speedCams.fire(i);
        this.flash('#ffb857', 0.25);
        this.audio.play('shutter');
        this.fine(5, `${Math.round(this.bus.kmh)} in a 50`);
        for (const r of this.riders) r.rule?.on({ kind: 'camera' });
      });
    }

    const got = this.covers.update(dt, this.bus.x, this.bus.z, this.bus.yaw);
    if (got) for (const r of this.riders) r.rule?.on({ kind: 'drain', count: got });

    this.updateRiders(dt);
    if (!talking) {
      for (const r of this.riders) if (r.rule && r.state === 'seated') r.rule.update(dt);
      this.updateComfort(dt);
      this.updateStop(dt);
      this.updateReactions(dt);
      const due = this.timers.filter((q) => (q.t -= dt) <= 0);
      if (due.length) {
        this.timers = this.timers.filter((q) => q.t > 0);
        for (const q of due) q.f();
      }
    }
  }

  private crossed(before: number, moved: number, line: number) {
    const d = this.route.delta(before, line);
    return d > 0 && d <= moved;
  }

  private updateRiders(dt: number) {
    for (const r of this.riders) {
      r.fig.lips.match(this.audio.reels);
      r.update(dt, this.time, this.bus.gLong, this.bus.gLat);
    }
    if (this.riders.some((r) => r.state === 'gone')) {
      for (const r of this.riders) if (r.state === 'gone') r.dispose();
      this.riders = this.riders.filter((r) => r.state !== 'gone');
    }
  }

  private updateComfort(dt: number) {
    const b = this.bus;
    const rough = Math.max(0, Math.abs(b.gLong) - 3.2) * 1.2 + Math.max(0, Math.abs(b.gLat) - 3.0) * 1.6 + (b.offroad && b.kmh > 8 ? 2.5 : 0);
    if (rough > 0) this.comfort(-rough * dt);
    else if (this.model.cabinLight || !this.commutersAboard) this.comfort(0.35 * dt);
    this.comfortCause = Math.max(0, this.comfortCause - dt);
    if (rough > 1.6 && this.comfortCause === 0 && this.commutersAboard) {
      this.comfortCause = 14;
      const c = this.rng.pick(this.riders.filter((r) => !r.def && r.state === 'seated'));
      this.hud.say(c.role, this.rng.pick(['Easy! I have soup.', 'My stop was the FLOOR, apparently.', 'Is he allowed to do that?', 'I would like to live, please.']));
    }
    if (b.v > 1) {
      this.comfortSum += this.comfortValue * dt;
      this.comfortN += dt;
    }
  }

  private updateReactions(dt: number) {
    if (!this.reactTo) return;
    this.reactTimer -= dt;
    if (this.reactTimer > 0) return;
    const lines = REACTIONS[this.reactTo.def!.id];
    const who = this.riders.filter((r) => !r.def && r.state === 'seated');
    if (this.reactTo.rule && who.length && lines) this.hud.say(this.rng.pick(who).role, this.rng.pick(lines));
    this.reactTo = null;
  }

  private updateStop(dt: number) {
    if (this.phase === 'approach') {
      const d = this.route.delta(this.bayCentre(this.leg), this.s);
      if (this.leg > 0 && d > 42 && d < 200) {
        this.missStop();
        return;
      }
      if (!this.approached && d > -90 && d < 0) {
        this.approached = true;
        this.audio.play('relay');
      }
      const touch = this.options.touch;
      const pedal = touch ? 'Brake' : '<kbd>S</kbd>';
      const doors = touch ? 'Doors' : '<kbd>E</kbd>';
      const close = Math.abs(d) < 45;
      if (this.inBay()) {
        const ok = this.precise() ? 'Perfect · ' : '';
        this.hud.setPrompt(this.doorsLocked ? 'Doors locked while the box is ticking' : `${ok}${doors} Open doors`);
      } else if (this.aligned()) this.hud.setPrompt(`${pedal} Stop for passengers`);
      else if (d > 5.5 && close) this.hud.setPrompt(`Stop, then hold ${pedal} to reverse`);
      else if (close && d >= -5.5) {
        this.hud.setPrompt(this.lat < berth(this.route, this.stopS(this.leg)) ? 'Move right into the bay' : 'Move left into the bay');
      } else if (d < -5.5 && -d < Math.max(23, this.bus.v * this.bus.v / 7 + 12) && this.bus.kmh > 12) {
        this.hud.setPrompt(`${pedal} Slow for the stop`);
      } else if (close && d < -5.5) this.hud.setPrompt(this.options.assist ? 'Ease into the bay' : 'Pull into the bay on the right');
      else if (this.leg === 1 && this.bus.kmh < 4 && this.shift < 55) {
        const drive = touch ? 'Hold Drive' : 'Hold <kbd>W</kbd>';
        this.hud.setPrompt(`${drive} · ${this.options.assist ? 'Steering assist on' : touch ? 'Tap arrows to steer' : '<kbd>AD</kbd> Steer'}`);
      } else if (!this.hintedLights && this.riders.some((r) => r.rule && r.def!.id === 'count') && this.model.cabinLight) {
        this.hud.setPrompt(touch ? 'Tap the lamp for the Count' : '<kbd>L</kbd> Cabin lights');
      } else this.hud.setPrompt('');
      if (!this.model.cabinLight) this.hintedLights = true;
      return;
    }
    if (this.phase !== 'open') return;

    this.queueWait -= dt;
    if (!this.boarding && this.queue.length && this.queueWait <= 0 && this.model.doors > 0.85 &&
        !this.riders.some(r => r.to === this.leg && r.seat && usesFront(r.seat))) {
      const r = this.queue.shift()!;
      this.boarding = r;
      const y = this.stopsProps.wait[this.leg % LEGS].y;
      r.approachDoor(this.bus, y, () => {
        if (!r.def) {
          this.boardRider(r);
          return;
        }
        this.talkingTo = r;
        this.mode = 'dialog';
        this.audio.play('magic');
        this.greetRider();
        this.hud.openDialog(r.def, this.leg, r.to, (yes) => this.choose(yes), () => this.greetRider(),
          this.options.voices && !this.options.muted);
      });
    }
    if (this.settled()) {
      if (this.queued) this.closeDoors();
      else {
        const key = this.options.touch ? 'Tap Doors' : '<kbd>E</kbd>';
        this.hud.setPrompt(`${key} · ${this.leg === LEGS ? 'End shift' : 'Close doors'}`);
      }
    } else {
      const action = this.arrivals ? 'Boarding' : 'Passengers leaving';
      const key = this.options.touch ? 'Tap Doors' : '<kbd>E</kbd>';
      this.hud.setPrompt(`${action} · ${this.queued ? 'Closing when clear' : key + ' Auto-close'}`);
    }
  }

  /** One cue at a time. A traffic signal takes priority over a bend. */
  private roadAdvice() {
    if(this.tour)return this.tour.hint();
    const hud = this.hud;
    if (this.phase !== 'approach') return hud.advice('', '');
    const r = this.route;
    if (this.course === 'bridge' && !this.strikeImpulse) {
      const distance = r.delta(this.s, this.testTarget) - this.bus.hz - 2.14;
      if (distance > 0 && distance < 130) return hud.advice(`Crash test · ${Math.ceil(distance)} m`, 'bay');
    }
    const toStop = this.freeDrive ? Infinity : r.delta(this.s, this.bayCentre(this.leg));
    if (Math.abs(toStop) < 38) {
      const near = Math.abs(toStop) < 7;
      const dist = Math.abs(toStop).toFixed(near ? 1 : 0);
      const side = this.lat - berth(r, this.stopS(this.leg));
      const label = toStop < -1.6 ? 'Back' : near && Math.abs(side) >= 0.8 ? (side > 0 ? '← Left' : 'Right →') : 'Bay';
      const amount = near && (label === '← Left' || label === 'Right →') ? Math.abs(side).toFixed(1) : dist;
      return hud.advice(`${label} · ${amount} m`, this.precise() ? 'green' : 'bay');
    }
    if (!this.freeDrive) for (const [i, s] of r.signals.entries()) {
      const d = r.delta(this.s, s) - 11;
      if (d >= 0 && d < 72 && d < toStop) {
        const state = this.signals.state(i);
        return hud.advice(`${state === 'red' ? 'Stop' : state === 'amber' ? 'Amber' : 'Go'} · ${Math.ceil(d)} m`, state);
      }
    }
    const camera = this.nextCamera().dist;
    if (!this.freeDrive && camera < 95 && camera < toStop) return hud.advice(`50 km/h · ${Math.ceil(camera)} m`, this.bus.kmh > 50 ? 'red' : 'bay');
    for (let d = 0; d < Math.min(Math.max(68, this.bus.v * 4), toStop); d += 4) {
      const curve = r.at(this.s + d).curve;
      if (Math.abs(curve) < 0.012) continue;
      let sharpest = Math.abs(curve);
      for (let step = 4; step < 36; step += 4) sharpest = Math.max(sharpest, Math.abs(r.at(this.s + d + step).curve));
      const speed = Math.floor(Math.sqrt(3 / sharpest) * 3.6);
      const fast = this.bus.kmh > speed;
      const banner = fast ? ` · ${speed} km/h` : '';
      return hud.advice(`${curve > 0 ? '← Left' : 'Right →'} · ${d > 4 ? d + ' m' : 'now'}${banner}`, fast ? 'amber' : 'bend');
    }
    hud.advice('', '');
  }

  private updateLineText() {
    if(this.tour) {
      this.hud.setStop(this.tour.chapter.destination,Math.max(0,Math.ceil(this.tour.remaining))+' m',false);
      return;
    }
    const name = STOPS[this.leg % LEGS].name;
    if (this.course === 'bridge' && this.strikeImpulse > 0) {
      this.hud.setStop(`${Math.round(this.strikeSpeed)} km/h impact`, `${(this.strikeImpulse / 1000).toFixed(1)} kN·s`, false);
      return;
    }
    if (this.freeDrive) {
      this.hud.setStop(this.course === 'bridge' ? 'Long Bridge' : name, `Peak ${Math.floor(this.peakSpeed)} km/h`, false);
      return;
    }
    const late = this.shift - this.sched[this.leg];
    if (this.phase === 'open') {
      const waiting = this.arrivals;
      const meta = this.leg === LEGS ? 'End of the line' : this.settled() ? 'Ready to depart' :
        waiting ? `Boarding · ${waiting} remaining` : 'Passengers leaving';
      this.hud.setStop(name, meta, false);
    } else {
      const d = Math.max(0, Math.round(this.route.delta(this.s, this.bayCentre(this.leg))));
      const eta = late + d / 10.5;
      this.hud.setStop(name, `${d} m · ${eta >= 10 ? Math.round(eta) + ' s late' : 'on time'}`, eta >= 10);
    }
  }

  private refreshLine() {
    const pips: string[][] = Array.from({ length: LEGS + 1 }, () => []);
    for (const r of this.riders) if (r.rule && r.def) pips[r.to].push(r.def.color);
    if (this.freeDrive) return;
    this.hud.setLine({ names: [...STOPS.map((s) => s.name), STOPS[0].name], leg: this.leg, pips });
  }

  // ---------------------------------------------------------------- camera

  updateCamera(dt: number, look: { x: number; y: number }) {
    const b = this.bus;
    const cam = this.camera;
    if (cam.view?.enabled) cam.clearViewOffset();
    if (this.freeCam) {
      this.model.setDriverView(false);
      this.freeCam(cam, this);
      cam.updateProjectionMatrix();
      return;
    }
    const snap = this.camSnap || this.mode === 'title';
    this.camSnap = false;
    let fov = 58;
    const pos = this.tmp;
    const eye = new THREE.Vector3();
    const inBody = (x: number, y: number, z: number) => this.model.body.localToWorld(new THREE.Vector3(x, y, z));
    this.model.root.updateMatrixWorld(true);
    this.model.setDriverView(this.view === 'cab' && (this.mode === 'drive' || this.mode === 'paused'));

    if (this.mode === 'title') {
      fov = this.platform.frame(cam, pos, eye, b, this.time, this.options.reduced, this.hud.screen);
    } else if (this.mode === 'report') {
      const still = this.options.reduced;
      const portrait = cam.aspect <= 1.1;
      const turn = still ? 0 : Math.sin(this.time * 0.11);
      const a = b.yaw - 2.55 + turn * 0.074;
      const r = 14.5 + turn * 0.35;
      pos.set(b.x + Math.sin(a) * r, b.y + 1.66 + turn * 0.21, b.z + Math.cos(a) * r);
      eye.set(b.x, b.y + 1.67, b.z);
      const span = portrait ? Math.max(11.25, cam.aspect * 16) : Math.min(26, Math.max(18.65, cam.aspect * 11.35));
      fov = Math.atan(span / (2 * r * cam.aspect)) * 360 / Math.PI;
    } else if (this.mode === 'dialog' && this.talkingTo) {
      const f = this.talkingTo.fig;
      const { x, y, magnification } = this.hud.framing;
      const h = f.root.position.y - b.y + 1.56 * f.scale;
      const p = b.toWorld(0.32, 0, FRONT_DOOR.z - 0.08);
      pos.set(p.x, b.y + h + 0.06, p.z);
      const l = b.toWorld(FRONT_DOOR.x + 0.85, 0, FRONT_DOOR.z);
      eye.set(l.x, b.y + h, l.z);
      const bust = f.scale < .87 ? .93 : 1;
      fov = 360 / Math.PI * Math.atan(.585 * bust / magnification * (1 + Math.max(0, f.scale - 1) * .48));
      cam.setViewOffset(cam.aspect, 1, cam.aspect * x, y, cam.aspect, 1);
      cam.position.copy(pos);
      this.camLook.copy(eye);
      cam.fov = fov;
      cam.updateProjectionMatrix();
      cam.lookAt(eye);
      this.camSnap = true;
      return;
    } else if (this.view === 'cab') {
      const {x,y,z}=roofEye;
      cam.position.copy(inBody(x, y, z));
      const l = inBody(x + Math.sin(-look.x) * 10 - b.steer * 1.54, (this.cottage.group.visible ? -.081 : .125) - look.y * 6, z - Math.cos(look.x) * 10);
      cam.up.set(0, 1, 0);
      cam.fov = cam.aspect < .95 ? 86 : 78;
      cam.updateProjectionMatrix();
      cam.lookAt(l);
      this.jitter(cam);
      return;
    } else if (this.view === 'wheel' && this.course === 'bridge') {
      // Track the front bumper from the empty overtaking lane. Ease from
      // a high approach to a broadside view as the vehicles converge.
      const left = this.route.delta(this.s, this.testTarget);
      const sweep = this.options.reduced ? .72 : (1 - smooth(11, 68, left)) * smooth(-98, -52, left);
      const narrow = Math.max(0, 1.26 - cam.aspect);
      const follow = b.toWorld(-4.25 - 6.2 * sweep - 5.6 * narrow * sweep, 5.3 - 3.15 * sweep + 2 * look.y, 12 - 20.4 * sweep);
      const aim = b.toWorld(0, 1.08, -7.2 - 1.99 * sweep + Math.sin(look.x) * 7);
      cam.position.set(follow.x, Math.max(follow.y, this.terrain.ground(follow.x, follow.z) + .7), follow.z);
      cam.fov = 57 + narrow * 29;
      cam.updateProjectionMatrix();
      cam.lookAt(aim.x, aim.y, aim.z);
      this.jitter(cam);
      return;
    } else if (this.view === 'wheel') {
      // Rig mounted off the front axle. Boom up out of the way at tight
      // walls. Input is still live, including steering, look and repair.
      const narrow = Math.max(0, 1 - cam.aspect);
      const anchor = b.toWorld(0, 0, -3);
      const mount = b.toWorld(-4.8 - narrow * 2, 1.21, .38);
      const clear = this.col.sweep(anchor.x, anchor.z, mount.x, mount.z, .32);
      const boom = Math.max(.39, clear);
      const x = lerp(anchor.x, mount.x, boom), z = lerp(anchor.z, mount.z, boom);
      cam.position.set(x, Math.max(this.terrain.ground(x, z) + .6, mount.y + (1 - clear) * 4 + look.y * 3), z);
      const target = b.toWorld(-.85 - narrow * 2.1 + Math.sin(look.x) * 6, 1.12 + b.pitch * 5.3, -5.6);
      cam.fov = 64 + narrow * 24;
      cam.updateProjectionMatrix();
      cam.lookAt(target.x, target.y, target.z);
      this.jitter(cam);
      return;
    } else if (this.view === 'cabin') {
      // Sit above and ahead of the boarding lane, clear of passing heads.
      cam.position.copy(inBody(0, 2.44, -4.88));
      cam.fov = 58;
      cam.updateProjectionMatrix();
      cam.lookAt(inBody(Math.sin(look.x) * 4, 1.16 - look.y * 2, -0.8));
      this.jitter(cam);
      return;
    } else {
      this.camYaw = snap ? b.yaw : this.camYaw + Math.atan2(Math.sin(b.yaw - this.camYaw), Math.cos(b.yaw - this.camYaw)) * (1 - Math.exp(-3.2 * dt));
      const shoulder = this.freeDrive && cam.aspect > 1.1 ? -.25 : 0;
      const a = this.camYaw + look.x + shoulder;
      const speed = clamp(b.v / 25, 0, 1);
      const low = this.options.touch && innerHeight < 550;
      const dist = lerp(12.9, 15, speed) + Math.max(0, 1.1 - cam.aspect) * 5 + (low ? 1.5 : 0);
      const h = (this.freeDrive ? 5.7 : 5.2) + look.y * 9;
      if (low) cam.setViewOffset(cam.aspect, 1, 0, 0.05, cam.aspect, 1);
      const free = this.col.sweep(b.x, b.z, b.x + Math.sin(a) * dist, b.z + Math.cos(a) * dist, 0.5);
      const d = Math.max(5, dist * free);
      pos.set(b.x + Math.sin(a) * d, b.y + h + (1 - free) * 2.4, b.z + Math.cos(a) * d);
      pos.y = Math.max(pos.y, this.terrain.ground(pos.x, pos.z) + 1.4);
      const aim = a - shoulder;
      eye.set(b.x - Math.sin(aim) * 7, b.y + 1.9 + Math.sin(b.pitch) * 6, b.z - Math.cos(aim) * 7);
      fov = lerp(57, 68, smooth(0.35, 1, speed)) + Math.max(0, 1 - cam.aspect) * 16;
    }
    const k = snap ? 1 : 1 - Math.exp(-9 * dt);
    this.camPos.lerp(pos, k);
    this.camLook.lerp(eye, k);
    cam.position.copy(this.camPos);
    cam.fov = snap ? fov : damp(cam.fov, fov, 4, dt);
    cam.updateProjectionMatrix();
    cam.lookAt(this.camLook);
    this.jitter(cam);
  }
  private jitter(cam: THREE.Camera) {
    if (this.shakeK < 0.01) return;
    cam.position.x += Math.sin(this.time * 61) * 0.12 * this.shakeK;
    cam.position.y += Math.sin(this.time * 73) * 0.12 * this.shakeK;
    cam.rotateZ(Math.sin(this.time * 47) * 0.012 * this.shakeK);
  }
}
