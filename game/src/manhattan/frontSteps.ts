import { CatmullRomCurve3, Vector3, Matrix4 } from 'three';
import { frontLine, landingTurn, stepWell } from '../borough/landing';
import { clamp, smooth, wrapAngle } from '../core/math';

type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };

/** One eye travelling through the open front door. Work in world space
 * so the sill can rock with the chassis while the landing stays still. */
export class FrontSteps {
  private readonly route = new CatmullRomCurve3(
    [new Vector3(), new Vector3(), new Vector3(), new Vector3()],
    false,
    'catmullrom',
    0.44,
  );
  private readonly bearing = new Vector3();
  private readonly landing = new Vector3();
  private readonly corner = new Vector3();
  private readonly frame = new Matrix4();
  private approach = 0;
  private arc = 0;
  private pivot = 0;
  private travel = 1;
  private incline = 0;
  private beat = 0;
  private count = 0;
  duration = 1;

  private locate(eye: Vector3, body: Matrix4, height: number) {
    const p = this.route.points;
    p[0].copy(eye).applyMatrix4(body);
    // Round the farebox without turning backwards when the player is
    // already near the edge of the driver's partition.
    p[1].set(Math.max(0.32, eye.x + 0.16), height - 0.016, stepWell + 0.12).applyMatrix4(body);
    p[2].set(1.23, height - 0.13, frontLine).applyMatrix4(body);
  }

  private land(walk: Pose) {
    this.landing.set(walk.x, walk.y + 1.636, walk.z);
  }

  begin(inside: Pose, walk: Pose, body: Matrix4, leaving: boolean) {
    const { x, y, z, yaw, pitch } = inside;
    this.locate(this.bearing.set(x, y, z), body, y);
    this.land(walk);
    const p = this.route.points;
    const at = this.corner.copy(this.landing).applyMatrix4(this.frame.copy(body).invert());
    const turn = landingTurn(at.x, at.z);
    p.length = 3;
    if (turn) {
      this.corner.set(turn.x, at.y + .034, turn.z).applyMatrix4(body);
      p.push(this.corner);
    }
    p.push(this.landing);
    this.route.arcLengthDivisions = 88;
    this.route.updateArcLengths();
    const length = this.route.getLength();
    const c = Math.cos(pitch);
    const aim = this.bearing
      .set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c)
      .transformDirection(body);
    // Choose the half-circle only once. Re-evaluating the shortest arc
    // as the player pans could reverse the turn midway through the door.
    const inCab = Math.atan2(-aim.x, -aim.z);
    this.incline = walk.pitch - Math.asin(clamp(aim.y, -1, 1));
    this.arc = wrapAngle(walk.yaw - inCab);
    this.pivot = this.approach = 0;
    if (!leaving) {
      // Look at the opening before taking the first step. Choose the
      // actual free landing, including a door offset round a lamppost.
      // Turn towards the mat, then square up with the folded leaves.
      const mat = this.bearing.set(.74,y,frontLine).applyMatrix4(body);
      const door = Math.atan2(this.landing.x - mat.x, this.landing.z - mat.z);
      const level = Math.atan2(body.elements[0], body.elements[2]);
      this.arc = wrapAngle(level - inCab);
      this.approach = wrapAngle(door - level);
      this.pivot = wrapAngle(walk.yaw - door);
      // With the bus exactly behind you, turn past its long side.
      if (this.pivot < -Math.PI + 0.055) this.pivot += 2 * Math.PI;
    }
    this.beat = 0;
    this.count = Math.max(3, Math.round(length / 0.616));
    this.travel = Math.max(1.04, length / 2.02, Math.abs(this.arc) / 1.89);
    this.duration = this.travel + Math.max(0, Math.abs(this.pivot) * 0.424 - this.travel * 0.27);
  }

  // Positive path is alighting. At zero the destination owns the eye.
  private distanceTime(path: number) {
    return path > 0 ? 1 - path : Math.min(1, (-path * this.duration) / this.travel);
  }

  private weight(path: number) {
    return path > 0 ? smooth(0.02, 0.88, 1 - path) - 1 : smooth(0.04, 0.96, this.distanceTime(path));
  }

  private bearingToDoor(path: number) {
    if (path > 0) return this.arc * this.weight(path);
    const remaining = -path * this.duration;
    const entry = this.pivot * smooth(0.73 * this.travel, this.duration, remaining);
    // Follow the stanchion on the way in, then look up at the driver.
    const t = this.distanceTime(path);
    return entry + this.approach * smooth(.61, 1, t) + this.arc * smooth(0.321, 0.885, t);
  }

  turn(path: number) {
    const offset = this.bearingToDoor(path);
    this.arc = this.pivot = this.approach = 0;
    return offset;
  }

  tilt(path: number) {
    const offset = this.weight(path) * this.incline;
    this.incline = 0;
    return offset;
  }

  private progress(t: number) {
    return (t < 0.13 ? (t * t) / 0.26 : t > 0.87 ? 0.87 - ((1 - t) * (1 - t)) / 0.26 : t - 0.065) / 0.87;
  }

  tread(path: number) {
    const t = this.distanceTime(path);
    const next = Math.floor(this.count * this.progress(path > 0 ? t : 1 - t) + 0.23);
    if (next === this.beat) return;
    this.beat = next;
    const index = path > 0 ? next : this.count + 1 - next;
    return index < this.count * 0.55 ? 0.91 : index === this.count ? 1.06 : 0.76;
  }

  view(path: number, body: Matrix4, walk: Pose, inside: Pose, eye: Vector3, target: Vector3) {
    const leaving = path > 0;
    const t = this.distanceTime(path);
    const u = this.progress(t);
    // Update the four control points, retaining the distance table sampled
    // on the first tick. A bus at rest moves by millimetres on its springs.
    this.locate(this.bearing.set(inside.x, inside.y, inside.z), body, inside.y);
    if (leaving) this.land(walk);
    target.sub(eye).normalize();
    const heading = leaving ? walk.yaw : Math.atan2(-target.x, -target.z);
    const pitch = leaving ? walk.pitch : Math.asin(clamp(target.y, -1, 1));
    const yaw = heading + this.bearingToDoor(path);
    const tilt = pitch + this.incline * this.weight(path) - 0.102 * Math.sin(t * Math.PI);
    const c = Math.cos(tilt);
    this.route.getPointAt(u, eye);
    eye.y += 0.01 * Math.sin(this.count * u * 2 * Math.PI) * Math.sin(u * Math.PI);
    target.set(-Math.sin(yaw) * c, Math.sin(tilt), -Math.cos(yaw) * c).add(eye);
    return smooth(0, 1, t);
  }
}
