import { RecordPlayer, buildFrame, type DiscPort } from './clock';
import { NightQueue, runningOrder, sideFor, sides, type Programme, type Gap } from './sequence';
import type { Library, Cut } from './library';
import { activeShot, edit, arrivalEdit, type Shot } from './saloon/cuts';
import { passages, vista } from './saloon/glances';
import type { AlbumFrame, IntervalBoard, Farewell } from './types';
type Place = { name: string; accent: string };
type Request = {
  revision: number;
  number: number;
  from: number;
  delay: number;
  joining?: boolean;
  cut?: Cut;
  abort: AbortController;
};
const countIn = (t: number) => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};

/** The conductor owns the performance, never the coach. Crossing a terminal,
 * changing seats or switching camera leaves the master clock alone. */
export class Conductor {
  readonly queue = new NightQueue();
  private library: Library;
  private player: RecordPlayer;
  private port: DiscPort | null;
  private place: (id: string) => Place;
  private pending?: Request;
  private cut?: Cut;
  private views: ReturnType<typeof passages> = [];
  private editList: Shot[] = [];
  private seatedAt?: number;
  // The seat assignment happens at the front door. Wait until the rider
  // has actually sat down before scheduling a later scene for their prop.
  arrived(number?: number) {
    if (this.seatedAt !== undefined || !this.cut || !this.frame || number !== this.activeNumber) return;
    this.seatedAt = this.frame.time;
    this.editList = arrivalEdit(this.editList, number, this.seatedAt, this.player.duration);
  }
  get currentShot() {
    return this.cut && this.frame ? activeShot(this.editList, this.frame.time) : undefined;
  }
  private alignment = Number.NaN;
  /** Take in the city between tracks, then settle on the TV before the next departure. */
  get outlook() {
    if (this.farewell) return 0;
    if (this.inTown) return this.rest > 0 ? countIn((this.rest - 0.42) / 2.4) : 1;
    if (!this.cut || !this.frame) return 0;
    return vista(this.views, this.frame.time);
  }
  private alreadyHeard = false;
  private posted?: Farewell;
  private onAir = 0;
  get farewell() {
    return this.inTown ? this.posted : undefined;
  }
  private last = 0;
  private lastSave = 0;
  private capturedAt = Number.NaN;
  private held = false;
  private retired = false;
  private tail?: { frame: AlbumFrame; age: number };
  private entry = 0;
  private enterFromSeek = false;
  private activeNumber = 0;
  private medium = 0;
  private planned = '';
  ready: Promise<void> = Promise.resolve();
  frame: AlbumFrame | null = null;
  rest = 0;
  warning = '';
  revision = 0;
  constructor(library: Library, port: DiscPort | null, place: (id: string) => Place, filmClock = false) {
    this.library = library;
    this.place = place;
    this.port = port;
    this.player = new RecordPlayer(port, filmClock);
  }
  get sleeve() {
    return this.library.log;
  }
  get current() {
    return this.queue.current;
  }
  /** What the listener will hear after closing the shelf. During
   * city intervals the transport still remembers the previous disc. */
  get departure() {
    return this.pending?.number ?? (this.rest > 0 ? this.queue.next : null) ?? this.current;
  }
  get waiting() {
    return !!this.pending;
  }
  get inTown() {
    return !this.pending && !this.cut && !this.tail;
  }
  get outputStalled() {
    return this.player.blocked;
  }
  get performing() {
    return this.player.active;
  }
  /** Snapshot attached to this performance, even while the next one loads. */
  get text() {
    return this.performing ? this.cut?.cap : undefined;
  }
  get paused() {
    return this.held;
  }
  get eta() {
    return this.pending ? Math.ceil(this.pending.delay) : Math.ceil(this.rest);
  }
  get nextRecord() {
    return this.pending?.number ?? this.queue.next;
  }
  /** Give the next guest a chance at the last regular stop. Carry the
   * invitation through decoding, never through a skip to a different song. */
  get platform() {
    if (this.retired || this.frame) return;
    const n = this.rest > 0 && this.rest <= 18 ? this.queue.next : this.pending?.joining ? this.pending.number : 0;
    if (n) return this.library.track(n);
  }
  private interlude?: IntervalBoard;
  /** During an ordinary street interval the screens retain stop information.
   * The footer names the next ride without advancing or rebuilding the queue. */
  get intervalBoard() {
    if (this.frame || this.retired || (!this.pending && !this.rest)) return;
    const n = this.nextRecord;
    if (!n || !this.library.track(n)) return;
    const wait = this.eta;
    const scenery = !this.library.has(n);
    const a = this.interlude;
    if (a && a.number === n && a.wait === wait && a.paused === this.paused && a.scenery === scenery) return a;
    const song = this.library.track(n);
    this.interlude = { number: n, title: song.titleEn || song.title, wait, scenery, paused: this.paused };
    return this.interlude;
  }
  get blocked() {
    return !!this.port && this.port.context.state === 'suspended' && this.performing && !this.paused;
  }

