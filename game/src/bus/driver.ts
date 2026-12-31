import * as T from 'three';
import { clamp, damp, smooth } from '../core/math';
import { Paint } from '../inside/art';
import { felt, tailor } from '../inside/tailoring';
import { Feed, ratio } from '../manhattan/column';
import type { RimShade } from './rimShade';
import type { ControlReach } from './controlReach';
import { sewnSleeve } from './shoulder';
import { DrivingHand } from './drivingHand';
import { Operator, uniform } from '../manhattan/operator';
import { drivingShoe } from './drivingShoe';
import { ServiceWatch, cabSleeve, armLength, sleeveCut } from '../manhattan/watch';
import { Silas, conductor, spectral } from '../manhattan/silas';
import { Porter } from '../inside/porter';
import { coat, sock } from '../inside/livery';
import { foldedHand, forearmShell } from './grip';
import { pad, pressAngle, spindle } from './treadles';
import { pack } from './packing';
import { dressPanel, rubbedMetal } from './cabFinish';
import { helm } from './instruments';
import type { HornStroke } from './handwheel';

const right = new T.Vector3(1, 0, 0);
function tailoring(d: number, human: boolean, stanchion = false) {
  const sleeve = new Paint(),
    forearm = new Paint(),
    grip = new Paint();
  const crown: [number, number, number][] = human
    ? [
        [-0.032, 0.054, 0.061],
        [-0.016, 0.073, 0.081],
      ]
    : [[-0.032, 0.046, 0.051]];
  // Each articulated section is modelled on +Y and fitted to its two pivots.
  tailor(
    sleeve.b,
    [
      [-0.046, 0, 0],
      [-0.042, 0.027, 0.028],
      ...crown,
      [0, 0.085, 0.09],
      [0.037, 0.098, 0.103],
      [0.091, 0.104, 0.101],
      [0.125, 0.095, 0.096],
      [0.147, 0.084, 0.084],
      [0.216, 0.07, 0.069],
    ],
    human ? '#1e354b' : '#23424a',
    undefined,
    undefined,
    20,
  );
  // The braid follows the taper of the sleeve. Turn it back at each
  // end so that the lining and gold piping never cut through the cuff.
  for (const [a, c, r, end, tone] of [
    [0.131, 0.15, 0.099, 0.096, '#152e39'],
    [0.15, 0.166, 0.096, 0.092, '#aa8253'],
    [0.166, 0.188, 0.092, 0.089, '#262431'],
    [0.188, 0.204, 0.089, 0.086, '#d6b16f'],
    [0.204, 0.217, 0.086, 0.082, '#142f37'],
  ] as const) {
    tailor(
      sleeve.b,
      [
        [a, r - 0.01, r - 0.01],
        [a, r, r],
        [c, end, end],
        [c, end - 0.012, end - 0.012],
      ],
      tone,
      undefined,
      undefined,
      20,
    );
  }
  sleeve.b.ball(0.078, human ? '#1e354b' : '#633125', [0, 0.238, 0], [0.943, 1, 0.97], 12);
  const glove = human ? new DrivingHand(d, stanchion) : undefined;
  if (human) {
    cabSleeve(forearm.b, d);
  } else {
    forearmShell(forearm.b, d);
    foldedHand(grip.b, d, helm.radius);
  }
  const upper = felt(sleeve),
    lower = felt(forearm),
    tip = glove?.root ?? felt(grip);
  if (glove) upper.scale.set(0.803, 1, 0.803);
  else {
    const casting = tip.children[0] as T.Mesh;
    casting.material = rubbedMetal();
    dressPanel(casting.geometry, 'brushed');
  }
  return { upper, lower, tip, glove };
}

export function boardingArm(side: number) {
  const { upper, lower, tip, glove } = tailoring(side, true, true);
  const watch = side < 0 ? new ServiceWatch(lower, true) : undefined;
  const root = new T.Group();
  root.name = 'Steadying hand';
  root.add(upper, lower, tip);
  root.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    o.castShadow = false;
    o.receiveShadow = true;
  });
  return { root, side, upper, lower, glove: glove!, watch };
}

