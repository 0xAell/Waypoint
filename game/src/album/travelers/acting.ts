import { Euler, Matrix4, Quaternion, Vector3, type Bone } from 'three';
import { move, reach } from '../../company/hands';
import { clamp, damp, lerp, smooth } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import { Reading } from '../../passengers/direction';
import type { Arm, Figure, Leg } from '../../passengers/figure';
import type { Rider } from '../../passengers/rider';
import type { Point } from '../../passengers/sculpt';
import { bend } from './fitting';
import type { Moment, Part } from './part';

const joint = new Vector3();
const shoe = new Matrix4();
const holdPoint = new Vector3(), handRotation = new Quaternion(), angles = new Euler();

function boot(f: Figure, leg: Leg) {
  shoe.copy(f.hips.matrix);
  for (const bone of [leg.thigh, leg.shin, leg.shoe]) {
    bone.updateMatrix();
    shoe.multiply(bone.matrix);
  }
  return shoe;
}

// The short boots have a narrower welt than the footstep solver assumes.
// Once both feet rest below the seat, find the lowest point on each
// elliptical sole and let the leg solver lower the heel the last few mm.
function settle(f: Figure, dt: number, breadth: number) {
  if (f.sit < .997) return;
  f.hips.updateMatrix();
  for (const leg of f.legs) {
    const a = boot(f, leg).elements;
    const radius = Math.hypot(.072 * a[1] * breadth, .13 * a[9]);
    const base = (a[13] - .095 * a[5] - .055 * a[9] - radius) * f.scale;
    const offset = leg.raise ?? 0;
    leg.raise = damp(offset, clamp(offset + .0015 - base, -.019, .01), 16, dt);
  }
}

// The projecting heel can straddle the 27 mm sill at either door,
// especially when the ankle has already reached the level floor.
// Bend the knee to keep the entire welt clear without moving the hip,
// changing the length of either bone or upsetting the pitch of the foot.
function clearance(leg: Leg, lift: number) {
  const { thigh, shin, shoe } = leg;
  const a = -shin.position.y, b = -shoe.position.y;
  const pitch = thigh.rotation.x, knee = pitch + shin.rotation.x, roll = thigh.rotation.z;
  const y = a * cos(pitch) + b * cos(knee);
  const x = y * sin(roll), h = y * cos(roll) - lift;
  const z = a * sin(pitch) + b * sin(knee);
  const r = Math.hypot(x, h), length = Math.hypot(r, z);
  const bend = -Math.acos(clamp((length * length - a * a - b * b) / (2 * a * b), -1, 1));
  const angle = Math.atan2(z, r) + Math.acos(clamp((a * a + length * length - b * b) / (2 * a * length), -1, 1));
  thigh.rotation.set(angle, 0, Math.atan2(x, h), 'ZXY');
  shin.rotation.x = bend;
  shoe.rotation.x += knee - angle - bend;
  shoe.rotation.z = -thigh.rotation.z;
}
function finger(bone: Bone, y: number, angle: number, pitch = 0) {
  bone.rotation.set(pitch, 0, angle);
  // The glove mesh starts at the cuff. Rotate the distal vertices
  // about the knuckle rather than sweeping the whole palm sideways.
  joint.set(0, y, 0);
  bone.position.copy(joint).applyQuaternion(bone.quaternion).negate().add(joint);
}

export function curl(arm: Arm, bend: number, index = bend, thumb = .15) {
  const size = arm.palmScale ?? 1;
  const d = arm.side;
  finger(arm.fingers, -.063 * size, -d * bend);
  if (arm.index) finger(arm.index, -.063 * size, -d * index);
  finger(arm.thumb, -.036 * size, d * thumb, -.07);
}

/** Keep the exact contact when a raised wrist needs a different elbow
 * plane, for instance to look through field glasses beside another rider. */
export function grasp(arm: Arm, item: Bone, point: Point, palm: Point, grip: Point, pole: Point) {
  handRotation.setFromEuler(angles.set(...grip, 'ZYX')).premultiply(item.quaternion);
  holdPoint.set(...point).applyQuaternion(item.quaternion).add(item.position)
    .sub(joint.set(...palm).applyQuaternion(handRotation));
  angles.setFromQuaternion(handRotation, 'ZYX');
  move(arm, 1, [holdPoint.x, holdPoint.y, holdPoint.z], pole, [angles.x, angles.y, angles.z]);
}

