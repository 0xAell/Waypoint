/** The first-person seat remains the ground truth. This optional director
 * borrows the camera only between cuts. It never moves a body, a passenger,
 * the bus or the record clock, even at a stop or a terminal. */
import { Vector3, type Object3D, type PerspectiveCamera } from 'three';
import { clamp, smooth } from '../../core/math';
import { elevation, FIFTH } from '../../manhattan/line';
import type { Duty } from '../../manhattan/duty';
import { plots, type Lot } from '../worlds/world';
import { reedFocus, reedLot } from '../worlds/river-lots';
import type { AlbumFrame } from '../types';
import type { Guest } from '../travelers';
import type { Shot } from './cuts';
import { framing } from './inserts';
import { FlockLens } from './flock';
import { StreetLens } from './street-lens';
import { focus, present } from './landmarks';
import markers from './sights.json';

const start = plots.find((p) => p.i === 95 && p.lane === 1)!;
const tilt = new Vector3(0, 1, 0);
const widthAngle = (y: number, x: number) => (Math.atan2(y, x) * 360) / Math.PI;
type FilmLens = { focus: number; iris: number; vignette: number };
type Portrait = { subject: Vector3; station: Vector3; width: number; side: number };
type Near = { x: number; z: number; v: number; yaw: number };

/** A world repeats its art on lots along the three itineraries. Book one
 * at the beginning of the shot. A changing nearest lot would whip across
 * the road in the middle of the move. Reflect the *pose* at an opposite
 * curb so that the front of an asymmetric prop still faces the camera. */
export function portrait(n: number, street: Near, span: number): Portrait | undefined {
  const q = markers[n - 1];
  if (!q || q.length < 12) return;
  const reach = clamp(street.v * span * 0.46, 0, 47);
  const x = street.x - Math.sin(street.yaw) * reach;
  const z = street.z - Math.cos(street.yaw) * reach;
  const nearest = (reeds: boolean) => {
    let best: Lot | undefined,
      dist = 152 ** 2;
    for (const block of plots) {
      if (!(reeds ? reedLot(block) : present(n, block))) continue;
      const d = (block.centre - x) ** 2 + (block.z - z) ** 2;
      if (d < dist || (d === dist && block.sign === 1)) {
        dist = d;
        best = block;
      }
    }
    return best;
  };
  const best = nearest(false);
  if (!best) {
    if (n !== 75) return;
    const bank = nearest(true);
    if (!bank) return;
    // Stay on the river side of the pavement lamps. Leave the waterline
    // in frame as the lens trucks past the bow of the reed.
    const { x, y, z } = reedFocus(bank);
    const side = bank.sign;
    const subject = new Vector3(x, y, z);
    const station = new Vector3(x - side * 8.07, elevation(z + side * 1.51) + 2.98, z + side * 1.51);
    return { subject, station, width: 9.94, side };
  }
  const [, sx, sz, sy, width, cx, cy, dz, zoom, hx, hy, hz] = q;
  const reference = focus(n, start, q);
  const centre = focus(n, best, q);
  const side = best.sign;
  // Allow the trees, boats and calendar leaves to shift along their verge.
  const anchor = best.z + side * (centre.z - best.z - (reference.z - start.z));
  const relative = (X: number, Y: number, Z: number) =>
    new Vector3(
      best.centre + side * (X - FIFTH),
      elevation(anchor + side * (Z - start.z)) + Y,
      anchor + side * (Z - start.z),
    );
  const subject = relative(sx + hx * width, sy + hy * width, sz + hz * width);
  const station = relative(cx, Math.max(1.7, cy), -2941.4 + dz);
  // Above an active traffic lane leave room for the roof of another bus.
  if (Math.abs(cx - FIFTH) < 8.1) station.y = Math.max(station.y, elevation(station.z) + 3.53);
  return { subject, station, width: width * zoom, side };
}

export class PictureShow {
  private shot?: Shot;
  private subject?: Portrait;
  private person?: Guest;
  private seed?: Object3D;
  private u = 0;
  private inDetail = false;
  private number = -1;
  private prev = -1;
  private target = new Vector3();
  private distance = new Vector3();
  private lens: FilmLens = { focus: 12, iris: 0.06, vignette: 0.14 };
  private photographed = false;
  private flight = new FlockLens();
  private street = new StreetLens();
  shotName?: Shot['kind'] | 'detail';
  get optics() {
    return this.photographed ? this.lens : undefined;
  }
  get cutaway() {
    return !!this.shot;
  }
  constructor(private readonly duty: Duty) {}

