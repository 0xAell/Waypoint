import type { MusicPass } from '../arcade';
import type { Manhattan } from '../manhattan/service';
import type { Sound } from '../core/audio';
import { Conductor } from './director';
import type { Library } from './library';
import { openCollection } from './collection';
import { byNumber } from '../waypoint/radio';
import { passengerRequest, pickRequest, type Request } from '../waypoint/requests';
import { firstRide } from '../waypoint/trips';
import { openingTrack } from '../waypoint/welcome';
import { NightShelf, type Take } from './shelf';
import { Dandelion } from './wish';
import { TicketClip, relief } from './tickets/clip';
import { rideFrom } from './tape';
import { AlbumRail } from './rail';
import { OnBoard } from '../waypoint/onboard';
import { Stereo } from './stereo/selector';
import { AlbumWorlds, worldFor } from './worlds';
import { AlbumSaloon } from './saloon';
import { ReturnWalk } from './saloon/return';
import { AlbumTravelers } from './travelers';
import songs from './list.json';
import './shelf.css';
import './rail.css';
import './stereo/controls.css';

/** One service, one clock. The city remains the owner of the wheel, doors,
 * passengers, fares, steering hardware and the driver's first-person body. */
export class NightService {
  readonly library: Library;
  readonly shelf: NightShelf;
  conductor?: Conductor;
  saloon?: AlbumSaloon;
  returnWalk?: ReturnWalk;
  travelers?: AlbumTravelers;
  wish?: Dandelion;
  private request?: Request;
  private slip?: TicketClip;
  private answered = false;
  rail?: AlbumRail;
  stereo?: Stereo;
  // Stable for one ride. Returning from the cab keeps the same arcade
  // address and next song, even after a long excursion down the line.
  passage?: MusicPass;
  readonly guide: OnBoard;
  starting = false;
  private resuming = false;
  private route?: { line: number; sky: number; pattern: Manhattan['pattern'] };
  private attaching = false;
  private city: Manhattan;
  private sound: Sound;
  private film =
    import.meta.env.DEV &&
    new URLSearchParams(location.search).has('manual') &&
    !new URLSearchParams(location.search).has('live-audio');
  constructor(city: Manhattan, sound: Sound) {
    this.city = city;
    this.guide = new OnBoard(key => {
      if (!city.live || !this.active) return;
      city.releaseControls();
      this.sound.wake();
      if (key === 'wheel') this.command(key);
      else if (key === 'switch') {
        if (!this.saloon?.seated) this.seat();
        this.watch('auto');
      } else if (key === 'radio') this.tune();
      else city.onBoard(key);
    });
    this.sound = sound;
    this.library = openCollection(true);
    this.shelf = new NightShelf(this.library, {
      begin: (q) => this.board(q),
      mute: () => city.songMute(),
      muted: () => sound.muted,
      close: () => this.unfreeze(),
      queue: (n) => this.conductor?.putNext(n),
    });
    window.addEventListener('pagehide', () => this.conductor?.flush());
  }
  browse() {
    if (!this.city.live || !this.active || this.guide.open || this.stereo?.open) return;
    this.city.releaseControls();
    this.rail?.stow();
    this.guide.show(!!this.saloon?.seated, !this.city.duty?.relief.operating);
  }
  tune() {
    if (!this.stereo || this.shelf.open || (!this.city.live && this.city.page !== 'inside')) return;
    if (this.city.duty?.foot.walk.active) return;
    this.rail?.stow();
    this.stereo.show();
  }

