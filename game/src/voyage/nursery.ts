import * as T from 'three';
import { lerp, smooth, clamp01 } from '../core/math';
import type { Duty } from '../manhattan/duty';
import { Breath } from './breath';
import { Swimmer } from './baleen';
import { softSprite } from '../world/props';

// Age, metres ahead of this vehicle, offset from the centre line,
// height, bearing relative to the road, pitch and roll. On a tight
// turn the path bends along the avenue before the bus reaches it.
type Pass = [number, number, number, number, number, number, number];
const sounding: Pass[] = [
  [0, 116, 2, 73, 2.66, -0.38, 0.54],
  [3, 69, 1, 34, 2.56, -0.38, 0.6],
  [6, 50, -1, 15, 2.26, -0.24, 0.35],
  [10, 36, -1.55, 10, 1.99, -0.025, 0.35],
  [14, 32, -0.4, 9.56, 1.6, 0.033, 0.15],
  [19, 29, 1.26, 9.84, 0.65, 0.01, -0.24],
  [23, 21, 1.78, 9.11, -0.057, 0.084, -0.21],
  [27, 3, 1.4, 9.48, -0.34, 0.104, -0.38],
  [32, -17, 0, 12.4, -0.94, 0.206, -0.51],
  [36, -12, -1.8, 11.63, -0.45, -0.07, 0.02],
  [40, 7, -1.4, 10.42, -0.04, -0.13, 0.16],
  [44, 34, -0.38, 9.42, 0.4, -0.04, 0.49],
  [49, 41, 0.46, 9.43, 1.54, 0.01, 0.56],
  [54, 42, 1.27, 13.47, 0.59, 0.25, -0.05],
  [58, 54, 2, 24, 0.01, 0.53, -0.35],
  [63, 78, 2, 104, -0.44, 0.91, -0.6],
];
const nursery: Pass[] = [
  [25, -11, 2.26, 5, 0.025, 0.06, 0.3],
  [29, -23, 2.52, 7.472, -0.42, 0.47, -0.31],
  [33, -21, 2.43, 9.94, 0.16, 0.116, 0.78],
  [38, -1, 2.19, 8.02, 0.08, -0.22, 0.1],
  [42, 22, 3.25, 11.87, 0.046, 0.3, -0.27],
  [47, 45, -1.16, 13.4, 1.14, -0.11, -0.31],
  [51, 44, -4.4, 14.06, 1.22, 0.123, 0.31],
  [54, 38, -3.46, 16.93, 0.96, 0.1, 0.41],
  [58, 46, 1, 17.7, 0.44, 0.46, -0.06],
  [63, 66, 1.41, 80, 0.16, 0.99, 0.24],
];
function flight(path: Pass[], age: number, result: Pass) {
  let i = 0;
  while (i < path.length - 2 && path[i + 1][0] < age) i++;
  const a = path[Math.max(0, i - 1)],
    b = path[i],
    c = path[i + 1],
    d = path[Math.min(path.length - 1, i + 2)];
  const k = c[0] - b[0],
    f = clamp01((age - b[0]) / k);
  for (let j = 1; j <= 6; j++) {
    const l = ((c[j] - a[j]) * k) / (c[0] - a[0]),
      r = ((d[j] - b[j]) * k) / (d[0] - b[0]);
    result[j] = lerp(b[j], c[j], f * f * (3 - 2 * f)) + f * (1 - f) * ((1 - f) * l - f * r);
  }
}

