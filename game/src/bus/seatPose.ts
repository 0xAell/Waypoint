import { clamp, damp, lerp, smooth } from '../core/math';
import type { Arm, Figure, Leg } from '../passengers/figure';
import type { Seat } from './model';
import { bench } from './saloon';
import { saloonLine } from './runner';
import { settle } from './cloth';

const { abs, cos, sin } = Math;

/** A passenger turns once in the aisle, side steps along the footwell
 * and backs onto the cushion. Support stays in front of the pan until
 * both knees are through the turn on the way out again. */
export class SeatPose {
  row = 0;
  aisle = 0;
  knee = 0;
  height = .573;
  back = 0;
  lift = 0;
  edge = 0;
  tuck = 0;
  pivot = 0;
  corner = 0;
  swingRoom = 0;
  passing = 0;
  single = 0;
  duck = 0;
  private left = 0;
  private right = 0;
  private near = 0;
  private stand = 0;
  private stepBack = 0;
  private along = 0;
  private front = 0;
  private rear = 0;
  private window = false;
  private room = 0;
  private ankle = { x: 0, z: 0, height: 0, angle: 0, drop: 0 };

  // A neighbour's shoulder is close even while the bus is parked.
  // Leave the glass-side rider upright and make space on the open side.
  share(left: boolean, right: boolean, dt: number) {
    this.left = damp(this.left, Number(left), left ? 8 : 4, dt);
    this.right = damp(this.right, Number(right), right ? 8 : 4, dt);
  }
  get space() { return (this.left - this.right) * this.room; }
  get incline() { return this.window ? 0 : (this.right - this.left) * .032; }
  company(side: number) { return side < 0 ? this.left : this.right; }

  follow(f: Figure, seat: Seat | null, dt: number, neighbour = 0) {
    const { x, z } = f.root.position;
    const aboard = seat && !f.footing;
    const along = this.along = aboard ? seat.z - z : 0;
    this.single = aboard && seat.narrow ? Math.sign(seat.x) : 0;
    this.front = aboard && seat.z === bench[1] ? Math.sign(seat.x) : 0;
    this.rear = aboard && seat.z === bench[8] ? Math.sign(seat.x) : 0;
    this.window = !!seat && abs(seat.x) > .7;
    // The five rear cushions are set farther from the wall. Use the
    // spare width there when both neighbours of the centre place arrive.
    this.room = this.window ? clamp(.948 - abs(x), .003, .036) : .026;
    const face = smooth(.28, .95, cos(f.root.rotation.y));
    const offset = abs(x - saloonLine(z));
    const cross = seat?.x === 0 ? 1 : smooth(.008, .163, offset);
    const row = aboard ? smooth(.446, .251, abs(along)) * cross * face : 0;
    // Fold the arms as the rider passes the end of the ticket counter.
    // At the centre exit they can relax again on the step.
    const walk = seat && (aboard || z < -3.5) ? smooth(-4.408, -4.073, z) : 0;
    const edge = aboard ? Math.sign(x) * Math.max(smooth(.663, .918, abs(x)),
      smooth(.79, .51, abs(abs(z) - 2.967)) * smooth(.24, .366, abs(x))) : 0;
    this.row = damp(this.row, row, 38, dt);
    this.near = damp(this.near, neighbour, neighbour > this.near ? 10 : 4.5, dt);
    this.passing = smooth(.235, .86, f.sit) * this.near;
    this.aisle = damp(this.aisle, walk, 21, dt);
    this.edge = damp(this.edge, edge, 18, dt);
    this.lift = damp(this.lift, aboard ? smooth(.69, .332, abs(along)) : 0, 28, dt);
    const big = f.role === 'dave';
    this.tuck = this.window && this.front ? .073 * smooth(.343, .69, abs(x)) * this.row : 0;
    this.height = big ? .61 : this.front && this.window ? .605 :
      f.role === 'kappa' || f.role === 'wick' ? .557 : .573;
    this.stand = (along - (big ? .247 : .285)) / f.scale;
    const space = this.row * smooth(0, .23, along);
    // As the coat turns broadside, rock onto a shorter, straighter
    // supporting leg. Keep the shin inside the edge of the seat pan.
    const side = abs(sin(f.root.rotation.y));
    this.pivot = this.aisle * (1 - f.sit) * smooth(.16, .94, side) * smooth(.453, .119, offset);
    // Bring the head of a long stick inboard before turning broadside.
    this.corner = smooth(.062, .323, side) * smooth(.327, .12, abs(x));
    this.swingRoom = smooth(.88, .006, this.lift) * (1 - .77 * this.corner) *
      (1 - .85 * smooth(.068, .212, offset));
    this.back = space * (big || f.role === 'horseman' ? .143 : .105) + .064 * this.pivot;
    const crouch = big ? .051 * this.aisle * (1 - this.lift) + .007 * this.lift :
      (f.role === 'horseman' ? .069 : f.role === 'wick' ? .08 :
        f.role === 'count' ? .068 : .035) * this.row;
    this.stepBack = (big ? .086 : .061) * this.pivot;
    this.knee = crouch - .055 * this.pivot * this.lift;
    // Keep tall hats below the hand grips as a passenger stands up.
    // Knees remain bent until the head has cleared the strap.
    this.duck = f.role === 'local' ? this.lift * smooth(.968, 1.059, f.scale) * smooth(.223, .537, abs(x)) : 0;
    // Straighten earlier at the wheel boxes to leave room for the shin.
    const flex = this.front ? smooth(.28, .561, f.sit) : this.rear ? 0 : 1;
    this.knee += this.duck * flex * (.057 + .28 * f.sit * (1 - f.sit));
    if (!this.front && !this.rear) {
      this.stand += .051 * this.duck * (1 - f.sit);
      this.back += .042 * this.duck * space;
    }
    if (seat) {
      const press = smooth(.17, .947, f.sit);
      const brace = clamp(.872 + f.swayX * 2, .35, 1);
      const centre = clamp((x - seat.x + f.scale * f.hips.position.x - .21 * f.swayZ) / .203, -.67, .67);
      settle(seat, press, press * brace, press * centre);
    }
  }