  private plan(number: number, mode: Programme, keep = false, side = number) {
    let pool = this.library.available;
    const playable = pool.length > 0;
    if (!playable || mode === 'tour') pool = this.library.list.map((t) => t.number);
    if (mode === 'all') pool = sides.flatMap((s) => s.tracks).filter((n) => pool.includes(n));
    if (mode === 'side') pool = (sides[sideFor(side)]?.tracks ?? []).filter((n) => pool.includes(n));
    if (mode === 'favourites') pool = this.sleeve.hearts.filter((n) => pool.includes(n));

    // A listener's mix is stored in the pending order, independent of changes
    // to the catalogue, favourites or original sleeve.
    if (mode === 'mix') pool = [];
    const version = mode + ':' + pool.join(',');
    // Opening the sleeve over a running record preserves manual requests,
    // shuffled order and previous-track history when the pool is unchanged.
    if (keep && mode === 'favourites' && this.queue.mode === mode) {
      this.queue.reviseFavourites(pool);
      this.planned = version;
    } else if (!keep || this.planned !== version) {
      this.queue.plan(number, mode, pool);
      this.planned = version;
    }
  }
  favouritesChanged() {
    if (this.queue.mode !== 'favourites') return;
    const old = this.rest > 0 ? this.queue.next : null;
    this.plan(this.current, 'favourites', true);
    if (old && !this.queue.next) {
      this.rest = 0;
      this.sleeve.clearStop(old);
    }
    this.revision++;
  }
  canKeep(number: number, mode: Programme = this.queue.mode) {
    if (this.pending)
      return (
        this.pending.number === number &&
        mode === this.queue.mode &&
        this.pending.revision === this.library.revision(number)
      );
    if (this.rest > 0) return this.queue.next === number && mode === this.queue.mode;

    return (
      this.current === number &&
      this.activeNumber === number &&
      this.performing &&
      this.medium === this.library.revision(number) &&
      this.library.has(number) === !this.frame?.preview
    );
  }
  keepPlaying(number: number, mode: Programme) {
    if (!this.canKeep(number, mode)) return false;
    if (!this.cut) {
      if (this.paused) this.play();
      return true;
    }
    this.plan(number, mode, true, this.queue.sideHome ?? number);
    this.cut.cap = this.library.cap(number);
    this.alignment = Number.NaN;
    if (this.paused) this.play();
    else this.snapshot();
    this.revision++;
    return true;
  }
  select(number: number, mode: Programme = 'once', from = 0, lead = 0, resume = false) {
    if (this.retired || !this.library.track(number)) return;
    const saved = resume && this.sleeve.mark?.number === number ? this.sleeve.resumeOrder : undefined;
    const carry = mode === 'mix' && !saved && this.queue.mode === 'mix' ? this.queue.snapshot() : undefined;
    this.retreat();
    this.plan(number, mode, false, saved?.mode === mode ? (saved.source[0] ?? number) : number);
    if (carry)
      this.queue.arrange(
        carry.bag.filter((n) => n !== number),
        carry.gap!,
      );
    if (saved) {
      const available = mode === 'tour' ? this.library.list.map((x) => x.number) : this.library.available;
      if (mode === 'favourites' && saved.mode === mode) {
        this.queue.plan(number, mode, saved.source);
        if (this.queue.restore(saved, available)) this.favouritesChanged();
        else this.plan(number, mode);
      } else this.queue.restore(saved, available);
    }
    this.request(number, from, lead);
  }
  private request(number: number, from = 0, lead = 0) {
    if (this.retired || !this.library.track(number)) return;
    this.posted = undefined;
    this.pending?.abort.abort();
    this.warning = '';
    this.rest = 0;
    this.held = false;
    const order: Request = {
      revision: this.library.revision(number),
      number,
      from,
      delay: Math.max(0, lead),
      abort: new AbortController(),
    };
    this.pending = order;
    this.revision++;
    this.ready = this.library
      .cut(number, this.port?.context ?? null, order.abort.signal)
      .then((cut) => {
        if (this.pending === order) order.cut = cut;
      })
      .catch((err) => {
        if (this.pending !== order || this.retired) return;
        const warning =
          err instanceof Error && !('code' in err)
            ? err.message
            : 'Could not read this recording. Showing the route only.';
        order.cut = { cap: this.library.cap(number), buffer: null, length: this.library.length(number), warning };
      });
  }
  private start(order: Request) {
    const cut = order.cut!;
    this.pending = undefined;
    this.cut = cut;
    this.alignment = Number.NaN;
    this.activeNumber = order.number;
    this.alreadyHeard = this.sleeve.finished(order.number);
    this.seatedAt = undefined;
    this.medium = order.revision;
    this.warning = cut.warning ?? '';
    this.last = Math.max(0, order.from < cut.length - 0.05 ? order.from : 0);
    this.lastSave = 0;
    this.capturedAt = Number.NaN;
    this.enterFromSeek = this.last > 0;
    this.entry = 0;
    this.player.load(cut.buffer, cut.length, this.last, true, cut.trim);
    this.snapshot();
    this.revision++;
  }
  private snapshot() {
    if (!this.cut) return;
    const track = this.library.track(this.activeNumber);
    const shift = this.sleeve.offset(this.activeNumber);
    if (this.alignment !== shift) {
      this.alignment = shift;
      const cues = this.cut.cap?.cues ?? [];
      this.views = passages(this.activeNumber, this.player.duration, cues, shift);
      this.editList = edit(this.activeNumber, this.player.duration, cues, shift);
      if (this.seatedAt !== undefined)
        this.editList = arrivalEdit(this.editList, this.activeNumber, this.seatedAt, this.player.duration);
    }
    const f = buildFrame(track, this.cut.cap, this.cut.energy, this.player, this.place(track.id), shift);
    if (this.enterFromSeek) f.blend = Math.min(f.blend, countIn(this.entry / 3.6));
    this.frame = f;
  }
  private heardUntil(t: number) {
    if (!this.player.preview && this.last < t)
      this.sleeve.heard(this.activeNumber, this.last, t, this.player.duration);
    this.last = t;
  }
  flush() {
    if (this.cut) {
      // On a tab close or pause, audio can be ahead of the last simulation
      // callback. The stored mark and the heard range must share a sample.
      const t = this.player.time;
      this.heardUntil(t);
      // AudioContext.suspend is asynchronous. A last render quantum can
      // land after pause. Count that sound without retaking Continue from
      // a newer ride on pagehide. A user seek resets the sample explicitly.
      if (!(
        this.port?.context.state === 'suspended' &&
        t > this.capturedAt &&
        t - this.capturedAt < 0.15 &&
        t < this.player.duration
      )) {
        this.sleeve.bookmark(this.activeNumber, t, this.player.duration, this.player.preview, this.queue);
        this.capturedAt = t;
      }
    } else if (
      this.pending &&
      this.library.has(this.pending.number) &&
      this.port &&
      (!this.pending.cut || this.pending.cut.buffer)
    ) {
      // A deliberate departure survives closing during boarding. This is
      // a bookmark, never credit for having heard or visited anything.
      const { number, from, cut } = this.pending;
      const duration = cut?.length ?? this.library.length(number);
      this.sleeve.bookmark(number, from < duration - 0.05 ? from : 0, duration, false, this.queue);
    } else if (this.rest > 0 && this.queue.next && this.library.has(this.queue.next))
      this.sleeve.atStop(this.queue, this.library.length(this.queue.next));
    this.sleeve.flush();
  }
  private retreat(smooth = true) {
    this.posted = undefined;
    this.flush();
    this.pending?.abort.abort();
    this.pending = undefined;
    if (smooth && this.cut && this.frame && this.frame.blend > 0.005) {
      this.tail = { age: 0, frame: { ...this.frame, cue: null, next: null, energy: 0 } };
    }
    this.cut = undefined;
    this.held = false;
    this.player.stop();
    this.frame = null;
    this.rest = 0;
    this.warning = '';
    if (!smooth) this.tail = undefined;
    this.revision++;
  }
  private complete() {
    const n = this.activeNumber;
    const candidate = !this.alreadyHeard && !this.player.preview;
    this.retreat(false);
    // A stamp can be earned by joining two partial listens. Wait for the
    // natural end of the record before touching a single line on the TV.
    if (candidate && this.sleeve.finished(n)) {
      const set = sideFor(n);
      const stamps = sides[set].tracks.map((number) => (this.sleeve.finished(number) ? number : 0));
      const count = this.sleeve.complete.length;
      const kind =
        count === runningOrder.length ? 'album' : count === 1 ? 'first' : stamps.every(Boolean) ? 'set' : undefined;
      if (kind) {
        this.posted = { kind, set, stamps };
        this.onAir = kind === 'album' ? 14 : 9;
      }
    }
    if (this.queue.next) {
      this.rest = this.queue.rest();
      this.flush();
    }
  }
  next() {
    const called = this.platform?.number;
    this.retreat();
    const n = this.queue.proceed();
    if (n) {
      this.request(n);
      if (called === n && this.pending) this.pending.joining = true;
    }
  }
  previous() {
    if (this.performing && this.player.time > 5) {
      this.seek(0);
      return;
    }
    if (this.current) {
      this.retreat();
      this.request(this.queue.previous());
    }
  }
  home() {
    this.retreat();
    // Keep the edition's actual pool, so the first request from the
    // street saves the same restorable order as a single-disc selection.
    this.plan(0, 'once');
  }
  arrange(songs: readonly number[], gap: Gap) {
    if (this.retired) return;
    const stop = this.rest > 0 ? this.queue.next : null;
    this.queue.arrange(songs, gap);
    this.planned = 'mix:';
    if (stop && !songs.length) {
      this.sleeve.clearStop(stop);
      this.rest = 0;
    }
    // A wait already in progress belongs to the previous song. Don't
    // restart it. Use the new spacing from the next transition onwards.
    if (!this.cut && !this.pending && !this.rest && songs.length) this.rest = 6;
    this.flush();
    this.revision++;
  }
  putNext(n: number) {
    if (!this.library.track(n)) return;
    this.queue.putNext(n);
    // A fading world is still visible, but the deck is already idle. Arm
    // its next departure even when the fade is frozen by the open shelf.
    if (!this.cut && !this.pending && !this.rest) this.rest = 6;
    this.flush();
    this.revision++;
  }
  /** On a finished single or set the same button starts that record
   * from the beginning. At other times it holds playback or the next departure. */
  get canReplay() {
    return this.inTown && !this.rest && !!this.current && !this.retired;
  }
  transport() {
    if (this.retired) return;
    if (this.canReplay) this.request(this.current);
    else if (this.paused) this.play();
    else if (this.performing || this.rest || this.waiting) this.pause();
  }
  pause() {
    if (this.retired) return;
    this.held = true;
    this.player.pause();
    this.snapshot();
    this.flush();
    this.revision++;
  }
  play() {
    if (this.retired) return;
    this.held = false;
    this.player.play();
    this.snapshot();
    this.revision++;
  }
  seek(sec: number) {
    if (!this.performing || !Number.isFinite(sec)) return;
    this.heardUntil(this.player.time);
    const target = Math.max(0, Math.min(sec, this.player.duration - 0.01));
    if (this.seatedAt !== undefined && target < this.seatedAt) {
      this.seatedAt = 0;
      this.alignment = Number.NaN;
    }
    this.capturedAt = Number.NaN;
    this.player.seek(target);
    this.last = target;
    this.enterFromSeek = false;
    this.snapshot();
    this.flush();
    this.revision++;
  }
  update(dt: number, aboard: boolean) {
    if (this.retired) return;
    if (this.tail) {
      this.tail.age += dt;
      this.frame = { ...this.tail.frame, blend: this.tail.frame.blend * (1 - countIn(this.tail.age / 1.65)) };
      if (this.tail.age < 1.65) return;
      this.tail = undefined;
      this.frame = null;
    }
    if (this.cut) {
      this.player.advance(dt);
      this.entry += dt;
      this.snapshot();
      const f = this.frame!;
      if (f.blend >= 0.8) this.sleeve.watched(f.number);
      this.heardUntil(f.time);
      this.lastSave += dt;
      if (this.lastSave >= 7) {
        this.flush();
        this.lastSave = 0;
      }
      if (this.player.ended) this.complete();
      return;
    }
    if (this.held || !aboard) return;
    if (this.posted && (this.onAir -= dt) <= 0) this.posted = undefined;
    if (this.rest > 0) {
      if (dt >= this.rest) this.next();
      else this.rest -= dt;
    }
    if (this.pending) {
      this.pending.delay = Math.max(0, this.pending.delay - dt);
      if (this.pending.delay || !this.pending.cut) return;
      this.start(this.pending);
    }
  }
  dispose() {
    this.retired = true;
    this.retreat(false);
  }
}