  update(frame: AlbumFrame | null, shot: Shot | undefined, guest?: Guest, seed?: Object3D) {
    this.photographed = false;
    // A change of record does not teleport someone off a moving bus.
    // Their face and prop still belong to the previous performance.
    if (guest?.number !== frame?.number) guest = undefined;
    this.seed = seed;
    if (!frame || !shot) {
      this.flight.release();
      this.shot = undefined;
      this.subject = undefined;
      this.person = undefined;
      this.shotName = undefined;
      this.inDetail = false;
      this.prev = -1;
      return;
    }
    const insert = shot.detail;
    const inDetail = !!insert && frame.time >= insert.start && frame.time < insert.end;
    if (
      this.shot !== shot ||
      this.inDetail !== inDetail ||
      this.number !== frame.number ||
      Math.abs(this.prev - frame.time) > 0.75
    ) {
      this.inDetail = inDetail;
      this.number = frame.number;
      this.shot = shot;
      this.shotName = shot.kind;
      this.subject = undefined;
      this.person = undefined;
      this.flight.release();
      if (shot.kind === 'flight') this.flight.open(this.duty.district.scene);
      // A detail is a separate cut within the same phrase. Resolve the
      // physical passenger on its first frame, including after a seek.
      if (inDetail && guest) {
        this.person = guest;
        this.shotName = 'detail';
      } else if (shot.kind === 'portrait') {
        this.subject = portrait(frame.number, this.duty.bus, shot.end - frame.time);
        if (!this.subject) this.shotName = 'bridge';
      } else if (shot.kind === 'visitor') {
        this.person = guest;
        if (!this.person) this.shotName = 'march';
      }
    }
    if (shot.kind === 'lift' || shot.kind === 'drift' || shot.kind === 'land') {
      this.person = guest;
      this.shotName = guest && seed ? shot.kind : 'march';
    }
    if (this.person && guest !== this.person) {
      this.person = undefined;
      this.shotName = 'bridge';
    }
    this.prev = frame.time;
    const span = this.shotName === 'detail' ? insert! : shot;
    const t = clamp((frame.time - span.start) / (span.end - span.start), 0, 1);
    this.u = 0.46 * t + 0.54 * smooth(0, 1, t);
  }

