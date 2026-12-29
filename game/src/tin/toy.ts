import * as T from 'three';
import { Paint, PI, half, pool, type XYZ, beam } from '../inside/art';
import { damp, smooth, wrapAngle } from '../core/math';
import { sign, stations, hinge, levers, turned, phase, Winding } from './routes';
import {
  shell,
  village,
  mill,
  tower,
  ovens,
  clock,
  brass,
  sun,
  shine,
  petrol,
  red,
  turquoise,
  dark,
  walnut,
} from './scenery';
import { lithograph } from './ground';
import { carriage, windingKey, switchPoint, bearing } from './works';
import { carAt } from './rails';

const { cos, sin } = Math;
function queue(i: number) {
  const arm = new Paint(),
    p = new Paint();
  const who = stations[i];
  const jacket = [turquoise, red, '#8a65ae', sun][i];
  const [x, z] = sign[who];
  const s = Math.sign(x);
  const boot: XYZ = [half, 0, 0];
  const skin = i === 1 ? '#9f502f' : '#ffb270';
  p.b.cyl(0.126, 0.156, 0.043, dark, [0, 0.023, 0], undefined, 9);
  p.b.cyl(0.051, 0.082, 0.131, petrol, [0, 0.113, 0], undefined, 7);
  p.b.cyl(0.084, 0.134, 0.203, jacket, [0, 0.238, 0], undefined, 7);
  p.b.cyl(0.079, 0.115, 0.05, shine, [0, 0.332, 0], undefined, 8);
  p.b.ball(0.118, skin, [0, 0.405, 0], 1, 8);
  p.b.cyl(0.148, 0.144, 0.035, walnut, [0, 0.486, 0], undefined, 10);
  p.b.cyl(0.096, 0.108, 0.092, jacket, [0, 0.545, 0], undefined, 9);
  p.b.cyl(0.042, 0.061, 0.038, sun, [0, 0.601, 0], undefined, 7);
  for (const d of [-1, 1]) {
    p.b.cyl(0.017, 0.014, 0.028, dark, [d * 0.044, 0.416, 0.104], boot, 6);
    const top: XYZ = [d * 0.104, 0.294, 0];
    if (d === s) {
      arm.group.position.set(...top);
      beam(arm.b, [0, 0, 0], [0.081 * s, 0.122, 0.069], 0.038, jacket);
      arm.b.ball(0.046, skin, [s * 0.081, 0.145, 0.069], 1, 7);
    } else beam(p.b, top, [d * 0.138, 0.186, 0.017], 0.037, jacket);
  }
  p.group.add(arm.finish());
  p.group.position.set(x - 0.621 * s, 0.018, z - 0.497);
  p.group.rotation.y = s * 0.733;
  const passenger = p.finish();
  passenger.scale.setScalar(0.821);
  return { who, passenger, arm: arm.group };
}

// Both the player close-up and the room look at this one little object.
export class Tin {
  readonly root = new T.Group();
  readonly game = new Winding();
  private readonly works = new Paint();
  private readonly dancer = levers.map((i) => switchPoint(this.works, i));
  private readonly key = windingKey(this.works);
  private readonly sails = mill(this.works);
  private readonly beam = tower(this.works);
  private readonly bus = carriage();
  private readonly people = stations.map((_, i) => queue(i));
  private winding = 0;
  private last = [-10, -10, -10];
  private elapsed = [0, 0, 0];
  private from = [0, 0, 0];

  constructor() {
    const p = this.works;
    village(p);
    ovens(p);
    clock(p);
    for (const { passenger } of this.people) p.group.add(passenger);
    for (const who of stations) {
      const [x, z] = sign[who];
      const side = Math.sign(x);
      pool(p.group, x - 0.621 * side, z - 0.505, 0.395, 0.262, '#280e09', 0.823, 0.023);
      for (let i = -1; i <= 1; i++) {
        const dx = 0.129 * i;
        p.b.box(0.057, 0.016, 0.216, shine, [x + dx, 0.025, z + 0.187]);
      }
      p.b.cyl(0.103, 0.133, 0.058, brass, [x + 0.59 * side, 0.031, z - 0.47], undefined, 10);
      p.b.cyl(0.018, 0.042, 0.378, petrol, [x + 0.59 * side, 0.183, z - 0.47], undefined, 6);
      p.b.cyl(0.126, 0.128, 0.042, turquoise, [x + 0.59 * side, 0.457, z - 0.47], [half - 0.565, 0, 0], 12);
      p.b.box(0.122, 0.102, 0.038, shine, [x + 0.59 * side, 0.485, z - 0.435], [-0.565, 0, 0]);
    }
    const buildings = p.finish();
    const base = new Paint();
    shell(base);
    this.root.add(base.finish(), buildings, lithograph(buildings), this.bus.coach);
    this.root.name = 'Half Fare • Alderwick in a tin';
    this.pose(0, 0, false);
  }

  pose(t: number, dt: number, still: boolean, display = this.game) {
    const { lap, active, peg, waiting, display: mask } = display;
    const stop = display.step.stop;
    const a = still ? 0 : t;
    this.sails.rotation.z = a * 0.679 + 0.327;
    this.beam.rotation.y = a * 1.277;
    const depart = active ? smooth(0, 0.133, lap) : 0;
    this.winding = damp(this.winding, depart, 12, dt);
    this.key.rotation.y = 0.706 + (still ? 0 : PI * 2 * (this.winding + (active ? smooth(0.133, 1, lap) * 2 : 0)));
    const car = carAt(stop, active ? lap : 0);
    let lift = 0;
    for (const i of levers) {
      const { arm, peg: pin } = this.dancer[i];
      const [x, z] = hinge[i];
      const angle = bearing(i, turned(mask, i));
      lift = Math.max(lift, smooth(1.07, 0.448, Math.hypot(car.x - x, car.z - z)));
      if (this.last[i] !== angle) {
        this.from[i] = this.last[i] === -10 ? angle : arm.rotation.y;
        this.last[i] = angle;
        this.elapsed[i] = 0;
      }
      this.elapsed[i] += dt;
      const u = still ? 1 : Math.min(1, this.elapsed[i] * 3.337);
      const spring = 1 - (1 - u) ** 3 * cos(5 * u);
      arm.rotation.y = this.from[i] + wrapAngle(angle - this.from[i]) * spring;
      arm.position.y = 0.069 * sin(u * PI);
      pin.visible = peg === i;
    }
    const { coach, wheels, beam } = this.bus;
    const roll = still ? 0 : car.speed * sin(car.travel * 9.8) * 0.033;
    coach.position.set(car.x, 0.014 + 0.172 * lift + 0.009 * Math.abs(roll), car.z);
    coach.rotation.set(-0.071 * lift, car.yaw, roll, 'YXZ');
    beam.visible = active;
    for (const axle of wheels) axle.rotation.x = car.travel / 0.105;
    for (const { arm, passenger, who } of this.people) {
      const picked = active && who === stop;
      const wave = picked ? smooth(0.349, phase.arrive, lap) * smooth(0.761, phase.leave, lap) : 0;
      const nod = still ? 0 : wave * Math.abs(sin((lap - phase.arrive) * 21));
      passenger.position.y = 0.018 + nod * 0.104;
      passenger.rotation.z = 0.103 * nod;
      arm.rotation.z = (still ? 0.227 : waiting ? 0.253 + 0.758 * sin(17 * t) : 0.481 * sin(2 * a)) * wave;
      arm.rotation.x = wave * -0.231 + 0.131;
    }
  }
}
