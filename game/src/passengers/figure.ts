import * as T from 'three';
import { clamp, clamp01, damp, lerp, smooth } from '../core/math';
import { greet, pose, restOnApron, speakingPose, waitingPose, type Habit } from './gestures';
import type { Reading } from './direction';
import { Lamplight } from './hollow';
import { LipSync } from './speech';
import type { SeatPose } from '../bus/seatPose';
import { Portrait } from './portrait';
import { joint, Sculpt, sides, tau, type Point, type Side } from './sculpt';

export type Role = 'tock' | 'gus' | 'jac' | 'driver' | 'yaga' | 'count' | 'wick' | 'dave' | 'horseman' | 'kappa' | 'nina' | 'local';

export interface FigureSpec {
  role: Role;
  scale: number;
  shoulder?: number;
  hunch?: number;
  head?: Point;
  elbow?: number;
  wrist?: number;
  hipWidth?: number;
  habit?: Habit;
  seed: number;
  dress(b: Sculpt, actor: Figure): void;
}

export interface Arm {
  side: Side;
  upper: T.Bone;
  elbow: T.Bone;
  wrist: T.Bone;
  thumb: T.Bone;
  fingers: T.Bone;
  index?: T.Bone;
  palmScale?: number;
}
export interface Leg {
  side: Side;
  thigh: T.Bone;
  shin: T.Bone;
  shoe: T.Bone;
  /** Seated foot clearance in metres and a toe roll around the heel. */
  raise?: number;
  pitch?: number;
}

/** Optional support for riders straddling the road, kerb and saloon. */
export interface Footing {
  span?: number;
  phase(phase: number, stride: number): number;
  ankle(x: number, z: number, lift: number, swing: number): T.Vector3;
  rise(lateral: number, forward: number, margin?: number): number;
}

const { cos, sin, acos, atan2, PI, abs, min, max } = Math;
const thigh = .381, calf = .379, sole = .095;
const up = new T.Vector3(0, 1, 0);
const seamA = new T.Vector2(), seamB = new T.Vector2();

/** Give the trailing pleats their own support. Retain the original
 * blend over the knee on each side of the skirt, including the seated
 * pose. The entire garment still goes through the same skinning pass. */
function dividePleats(skin: T.SkinnedMesh, extras: Record<string, T.Bone>) {
  const { position, skinIndex, skinWeight } = skin.geometry.attributes;
  const bones = skin.skeleton.bones;
  const lap = bones.indexOf(extras.lap);
  const back = bones.indexOf(extras.backPanel), base = bones.indexOf(extras.backDrop);
  for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === lap) {
    const blend = smooth(-.147, .117, position.getZ(i));
    const top = skinWeight.getX(i), bottom = skinWeight.getY(i);
    const a = Math.round(255 * top * blend) / 255, b = Math.round(255 * bottom * blend) / 255;
    skinIndex.setZ(i, back);
    skinIndex.setW(i, base);
    skinWeight.setXYZW(i, top - a, bottom - b, a, b);
  }
}

// Front of the linen panel at the centre, from hem to waist.
export function apronFront(y: number) {
  return -.302 + .079 * (y + .574) / .592;
}

// Follow the centreline of the embroidered panel through the fold.
// The two samples give the pocket both a support and a surface angle.
function apronSeam(out: T.Vector2, e: Record<string, T.Bone>, y: number) {
  const z = apronFront(y);
  const a = e.lap.rotation.x, b = e.pleat.rotation.x;
  const top = y * e.lap.scale.y, trim = z * e.lap.scale.z;
  const hem = (y + .363) * e.drop.scale.y, edge = z * e.drop.scale.z;
  const w = smooth(-.268, -.463, y);
  return out.set(
    lerp(top * cos(a) - trim * sin(a), e.pleat.position.y + hem * cos(b) - edge * sin(b), w),
    lerp(top * sin(a) + trim * cos(a), e.pleat.position.z + hem * sin(b) + edge * cos(b), w),
  );
}

/** Feet at the local origin, facing -Z. All input speeds are in metres/s. */
export class Figure {
  readonly root = new T.Group();
  readonly hips = joint(this.root, 0, .845);
  readonly torso = joint(this.hips);
  private readonly hems = sides.map(() => ({ front: joint(this.torso), back: joint(this.torso) }));
  readonly head: T.Bone;
  readonly portrait = new Portrait();
  readonly robe = joint(this.hips);
  readonly sleeves: Arm[];
  readonly legs: Leg[];
  footing?: Footing;
  seatPose?: SeatPose;
  readonly arms: T.Bone[];
  readonly extras: Record<string, T.Bone> = {};
  readonly scale: number;
  readonly role: Role;
  readonly seed: number;
  private readonly hunch: number;
  private readonly shoulder: number;
  private readonly stride: number;
  private readonly habit?: Habit;
  private meshes: T.SkinnedMesh[] = [];
  private phase = 0;
  private walk = 0;
  private look = 0;
  private attention = 0;
  private cadence = 0;
  private speech = 0;
  private nearby = 0;
  private inclination = 0;
  private wave = 0;
  private bend = 0;
  private tilt = 0;
  private roll = 0;
  private lean = 0;
  private bank = 0;
  private cabin = 0;
  private stoop = 0;
  private doorTurn = 0;
  private tuck = 0;
  private readonly grip = new T.Vector3();
  private readonly handle?: T.Vector3;
  private readonly forearm = new T.Matrix4();
  private readonly upright = new T.Quaternion();
  private readonly gravity = new T.Euler();
  readonly lips = new LipSync();
  acting?: Reading;
  private lamplight?: Lamplight;
  focus = false;
  // A greeting can include a toe tap. It needs the same correction
  // around the heel as the first phase of a walking stride.
  tap = 0;
  greeting = 0;
  reduced = false;
  onboard = false;
  doorway = false;
  seatSide = 0;
  reel = 0;
  sit = 0;
  sitTarget = 0;
  pace = 0;
  forward = 1;
  across = 0;
  talk = 0;
  turn = 0;
  swayX = 0;
  swayZ = 0;