  /** Executed after Foot has set the listener pose, before shadows, glass,
   * reflections and the colour pass. All depths are in the game's metres. */
  pose(camera: PerspectiveCamera) {
    const shot = this.shot;
    if (!shot || !this.shotName || !this.duty.foot.sitting || this.duty.foot.walk.active) return false;
    const { model: m } = this.duty;
    const eye = camera.position,
      aim = this.target;
    const u = this.u,
      p = 2 * u - 1;
    const sign = shot.side;
    const tight = clamp(1.33 - camera.aspect, 0, 1);
    let field = 53,
      iris = 0.073;
    if (this.shotName === 'flight' && !this.flight.find(this.duty.bus)) this.shotName = 'bridge';
    switch (this.shotName) {
      case 'flight': {
        this.flight.follow(eye, aim, u);
        field = 28 + 2.6 * u + 26 * tight;
        iris = 0.051;
        break;
      }
      case 'bridge':
      case 'front':
      case 'street': {
        field = this.street.follow(this.duty, this.shotName, eye, aim, sign, u, camera.aspect);
        break;
      }
      case 'portrait': {
        const s = this.subject!;
        aim.copy(s.subject);
        const truck = clamp(s.width * 0.055, 0.47, 2.5);
        eye.copy(s.station);
        eye.z += s.side * truck * p;
        eye.x += s.side * truck * 0.49 * p;
        eye.y += 0.23 * p;
        const distance = this.distance.subVectors(eye, aim).length();
        field = widthAngle(s.width, 2 * distance * Math.min(1.49, camera.aspect));
        iris = 0.025;
        break;
      }
      case 'detail': {
        const guest = this.person!;
        const side = Math.sign(guest.seat.x);
        const [x, y, z, a, b, c, vf] = framing(this.number, side, shot.detail!.lens);
        m.cabin.updateWorldMatrix(true, false);
        // The seat is rigid but the little object can turn, rise and
        // change hands. Follow the wrist in vehicle space, even on a hill.
        eye
          .set(side * (x - 0.017 * p), y + 0.009 * p, guest.seat.z + z - 0.021 * p)
          .applyMatrix4(m.cabin.matrixWorld);
        guest.item.getWorldPosition(aim);
        m.cabin.worldToLocal(aim);
        aim.x += side * a;
        aim.y += b;
        aim.z += c;
        // Let Keir raise his glasses into the picture. Do not chase the
        // entire height of the gesture with the lens at arm's length.
        if (this.number === 9) aim.y = 1.594 + (aim.y - 1.594) * 0.66;
        aim.applyMatrix4(m.cabin.matrixWorld);
        field = vf - 1.2 * p + 24 * tight;
        iris = 0.446;
        break;
      }
      case 'visitor': {
        const seat = this.person!.seat;
        const side = Math.sign(seat.x);
        m.cabin.updateWorldMatrix(true, false);
        // A visitor turns toward the world outside and towards Evelyn's
        // seat. Stay just inside that window, on the same side of the
        // eyeline. Keep the hat and the hands in frame as we move closer.
        eye
          .set(side * (1.068 + 0.07 * u), 1.818 - 0.076 * u, seat.z - 0.638 + 0.082 * u)
          .applyMatrix4(m.cabin.matrixWorld);
        aim.set(side * 0.524, 1.582 + 0.032 * u, seat.z - 0.087).applyMatrix4(m.cabin.matrixWorld);
        field = 68 - 5 * u + 18 * tight;
        iris = 0.53;
        break;
      }
      case 'lift':
      case 'drift':
      case 'land': {
        const seed = this.seed!;
        m.cabin.updateWorldMatrix(true, false);
        seed.localToWorld(aim.set(0, 0.036, 0));
        if (this.shotName === 'land') {
          const v = smooth(0.08, 0.93, u);
          eye.set(-0.263 - 0.05 * u, 1.773 - 0.227 * v, -4.085 - 0.701 * v);
          aim.y -= 0.015 * v;
          field = 36 - 14 * v + 11 * tight;
        } else {
          // Ride between the roof rails, above the queue. Lean with
          // the seed so we stay on its side of a passing shoulder.
          m.cabin.worldToLocal(aim);
          const x = 0.62 * smooth(-0.17, 0.17, aim.x) - 0.31;
          if (this.shotName === 'lift') {
            // Ease forward further when the guest sits near the back.
            const row = this.person!.seat.z;
            eye.set(x, 2.503 + 0.024 * u, row - 1.015 - (0.202 + 0.052 * row) * u);
            aim.y += 0.071 * (1 - u);
            field = 49 - 25 * u + 16 * tight;
          } else {
            eye.set(x, 2.527 - 0.021 * u, aim.z - 0.814 - 0.248 * u);
            field = 25 + 5.7 * u + 13 * tight;
          }
          aim.applyMatrix4(m.cabin.matrixWorld);
        }
        eye.applyMatrix4(m.cabin.matrixWorld);
        iris = 0.61;
        break;
      }
      case 'march': {
        // Ride over the low partition, from March's shoulder to his
        // profile. Both ends clear the turn from the farebox to the
        // aisle, even when a coat comes through halfway into the shot.
        // Keep the cap and the wheel together on a phone. A panorama
        // sees further round both shoulders, so trim both ends there.
        const narrow = clamp((1.55 - camera.aspect) / 1.1, 0, 1);
        const wide = clamp((camera.aspect - 1.77) / 1.65, 0, 1);
        const turn = 0.3 * wide + u * (1 - 0.67 * narrow * narrow - 0.57 * wide);
        eye.set(-0.255 + 0.178 * turn, 1.846 - 0.047 * turn, -3.83 - 0.351 * turn).applyMatrix4(m.body.matrixWorld);
        aim.set(-0.589 - 0.157 * narrow, 1.617, -4.503 + 0.029 * turn + 0.035 * narrow).applyMatrix4(m.body.matrixWorld);
        iris = 0.57;
        field = 66 + 1.9 * turn + narrow * (11 + 24 * narrow * narrow);
        break;
      }
    }
    this.lens.focus = eye.distanceTo(aim);
    this.lens.iris = iris;
    this.lens.vignette = 0.15;
    camera.up.copy(tilt);
    camera.lookAt(aim);
    camera.layers.set(0);
    camera.fov = clamp(field, 17, 101);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    m.setDriverView(false);
    this.photographed = true;
    return true;
  }
}
