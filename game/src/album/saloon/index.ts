import type { CanvasTexture, Object3D, PerspectiveCamera } from 'three';
import type { Seat } from '../../bus/model';
import { settle } from '../../bus/cloth';
import { approach, smooth } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import type { Guest } from '../travelers';
import type { AlbumFrame, IntervalBoard, Farewell } from '../types';
import { PictureShow } from './picture';
import type { Shot } from './cuts';
import type { Paper } from './pocket';
import { Aisle } from './aisle';
import { Cabinets } from './cabinet';
import { SeatRide, type Look } from './ride';
import { screenFor, windowSeat } from './screens';

export { screenFor, screens } from './screens';
export type { Look } from './ride';

export class AlbumSaloon {
  readonly film: PictureShow;
  follow = true;
  private directing = false;
  readonly cabinets: Cabinets;
  private readonly aisle: Aisle;
  private ride?: SeatRide;
  private aboard?: Guest;
  private reserved = false;
  private loaded?: Seat;
  private pressure = 0;
  private delivered?: CanvasTexture;
  private disposed = false;
  constructor(
    private readonly duty: Duty,
    private readonly camera?: PerspectiveCamera,
  ) {
    if (duty.foot.aisleView instanceof Aisle) duty.foot.aisleView.end();
    this.film = new PictureShow(duty);
    this.cabinets = new Cabinets(duty.model);
    this.cabinets.city(duty);
    this.aisle = new Aisle(duty, () => this.dispose());
    duty.foot.aisleView = this.aisle;
  }

  get seated() {
    return !this.disposed && this.duty.foot.sitting;
  }

  private get current() {
    return this.duty.foot.seatGuide === this.ride ? this.ride : undefined;
  }

  get looking(): Look | 'film' {
    return this.directing && this.current?.looking === 'auto' ? 'film' : (this.current?.looking ?? 'free');
  }

  focus(camera:PerspectiveCamera,x:number,y:number) {
    if(!this.film.cutaway&&!this.duty.relief.exitRequested)return this.cabinets.focus(this.current,camera,x,y);
  }

  hold(flip:boolean,commit:()=>void) {
    return this.current&&this.cabinets.pocket.grip(this.current,flip,commit);
  }

  transfer(hit:Paper) {
    const sheet=this.cabinets.pocket;
    if(!this.current?.inPlace)return;
    if(hit==='take-guide'){
      sheet.take(this.current);
      if(sheet.active)this.look('guide');
    } else if(sheet.active||sheet.chosen){
      if(hit==='flip-guide')sheet.reverse=!sheet.reverse;
      else if(hit==='stow-guide')sheet.drop();
      else return sheet.punch(hit);
    }
  }

  get neighbor() {
    return this.current?.neighbor;
  }
  get settledNeighbor() {
    return this.current?.inPlace ? this.neighbor : undefined;
  }
  // Offer a specific place only if its aisle passenger is here and
  // the window hasn't been assigned to a different rider on this tick.
  get invitation() {
    const guest = this.aboard;
    if (!guest || this.neighbor || this.disposed || this.duty.relief.exitRequested) return;
    if (this.current && !this.current.inPlace) return;
    const { seat } = guest;
    const window = this.duty.model.seats.find(
      (p) =>
        p.z === seat.z &&
        p.x * seat.x > 0 &&
        Math.abs(p.x) > 0.7 &&
        !p.taken && !p.stowed &&
        (!p.visitor || p === this.duty.foot.passengerSeat),
    );
    return window ? guest : undefined;
  }
  get outside() {
    return this.film.cutaway || (this.current?.outside ?? this.seated);
  }

  seat(side?: -1 | 1, near?: Seat, joining?: Guest) {
    if (this.disposed) return false;
    const { foot, model } = this.duty;
    const place = windowSeat(model.seats, foot.passengerSeat, side, near);
    return place ? this.sit(place,joining) : false;
  }

  // A direct choice holds the actual seat, even at the front wheel
  // arches. A request for a window still uses the television sightlines.
  sit(place:Seat,joining?:Guest) {
    const { foot, model } = this.duty;
    if(this.disposed || place.taken || place.stowed || (place.visitor && place!==foot.passengerSeat))return false;
    if (place === this.current?.seat) return this.look('auto');
    const view = new SeatRide(this.duty, place, this.aisle, this.camera, this.current);
    if (joining && !this.directing) view.join(joining, this.current?.looking);
    const borrowed = foot.passengerSeat === place;
    const atWheel = !this.duty.relief.operating;
    if (!foot.reserveWindow(view)) return false;
    if (atWheel) model.giveGrip();
    this.aisle.handover();
    this.ride = view;
    this.reserved = !borrowed;
    return true;
  }