  constructor(spec: FigureSpec) {
    this.scale = spec.scale;
    this.root.scale.setScalar(this.scale);
    this.role = spec.role;
    this.seed = spec.seed;
    this.hunch = spec.hunch ?? 0;
    this.shoulder = spec.shoulder ?? .196;
    this.habit = spec.habit;
    this.stride = (spec.role === 'yaga' ? .478 : spec.role === 'dave' ? .6 : .539) * spec.scale;
    this.phase = spec.seed * .377 % 1;
    this.head = joint(this.torso, ...(spec.head ?? [0, .79, -.014]));
    this.sleeves = sides.map(side => {
      const upper = joint(this.torso, side * this.shoulder, .511);
      const elbow = joint(upper, 0, -(spec.elbow ?? .277));
      const wrist = joint(elbow, 0, -(spec.wrist ?? .24));
      return { side, upper, elbow, wrist,thumb:joint(wrist),fingers:joint(wrist) };
    });
    this.arms = this.sleeves.map(a => a.upper);
    this.legs = sides.map(side => {
      const hip = joint(this.hips, side * (spec.hipWidth ?? .099));
      const knee = joint(hip, 0, -thigh);
      return { side, thigh: hip, shin: knee, shoe: joint(knee, 0, -calf) };
    });
    const b = new Sculpt();
    spec.dress(b, this);
    if (this.role === 'yaga') this.handle = this.extras.staff?.position.clone();
    if (this.extras.lap) {
      this.extra(b, 'backPanel', this.robe, [0, 0, 0], () => {});
      const seam = this.extra(b, 'backSeam', this.robe, [0, -.363, 0], () => {});
      this.extra(b, 'backDrop', seam, [0, .363, 0], () => {});
    }
    const skin = b.bind(this.root, { hems: this.hems });
    if (this.extras.lap) dividePleats(skin, this.extras);
    this.meshes.push(skin);
    this.update(0, .3);
    this.root.updateMatrixWorld(true);
    this.root.traverse(o => o.layers.enable(1));
  }

  /** Loose props such as the postman's head can be reparented by the rules. */
  extra(b: Sculpt, key: string, parent: T.Bone, at: Point, build: (b: Sculpt, bone: T.Bone) => void) {
    const bone = this.extras[key] = joint(parent, ...at);
    if (key === 'pumpkin') {
      const part = new Sculpt();
      part.on(joint(bone), () => build(part, bone));
      const head = part.bind(bone, { centre: new T.Vector3(), radius: .43 });
      this.lamplight = new Lamplight(head);
      this.meshes.push(head);
    } else b.on(bone, () => build(b, bone));
    return bone;
  }

  private step(leg: Leg, s: number, stride: number) {
    const { side, thigh: hip, shin, shoe } = leg;
    const p = (this.phase + (side === 1 ? .5 : 0)) % 1;
    const swing = max(0, p * 2 - 1);
    // The support foot travels backwards by exactly the distance the root
    // advances. Lift the trailing heel before the knee, then lead with the toe.
    const pose = this.footing ? undefined : this.seatPose;
    const corner = pose?.lift ?? 0;
    const stroke = (this.footing?.span ?? this.stride) * .5 / this.scale * (1 - .767 * corner);
    const path = stroke * (p < .5 ? p * 4 - 1 : cos(PI * swing));
    const walkZ = lerp(side * (.024 + .042 * sin(this.seed * 1.457)), path * this.forward, stride);
    const walkX = lerp(side * (.044 + .019 * cos(this.seed * 2.459)) - this.hips.position.x,
      -path * this.across * .433, stride);
    const row = this.seatPose?.row ?? 0;
    const lift = stride * (.129 - .089 * row) * sin(PI * swing) ** 1.28 * (1 - .53 * corner);
    const toe = (leg.pitch ?? 0) * s;
    const tap = side > 0 ? this.tap * (1 - stride) : 0;
    const pitch = tap + toe + this.forward * stride * (1-row) * (-.35 * sin(tau * swing) * sin(PI * swing) + .072 * cos(tau * p));
    // Move the ankle to its seated position before solving both angles.
    // Blending angles directly lets the leg cut through the floor halfway up.
    const seated = clamp(PI/2 - (.573 / this.scale - calf - sole) / thigh, 1.26, 1.501);
    const shinPitch = this.role === 'dave' ? -.413 : -.206 + .033 * side;
    const seatZ = -thigh * sin(seated) - calf * sin(shinPitch);
    const seatY = .573 / this.scale - thigh * cos(seated) - calf * cos(shinPitch);
    const shift = this.footing?.ankle(hip.position.x + walkX, walkZ, lift, swing);
    const soleHeight = sole + lift + (pitch < 0 ? -.194 : .083) * pitch + (shift?.y ?? 0);
    const height = lerp(soleHeight, seatY, s);
    const sideX = lerp(walkX + (shift?.x ?? 0), side * .006, s);
    const stepZ = pose?.step(walkZ, this.hips.position.z) ?? walkZ;
    const depth = lerp(stepZ + (shift?.z ?? 0), seatZ, s);
    const turn = -(.173 - .077 * stride + .018 * side) * side;
    const plant = pose?.plant(this, leg, sideX, depth, height, turn);
    // A lifted boot still has to bend at a real knee. Draw the heel
    // back slightly before solving the thigh and shin. No change to a
    // planted stride or a seated passenger resting on the floor.
    const clear = (leg.raise ?? 0) * s / this.scale;
    // The tap already lifts a standing ankle via soleHeight. Compensate
    // at the heel as the seated solver takes the weight instead.
    const roll = toe + (this.role === 'local' && this.acting ? tap * s : 0);
    const reach = this.hips.position.y - (plant?.height ?? height) - clear - .083 * roll;
    const x = plant?.x ?? sideX, z = (plant?.z ?? depth) + .238 * clear;
    const y = Math.hypot(x, reach);
    const d = clamp(Math.hypot(y, z), .03, thigh + calf - .0001);
    const knee = -acos(clamp((d*d - thigh*thigh - calf*calf) / (2*thigh*calf), -1, 1));
    const angle = atan2(-z, y) + acos(clamp((thigh*thigh + d*d - calf*calf) / (2*thigh*d), -1, 1));
    hip.rotation.set(angle, 0, atan2(x, reach), 'ZXY');
    shin.rotation.x = knee;
    shoe.rotation.x = pitch - angle - knee - (plant?.drop ?? 0);
    shoe.rotation.z = -hip.rotation.z;
    shoe.rotation.y = plant?.angle ?? turn;
  }