  get active() {
    return !!this.conductor;
  }
  get playing() {
    return !!this.conductor?.performing;
  }
  get frame() {
    return this.conductor?.frame ?? null;
  }
  get canBoard() {
    const c = this.city;
    const d = c.duty;
    if (
      !d?.active ||
      c.check ||
      d.school?.live ||
      d.foot.walk.active ||
      d.relief.position === 'street' ||
      d.relief.exitRequested ||
      d.voyage.active
    )
      return false;
    return ['local', 'chance', 'works'].includes(d.voyage.choice);
  }
  private unfreeze() {
    if (this.resuming) this.city.act('resume');
    this.resuming = false;
    this.attaching = false;
  }
  open(record?: number) {
    const c = this.city;
    if (this.shelf.open) return;
    if (c.active && c.page !== 'overview' && c.page !== 'controls' && !c.live) return;
    if (c.active && !this.canBoard) {
      if (c.live) c.duty?.notice('Choose a record aboard a regular city service.', 2.5);
      return;
    }
    this.attaching = c.active && !this.active;
    this.resuming = c.live;
    if (c.live) c.pause('overview');
    this.shelf.show(record, this.conductor, c.selected, c.active ? c.sky : 2, this.attaching);
  }
  boardFromAtlas(fragment: string) {
    if (this.city.active || this.shelf.open) return;
    const trip = rideFrom(fragment);
    this.open(trip?.songs[0]);
    if (trip && this.shelf.open) this.shelf.plan(trip);
  }
  routeTo(id?: string) {
    const t = songs.find((t) => String(t.number) === String(Number(id)) || t.id === id);
    this.open(t?.number);
  }
  /** Let the first bars score the walk from the driver's seat. */
  play() {
    if (this.city.active || this.active || this.shelf.open) return;
    this.sound.start();
    this.board({ role: 'seat', number: openingTrack, mode: 'all', route: 0, sky: 2, from: 0 }, false, true);
  }

  /** Short, uninterrupted introduction to the view from the saloon. */
  firstRide() {
    if (this.city.active || this.shelf.open || this.active) return;
    this.board({
      role: 'seat',
      number: firstRide[0],
      mode: 'mix',
      mix: { songs: firstRide, gap: 18 },
      route: 0,
      sky: 2,
      from: 0,
    });
  }

  invite() {
    const d = this.city.duty;
    this.request = d && !this.active && !this.starting && this.sound.radioOn ? passengerRequest(d) : undefined;
  }
  // An unscheduled record has to fit the remaining headway. It never moves
  // a player's hands, takes a seat on their behalf or changes their camera.
  private requestStop() {
    const c = this.city,
      d = c.duty,
      offer = this.request;
    if (
      !offer ||
      !d ||
      !d.active ||
      !c.requests ||
      !this.sound.radioOn ||
      this.active ||
      d.index > 3 ||
      d.school ||
      d.circulate ||
      d.yard ||
      c.check ||
      d.connection ||
      d.slot !== undefined
    ) {
      this.request = undefined;
      return;
    }
    if (
      c.finder ||
      this.shelf.open ||
      !this.canBoard ||
      d.index < offer.call ||
      d.status !== 'loading' ||
      !d.calls.at(-1)?.meter?.board
    )
      return;
    this.request = undefined;
    const remaining = (d.timetable.at(-1)?.due ?? 0) - Math.max(d.time, d.stop.due);
    const number = pickRequest(
      offer,
      remaining,
      this.library.log.visits,
      (n) => this.library.length(n),
      (n) => this.library.has(n),
    );
    if (number === undefined) return;
    this.board({ role: 'drive', mode: 'once', number, from: 0, route: c.selected, sky: c.sky }, true);
    this.rail?.say(`A rider asks for ${byNumber.get(number)?.place}.`);
  }

