import * as T from 'three';
import { Builder, glow, matte } from '../core/builder';
import { smooth, clamp01 } from '../core/math';
import type { Duty } from '../manhattan/duty';
import type { Fleet } from '../manhattan/fleet';
import { elevation } from '../manhattan/line';
import { softSprite } from '../world/props';
import { carriage, marks, tyre, type Street } from './carriages';
import { floodAt } from './surge';

function launch() {
  const b = new Builder('indexed');
  b.cyl(0.51, 0.394, 0.158, 0x273d49, [0, -0.103, 0], undefined, 12);
  b.cyl(0.56, 0.54, 0.043, 0x7fefe2, [0, -0.051, 0], undefined, 12, 1.34);
  b.cyl(0.557, 0.543, 0.069, 0xc47544, [0, -0.014, 0], undefined, 12);
  for (const x of [-0.542, 0.542]) {
    b.cyl(0.067, 0.071, 1.2, 0x253e4e, [x, -0.094, 0], [Math.PI / 2, 0, 0], 7);
    b.box(0.072, 0.041, 1.12, 0xfde7b6, [x, -0.041, 0]);
  }
  return b.geometry();
}

/** The platoon and its collisions persist across every handoff. Only the
 * appearance of the chassis, the wheel sets and the running lights change.
 * A few instanced draw calls cover all of the cars in view. */
export class Visitors {
  private root = new T.Group();
  private paint = new T.Object3D();
  private lit = new T.Color();
  private working: T.InstancedMesh[] = [];
  private dim = new T.MeshBasicMaterial({
    transparent: true,
    map: softSprite,
    depthWrite: false,
    color: 0x161216,
    opacity: 0.81,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  private shape(geometry: T.BufferGeometry, material: T.Material = matte, capacity = 46) {
    const m = new T.InstancedMesh(geometry, material, capacity);
    m.count = 0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = material === matte;
    m.receiveShadow = material === matte;
    this.root.add(m);
    this.working.push(m);
    return m;
  }
  private vehicles;
  private lamps;
  private reds;
  private wheels;
  private shadow;
  private pads;
  private afloat = 0;
  constructor(
    private d: Duty,
    readonly place: Street,
  ) {
    this.vehicles = {
      taxi: this.shape(carriage(place, 'taxi')),
      van: this.shape(carriage(place, 'van')),
      car: this.shape(carriage(place, 'car')),
    };
    this.lamps = this.shape(marks(place, false), glow);
    this.reds = this.shape(marks(place, true), glow);
    this.wheels = this.shape(tyre(place), matte, 46 * 6);
    this.shadow = this.shape(new T.PlaneGeometry(3.46, 6.11).rotateX(-Math.PI / 2), this.dim);
    this.pads = place === 'tide' ? this.shape(launch(), matte, 28) : null;
    this.root.name = 'Fellow travellers · ' + place;
    d.district.scene.add(this.root);
  }
  private cast(m: T.InstancedMesh) {
    this.paint.updateMatrix();
    m.setMatrixAt(m.count++, this.paint.matrix);
  }
  cars(population: Fleet['population']) {
    const d = this.d,
      t = d.roadTime,
      q = this.paint;
    this.afloat = 0;
    for (const obj of this.working) obj.count = 0;
    const smallMotion = d.model.windshield.reduced;
    const skim = this.place === 'future',
      boat = this.place === 'tide',
      rover = this.place === 'ember';
    for (const { car, position } of population) {
      const { x, z, yaw } = position,
        m = this.vehicles[car.kind];
      const sn = Math.sin(yaw),
        cs = Math.cos(yaw);
      const y = elevation(z) + 0.037;
      const grade = Math.atan2(elevation(z - cs * 2) - elevation(z + cs * 2), 4);
      const depth = boat ? floodAt(d.bus, x, z) : 0,
        wet = smooth(0.27, 0.51, depth);
      // Local launches sit on wheels when the streets drain, heavier
      // cargo craft a little deeper in the water than a river taxi.
      const draft = car.kind === 'van' ? 0.47 : 0.404;
      const hover = skim ? 0.292 : Math.max(0, depth - draft);
      const motion = smallMotion ? 0 : skim ? 0.64 : wet;
      const bounce = 0.035 * motion * Math.sin(t * 1.72 + z * 0.265 + x * 0.183);
      const lean = motion * 0.029 * Math.sin(1.67 * t + 0.098 * z);
      if (wet > 0.4) this.afloat++;
      // Temporal versions of the crosstown shuttles inherit their longer
      // chassis. Match footprint and running gear to the solver on water too.
      const length = car.shuttle ? 1.6 : 1;
      const wide = car.shuttle ? 1.26 : 1;
      q.scale.set(wide, wide, length);
      q.position.set(x, y + hover + bounce, z);
      q.rotation.set(grade, yaw, lean, 'YXZ');
      const shade = ((car.id * 13) % 19) / 19;
      this.lit.setRGB(0.84 + shade * 0.19, 1 - shade * 0.148, 1.05 - shade * 0.285);
      m.setColorAt(m.count, this.lit);
      this.cast(m);
      this.lamps.setColorAt(this.lamps.count, this.lit.setScalar(0.655 + 1.53 * d.district.sky.night));
      this.cast(this.lamps);
      this.reds.setColorAt(this.reds.count, this.lit.setScalar(car.braking || car !== position ? 1.634 : 0.219));
      this.cast(this.reds);
      if (wet < 0.61) {
        q.position.set(x, y + 0.035, z);
        q.rotation.set(grade, yaw, 0, 'YXZ');
        this.cast(this.shadow);
      }
      if (!skim && wet < 0.92) {
        const scale = clamp01(1 - wet);
        q.scale.setScalar(scale);
        for (const side of [-0.81 * wide, 0.81 * wide])
          for (const h of rover ? [-1.36 * length, 0.49, 1.36 * length] : [-1.36 * length, 1.36 * length]) {
            q.position.set(
              x + side * cs + h * sn,
              y + (rover ? 0.397 : 0.329) - h * Math.sin(grade) + hover,
              z - side * sn + h * cs,
            );
            q.rotation.set(car === position ? car.roll : 0, yaw + (h < 0 ? car.spin : 0), 0, 'YXZ');
            this.cast(this.wheels);
          }
      }
    }
  }
  pedestrian(x: number, dry: number, z: number, direction: number) {
    if (!this.pads) return dry;
    const d = this.d,
      b = d.bus;
    const float = floodAt(b, x, z);
    if (float <= 0.028) return dry;
    const k = smooth(0.028, 0.189, float);
    const y = Math.max(dry, elevation(z) + 0.032 + float + 0.139 * k);
    this.paint.scale.set(k, k, k * 1.17);
    this.paint.position.set(x, y - 0.022, z);
    this.paint.rotation.set(0, (-direction * Math.PI) / 2, 0);
    this.cast(this.pads);
    return y;
  }
  finish() {
    for (const m of this.working) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  status() {
    return {
      place: this.place,
      bodies: this.vehicles.taxi.count + this.vehicles.van.count + this.vehicles.car.count,
      heads: this.lamps.count,
      afloat: this.afloat,
      pads: this.pads?.count ?? 0,
    };
  }
  dispose() {
    this.root.removeFromParent();
    for (const m of this.working) {
      m.dispose();
      m.geometry.dispose();
    }
    this.working = [];
    this.dim.dispose();
    this.d.fleet.group.visible = true;
  }
}