function arm(d: number, human: boolean) {
  const { upper, lower, tip, glove } = tailoring(d, human);
  const seam = glove ? sewnSleeve(upper, d) : undefined;
  const shoulder = new T.Vector3(0.207 * d, 0.974, -0.126),
    elbow = new T.Vector3(),
    delta = new T.Vector3(),
    wrist = new T.Vector3(),
    pole = new T.Vector3();
  const x = new T.Vector3(),
    z = new T.Vector3(),
    frame = new T.Matrix4();
  const thumb = new T.Vector3();
  if (glove) thumb.copy(glove.press);
  else if (d > 0) {
    const p = (tip.children[0] as T.Mesh).geometry.attributes.position;
    for (let j = 0; j < p.count; j++) if (p.getZ(j) < thumb.z) thumb.fromBufferAttribute(p, j);
  }
  function fit(node: T.Group, from: T.Vector3, to: T.Vector3) {
    delta.subVectors(to, from);
    node.position.copy(from);
    node.scale.y = delta.length() / sleeveCut;
    delta.normalize();
    z.crossVectors(right, delta).normalize();
    x.crossVectors(delta, z);
    node.quaternion.setFromRotationMatrix(frame.makeBasis(x, delta, z));
  }
  function reach(
    spin: number,
    breath: number,
    horn?: HornStroke,
    hand?: { angle: number; raise: number },
    operation?: ControlReach,
  ) {
    // Hands turn with the wheel until a wrist would cross the column.
    // Beyond that point the rim runs through the inner hand.
    const action = operation?.side === d ? operation : undefined;
    const lift = hand?.raise ?? 0;
    const turn = Math.min(0.34, Math.abs(spin)) + 0.294 * Math.tanh(Math.max(0, Math.abs(spin) - 0.34) / 0.294);
    const theta = (d > 0 ? 0.17 : Math.PI - 0.17) + (hand?.angle ?? turn * Math.sign(spin));
    const stroke = d > 0 ? horn : undefined;
    const pad = stroke?.reach ?? 0;
    const phase = stroke?.phase ?? 0;
    const opening = glove ? Math.max(lift, 0.026 * Math.min(1, phase / 0.04)) : 0;
    // Unhook behind the rim, then pass around the outside of it. The
    // button stroke and the steering transfer share this first motion.
    const unroll = action?.spread ?? smooth(0, 0.025, opening);
    const r = helm.radius + opening * 0.19 + unroll * 0.017;
    const reaching = action ? smooth(0.05, 0.7, action.weight) : glove ? smooth(0.013, 0.85, pad) : 0;
    glove?.pose(unroll, reaching, action?.clasp);
    const sweep = lift * smooth(0.012, 0.042, lift);
    const arch = glove
      ? 0.117 * smooth(0.01, 0.078, phase) + 0.018 * smooth(0.078, 0.122, phase)
      : (stroke?.lift ?? 0);
    const height =
      action?.lift ?? Math.max(sweep, stroke ? arch + (stroke.height - thumb.z - arch) * stroke.touch : 0);
    const raise = Math.min(1, (stroke?.lift ?? 0) / 0.052);
    const y = Math.sin(theta) * r * (1 - pad) - pad * thumb.y;
    const c = Math.cos(helm.axis),
      s = Math.sin(helm.axis);
    tip.position.set(
      Math.cos(theta) * r * (1 - pad) - pad * thumb.x,
      helm.height + c * y - s * height,
      helm.z + s * y + c * height,
    );
    tip.rotation.set(helm.axis, 0, (theta - (d < 0 ? Math.PI : 0)) * (1 - pad));
    if (glove && action) action.pose(tip, glove);
    shoulder.x = 0.207 * d;
    shoulder.y = (human ? 1.032 : 0.961) + breath;
    shoulder.z = -0.126 - 0.003 * raise;
    if (glove) wrist.set(d * 0.037, -0.039, 0.094);
    else wrist.set(d * 0.068, -0.018, 0.055);
    wrist.applyQuaternion(tip.quaternion).add(tip.position);
    // Two constant-length sections. The elbow drops and turns out as
    // Pip reaches inward, passing under the edge of his wool scarf.
    const length = armLength;
    let span = delta.subVectors(wrist, shoulder).length();
    delta.normalize();
    const extension = span - 0.613;
    if (human && span > 0.613) {
      // A high reach moves the shoulder blade forward with the sleeve.
      // Keep each bone at its measured length through the full sweep.
      shoulder.addScaledVector(delta, span - 0.613);
      span = 0.613;
    }
    pole.set(d * (0.353 + 0.024 * raise - 0.017 * pad), 0.649 + 0.008 * pad, -0.407 - pad * 0.1).sub(shoulder);
    if (action && d < 0) {
      const shift = smooth(0, 1, action.weight);
      pole.x += (action.active?.index === 8 ? 0.142 : 0.058) * shift;
      pole.y += 0.097 * shift;
    }
    pole.addScaledVector(delta, -pole.dot(delta)).normalize();
    elbow
      .lerpVectors(shoulder, wrist, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0, length * length - span * span * 0.25)));
    fit(upper, shoulder, elbow);
    seam?.(extension, breath);
    fit(lower, elbow, wrist);
    if (hand) lower.rotateY((d < 0 ? -0.061 : 0.3) + 0.32 * hand.angle + 0.34 * pad + 0.124 * d * unroll);
    else if (pad) lower.rotateY(1.14 * pad);
  }
  return { reach, upper, lower, tip, glove };
}
function pedal(d: number, human: boolean) {
  const root = new T.Group();
  const ankle = human ? drivingShoe(d) : sock(d);
  ankle.name = 'Pedal foot';
  ankle.position.set(0, pad.y, pad.z);
  ankle.rotation.x = pad.pitch;
  root.position.set(...spindle(d));
  root.add(ankle);
  return root;
}