  step(z: number, waist: number) {
    return lerp(z + this.stepBack, clamp(this.stand - waist, -.381, .11), this.row);
  }

  ferrule(k: number, reach: number) {
    return (this.along - reach) / k;
  }

  /** A staggered stance beside the front wheel. Tuck the outer boot
   * towards the aisle, or bring both heels under a window seat before
   * extending the knees. The hip and shin still meet at full length. */
  plant(f: Figure, leg: Leg, x: number, z: number, height: number, angle: number) {
    const hip = f.hips, p = f.root.position, k = f.scale;
    const side = this.single || this.front || this.rear;
    const inner = leg.side !== side;
    const weight = this.row * smooth(.117, .287, abs(p.x));
    if ((side || f.role === 'dave') && weight > .001) {
      const end = this.window ? smooth(.391, .574, abs(p.x)) : 0;
      // The Hermit's narrower boots fit side by side further under
      // the stick, keeping his toes out of the path of other riders.
      const inset = this.single ? .059 : this.front ? lerp(f.role === 'driver' ? .079 : .136, .048, end) : .047;
      const heel = (inner ? .133 : .131) - .03 * this.duck * (1 - f.sit);
      const reach = this.single ? .212 : this.front ? lerp(inner ? .326 : .273, heel, end) : .289;
      const apart = this.single ? .074 : f.role === 'dave' ? .115 : .094;
      const lateral = (leg.side * apart - side * inset) / k;
      x = lerp(x, (lateral - hip.position.x) / hip.scale.x - leg.thigh.position.x, weight);
      z = lerp(z, ((this.along - reach) / k - hip.position.z) / hip.scale.z, weight);
      const toe = this.single ? (inner ? .033 : .06) : (inner ? .196 : .078);
      if (side) angle = lerp(angle, side * toe, weight);
    }
    // The runner is just proud of the deck. Sample under the boot,
    // including on the small dogleg behind the luggage shelf.
    const dx = k * (hip.position.x + hip.scale.x * (leg.thigh.position.x + x));
    const dz = k * (hip.position.z + hip.scale.z * z) - .052;
    const s = sin(f.root.rotation.y), c = cos(f.root.rotation.y);
    const X = p.x + c * dx + s * dz, Z = p.z + c * dz - s * dx;
    const mat = smooth(.445, .342, abs(X - saloonLine(Z))) *
      smooth(-4.08, -3.962, Z) * smooth(5.213, 5.108, Z);
    const rest = .095 + (f.role === 'dave' ? .003 : .0015) / k;
    this.ankle.x = x;
    this.ankle.z = z;
    this.ankle.height = Math.max(rest, height - .024 * f.sit * smooth(.94, 1, k)) + .012 * mat / k;
    this.ankle.angle = angle;
    // A shorter shin leaves the heel high. Relax the ankle until
    // the toe finds support or the foot hangs freely.
    this.ankle.drop = f.sit * clamp((height - .102) * 4.5, 0, .267) * smooth(.99, .943, k);
    return this.ankle;
  }

