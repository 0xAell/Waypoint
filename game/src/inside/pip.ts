import * as T from 'three';
import { damp, wrapAngle, clamp, smooth, lerp } from '../core/math';
import { pool, PI } from './art';
import { coat, muffler, satchel, clockArm } from './livery';
import { pocketWatch } from './fob';
import { Leg } from './stride';
import { Cleats } from './sling';
import { Porter } from './porter';
import { Glider } from './courier';
import { aisleX, aisleHalf } from './layout';
import type { Walker } from './quays';

// Positions in the courier’s frame, measured from the soles. The saddle uses
// the same dimensions for its tread, guard and handles.
export const hold = { side: 0.301, height: 0.349, ahead: 0.282, stance: 0.136 };

/** Pip faces -Z. Contacts follow distance travelled and release at toe-off.
 * In a turn the head leads. The coat, satchel and muffler settle in order. */
export class Pip {
  readonly root = new T.Group();
  readonly torso = new T.Group();
  private readonly face = new Porter();
  readonly head = this.face.root;
  private readonly legs = [new Leg(this.root, -1), new Leg(this.root, 1)];
  readonly feet = this.legs.map((leg) => leg.foot);
  private readonly arms = [clockArm(-1), clockArm(1)];
  readonly hands = this.arms.map((a) => a.cuff);
  private readonly pack = satchel();
  private readonly glider = new Glider();
  readonly bag = this.pack.pack;
  private readonly cleats = new Cleats();
  private readonly muff = muffler();
  readonly scarf = this.muff.root;
  readonly shadow: ReturnType<typeof pool>;
  private air = 0;
  private descend = 0;
  private step = 0;
  private impact = 0;
  private move = 0;
  private glide = 0;
  private see = 0;
  private drag = 0;
  private flick = 0;
  private watch?: ReturnType<typeof pocketWatch>;
  dress(badge: boolean, cap: boolean, press = false, keeper = false) {
    if (keeper) this.watch ??= pocketWatch(this.bag);
    if (this.watch) this.watch.root.visible = keeper;
    this.pack.badge.visible = badge;
    this.face.uniform(cap, press);
  }
  constructor(parent: T.Object3D) {
    parent.add(this.root);
    this.root.add(this.torso);
    this.shadow = pool(parent, 0, 0, 1.64, 1.12, '#170d20', 0.92, 0.041);
    this.torso.add(coat(), this.head, this.bag, this.scarf, ...this.hands, ...this.glider.planes, ...this.cleats.ends);
    this.head.position.y = 0.986;
    this.bag.position.set(0.103, 0.402, 0.269);
    this.scarf.position.set(-0.17, 0.685, 0.273);
    this.hands.forEach((arm, i) => arm.position.set(i ? 0.223 : -0.223, 0.62, 0));
    this.dress(false, false);
    this.onPlatform(0, 0, 80, true, 0);
  }
  /** A low, braced stance on the post run. Both the feet and the hands stay
   * fixed in the saddle when Pip leans into the wind. */
  ride(t: number, boost: number, pitch: number, bank: number, arrival: number, reduced: boolean) {
    const wind = reduced ? 0.55 : boost;
    this.glider.deploy((.84+.16*wind)*(1-arrival),bank);
    const breath = reduced ? 0 : Math.sin(2.37 * t);
    const lean = 0.126 + 0.137 * wind - arrival * 0.074 + 0.011 * breath;
    const c = Math.cos(lean),
      s = Math.sin(lean);
    const hip = 0.208;
    this.torso.rotation.set(-lean, 0, 0);
    this.torso.position.set(0, hip * (1 - c) - wind * 0.027, s * hip);
    const glance = reduced ? 0 : Math.sin(1.09 * t) * smooth(0.74, 0.97, Math.sin(0.912 * t + 1.31));
    const look = clamp(bank * 0.41 + 0.237 * glance - arrival * 0.677, -0.79, 0.66);
    this.head.rotation.set(
      lean - 0.102 - 0.34 * pitch + 0.124 * arrival + 0.012 * breath,
      look,
      -0.372 * bank + 0.047 * glance,
    );
    this.face.update(t, 1 / 60, look * 1.65, -pitch, wind * 0.27, reduced);
    this.bag.rotation.set(0.014 - 0.17 * wind, 0.244 - 0.17 * bank, -0.129 + 0.317 * bank);
    this.watch?.wind(t, bank, reduced);
    this.bag.position.set(0.102, 0.401 + 0.004 * breath, 0.267);
    this.cleats.fasten(this.bag);
    this.scarf.position.set(-0.161, 0.692, 0.277);
    this.scarf.rotation.set(
      0.219 - 0.267 * wind + (reduced ? 0 : .079*Math.sin(8.22*t+1)),
      -0.117 - bank * 0.57,
      0.117 * breath,
    );
    this.muff.tip.rotation.set(
      (reduced ? 0 : .113*Math.sin(10.37*t)) - 0.044,
      0.274 * bank + (reduced ? 0 : .147*Math.sin(7.935*t)),
      0.101 * breath,
    );

    const dy = hold.height - this.torso.position.y,
      dz = -hold.ahead - this.torso.position.z;
    const y = c * dy - s * dz - 0.62,
      z = s * dy + c * dz;
    const l1 = Math.hypot(0.133, 0.003),
      l2 = Math.hypot(0.25, 0.066);
    const distance = Math.hypot(y, z),
      angle = Math.atan2(-z, -y);
    const joint = (a: number, b: number) =>
      Math.acos(clamp((distance * distance + a * a - b * b) / (2 * a * distance), -1, 1));
    const cuffAngle = angle + joint(l1, l2) + Math.atan2(0.003, 0.133);
    const endAngle = angle - joint(l2, l1) + Math.atan2(0.066, 0.25);
    this.arms.forEach(({ cuff, wrist }, i) => {
      const d = i ? 1 : -1;
      this.feet[i].position.set(d * hold.stance, 0, 0);
      this.feet[i].rotation.set(0, -d * 0.103, 0);
      this.legs[i].bendTo(this.torso);
      cuff.rotation.set(cuffAngle, 0, 0);
      wrist.rotation.set(endAngle - cuffAngle, 0, 0);
    });
  }
  /** Standing on the trunk. Plant both feet before moving the centre of
   * gravity to the left and lifting the opposite hand. The greeting rolls
   * down through the cuff, then the wrist, and settles in reverse order. */
  onPlatform(t: number, dt: number, call: number, reduced: boolean, side: number) {
    const breath = reduced ? 0 : Math.sin(t * 2.65);
    this.glider.deploy(0);
    const elapsed = reduced ? 80 : t % 23.7;
    const tilt = reduced ? 0 : smooth(4, 4.58, elapsed) * smooth(8, 7.21, elapsed);
    const look = reduced ? 0 : smooth(3.78, 4.21, elapsed) * smooth(7.59, 6.98, elapsed);
    const beat = Math.min(call, elapsed > 12 ? elapsed - 12 : 80);
    const lift = (start: number, end: number) => smooth(start, start + 0.47, beat) * smooth(end, end - 0.41, beat);
    const salute = reduced ? Number(call < 2) : lift(0.15, 2.08);
    const wave = Math.sin((beat - 0.45) * 8.729);
    const flutter = reduced ? 0 : lift(0.44, 1.91) * wave;
    const shift = reduced ? 0 : lift(0, 2.29);
    const nod = reduced ? 0 : 0.5 - 0.5 * Math.cos(beat < 0.47 ? (beat / 0.47) * Math.PI * 2 : 0);
    this.feet.forEach((foot, i) => {
      const d = i ? 1 : -1;
      foot.position.set(d * 0.124, -0.002, d * 0.028);
      foot.rotation.set(0, -0.149 * d, 0);
    });
    this.torso.position.set(shift * 0.04, 0.01 * breath - 0.012 * nod, 0.015);
    this.torso.rotation.set(-0.031 - 0.044 * nod, 0.078 * shift + 0.168 * tilt * side, 0.038 * shift - 0.028 * tilt);
    this.head.rotation.set(
      0.017 + 0.016 * breath - 0.066 * nod + 0.065 * tilt,
      0.106 * side + 0.513 * tilt * side - 0.148 * shift,
      0.025 + 0.027 * breath - 0.184 * shift + 0.198 * tilt,
    );
    for (const leg of this.legs) leg.bendTo(this.torso);
    this.face.update(t, dt, look * side + 0.16 * shift, 0.14 + 0.28 * look, 0.48 * nod, reduced, reduced);
    this.arms.forEach(({ cuff, wrist }, i) => {
      const d = i ? 1 : -1;
      const up = i === 0 ? salute : 0;
      const fan = i === 0 ? flutter : 0;
      cuff.rotation.set(
        0.092 - 0.21 * up * (1 - up),
        -up * 0.387,
        d * (0.19 + 0.023 * breath + 1.65 * up + 0.106 * fan + 0.12 * shift * i),
        'YXZ',
      );
      wrist.rotation.set(0.107, -1.51 * up, d * (0.073 + 0.372 * up + 0.248 * fan), 'ZXY');
    });
    this.watch?.wind(t, shift * 0.44, reduced);
    this.bag.rotation.set(-0.043 + shift * 0.082, 0.275 - 0.076 * shift, -0.116 + 0.043 * breath);
    this.cleats.fasten(this.bag);
    this.scarf.rotation.set(1.05 + 0.061 * breath, -0.38 + 0.049 * breath + 0.065 * shift, 0.085 * shift);
    this.muff.tip.rotation.set(0.183 + 0.071 * Math.sin(reduced ? 0 : t * 1.465), -0.078, 0.054 * breath);
  }