function lap() {
  const p = new Paint();
  for (const d of [-1, 1]) {
    const x = d * 0.116;
    tailor(
      p.b,
      [
        [-0.033, 0.053, 0.057],
        [0, 0.097, 0.072],
        [0.069, 0.105, 0.089],
        [0.156, 0.097, 0.097],
        [0.214, 0.083, 0.082],
        [0.253, 0.059, 0.062],
        [0.266, 0.042, 0.035],
      ],
      '#184653',
      [x, 0.551, -0.148],
      [-1.698, 0, 0],
      16,
    );
    p.b.cyl(0.089, 0.091, 0.026, '#0d363d', [x, 0.528, -0.332], [-1.698, 0, 0], 16);
  }
  return felt(p);
}
export class Pilot {
  readonly root = new T.Group();
  readonly face: Porter | Operator | Silas;
  readonly watch?: ServiceWatch;
  private hands?: Feed;
  private readonly ghost?: T.MeshLambertMaterial;
  private presence = 0;
  private readonly seat;
  private readonly arms;
  private readonly feet;
  constructor(human = false, relief = false) {
    if (human) this.hands = new Feed();
    this.face = relief ? new Silas() : human ? new Operator() : new Porter();
    if (human) this.face.root.scale.setScalar(1.08);
    this.seat = relief ? conductor() : human ? uniform() : coat(true);
    this.arms = [arm(-1, human), arm(1, human)];
    this.feet = [pedal(-1, human), pedal(1, human)];
    this.seat.position.set(0, 0.359, -0.109);
    this.face.root.position.set(0, 1.348, -0.075);
    this.root.add(this.seat, this.face.root, lap(), ...this.feet);
    for (const a of this.arms) this.root.add(a.upper, a.lower, a.tip);
    this.root.traverse((o) => {
      if (o instanceof T.Mesh) pack(o.geometry);
    });
    if (human) this.watch = new ServiceWatch(this.arms[0].lower, true);
    if (relief) this.ghost = spectral(this.root);
    this.update(0, 0, 0, 0, 0, 0);
  }
  set speaking(level: number) {
    if (this.face instanceof Silas) this.face.speaking = level;
  }
  get changingGrip() {
    return !!this.hands?.grips.some((h) => h.free);
  }
  /** A walk into the cab can overlap the pilots' matching arm rigs.
   * Nothing changes hands until the incoming driver accepts the wheel.
   * Carry the whole steering stroke, even midway through a regrip. */
  offerGrip(next: Pilot, wheel: T.Object3D, horn?: HornStroke, operation?: ControlReach) {
    const feed = this.hands;
    if (!feed || !next.hands) return;
    const sections = ['upper', 'lower', 'tip'] as const;
    return {
      parts: this.arms.flatMap((arm, i) => sections.map(k => [arm[k], next.arms[i][k]] as const)),
      take: () => {
        if (this.hands !== feed) return;
        this.hands = next.hands;
        next.hands = feed;
        // The change happens after sync and before the first cab frame.
        const breath = this.seat.position.y - .358;
        next.arms.forEach((arm, i) => arm.reach(wheel.rotation.z, breath, horn, feed.grips[i], operation));
      },
    };
  }
  relieve(active: boolean) {
    if (!active) this.presence = 0;
    this.root.visible = active;
  }
  driverView(on: boolean) {
    // In first person the lens sits above the collar and between the eyes.
    this.seat.visible = this.face.root.visible = !on;
  }
  update(
    t: number,
    dt: number,
    spin: number,
    look: number,
    brake: number,
    throttle: number,
    horn?: HornStroke,
    ticket = 1,
    reduced = false,
    operation?: ControlReach,
    shade?: RimShade,
  ) {
    if (this.ghost) {
      this.presence = reduced ? 1 : Math.min(1, this.presence + dt * 2.65);
      this.ghost.opacity = 0.2 + 0.56 * smooth(0, 1, this.presence);
    }
    const breath = reduced ? 0 : Math.sin(t * 2.314) * 0.0065;
    const m = this.face.root;
    const yaw = damp(m.rotation.y, look, 6, dt);
    const across = smooth(0.71, 1.32, -yaw);
    // A small acknowledgement as the key returns. Turn around the
    // neck first, so the nod still points towards the person paying.
    const dip = reduced ? 0 : smooth(0.026, 0.176, ticket) * (1 - smooth(0.201, 0.445, ticket));
    const rise = reduced ? 0 : smooth(0.24, 0.466, ticket) * (1 - smooth(0.497, 0.67, ticket));
    const nod = dip - rise * 0.185;
    // Turn at the hips and give the working arm a little weight.
    // The first-person camera stays steady through this motion.
    const handling = operation?.active;
    const effort =
      handling && this.hands && !reduced
        ? operation.weight * (handling.side === 1 ? 0.45 : handling.index < 4 ? 1 : 0.7)
        : 0;
    const side = operation?.side ?? 0;
    this.seat.rotation.x = -0.068 * effort;
    this.seat.rotation.z = -0.035 * side * effort;
    this.seat.position.y = 0.358 + breath;
    m.position.set(
      0.014 * across + 0.012 * nod,
      (this.face instanceof Porter ? 1.347 : 1.292) + breath - 0.018 * nod,
      -0.075 - 0.006 * nod,
    );
    m.position.x += 0.031 * side * effort;
    m.position.z -= 0.058 * effort;
    const pitch = -0.095 * effort + (reduced ? 0 : 0.021 * Math.sin(t * 1.74)) - brake * 0.042 - nod * 0.124;
    const cant =
      (reduced ? 0 : 0.018 * Math.sin(t * 1.236)) -
      0.041 * (this.hands ? (spin * 5.5) / ratio : spin) +
      0.024 * across;
    m.rotation.set(pitch, yaw - 0.12 * side * effort, cant, 'YXZ');
    const glance = clamp(2.1 * (yaw - look) - 0.59 * look, -1, 1);
    if (m.visible) this.face.update(t, dt, glance, 0.23 - 0.31 * dip, dip * 0.66, reduced);
    this.hands?.move(spin, dt, !!horn?.lift || !!horn?.pending, reduced, operation?.side);
    for (let i = 0; i < 2; i++) this.arms[i].reach(spin, breath, horn, this.hands?.grips[i], operation);
    if (shade) {
      const [left, right] = this.arms;
      shade.update(spin, left.tip.position, right.tip.position);
      if (operation?.weight) shade.contact.follow(operation.pad, (operation.side === 1 ? right : left).tip);
      else if (horn?.reach && right.glove) shade.contact.follow(right.glove.press, right.tip);
      else shade.contact.clear();
    }
    this.feet[0].rotation.x = pressAngle(-1, brake);
    this.feet[1].rotation.x = pressAngle(1, throttle);
  }
}