export class Nursery {
  readonly focus = new T.Vector3();
  private breath: Breath;
  private mother = new Swimmer(false);
  private young = new Swimmer(true);
  private track: Pass = [0, 0, 0, 0, 0, 0, 0];
  private shadow = new T.Mesh(
    new T.PlaneGeometry(13, 29).rotateX(-Math.PI * 0.5),
    new T.MeshBasicMaterial({
      color: 0x14182a,
      map: softSprite,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  private sunbeam = new T.PointLight(0x88fff1, 0.64, 1.55, 2);
  private lower = new T.Vector3();
  constructor(private d: Duty) {
    this.breath = new Breath(d.district.scene, d.model.body);
    d.district.scene.add(this.mother.body, this.shadow);
    this.shadow.name = 'Swimming shade';
    this.sunbeam.layers.enable(1);
    this.sunbeam.name = 'Glow under a flipper';
    d.model.body.add(this.sunbeam);
  }
  private outside(swimmer: Swimmer, path: Pass[], t: number, reduced: boolean) {
    const d = this.d;
    const m = swimmer.body;
    if (m.parent !== d.district.scene) {
      d.district.scene.add(m);
      m.layers.set(0);
    }
    flight(path, t, this.track);
    const [, dist, lat, h, bearing, pitch, roll] = this.track;
    const p = d.route.offset(d.s + dist, lat);
    const grown = swimmer === this.mother;
    const phase = t * (grown ? 1.09 : 1.96),
      wave = reduced ? 0.23 : 1;
    const height = h + Math.sin(phase) * 0.312 * wave;
    m.visible = true;
    m.scale.setScalar(grown ? 16.62 : 5.63 * (0.003 + 0.997 * smooth(25.42, 31, t)));
    m.position.set(p.x, p.y + height, p.z);
    m.rotation.set(
      pitch + wave * 0.066 * Math.cos(phase),
      p.yaw + bearing,
      roll + wave * 0.046 * Math.sin(phase),
      'YXZ',
    );
    swimmer.stroke(phase, roll * 0.64, d.district.sky.night, reduced);
    if (grown) {
      const g = this.shadow;
      g.position.set(p.x, p.y + 0.052, p.z);
      const slope = d.route.at(d.s + dist + 1).y - p.y;
      g.rotation.set(Math.atan(slope), p.yaw, 0, 'YXZ');
      g.rotateY(bearing);
      g.material.opacity = (1 - smooth(10, 26, h)) * 0.36 * (1 - d.district.sky.night);
      g.visible = g.material.opacity > 0.012;
      const b = d.bus;
      const s = Math.sin(b.yaw),
        c = Math.cos(b.yaw);
      const dx = m.position.x - b.x,
        dz = m.position.z - b.z;
      this.focus.set(dx * c - dz * s, m.position.y - b.y, dz * c + dx * s);
    }
  }
  private inside(t: number, reduced: boolean) {
    const d = this.d;
    const m = this.young.body;
    if (m.parent !== d.model.body) {
      d.model.body.add(m);
      m.layers.enable(1);
    }
    const a = smooth(0.11, 2.02, t) * (1 - smooth(23.93, 25.42, t));
    m.visible = a > 0.001;
    const turn = smooth(11.3, 14.91, t),
      waiting = Math.sin(Math.PI * turn);
    const phase = t * 2.77;
    const shake = reduced ? 0.31 : 1;
    const z = 4.85 - 8.86 * smooth(0.76, 11.9, t) + 8.84 * smooth(14.51, 24.57, t);
    const front = 1 - smooth(-3.9, -2.73, z);
    const x = 0.033 + 0.34 * front + 0.041 * Math.sin(t * 1.59) + 0.177 * waiting;
    // Swims high over the centre of the aisle and lowers its chin at
    // the front vestibule. It turns before the closed windscreen.
    const y = 2.133 + shake * (0.068 * Math.sin(phase) - 0.071 * Math.cos(0.92 * t)) - 0.396 * front + 0.21 * waiting;
    const air = d.relief.position === 'aisle' && !d.foot.sitting ? 1 - smooth(0.8, 1.76, Math.abs(d.foot.z - z)) : 0;
    m.position.set(x, lerp(y, 2.36 + shake * Math.cos(phase) * 0.013, air), z);
    m.rotation.set(
      0.138 * shake * Math.cos(phase),
      -turn * Math.PI + 0.084 * Math.sin(0.91 * t),
      -0.37 * waiting + 0.14 * shake * Math.sin(1.43 * t),
      'YXZ',
    );
    m.scale.setScalar((1.085 + 0.06 * front) * a);
    this.young.stroke(phase, waiting, d.district.sky.night, true);
    this.sunbeam.position.copy(m.position);
    this.sunbeam.position.y -= 0.147;
    this.sunbeam.intensity = a * (0.43 + 0.07 * shake * Math.cos(phase));
    // Follow the near subject as it arrives, then lift sight lines to
    // the large swimmer when it glides overhead.
    this.lower.copy(m.position);
    this.focus.lerp(this.lower, 1 - smooth(13.6, 18.3, t));
  }
  update(t: number, reduced: boolean) {
    this.outside(this.mother, sounding, t, reduced);
    this.sunbeam.visible = t < 25.42;
    if (t < 25.42) this.inside(t, reduced);
    else this.outside(this.young, nursery, t, reduced);
    this.breath.step(t, this.mother.body, this.young.body, this.d.bus.v, reduced);
  }
  dispose() {
    for (const swimmer of [this.mother, this.young]) swimmer.dispose();
    this.breath.dispose();
    this.shadow.removeFromParent();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.sunbeam.removeFromParent();
    this.sunbeam.dispose();
  }
}