  /** A photograph is a short performance. Update from the regular
   * breathing pose every frame so a pause cannot wind up a joint. */
  sitForCamera(yaw: number, pitch: number, pose: number, t: number, dt: number, reduced: boolean) {
    this.glider.deploy(0);
    const salute = pose === 1,
      curious = pose === 2,
      open = pose === 3;
    const wave = reduced ? 0 : Math.sin(t * 5.13);
    const breath = reduced ? 0 : Math.cos(t * 2.17);
    const turn = curious ? -0.282 : salute ? 0.082 : 0;
    this.root.rotation.y = yaw + turn;
    this.torso.rotation.y = 0;
    this.torso.rotation.x = -0.031 + 0.014 * breath;
    this.head.rotation.set(
      0.064 + pitch * 0.745,
      -turn * 0.78,
      curious ? 0.372 : salute ? -0.161 : open ? -0.078 : 0.023 + 0.029 * breath,
    );
    for (const leg of this.legs) leg.bendTo(this.torso);
    this.face.update(t, dt, -turn * 1.9, 0.98 * pitch, Number(open) * 0.137, true, true);
    this.arms.forEach(({ cuff, wrist }, i) => {
      const side = i ? 1 : -1;
      const raised = salute && i === 0;
      if (raised) {
        cuff.rotation.set(0.095, -0.423, -1.791 - 0.112 * wave, 'YXZ');
        wrist.rotation.set(0.092, -1.59, -0.529 - 0.227 * wave, 'ZXY');
      } else {
        cuff.rotation.set(
          open ? 0.046 : 0.097,
          0,
          side * (open ? 1.291 + 0.061 * breath : 0.193 + 0.019 * breath),
          'XYZ',
        );
        wrist.rotation.set(0.143, open ? -side * 0.885 : 0, side * (open ? 0.377 : 0.087), 'ZXY');
      }
    });
  }
  update(p: Walker, t: number, dt: number, facing?: number, reduced = false, floor=0) {
    const shift = Math.hypot(p.x - this.root.position.x, p.z - this.root.position.z);
    const snap = shift > 1.18;
    const speed = dt > 0 && !snap ? Math.min(p.speed, shift / dt) : 0;
    this.root.position.set(p.x, p.y, p.z);
    this.shadow.position.set(p.x, floor + (floor ? .015 : .043), p.z + 0.03);
    this.shadow.material.opacity = 0.91 / (1 + p.y * 0.63);
    const want = facing ?? p.angle;
    const turn = wrapAngle(want - this.root.rotation.y);
    this.root.rotation.y = snap ? want : this.root.rotation.y + turn * (1 - Math.exp(-dt * 22));

    const wall = p.z > 7.25 ? aisleHalf(p.z) - Math.abs(p.x - aisleX(p.z)) : 2;
    const room = smooth(0.563, 0.956, wall);
    const space = smooth(9.062, 7.69, p.z) * smooth(0.325, 0.87, wall);
    const freedom = p.z > 7.4 ? space : 1;
    const air = (this.air = damp(this.air, p.y > floor + 0.002 || p.vy > 0 ? 1 : 0, 24, dt));
    if (p.vy === 0 && this.descend < -0.5) this.impact = clamp(-this.descend * 0.012, 0.031, 0.092);
    this.descend = p.vy;
    this.impact = damp(this.impact, 0, 15, dt);
    const move = (this.move = damp(this.move, snap ? 0 : Math.min(1, speed / 2.2), 18, dt));
    const run = smooth(2.6, 4.53, speed);
    const spring = 1 - air;
    const pace = spring * smooth(0, 0.49, move);
    const phase = p.phase * PI;
    const sway = Math.cos(phase);
    const breath = reduced ? 0 : Math.sin(t * 2.86);
    const jump = Math.sin(p.flap * PI * 1.48) * p.flap;
    this.step = damp(this.step, run, 12, dt);
    const bob = pace * (0.009 - Math.cos(phase * 2 - 1.34) * (0.025 + 0.018 * this.step));
    const side = pace * 0.024 * Math.sin(phase - 0.4);
    // Lean from the belt while running. Move the pivot up to the
    // breastbone in the aisle to keep the crown clear on a jump.
    const lean = (move * 0.096 + this.step * 0.113 + air * 0.25) * (0.212 + 0.788 * freedom);
    this.torso.position.set(
      side * room,
      0.01 * breath + bob - this.impact + air * (0.019 - 0.061 * p.flap),
      Math.sin(lean) * lerp(0.694, 0.469, freedom),
    );
    this.torso.rotation.set(-lean, this.step * 0.036 * sway, freedom * (-p.bank + 0.046 * pace * Math.sin(phase)));

    // A quiet glance at Marmalade and the professor's scarf as they come into view.
    const visit = (a: number, b: number) => smooth(a + 1.5, a + 0.23, p.z) * (1 - smooth(a + 0.17, b, p.z));
    const curious = facing === undefined ? visit(15.64, 15.06) - visit(17.38, 16.98) : 0;
    const glance =
      reduced || facing !== undefined ? 0 : Math.sin(t * 1.39 + 0.2) * smooth(0.15, 0.6, Math.cos(t * 0.68));
    const bank = clamp(turn, -0.52, 0.52);
    this.see = damp(this.see, -curious * 0.57 + glance * (1 - move) * 0.32 + bank * 0.61, 11, dt);
    this.head.rotation.set(
      0.019 * breath +
        0.018 * pace * Math.sin(phase * 2) +
        p.vy * 0.025 +
        (facing === undefined ? 0 : 0.215) -
        0.202 * Math.abs(curious) +
        lean * 0.76,
      this.see,
      room * (p.bank * 0.61 + 0.036 * breath) + 0.124 * curious,
    );
    this.face.update(t, dt, this.see + glance * 0.62, clamp(p.vy * 0.139 - Math.abs(curious), -1, 1), p.flap, reduced);

    this.glide = damp(this.glide, air * freedom, 22, dt);
    const spread = Math.min(this.glide, freedom);
    this.glider.deploy(spread*room,p.bank);
    this.arms.forEach(({ cuff, wrist }, i) => {
      const d = i ? 1 : -1;
      const uw = (p.phase + i) % 2;
      this.legs[i].stride(uw, speed, pace, this.step, air);
      this.legs[i].bendTo(this.torso);

      cuff.rotation.order = 'XYZ';
      wrist.rotation.order = 'XYZ';
      wrist.rotation.y = 0;
      cuff.rotation.y = 0;
      cuff.rotation.z =
        d * (0.044 + 0.018 * breath + room * 0.123 * move + spread * (1.45 + 0.135 * Math.sin(t * 6) + jump * 0.945));
      cuff.rotation.x = 0.095 - d * pace * 0.447 * sway + spread * 0.392;
      wrist.rotation.z = d * (-0.11 + 0.061 * breath + spread * (0.33 + 0.25 * jump));
      wrist.rotation.x = 0.08 + 0.29 * (1 - room) + 0.16 * pace * sway * d + air * 0.11;
    });
    this.drag = damp(this.drag, bank - 0.178 * pace * sway, 7, dt);
    this.flick = damp(this.flick, this.drag, 9, dt);
    const wind = (0.142 + 0.638 * move + 0.42 * air) * freedom;
    this.scarf.position.set(lerp(-0.155, -0.17, freedom), 0.685, lerp(0.25, 0.273, freedom));
    this.scarf.rotation.set(
      lerp(1.466, 1.18, freedom) - wind * 0.623 + 0.037 * breath,
      lerp(-0.046, -0.287 - this.drag * 0.639, freedom),
      0.06 * breath,
    );
    this.muff.tip.rotation.set(
      0.085 - wind * 0.372 + wind * 0.178 * Math.sin(10 * t - phase * 0.33),
      this.flick * 0.758 * freedom,
      0.128 * breath,
    );
    this.bag.rotation.set(
      -0.092 + pace * 0.081 * Math.cos(phase * 2 - 0.352) + air * 0.21,
      0.312 - this.drag * 0.49,
      -0.137 + 0.094 * pace * Math.sin(phase - 0.352) + p.bank * 0.91 * freedom,
    );
    this.watch?.wind(t, pace * Math.sin(phase - 1.28) + p.bank, reduced);
    this.bag.position.z = lerp(0.246, 0.269, freedom);
    this.bag.position.y = 0.398 + 0.026 * pace * Math.sin(phase * 2 - 0.813) + 0.024 * air;
    this.cleats.fasten(this.bag);
  }
}