  private board(q: Take, radio = false, immediate = false) {
    const c = this.city;
    const first = !this.conductor;
    const attach = first && (this.attaching || radio);
    this.request = undefined;
    if (first) {
      if (!attach) {
        this.route = { line: c.selected, sky: c.sky, pattern: c.pattern };
        this.starting = true;
        try {
          c.start(q.route, q.sky, undefined, undefined, false, 'local', false, 'local');
        } finally {
          this.starting = false;
        }
        c.duty!.circulate = true;
      }
      const d = c.duty!;
      this.conductor = new Conductor(this.library, this.sound.turntable, worldFor, this.film);
      d.voyage.performance = { worlds: new AlbumWorlds(d.district), frame: null };
      this.saloon = new AlbumSaloon(d, c.street!.camera);
      this.returnWalk = new ReturnWalk(d, c.sight);
      this.travelers = new AlbumTravelers(d);
      this.rail = new AlbumRail(
        d,
        this.library,
        this.conductor,
        this.saloon,
        (k) => this.command(k),
        () => this.sound.balance(),
      );
      this.stereo = new Stereo(this.library,this.conductor,this.saloon.cabinets.stereo.dial,{
        clear:()=>c.releaseControls(),
        wake:()=>this.sound.wake(),
        mute:()=>c.songMute(),
        muted:()=>this.sound.muted,
        adjust:()=>this.sound.balance(),
        shelf:n=>this.open(n),
        inside:()=>c.page==='inside',
        selected:()=>this.saloon?.cabinets.stereo.resumeTour(),
        click:pitch=>this.sound.fx('button',pitch),
      });
      this.passage = {
        line:()=>this.saloon!.cabinets.stereo.promenade.enter(this.conductor?.departure||this.frame?.number),
        tune:()=>this.tune(),
        frame:()=>this.frame,
        select:n=>this.stereo?.choose(n),
        windowSeat:()=>{
          c.returned();
          if (this.active && c.live) {
            if (!this.saloon?.seated) this.seat();
            this.watch('auto');
          }
        },
      };
      c.cab.root.classList.add('night-service');
    }
    // Closing a paused library keeps the driver in the log. Choosing a
    // record intentionally resumes that exact duty at the frozen position.
    this.resuming = !radio && (attach || !first);
    if (this.resuming) c.showConsole();
    this.unfreeze();
    if (!radio) this.sound.wake();
    // Fit the boarding guest during dispatch, off the first musical downbeat.
    if (first) this.travelers?.prepare(q.number);
    const p = this.conductor!;
    const wasSeat = this.saloon!.seated;
    if (q.role === 'seat' && !wasSeat) this.seat();
    else if (q.role === 'seat' && attach) this.watch('auto');
    if (!radio && q.role === 'drive') {
      this.command('wheel');
      if (attach) c.view = 0;
    }
    if (immediate && first && !attach) {
      c.duty!.startAboard();
      this.saloon!.cabinets.stereo.reveal();
      this.travelers?.startAboard(this.library.track(q.number));
    }
    // Changing seats on the current recording must not return it to bar one.
    if (q.from === 0 && p.keepPlaying(q.number, q.mode)) return;
    const lead = first ? (q.role === 'seat' ? 6.2 : 3.2) : !wasSeat && q.role === 'seat' ? 4 : 0;
    p.select(q.number, q.mode, q.from, immediate ? 0 : lead, q.resume);
    if (q.mix) p.arrange(q.mix.songs.slice(1), q.mix.gap);
  }
  private seat(side?: -1 | 1, join = false) {
    const saloon = this.saloon;
    if (!saloon) return;
    const friend = !side && saloon.invitation;
    const near = this.travelers?.companion;
    const placed = friend
      ? saloon.seat(friend.seat.x < 0 ? -1 : 1, friend.seat, join ? friend : undefined)
      : side
        ? saloon.seat(side, near)
        : saloon.seat(-1, near) || saloon.seat(1, near);
    if (placed) this.city.windowRide();
    else this.rail?.say('Wait for a free window seat or finish boarding.');
  }
  walkBack() {
    const c = this.city,
      d = c.duty;
    if (!c.live || !d || d.relief.position !== 'aisle') return;
    if (d.relief.exitRequested || d.foot.walk.active) return;
    if (!this.returnWalk?.begin()) this.rail?.say('Finish stepping into the aisle or press B to drive now.');
  }
  private watch(where: 'auto' | 'screen' | 'window' | 'free' | 'film') {
    if (this.saloon?.seated && !this.saloon.look(where))
      this.rail?.say('TV seats are full. Move back a row when a seat opens.');
  }
  private command(key: string) {
    const c = this.city;
    const d = c.duty;
    if (!d || !this.active || !c.live) return;
    this.sound.wake();
    const aisle=this.saloon?.cabinets.stereo;
    if (key==='turn'){
      if(aisle?.showing)aisle.dismiss();
      else aisle?.reveal(true);
      return;
    }
    if(key==='arcade')return c.onBoard('arcade');
    if(key!=='radio')aisle?.dismiss();
    if (key === 'shelf') this.open();
    else if (key === 'radio') this.tune();
    else if (key === 'rear') c.act('rear');
    else if (key === 'map') c.act('map');
    else if (key === 'retry') {
      const p=this.conductor!;
      if (p.frame?.preview) p.select(p.frame.number,'all');
    }
    else if (key === 'shutter') c.act('shutter');
    else if (key === 'signoff' && d.canStay) c.act('finish-ride');
    else if (key === 'stand') {
      // A late tap after standing must not trigger the front step or doors.
      if (d.foot.sitting && d.relief.position === 'aisle') c.act('doors');
    } else if (key === 'wheel') {
      if (d.relief.position === 'aisle') c.act('bags');
    } else if (key === 'walk') this.walkBack();
    else if (key === 'switch' || (key === 'guest' && this.saloon?.invitation)) this.seat(undefined, true);
    else if (key === 'lighter') this.seat((d.foot.passengerSeat?.x ?? 0) < 0 ? 1 : -1);
    else if (key === 'film') this.watch(this.saloon?.looking === 'film' ? 'auto' : 'film');
    else if (key === 'guest') this.saloon?.look(this.saloon.looking === 'guest' ? 'detail' : 'guest');
    else if (key === 'auto' || key === 'screen' || key === 'window' || key === 'free') this.watch(key);
  }
  before(dt: number) {
    if (this.request && this.city.live) this.requestStop();
    const d = this.city.duty,
      p = this.conductor;
    if (!d || !p) return;
    p.update(
      dt,
      !d.foot.walk.active &&
        d.relief.position !== 'street' &&
        !d.relief.exitRequested &&
        !d.voyage.active &&
        (this.city.live || this.city.page === 'inside'),
    );
    d.voyage.performance!.frame = p.frame;
  }
  after(dt: number, reduced: boolean, clean: boolean) {
    const c = this.city;
    if (!this.conductor) return;
    this.travelers!.update(this.frame, dt, reduced, this.conductor.platform);
    this.conductor.arrived(this.travelers!.guest?.number);
    this.returnWalk?.after(reduced, () => c.act('bags'));
    const last = this.library.log.complete.at(-1);
    // Leave the timetable uncovered whenever Evelyn takes the wheel.
    const laidOut = c.duty!.relief.operating;
    if (last) {
      this.slip ??= new TicketClip(c.duty!.model, this.library);
      this.slip.update(last, dt, reduced, !this.answered, laidOut);
    }
    this.answered = true;
    if (!this.wish && this.frame?.number === 119) this.wish = new Dandelion(c.duty!.model);
    this.wish?.update(this.frame, this.travelers!.guest, reduced, this.slip && laidOut ? relief : 0);
    this.saloon!.update(
      this.frame,
      dt,
      reduced,
      this.conductor.outlook,
      this.travelers!.guest,
      this.conductor.currentShot,
      this.conductor.intervalBoard,
      this.wish?.subject,
      this.conductor.farewell,
    );
    c.cab.root.classList.toggle('night-on', this.playing);
    c.cab.root.classList.toggle('night-seated', this.saloon!.seated);
    const aisle=this.saloon!.cabinets.stereo;
    aisle.advance(dt,c.live&&this.saloon!.seated,clean||this.stereo?.open===true||this.guide.open);
    this.stereo?.update();
    this.rail!.step(dt, c.live, clean || !!this.stereo?.open || this.guide.open, reduced);
  }
  hide() {
    this.saloon?.cabinets.stereo.dismiss();
    this.guide.close();
    this.stereo?.close();
    this.rail?.hide();
    this.conductor?.flush();
  }
  end() {
    this.guide.close();
    this.request = undefined;
    if (!this.conductor) return;
    this.returnWalk?.cancel();
    this.returnWalk = undefined;
    this.stereo?.dispose();
    this.stereo = undefined;
    this.passage = undefined;
    this.conductor.dispose();
    this.wish?.dispose();
    this.wish = undefined;
    this.slip?.dispose();
    this.slip = undefined;
    this.answered = false;
    this.travelers?.dispose();
    this.travelers = undefined;
    this.saloon?.dispose();
    this.rail?.dispose();
    this.conductor = undefined;
    this.rail = undefined;
    this.saloon = undefined;
    this.city.cab.root.classList.remove('night-service', 'night-seated', 'night-on');
    if (this.route) {
      this.city.sky = this.route.sky;
      this.city.selected = this.route.line;
      this.city.pattern = this.route.pattern;
      this.route = undefined;
    }
  }
}