// A round object cradled in two hands. The writing hand can run up its
// side while the near hand continues to support its full weight.
export function cradle(arm: Arm, item: Bone, m: Moment, radius: number, y: number) {
  const d = arm.side, size = arm.palmScale ?? 1;
  const touch = d > 0 ? m.touch : 0;
  const grip = 1.616 + m.lift * .59 + touch * .36 - item.rotation.x;
  reach(arm, item,
    [d * (radius + .0157 + .0018 * Math.sin(Math.PI * touch)), y + .081 * touch, .007 + .012 * touch],
    [-d * .036 * size, -.057 * size, 0],
    [grip, d * (.31 + .084 * touch), d * (.116 + .046 * touch)], .074);
  curl(arm, .53 - .29 * touch, .48 - .36 * touch, .13);
}

/** A 34 mm turned handle. Keep the thumb on the inside of the post
 * while the shoulder follows the crank or the paying-out bobbin. */
export function spindle(arm: Arm, handle: Bone, m: Moment) {
  const d = arm.side, size = arm.palmScale ?? 1;
  reach(arm, handle, [d * .021, -.013, .009], [-d * .033 * size, -.054 * size, 0],
    [1.598 + .031 * m.lift, d * .431, d * .137], .089);
  curl(arm, .79, .79, -.61);
}

/** Cradle a shallow plate with the thumbs above the bevel. */
export function saucer(a: Arm, item: Bone) {
  const d = a.side, size = a.palmScale ?? 1;
  reach(a, item, [d * .09276, -.02018, .00621], [-.033 * d * size, -.054 * size, 0],
    [1.047, -d * .297, -d * .423], .081);
  curl(a, .963, 1.114, -.314);
}

/** Distance from the coat while carrying, resting above the knees and
 * holding up for a closer look. In the shortest row the projecting
 * card pocket limits this reach by another 28 mm. */
export function depth(m: Moment, carry: number, rest: number, raised: number) {
  return m.tuck - lerp(carry, lerp(rest, raised, m.lift), m.ride);
}

const { sin, cos } = Math;

/** The eyes lead the head, which leads the shoulders. The score gives
 * destinations; the same slow physical response bridges a seek or a cut
 * to a different record. The driver and ordinary riders keep their clocks. */
export class Acting extends Reading {
  readonly moment: Moment = {
    time: 0, motion: 1, ride: 0, tuck: 0, lift: 0, touch: 0, strength: 0, turn: 0, energy: 0, emission: 1,
  };
  private figure?: Figure;
  private lookingAt = -1;
  private player = 0;
  private beside = false;
  private welcome = 0;
  private greetingLength = 1.47;
  private answering = 0;
  private cooldown = 0;
  private reach = 0;

  constructor(private readonly part: Part) {
    super();
  }

  /** Let the passenger notice a glance before answering. Repeated taps
   * between hands and face never turn a nod into a loop. */
  acknowledge() {
    if (this.cooldown > 0) return;
    this.answering = .76 + .03 * (Math.abs(this.part.seed) % 14);
    this.cooldown = 13;
  }

  onStep(f: Figure, plate: boolean) {
    if (!f.footing || !f.onboard) return;
    if (f.root.position.x > 1.12 && !(plate && f.root.position.z < -3.76)) return;
    const breadth = this.part.style.breadth;
    f.hips.updateMatrix();
    for (const leg of f.legs) {
      boot(f, leg);
      let under = 0;
      for (let i = 0; i < 36; i++) {
        const angle = Math.PI * i / 9;
        const edge = i >= 18;
        const x = (edge ? .078 : .072) * breadth * sin(angle);
        const z = -.055 - (edge ? .136 : .13) * cos(angle);
        const y = (edge ? -.086 : -.095) + .008 * Math.exp(-((z + .025) ** 2 / .00076));
        joint.set(x, y, z).applyMatrix4(shoe);
        under = Math.max(under, f.footing.rise(joint.x, joint.z) - joint.y);
      }
      if (under > 0) clearance(leg, Math.min(.034, under + .0006));
    }
  }