  private load(dt:number,reduced:boolean){
    const foot=this.duty.foot;
    const s=foot.passengerSeat;
    if(this.loaded&&(this.loaded.taken||s&&s!==this.loaded)){
      if(!this.loaded.taken)settle(this.loaded);
      this.loaded=undefined;
      this.pressure=0;
    }
    if(s&&!s.taken)this.loaded=s;
    const place=this.loaded;
    if(!place)return;
    // A reader can lean up to 13 cm to see the screen without leaving
    // the pan. Let the load follow their hips and the shift follow the lean.
    const weight=s?smooth(.26,.14,Math.abs(foot.x-s.x))*smooth(1.86,1.75,foot.y):0;
    this.pressure=approach(this.pressure,weight,reduced?1:dt*(s?8:5));
    const brace=smooth(.07,.163,place.z-foot.z);
    const left=(foot.x-place.x)/.203;
    settle(place,this.pressure,this.pressure*(.96-.32*brace),this.pressure*Math.max(-.68,Math.min(.68,left)));
    if(!s&&!this.pressure)this.loaded=undefined;
  }

  look(where: Look | 'film') {
    const foot = this.duty.foot;
    const seat = foot.passengerSeat;
    if (!this.seated || !seat || ((where === 'guest' || where === 'detail') && !this.neighbor)) return false;
    if (!this.current) {
      if (where === 'free') return true;
      if (seat.z <= screenFor(seat).z) {
        // The folding chairs face the road ahead of the first receiver.
        // Only an explicit viewing command gives up the original seat.
        if (!this.seat()) return false;
      } else {
        const view = new SeatRide(this.duty, seat, this.aisle, this.camera);
        if (!foot.reserveWindow(view)) return false;
        this.ride = view;
        this.reserved = false;
      }
    }
    if (where === 'guest' && this.looking !== 'guest') this.neighbor?.acknowledge();
    this.directing = where === 'film';
    this.current?.look(where === 'film' ? 'auto' : where);
    return true;
  }

  update(
    frame: AlbumFrame | null,
    dt: number,
    reduced: boolean,
    outlook?: number,
    guest?: Guest,
    shot?: Shot,
    upcoming?: IntervalBoard,
    seed?: Object3D,
    card?: Farewell,
  ) {
    if (this.disposed) return;
    this.aisle.handover();
    if (!this.delivered && this.duty.foot.walk.active) {
      const mail = this.duty.voyage.performance?.worlds.outing?.souvenir?.();
      if (mail) {
        this.delivered = mail;
        this.duty.model.setPostcard(mail);
      }
    }
    this.aboard = guest;
    this.load(dt,reduced);
    this.cabinets.buttons.update(this.duty,dt,reduced);
    this.current?.visit(guest);
    this.cabinets.reading(this.current,dt,reduced);
    const transfer=this.cabinets.pocket.step(this.current,dt,reduced,this.duty.clock);
    this.current?.listen(frame, dt, reduced, outlook);
    if (!this.seated || this.current?.looking !== 'auto' || reduced) this.directing = false;
    this.film.update(frame, this.directing && this.current?.inPlace ? shot : undefined, guest, seed);
    if (frame) this.cabinets.update(frame, dt, reduced, this.follow);
    else this.cabinets.city(this.duty, upcoming, card, dt, reduced);
    return transfer;
  }

  dispose() {
    if (this.disposed) return;
    if (this.ride) this.duty.foot.releaseWindow(this.ride, this.reserved);
    if(this.loaded&&!this.loaded.taken)settle(this.loaded);
    this.loaded=undefined;
    this.film.update(null, undefined);
    if (this.delivered) {
      this.duty.model.setPostcard(null);
      this.delivered.dispose();
      this.delivered = undefined;
    }
    this.aisle.restore();
    if (this.duty.foot.aisleView === this.aisle) this.duty.foot.aisleView = undefined;
    this.cabinets.dispose();
    this.aboard = undefined;
    this.disposed = true;
  }
}