  private poseArm(arm: Arm, s: number, swing: number, breath: number, beat: number, t: number) {
    const { upper, elbow, wrist, side: d } = arm;
    const role = this.role;
    const left = d > 0;
    const tool = left && (role === 'gus' || role === 'tock' || role === 'yaga' || role === 'driver');
    const spare = role === 'driver' && !left;
    const salute = role === 'jac' && !left;
    const active = (role === 'jac' || role==='driver') ? left : !left;
    const talk = this.speech * (this.acting ? .131 : role==='driver' ? .128 : active ? 1 : .29);
    const gesture = talk * (.744 + .349 * beat);
    const wave = role === 'driver' && !left ? this.wave * .224 : 0;
    const big = role === 'dave';
    const carry = role === 'kappa' || role === 'wick' ? .32 : role === 'count' ? .18 : 0;
    const relaxed = .08 * sin(t * 1.2 + this.seed + d) * (this.reduced ? .32 : 1);
    // A rider presenting a fare keeps the other arm closer to the
    // coat while ducking past the door and the register.
    const swingWeight = tool || spare ? .36 : role === 'local' && this.acting ? 1 - .537 * this.stoop : 1;
    const held = left ? this.extras.staff : undefined;
    const unoccupied = (1 - this.cabin) * (1 - this.walk);
    const idle = (1 - s) * (1 - this.speech * .72) * unoccupied;
    const inspect = smooth(.68,.98,sin(t*.946+this.seed)) * idle;
    const rest = role === 'tock' && left ? .35 + .81 * inspect :
      role === 'gus' && left ? .134 + .42 * inspect :
      role === 'wick' ? (left ? .34 : .274) + .19*inspect :
      role === 'jac' && !left ? .339 :
      role === 'kappa' ? .194 + .32 * inspect :
      role === 'count' && left ? .61 + .199 * inspect :
      role === 'horseman' && left ? .211 :
      role === 'dave' ? .133 : 0;
    const fold = role === 'driver' || role === 'yaga' ? .47 : .68;
    const upperRest = -.079 + relaxed * .32 + this.hunch * .496;
    const foreRest = tool ? (role === 'gus' ? .52 : role === 'yaga' ? .635+.282*(1-this.cabin) : .635) : spare ? .57 : salute ? .59 : .268 + carry;
    const press = big ? .046 : role === 'gus' ? .023 : .007;
    const outward = held ? .05 : salute || role === 'jac' || role === 'horseman' && left ? .024 : 0;
    // Leave room for the tool roll, baton and mailbag while standing.
    // Fold the spare elbow back in once the actor boards the coach.
    const room = (role==='jac' ? (left ? .018 : .036) : role==='horseman' ? (left ? .055 : .013) :
      role==='gus' ? (left ? .019 : .036) : big ? .015 : role==='driver' && left ? .011 : role==='kappa' ? .011 : role==='yaga' && !left ? .014 : 0) * (1-this.cabin);
    const width = room + (this.shoulder + press * (1 - s)) * (1 - .18 * s) + (role === 'yaga' && held ? .026 : 0) + s * outward;
    upper.position.x = d * width;
    upper.position.y = (role==='jac'||role==='horseman' ? .507 : role==='gus' ? .481 : .49) + breath * .002 + .018 * wave + .014 * gesture;
    upper.position.z = -(big ? .017 : .088) * s - .028 * gesture;
    upper.rotation.x = lerp(upperRest - d * swing * .49 * swingWeight, big ? .141 : .289, s)
      + gesture * (.432 + .137 * beat) + wave * .53 + (salute ? .145 : 0) + rest * .575 * unoccupied;
    upper.rotation.z = d * (.108 + (left && role==='horseman' ? .154*(1-this.cabin) : 0) + press * 1.24 + .02 * breath + .143 * gesture + wave * 1.12 - .144 * s
        + (role === 'yaga' && held ? .121 : 0) + (spare ? .063 : 0));
    upper.rotation.y = d * (.123 + .036 * swing + (.21 - outward * 6.7) * s + .293 * gesture + (role==='count' ? rest * .67 : .068 * rest) - (held ? .239 : 0));
    elbow.rotation.x = lerp(foreRest + relaxed + abs(swing) * .22 * swingWeight,
      fold + (big ? .384 : tool || spare ? .215 : 0), s) + wave * .78 + gesture * (.918 + .19 * beat) + rest * unoccupied;
    elbow.rotation.y = 0;
    elbow.rotation.z = d * (-.088 - carry * .42 - .183 * s + .34 * wave);
    // On a diagonal step past the stop sign, draw in the shoulder
    // nearest the folding panel. Work before any reach solve so that
    // the hand can keep hold of its parcel or show a fare.
    if (this.doorTurn) {
      const near = d * sin(this.root.rotation.y) * this.doorTurn < 0;
      const close = smooth(.005, .24, abs(this.doorTurn)) * (near ? 1 : .71);
      upper.position.x -= d * .042 * close;
      upper.position.z -= .016 * close;
      upper.rotation.z -= d * .09 * close;
      elbow.rotation.z += d * .031 * close;
    }
    // Bring Dave's forearms up beside the camera.
    if (this.tuck > .001 && big) {
      upper.position.x -= d * .056 * this.tuck;
      upper.position.z -= .116 * this.tuck;
      upper.rotation.x = lerp(upper.rotation.x, .45 - d * swing * .119, this.tuck);
      upper.rotation.z = lerp(upper.rotation.z, d * .014, this.tuck);
      elbow.rotation.x = lerp(elbow.rotation.x, .59, this.tuck);
      elbow.rotation.z -= d * .107 * this.tuck;
    }
    wrist.rotation.set(-.095 + .108 * gesture, d * (.128 + .67 * gesture), d * (.03 + .31 * wave * sin(t * 7.2)));
    this.seatPose?.arms(this, arm, swing, this.habit === 'basket');
    if (this.habit) waitingPose(arm, this.habit, t + this.seed, idle);
    const passing = this.seatPose?.passing ?? 0;
    const broomInAisle = this.seatSide < 0;
    if (role === 'yaga' && !left) {
      if (!broomInAisle) upper.position.x += .047 * passing;
      // Allow for a full skirt on the pavement. Gather it in the free
      // hand for the step up, until clear of the coach on the way out.
      const spread = .025 + .18 * this.walk * smooth(.657, -.225, swing);
      upper.rotation.z -= spread * (1 - this.cabin) * (1 - s);
      if (this.cabin > .001) this.gatherApron(arm);
      else restOnApron(arm, s);
    }
    if (active && !this.acting) speakingPose(arm, role, t + this.seed, this.speech * (1 - this.cabin));
    if (this.wave > .001)
      greet(arm, role, t + this.seed, this.wave, this.reduced ? .15 : 1, !!this.extras.pumpkin?.visible);
    this.acting?.arm(arm,role,!!this.extras.pumpkin?.visible);
    let slide = 0;
    const row = this.seatPose?.row ?? 0;
    const corner = this.seatPose?.corner ?? 0;
    const passage = this.seatPose?.aisle ?? 0;
    const roomToSwing = this.seatPose?.swingRoom ?? 0;
    if (held && role === 'yaga' && this.tuck + row > .001) {
      // Lead with the shaft and lift it over the step. Keep the brush
      // upright just outside the hood and the elbow in front of the jamb.
      this.hips.updateMatrix();
      this.torso.updateMatrix();
      const turn = this.footing ? smooth(.421, .742, this.root.position.x) : 0;
      const lift = max(0, this.footing?.rise(.352, -.236, .053) ?? 0);
      // On a high step let the handle slip up through her grip.
      slide = this.tuck * max(0, lift - .203);
      const aisle = passage * (1 - s);
      // On one side of the aisle her broom can swing towards the
      // window. On the other, pull it close to the apron instead.
      const rest = .355 + (broomInAisle ? -.157 : .099) * passing;
      const across = lerp(lerp(.373, lerp(.238, .227, corner), aisle), rest, row);
      const height = .962 + .018 * swing + lift - slide - .243 * s * row;
      const lead = lerp(.039 + .129 * (1 - turn), lerp(.29, .216, corner), aisle);
      const depth = .304 + (broomInAisle ? .036 * passing : 0);
      const tip = lerp(-lead - .232 * turn, this.seatPose?.ferrule(this.scale, depth) ?? 0, row);
      const reach = this.grip.set(across, height, tip);
      reach.applyMatrix4(this.forearm.multiplyMatrices(this.hips.matrix, this.torso.matrix).invert());
      // As her hand rises above the shoulder, rotate the elbow down
      // and forward in the same plane instead of flaring it outwards.
      const inLine = smooth(.161, .683, turn);
      const fold = .024 * (1 - inLine) - lerp(.154, .04, roomToSwing) * aisle;
      if (broomInAisle) upper.position.x -= .018 * passing;
      pose(arm, max(this.tuck, row), [reach.x, reach.y, reach.z], [fold,
        lerp(-.103, reach.z - .043, inLine), lerp(.215, upper.position.y - reach.y - .036, inLine)],
        [1.326, .104, .073]);
    }
    if (role === 'driver' && (this.cabin > .001 || s > 0)) {
      // Swing the stick ahead of his boot, close the elbow to turn
      // and brace the ferrule against the floor as he sits down.
      this.hips.updateMatrix();
      this.torso.updateMatrix();
      const rest = smooth(0, .875, s);
      const across = lerp(.131, lerp(.193, .122, corner), this.cabin);
      const tip = lerp(lerp(-.227, -.276, this.cabin), -.276, rest);
      const reach = left ? this.grip.set(lerp(lerp(across, .222, rest), .164, row),
        lerp(1.201 + .024 * swing, 1.075, rest),
        lerp(tip, this.seatPose?.ferrule(this.scale, .472) ?? 0, row)) : this.grip.set(-.173, .691, -.278);
      reach.applyMatrix4(this.forearm.multiplyMatrices(this.hips.matrix, this.torso.matrix).invert());
      const fold = lerp(.603 - .698 * passing, lerp(-.167, -.025, roomToSwing), this.cabin * (1 - s));
      pose(arm, left ? smooth(.128, .879, this.cabin) : smooth(.036, .777, s),
        [reach.x, reach.y, reach.z], [d * fold, -1, .041],
        left ? [1.446, .17, .015] : [.853, -.122, -.893]);
    }
    if (this.reel && d * this.seatSide < 0) {
      pose(arm, this.reel, [d*.426,.338,-.339], [d*.7,-1,.23], [1.27,d*.33,-d*.06]);
    }
    if (!held) return;
    // Hold the shaft upright independently of the wrist and avoid
    // forcing the foot of the stick through steps or the pavement.
    this.upright.copy(this.hips.quaternion).multiply(this.torso.quaternion)
      .multiply(upper.quaternion).multiply(elbow.quaternion).multiply(wrist.quaternion).invert();
    const stridePitch = .056 * sin(t * 2.6 + d) + swing * .114;
    let pitch = stridePitch - .071 * s, roll = .031;
    if (role === 'yaga') {
      // Angle the brush away from her hood while threading the aisle,
      // then bring the handle back alongside the knee.
      const free = lerp(pitch - .105 * (1 - this.cabin), -.079, row);
      const step = lerp(free, -.115 + .024 * swing + .075 * row, this.tuck);
      pitch = lerp(step, lerp(lerp(-.146, -.227, corner), -.115, row), passage);
      roll = lerp(-.112 + .122 * this.tuck - .111 * passage * (1 - s),
        lerp(lerp(.027, .04, corner), -.048, row), passage);
      if (broomInAisle) pitch += .01 * passing;
      roll += (broomInAisle ? .193 : -.083) * passing;
    } else if (role === 'driver') {
      const near = corner * smooth(.024, .207, this.seatPose?.lift ?? 0);
      const free = pitch - (.902 * stridePitch + .082 * (1 - s)) * this.cabin;
      pitch = lerp(free, lerp(lerp(.026, -.071, near), .09, row), this.cabin);
      roll = lerp(.031 - .053 * this.cabin * (1 - s), lerp(lerp(.045, .046, corner), .014, row), this.cabin);
    }
    held.quaternion.setFromEuler(this.gravity.set(pitch,0,roll)).premultiply(this.upright);
    if (this.handle)
      held.position.copy(this.handle).add(this.grip.set(0, slide, 0).applyQuaternion(held.quaternion));
    this.grip.copy(held.position);
    for (let node: T.Object3D | null = wrist; node && node!==this.root; node=node.parent)
      this.grip.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position);
    const length=role==='yaga'?.778:.773;
    const drop = this.grip.y / (cos(pitch) * cos(roll));
    const rise = this.footing?.rise(this.grip.x + drop * sin(roll),
      this.grip.z - drop * sin(pitch) * cos(roll), .064) ?? 0;
    const clearance=.006+this.walk*(.027+.024*swing)+max(0, rise);
    held.scale.y=(this.grip.y-clearance)/(length*cos(pitch)*cos(roll));
    if(this.extras.crook){
      // Keep metalwork rigid and let only the lamp pendulate on the hook.
      this.extras.crook.scale.y=1/Math.max(.01,held.scale.y);
      this.extras.crook.rotation.y=lerp(-.094,.778,smooth(.192,.943,this.cabin));
      this.extras.wick.scale.setScalar(.606);
      const lag=this.reduced?0:.044*sin(t*2.1+d)+swing*.087;
      this.extras.wick.rotation.set(-pitch+lag,0,-roll-.011);
    }
  }

  // As the knee lifts, the free hand follows the upper fold above it.
  // Leave room for the fingers between the cuff and the edge of the
  // cloth, even at the top of the high step from the road.
  private gatherApron(arm: Arm) {
    const lap = this.extras.lap;
    const fold = smooth(.015, 1.43, this.robe.rotation.x + lap.rotation.x);
    const y = lerp(-.023, -.179, fold);
    const room = .062 + .021 * (1 - (this.seatPose?.aisle ?? 0));
    this.torso.updateMatrix();
    this.robe.updateMatrix();
    lap.updateMatrix();
    this.forearm.copy(this.torso.matrix).invert().multiply(this.robe.matrix).multiply(lap.matrix);
    const p = this.grip.set(lerp(-.173, -.148, this.sit), y, apronFront(y) - room / lap.scale.z);
    p.applyMatrix4(this.forearm);
    pose(arm, smooth(0, .722, this.cabin), [p.x, p.y, p.z], [-.71, -1, .041],
      [lerp(.292, .985, fold), -.187, lerp(.158, .462, this.sit)]);
  }

  private drape(s: number, stride: number, swing: number, transfer: number) {
    const e = this.extras;
    const walking = this.footing || this.onboard ? smooth(0, .61, stride) * (1 - s) : 0;
    const knee = max(this.legs[0].thigh.rotation.x, this.legs[1].thigh.rotation.x);
    const high = walking * smooth(1.428, 2.065, knee);
    const angle = walking * .876 * clamp(knee - .123, 0, 1.425) + .48 * high;
    const c = cos(angle), u = sin(angle);
    const bend = smooth(.02, .845, angle);
    const aisle = (this.seatPose?.aisle ?? 0) * (1 - s);
    const row = this.seatPose?.row ?? 0;
    this.robe.rotation.set(.035 * swing + 1.389 * s, 0, .036 * transfer, 'XYZ');
    const pivot = this.seatPose?.pivot ?? 0;
    const gatherSides = .168 + (.152 + .244 * row) * (1 - row);
    const fold = .207 * max(0, this.tuck - aisle) + gatherSides * aisle;
    this.robe.scale.set(1 - .172 * s + .076 * bend - fold, 1 - .033 * stride, 1 - .253 * pivot);
    // The apron rides on the leading knee. Its lower half drops from
    // that fold. The pleats behind can still follow the trailing calf.
    const fullness = 1 - .533 * s;
    e.lap.rotation.x = angle;
    e.backSeam.rotation.x = -1.559 * s;
    e.pleat.rotation.x = e.backSeam.rotation.x - .193 * angle;
    const front = this.footing?.rise(0, -.341 - .363 * u) ?? 0;
    // The side seams already pass over the projecting lip while the
    // trailing boot is still on the ground. Gather the pleat with them.
    const back = this.footing ? max(this.footing.rise(0, .354), this.footing.rise(0, -.053),
      this.footing.rise(0, -.211) * .774) : 0;
    // If she has to climb from road level, gather fabric above the
    // knees as well. Keep some length below each fold as it lifts.
    const gather = this.footing ? 1 : walking;
    const gap = .834 - this.hips.position.y + .012 * smooth(0, .049, max(front, back));
    const frontRise = gather * max(0, front + gap - .363 * (1 - c));
    const rearRise = gather * max(0, back + gap);
    const frontGather = max(0, frontRise - .244), backGather = max(0, rearRise - .244);
    const lift = min(.244, frontRise) / .397, trail = min(.244, rearRise) / .397;
    e.backPanel.scale.set(1, 1 - backGather / .363, fullness);
    e.lap.scale.set(1, 1 - frontGather / .363 + .309 * high, fullness - .192 * bend);
    e.backSeam.position.y = -.363 + backGather;
    e.pleat.position.set(0, -.363 * c + frontGather + .032 * high, -.363 * u - .083 * high);
    e.backDrop.scale.set(1, 1 - trail, 1 - .499 * s + .342 * walking);
    e.backDrop.position.y = .363 * (1 - trail);
    e.drop.scale.set(1, 1 - lift, 1 - .499 * s - .042 * bend);
    e.drop.position.y = .363 * (1 - lift);
    // In the footwell both knees turn together. Bring the pleats
    // forward across the seat lip and let the hem follow the calves
    // in towards the aisle beside the wheel.
    if (row > .001) {
      const [left, right] = this.legs;
      const knees = (left.thigh.rotation.x + right.thigh.rotation.x) / 2;
      const across = (left.thigh.rotation.z + right.thigh.rotation.z) / 2;
      const shin = (left.shin.rotation.x + right.shin.rotation.x) / 2;
      const seated = smooth(.201, .641, s);
      this.robe.rotation.set(lerp(this.robe.rotation.x, knees, row), 0,
        lerp(this.robe.rotation.z, across, row), 'ZXY');
      for (let i = 0; i < 2; i++) {
        const panel = i ? e.lap : e.backPanel;
        const seam = i ? e.pleat : e.backSeam;
        const skirt = i ? e.drop : e.backDrop;
        panel.rotation.x *= 1 - row;
        panel.scale.y = lerp(panel.scale.y, 1, row);
        panel.scale.z = lerp(panel.scale.z, i ? .559 : .579 - .238 * seated, row);
        seam.rotation.x = lerp(seam.rotation.x, shin, row);
        seam.position.y = lerp(seam.position.y, -.382, row);
        seam.position.z *= 1 - row;
        skirt.scale.y = lerp(skirt.scale.y, .822, row);
        skirt.scale.z = lerp(skirt.scale.z, i ? .541 : .551 - .246 * seated, row);
        skirt.position.y = .363 * skirt.scale.y;
      }
    }
    // The pocket and the wooden spoons travel with the cloth.
    const cut = -.352 - .044 * high;
    apronSeam(seamA, e, cut - .057);
    apronSeam(seamB, e, cut + .057);
    const pitch = atan2(seamB.y - seamA.y, seamB.x - seamA.x);
    apronSeam(seamA, e, cut);
    e.pocket.position.y = seamA.x + .012 * sin(pitch);
    e.pocket.position.z = seamA.y - .012 * cos(pitch);
    e.pocket.rotation.set(pitch, 0, .071);
    e.spoons.rotation.x = lerp(-.128 - 1.416 * s, .087 - this.robe.rotation.x - pitch, row);
  }

  curtain(t: number) {
    for (const arm of this.sleeves) greet(arm, this.role, t + this.seed, 1, this.reduced ? 0 : 1, true);
    if (this.role === 'driver') this.head.rotation.x -= .14 + .076 * (this.reduced ? 0 : sin(t*3));
  }

  update(dt: number, t: number) {
    const seed = this.seed;
    const role = this.role;
    const strength = this.reduced ? .22 : 1;
    const s = this.sit = damp(this.sit, this.sitTarget, 8.6, dt);
    this.cabin = damp(this.cabin, this.onboard ? 1 : 0, 9, dt);
    this.stoop = damp(this.stoop, this.doorway ? 1 : 0, 14, dt);
    if (role === 'dave' || role === 'yaga') {
      const narrow = this.footing || (role === 'yaga' ? this.sitTarget < .2 : this.doorway && abs(this.root.position.x) > .63);
      this.tuck = damp(this.tuck, this.onboard && narrow ? smooth(.73, .25, s) : 0, 23, dt);
    }
    this.attention = damp(this.attention, this.focus ? 1 : clamp01(this.talk), 12, dt);
    // Let a hand gather speed on the first syllable. The mouth still
    // receives the immediate voice level, including brief consonants.
    this.cadence = damp(this.cadence, clamp01(this.talk * 1.29), 14, dt);
    this.speech = damp(this.speech, this.cadence, 10.2, dt);
    // A greeting has a finite hold. A visitor can stand beside an actor
    // for a whole conversation without keeping their hand in the air.
    this.nearby = this.greeting ? this.nearby + dt : 0;
    const hold = (role === 'jac' ? 1.15 : 1.48 + .32 * sin(seed)) * (this.greeting === 2 ? .8 : 1);
    const acknowledge = this.nearby > 0 ? 1 - smooth(hold, hold + .51, this.nearby) : 0;
    this.inclination = damp(this.inclination, acknowledge, 8.17, dt);
    this.wave = damp(this.wave, this.inclination, 7.96, dt);
    this.walk = damp(this.walk, min(1, this.pace / 1.2), this.pace ? 16 : 11, dt);
    const stride = this.walk * (1 - s);
    this.phase = (this.phase + this.pace * dt / (2 * this.stride)) % 1;
    if (this.footing) this.phase = this.footing.phase(this.phase, this.stride);
    const swing = cos(tau * this.phase) * stride;
    const transfer = sin(tau * this.phase) * stride * (1 - .62 * (this.seatPose?.aisle ?? 0));
    const breath = sin(t * (1.61 + .22 * sin(seed)) + seed) * strength;
    const beat = sin(t * 3.87 + seed) * .68 + cos(t * 7.7 + seed) * .32;
    const voiced = this.lips.active;
    this.lips.sample(dt);
    if (voiced && !this.lips.active) this.talk = 0;
    const voice = voiced ? this.lips.jaw : this.talk > .014 ? this.speech * max(0, .31 + .39 * sin(t*22) + .31 * sin(t*13.17)) : 0;
    // Slow torso response, followed by a smaller delayed counter-motion of
    // the neck. The eyes continue to watch the road while the cabin banks.
    this.lean = damp(this.lean, this.swayX, 8, dt);
    this.bank = damp(this.bank, this.swayZ, 9, dt);
    this.tilt = damp(this.tilt, this.lean, 12, dt);
    this.roll = damp(this.roll, this.bank, 12, dt);
    const crouch = (role === 'dave' ? .147 : role === 'horseman' ? .118 :
      role === 'wick' ? .087 : role === 'jac' ? .068 : role === 'tock' ? .051 : .021) * this.stoop;
    const act = this.acting;
    const h = .849 - (act?.dip ?? 0) - .051 * abs(swing) - .008 * stride - crouch - .018 * sin(s * PI) - (this.seatPose?.knee ?? 0);
    const shift = (.017 * sin(seed * 1.476) + .016 * sin(t * .89 + seed) * strength) * (1 - stride) * (1 - s);
    const edge = this.seatPose?.edge ?? 0;
    // Keep the satchel, shell and back pleats clear of the wood as
    // the rider slides onto the cushion.
    const staff = role === 'yaga' || role === 'driver';
    const bulky = staff || role === 'horseman' || role === 'kappa' || role === 'gus' || role === 'local';
    const scoot = this.seatPose && bulky ? .011 : .032;
    this.hips.position.set(.025 * transfer + shift - edge * .041, lerp(h, (this.seatPose?.height ?? .573) / this.scale, s),
      -.018 * s + scoot * sin(s * PI) + (this.seatPose?.back ?? 0) * (1 - s));
    // Lean in towards the aisle while rising beside the window. The
    // leg solver below keeps both boots planted under this weight shift.
    if (this.tuck > .001 && this.onboard && !this.footing) {
      const x = this.root.position.x;
      this.hips.position.x -= .096 * this.tuck * Math.sign(x) * smooth(.61, .855, abs(x));
    }
    const aisle = (this.seatPose?.aisle ?? 0) * (1 - s);
    const free = (this.seatPose?.swingRoom ?? 0) * aisle;
    const passing = this.seatPose?.passing ?? 0;
    const aside = this.seatSide * passing;
    this.hips.position.x += (role === 'local' ? .034 : .044) * aside;
    this.hips.position.x += (this.seatPose?.space ?? 0) * s;
    if (staff && this.seatPose) this.hips.position.x -= (role === 'yaga' ? .018 : .036) * aisle * (1 - this.seatPose.row);
    this.hips.rotation.z = -.018 * transfer;
    this.hips.rotation.y = -.056 * this.forward * swing;
    // A heavy coat gathers at the waist on the narrow front cushions.
    const gather = role === 'dave' || this.seatPose?.single ? .124 : .056;
    this.hips.scale.x = 1 - gather * s - (role === 'dave' ? .184 : .072) * aisle;
    this.hips.scale.z = 1 - (role === 'dave' ? .162 : role === 'jac' ? .091 : .032) * s -
      (role === 'dave' ? .132 : .019) * aisle - (this.seatPose?.tuck ?? 0);
    for (const leg of this.legs) this.step(leg, s, stride);

    const glance = sin(t * .437 + seed * 4) * .215 + sin(t * 1.31 + seed) * .04;
    this.look = damp(this.look, glance * strength * (1 - .77 * this.attention) + this.turn * .298 - s * this.seatSide * .137, 6, dt);
    const bend = this.hunch * (1 - .43 * s) - (role === 'yaga' ? .116 * aisle : 0) +
      .06 * stride + 2.03 * crouch + .136 * sin(s * PI);
    const turn = (this.seatPose?.lift ?? 0) * (1 - s);
    const duck = .038 * (this.seatPose?.duck ?? 0) * (1 - s);
    this.bend = damp(this.bend, lerp(bend, min(bend, .123), turn) + duck, 12, dt);
    const bow = role === 'count' ? .139 : role === 'yaga' || role === 'driver' ? .067 : 0;
    // A seat back and the window side cushion the body as the
    // suspension rocks. Passengers can still lean freely into the aisle.
    const support = this.seatPose && this.lean > 0 ? 1 - .73 * s : 1;
    const bank = edge * this.bank < 0 ? this.bank * (1 - .79 * abs(edge)) : this.bank;
    const lean = -this.bend - .107*this.reel + (act?.lean ?? 0) + this.lean * support + breath * .012 - this.speech * .028 * beat - bow * this.wave;
    // Turn the basket onto the lap before leaning towards the shelf.
    const basket = this.habit === 'basket' && this.seatSide > 0 ? .188 * passing : 0;
    const twist = basket + (.133 * swing + this.look * .29) * (1 - .54 * free);
    this.torso.rotation.set(lean, twist + (act?.twist ?? 0),
      bank - .147 * aside + .025 * transfer - .011 * breath + shift * 1.871 + this.reel * this.seatSide * .138
        + (this.seatPose?.incline ?? 0) * s);
    this.doorTurn = 0;
    if (role === 'local' && this.acting && this.onboard && this.doorway && abs(this.root.position.z + 4.45) < .7) {
      const { x, z } = this.root.position;
      const narrow = smooth(.882, 1.453, x) * smooth(2.09, 1.824, x);
      this.doorTurn = clamp((z + 4.45) * 1.245, -.397, .397) * narrow;
      this.torso.rotation.y -= this.doorTurn;
    }
    if (role === 'dave' && this.onboard && this.footing) {
      // Square his shoulders with the jambs slightly ahead of the turn
      // out of the aisle. His lower body can finish the diagonal step.
      const yaw = this.root.rotation.y, x = this.root.position.x;
      const square = PI * .5 * Math.sign(sin(yaw)) - yaw;
      const turn = clamp(atan2(sin(square), cos(square)), -.61, .61);
      const gather = this.tuck * smooth(.501, 1.018, x) * smooth(1.901, 1.44, x);
      this.torso.rotation.y *= 1 - gather;
      this.torso.rotateOnWorldAxis(up, (turn - this.hips.rotation.y) * gather);
    }
    this.torso.scale.y = 1 + .006 * breath;
    const blink = role === 'kappa' ? .36 : 1;
    this.head.rotation.set(
      this.bend * .857 + (act?.pitch ?? 0) - this.tilt * .67 + blink * (.032 * cos(t*1.19+seed) * strength - this.speech * (.036 * beat + .028 * voice)),
      this.look - .088 * swing + (act?.yaw ?? 0),
      .115 * aside - .72 * this.roll + (act?.tilt ?? 0) + (.029 + .062 * this.speech) * strength * sin(t*1.96+seed) * blink,
    );
    this.portrait.animate(t, dt, seed, this.attention, voice, this.speech, this.turn, this.reduced, voiced ? this.lips : undefined, act);
    if (this.extras.lap) this.drape(s, stride, swing, transfer);
    for (const arm of this.sleeves) this.poseArm(arm, s, swing, breath, beat, t);

    const e = this.extras;
    if(e.muffler){
      const pressure = smooth(.062,.413,-this.head.rotation.x);
      // Turn the top fold around the base of the neck. It gives
      // at the chin without sinking into the coat at the shoulders.
      const dip = -.146 * pressure;
      e.muffler.rotation.set(dip, 0, -.022 * pressure * sin(this.head.rotation.y));
      e.muffler.position.set(0, .579 * (1 - cos(dip)), -.579 * sin(dip));
    }
    const hemWidth = e.padding ? lerp(1, e.padding.scale.x, .64) : 1;
    for (let i=0; i<this.hems.length; i++) {
      const {front,back} = this.hems[i];
      const advance = this.legs[i].thigh.rotation.x - lean;
      const tilt = max(0, advance - .08) * (1 - s);
      front.rotation.x = tilt * (e.lap && (this.footing || this.onboard) ? .15 : .771) + .245 * s;
      back.rotation.x = min(0, advance) * .68 * (1 - s);
      front.scale.set(hemWidth + .054*stride, 1 - .691*s, 1 + .132*tilt);
      back.scale.set(hemWidth + .041*stride, 1 - .718*s, 1 + .061*stride);
    }
    if (e.cape) {
      // Pull the long edges together before passing the first pair
      // of seats. Gather the rest as he turns and lowers himself.
      e.cape.scale.set(1 - .281 * this.cabin, 1 - .534 * s - .21 * aisle - .145 * turn,
        1 - .514 * s - .219 * aisle - .172 * turn);
      e.cape.rotation.x = -.085 * stride + .026 * breath + .124 * aisle + .03 * s;
      e.cape.rotation.y = -.054 * swing - .04 * breath;
    }
    if (e.shell) e.shell.scale.z = 1-.432*s;
    if (e.pack) e.pack.scale.z = 1 - (role === 'gus' ? .405 : .33) * s;
    if (e.bag) {
      e.bag.position.y = .054 + .139 * s + .068 * turn;
      e.bag.position.x = .145 - .11 * s - .036 * aisle - .085 * free - .012 * (1 - this.cabin);
      e.bag.position.z = -.191 + .035 * turn;
      e.bag.rotation.y = -.274 + .079 * swing;
      e.bag.rotation.z = .044 + .099 * transfer;
    }
    if (e.bomb) {
      e.bomb.position.y = .167 + .077 * s + .054 * turn;
      e.bomb.position.z = -.225 + .054 * turn;
    }
    if (e.hand) e.hand.rotation.z = -Math.floor(t * 2) * PI/6;
    if (e.camera) {
      const lift = act?.lift ?? 0;
      const tucked = this.seatPose?.row ?? 0;
      const row = turn + .33 * s * tucked;
      e.strap.position.set(0, .061 * lift + .032 * row, -.074 * lift + .023 * row + .006 * tucked);
      e.camera.position.set(-.021,.19,-.272).add(e.strap.position);
      e.camera.rotation.set(.053 * stride + s * .13 - .048 * lift - .813 * row, .045 * transfer, .034 * breath * (1-lift) + .071 * swing);
    }
    if (e.needle) e.needle.rotation.z = -t * 1.34;
    if (e.pumpkin?.visible) this.lamplight?.update(t, dt, voice, this.reduced, act);
    if (e.pumpkin?.parent === this.torso) {
      e.pumpkin.rotation.y = this.head.rotation.y;
      e.pumpkin.rotation.x = this.head.rotation.x;
      e.pumpkin.position.y = .928 + .006 * breath + .009 * voice;
    }
    if (e.wingL) {
      for (const d of sides) {
        const wing = d < 0 ? e.foldL : e.foldR;
        wing.scale.set(1 - .768 * this.cabin - .051 * passing - .061 * aisle, 1 - .31 * this.cabin, 1 - .54 * this.cabin);
        wing.rotation.z = -d * (.39 * this.cabin + .074 * breath);
        const feeler = d < 0 ? e.feelerL : e.feelerR;
        feeler.rotation.z = d * (.05 * sin(t*3.41+d) * strength + .087 * this.speech * beat);
        feeler.rotation.x = -.096 * swing - .62 * this.stoop;
      }
    }
    this.talk = damp(this.talk, 0, 1.1, dt);
  }

  dispose() {
    this.root.removeFromParent();
    for (const mesh of this.meshes) {
      mesh.skeleton.dispose();
      mesh.geometry.dispose();
    }
    this.extras.pumpkin?.removeFromParent();
  }
}