  prepare(d: Duty, r: Rider, time: number | undefined, energy: number, dt: number, reduced: boolean) {
    const f = r.fig, m = this.moment;
    const { score } = this.part;
    this.figure = f;
    const s = r.seat;
    const seated = r.state === 'seated' && !!s;
    if (seated) settle(f, dt, this.part.style.breadth);
    const strength = reduced ? .26 : 1;
    const active = time !== undefined;
    if (active) m.time = time;
    const t = m.time;
    m.motion = strength;
    m.ride = damp(m.ride, seated ? 1 : 0, seated ? 2.96 : 9.4, dt);
    // Gather the side panels into folds at the waist when the elbows
    // come forward. Leave the centre front free for pockets and buttons.
    f.extras.padding.scale.x = 1 - .17 * m.ride;
    // In the short rear bay the single chair ahead has a projecting
    // card pocket. Draw bulky belongings a little closer to the chest.
    let pitchRoom = .803;
    if (s) for (const ahead of d.model.seats) {
      if (ahead.z < s.z && Math.abs(ahead.x - s.x) < .223)
        pitchRoom = Math.min(pitchRoom, s.z - ahead.z);
    }
    m.tuck = Math.min(.028, .803 - pitchRoom) * m.ride;
    m.energy = damp(m.energy, energy, 5.1, dt);
    m.strength = damp(m.strength, active && f.onboard ? 1 : 0, 1.41, dt);
    let i = score.length - 1;
    while (i > 0 && score[i][0] > t) i--;
    const [start, look, lift = 0, touch = 0] = score[i];
    const side = (s?.x ?? f.seatSide) > 0 ? -1 : 1;
    const window = s && d.model.seats.find(p => p.visitor && p.z === s.z && s.x * p.x > 0);
    f.seatPose?.share(side === 1 && !!window, side === -1 && !!window, dt);
    // The cushion is reserved before a player steps away from the wheel.
    // Save the welcome until they actually arrive beside the passenger.
    // Once seated, the eye can lean another .175 m past its usual .108 m
    // offset to see a keepsake. Keep the reply until the window is vacated.
    const reach = this.beside ? .30 : .26;
    const here = !!window && (!d.foot ||
      Math.abs(d.foot.x - window.x) < .15 && Math.abs(d.foot.z - window.z) < reach);
    // The usher assigns the seat before the traveler walks down the aisle.
    // A first meeting only happens when both people can see one another.
    const together = here && seated && m.ride > .64;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const reply = this.answering > 0 && this.answering <= dt;
    this.answering = here ? Math.max(0, this.answering - dt) : 0;
    this.welcome = together && active ? Math.max(0, this.welcome - dt) : 0;
    if (!together) this.beside = false;
    else if ((!this.beside || reply) && active && look !== 'rest') {
      this.greetingLength = reply ? 2.81 : 1.47;
      this.welcome = this.greetingLength;
      this.beside = true;
    }
    const stage = active ? this.welcome > 0 ? 'neighbor' : look : 'road';
    const moment = this.welcome > 0 ? this.greetingLength - this.welcome : t - start;
    const nod = Math.sin(Math.PI * smooth(.09, 1.06, moment));
    const echo = sin(t * .71 + f.seed);
    // Look at someone sitting beside us just once. An unoccupied seat
    // gives way to a longer view of the lanterns on the other bank.
    const hello = here && stage === 'neighbor' && (this.welcome > 0 || moment < 2.36);
    this.player = damp(this.player, hello ? 1 : 0, 4.1, dt);

    let yaw = 0, pitch = -.143, twist = 0, lean = -.016, tilt = 0;
    let smile = .12, brow = 0, eyes = 0, iris = -.11, lids = 0;
    if (seated) {
      const away = stage === 'window' || stage === 'neighbor';
      if (away) {
        const sweep = (.116 * sin(.81 * t) + .054 * cos(.51 * t)) * strength;
        const friend = this.player;
        yaw = side * (.83 + .167 * friend + sweep);
        twist = side * (.123 + .068 * friend + .21 * sweep);
        pitch = .067 + (.062 * echo - .119 * nod) * strength - .078 * friend;
        eyes = side * (.137 + .056 * friend + .036 * echo);
        iris = -.047 + .054 * echo * strength;
        lean = -.042 - .047 * friend;
        tilt = side * (.052 + .066 * friend);
        smile = .36 + .48 * friend;
        brow = .28 + .23 * friend;
      } else if (stage === 'screen') {
        // The screen sits on this side of the rack about 1.1 m ahead.
        yaw = .068 * side;
        twist = .018 * side;
        pitch = .298 + .014 * echo;
        eyes = .034 * side;
        iris = .038;
        smile = .18 + .18 * m.energy;
        brow = .158 + m.energy * .31;
      } else if (stage === 'hands') {
        lean = -.072;
        yaw = -.113 * side + .052 * echo * strength;
        pitch = -.479 + .144 * m.lift;
        twist = -.018 * side;
        eyes = .023 * side;
        iris = -.246;
        tilt = -.076 * side;
        smile = .47;
        brow = .22 + .19 * m.touch;
      } else {
        yaw = -.156 * side;
        pitch = -.012;
        iris = -.083;
        if (stage === 'rest') {
          lids = .975;
          pitch -= .149;
          tilt = side * .084;
        }
      }
    } else if (r.state === 'waiting') {
      // She follows the arriving bus to the pole, then checks the step.
      const point = f.root.position;
      const near = d.bus.toWorld(.5, 0, -4.45);
      const x = point.x - near.x, z = point.z - near.z;
      const a = Math.atan2(x, z) - f.root.rotation.y;
      yaw = clamp(Math.atan2(sin(a), cos(a)), -.71, .71);
      pitch = d.model.stepwells.front > .92 ? -.109 : .016;
      eyes = .128 * yaw;
      iris = -.069;
    } else if (r.state === 'boarding' || r.state === 'leaving') {
      const door = f.root.position.x > .62 && (f.root.position.z < -3.73 || Math.abs(f.root.position.z) < .34);
      pitch = door ? -.241 : -.023;
      iris = door ? -.21 : -.044;
      yaw = s ? -.169 * Math.sign(s.x) : 0;
      smile = .24;
    }

    if (seated && active && this.part.expression) {
      const e = this.part.expression(m, stage);
      const attention = 1 - .8 * this.player;
      if (e.throughLens) {
        // Lower the glasses before turning towards the next view.
        yaw = lerp(yaw, -.14 * side, e.throughLens);
        pitch *= 1 - e.throughLens;
        eyes *= 1 - e.throughLens;
        iris *= 1 - e.throughLens;
      }
      yaw += (e.yaw ?? 0) * attention * strength;
      twist += (e.twist ?? 0) * attention;
      pitch += (e.pitch ?? 0) * attention * strength;
      tilt += (e.tilt ?? 0) * attention;
      lean += (e.lean ?? 0) * attention;
      smile = clamp(smile + (e.smile ?? 0) * attention, 0, 1);
      brow = clamp(brow + (e.brow ?? 0) * attention, -.27, 1);
      lids = clamp(lids + (e.lids ?? 0) * attention, 0, 1);
    }
    const shift = this.lookingAt !== i || !active;
    this.lookingAt = i;
    const change = (v: number, target: number, rate = 5) => damp(v, target, rate, dt);
    this.gaze = change(this.gaze, eyes + clamp(yaw - this.yaw, -.144, .144), 12);
    this.focus = change(this.focus, iris + clamp(pitch - this.pitch, -.094, .094), 14);
    this.pitch = change(this.pitch, pitch, shift ? 1.91 : 4.41);
    this.yaw = change(this.yaw, yaw * (reduced ? .71 : 1), shift ? 1.46 : 3.84);
    this.twist = change(this.twist, twist * strength, 2.83);
    this.lean = change(this.lean, lean * strength, 3.46);
    this.tilt = change(this.tilt, tilt * strength, 3);
    this.smile = change(this.smile, smile, 3.71);
    this.raise = change(this.raise, brow);
    this.arch = change(this.arch, -.22 * this.player + .11 * m.touch);
    this.lids = change(this.lids, lids);
    m.lift = change(m.lift, active && seated ? lift * lerp(.41, 1, strength) : 0, seated ? 2.86 : 6.25);
    const target = active && seated ? touch * strength : 0;
    if (this.part.reachRate) {
      // A long reach needs time to accelerate. Integrate two equal
      // dampers together to retain the momentum of a gesture even
      // when the player seeks to a different part of the record.
      const step = (seated ? this.part.reachRate : 6.25) * dt, decay = Math.exp(-step);
      const delta = this.reach - target;
      m.touch = target + (m.touch - target + delta * step) * decay;
      this.reach = target + delta * decay;
    } else m.touch = change(m.touch, target, 3.64);
    m.turn = side;
    m.emission = 1;
    this.part.animate(f, m);
  }

  override arm(arm: Arm) {
    const f = this.figure;
    if (!f) return;
    if (arm === f.sleeves[0]) this.part.hold?.(f, this.moment);
    arm.upper.position.x += arm.side * .015 * this.moment.ride;
    arm.upper.position.z -= .014 * this.moment.ride;
    this.part.hand(arm, f.extras.item, this.moment, f.extras);
    bend(arm, this.moment.ride, f.torso.rotation.y);
  }
}