  arms(f: Figure, { upper, elbow, wrist, side }: Arm, swing: number, basket: boolean) {
    const k = this.aisle * (1 - f.sit);
    const edge = Math.max(0, this.edge * side);
    // Keep the baton upright beside the sash, and the magnifier
    // above the route pocket on the back of the chair in front.
    if (f.role === 'jac' && side < 0) {
      upper.position.z += .051 * f.sit;
      wrist.rotation.x += .851 * this.aisle;
      wrist.rotation.y += .56 * this.aisle;
      elbow.rotation.z -= .148 * f.sit;
    }
    if (f.role === 'tock' && side > 0) {
      wrist.rotation.x += .39 * this.aisle;
      upper.rotation.x -= .137 * f.sit;
      elbow.rotation.x += .119 * f.sit;
    }
    if (f.role === 'horseman' && side > 0) upper.position.z += .029 * f.sit;
    if (f.role === 'local') {
      upper.position.z += .021 * f.sit;
      if (side === f.seatSide) upper.position.x -= side * .078 * this.passing;
      const next = this.company(side) * f.sit;
      upper.position.x -= side * .034 * next;
      upper.position.z -= .025 * next;
    }
    if (k + edge < .001 || side > 0 && f.extras.staff) return;
    const big = f.role === 'dave';
    const press = k * (big ? .91 : .85);
    // A narrow aisle still leaves room to swing a hand in front of
    // the coat. Draw it back beside the waist before the turn.
    const room = this.swingRoom;
    const close = side * (f.role === 'jac' && side < 0 ? .126 : lerp(.153, big ? .158 : .169, room));
    const depth = big ? lerp(-.084, -.165, room) : lerp(-.038, -.094, room);
    const pitch = big ? lerp(-.091, .116, room) : lerp(-.046, .097, room);
    const fold = lerp(big || f.role === 'jac' ? .59 : .405, big ? .428 : .464, room);
    upper.position.x = lerp(upper.position.x, close, press);
    upper.position.z = lerp(upper.position.z, depth, press);
    upper.rotation.x = lerp(upper.rotation.x, pitch - side * swing * lerp(.133, .074, room), press);
    upper.rotation.z = lerp(upper.rotation.z, side * lerp(.017, big ? .007 : .047, room), press);
    elbow.rotation.z = lerp(elbow.rotation.z, -side * lerp(.196, .128, room), press);
    elbow.rotation.x = lerp(elbow.rotation.x, fold, press);
    // Keep each sleeve clear of the accessory carried on that side.
    const slack = room * k;
    if (big && side > 0) {
      upper.position.z += .119 * slack;
      upper.rotation.x -= .033 * slack;
      elbow.rotation.x += .274 * slack;
      elbow.rotation.z += .077 * slack;
    }
    if (f.role === 'driver' && side < 0) {
      upper.position.x += .013 * slack;
      upper.position.z += .046 * slack;
    }
    if (f.role === 'tock' && side > 0) upper.position.x -= .016 * slack;
    if (basket && side > 0) {
      upper.position.z += .075 * slack;
      upper.rotation.x -= .075 * slack;
      elbow.rotation.x += .201 * slack;
      elbow.rotation.z += .142 * slack;
    }
    upper.position.x = lerp(upper.position.x, side * .117, edge);
    upper.position.z -= .044 * edge;
    upper.rotation.z = lerp(upper.rotation.z, -side * .079, edge);
  }
}
