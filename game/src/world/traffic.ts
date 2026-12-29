import * as THREE from 'three';
import { Builder, matte } from '../core/builder';
import { carBody } from './coachwork';
import { TrafficModel } from './trafficModel';
import { guardRail } from './rail';
import { clamp, damp, Rng, wrapAngle } from '../core/math';
import { contact, type Colliders } from './colliders';
import { resolve, type Body, type Impact } from './impact';
import type { BusPhysics } from '../bus/physics';
import { softSprite, type Signals } from './props';
import type { Route } from './route';

interface Car {
  mesh: TrafficModel;
  dir: 1 | -1;
  s: number;
  v: number;
  top: number;
  lat: number;
  /** Sideways knock after a collision. */
  jolt: number;
  turn?: number;
  drift?: Body;
  wheelPhase?: number;
  wait: number;
  x: number;
  z: number;
  yaw: number;
  /** Set for side-street cars: junction index and position along the street. */
  cross?: { i: number; u: number; way: 1 | -1 };
}

/** Cars that follow the loop, keep their distance, and obey the lights. */
export class Traffic {
  readonly group = new THREE.Group();
  readonly cars: Car[] = [];
  private active = this.cars;
  private wet = false;
  private moving: Body[] = [];

  /** Contact bodies this frame, including any secondary impacts. */
  get wrecks(): readonly Body[] {
    this.moving.length = 0;
    for (const car of this.active) if (car.drift) this.moving.push(car.drift);
    return this.moving;
  }
  private wheels: THREE.InstancedMesh;
  private mount = new THREE.Object3D();
  private readonly initial: { s: number; u: number }[];
  honk = 0;
  readonly chain: Impact[] = [];

  constructor(private route: Route, private signals: Signals, private col: Colliders) {
    const rng = new Rng(314);
    const pool = new THREE.MeshBasicMaterial({ map: softSprite, color: '#ffe2ae', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const disc = new THREE.PlaneGeometry(4.2, 10);
    disc.rotateX(-Math.PI / 2);
    const shade = new THREE.MeshBasicMaterial({ map: softSprite, transparent: true, depthWrite: false,
      color: '#050409', opacity: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const shadow = new THREE.PlaneGeometry(3.7, 6.67).rotateX(-Math.PI / 2);
    const make = (kind: 'car' | 'van' | 'taxi' | 'coach') => {
      const { b, l, bumpers } = carBody(rng, kind);
      const foot = new THREE.Mesh(shadow, shade);
      foot.position.y = .04;
      const p = new THREE.Mesh(disc, pool);
      p.position.set(0, 0.08, -6);
      p.renderOrder = 2;
      const g = new TrafficModel(kind, b, l, p, foot, bumpers);
      this.group.add(g);
      return g;
    };
    const kinds = ['car', 'car', 'van', 'taxi', 'car'] as const;
    for (const dir of [1, -1] as const) {
      const n = dir > 0 ? 11 : 15;
      for (let i = 0; i < n; i++) {
        const s = route.wrap(route.stops[0] + 90 + (i / n) * (route.length - 110) + rng.range(-20, 20));
        this.cars.push({ mesh: make(dir < 0 && i === 6 ? 'coach' : rng.pick(kinds)), dir, s, v: 9, top: rng.range(10.5, 13), lat: route.lane(s, dir), jolt: 0, wait: 0, x: 0, z: 0, yaw: 0 });
      }
    }
    route.signals.forEach((_, i) => {
      for (const way of [1, -1] as const) {
        this.cars.push({ mesh: make(rng.pick(kinds)), dir: 1, s: 0, v: 7, top: 9, lat: 0, jolt: 0, wait: 0, x: 0, z: 0, yaw: 0, cross: { i, u: rng.range(-84, -30), way } });
      }
    });
    const hub = new Builder();
    const axis: [number, number, number] = [0, 0, Math.PI / 2];
    hub.lathe([[.18, -.112], [.262, -.11], [.307, -.103], [.33, -.078], [.33, .078],
      [.307, .103], [.262, .11], [.18, .112]], '#181b21', [0, 0, 0], axis, 24);
    hub.cyl(.207, .207, .224, '#b1b4b6', [0, 0, 0], axis, 16);
    hub.cyl(.177, .177, .228, '#363b42', [0, 0, 0], axis, 14);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      hub.box(.236, .161, .04, '#a8acb2', [0, Math.cos(a) * .11, Math.sin(a) * .11], [a + .16, 0, 0]);
    }
    hub.cyl(.066, .066, .245, '#565a59', [0, 0, 0], axis, 8);
    this.wheels = new THREE.InstancedMesh(hub.geometry(), matte, this.cars.length * 4);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false;
    this.wheels.receiveShadow = true;
    this.group.add(this.wheels);
    this.initial = this.cars.map((c) => ({ s: c.s, u: c.cross?.u ?? 0 }));
  }

  get carsDamaged() {
    let count = 0;
    for (const c of this.active) if (c.mesh.damage > 0) count++;
    return count;
  }

  /** Close Long Bridge for two empty, stationary test vehicles. Reuse
   * regular traffic meshes, contact solver and damage. No scripted hits. */
  reset(targetS?: number) {
    this.active = targetS === undefined ? this.cars
      : this.cars.filter(c => c.dir === 1 && !c.cross && c.mesh.userData.kind === 'car').slice(0, 2);
    this.cars.forEach((c, i) => {
      c.mesh.reset();
      c.mesh.visible = this.active.includes(c);
      c.wheelPhase = 0;
      const { s, u } = this.initial[i];
      c.s = s;
      c.v = c.cross ? 7 : 9;
      c.jolt = c.wait = c.turn = 0;
      c.drift = undefined;
      c.lat = this.route.lane(s, c.dir);
      if (c.cross) c.cross.u = u;
    });
    if (targetS === undefined) return;
    this.active.forEach((c, i) => {
      c.s = targetS + i * 6.6;
      c.lat = i ? 1.87 : 2.27;
      const p = this.route.offset(c.s, c.lat);
      c.x = p.x;
      c.z = p.z;
      c.yaw = p.yaw + (i ? -.084 : .029);
      c.v = 0;
      this.anchor(c, this.body(c));
    });
  }

  update(dt: number, bus: BusPhysics, busS: number, busLat: number) {
    this.honk = 0;
    this.wet = bus.wetness > .3;
    this.chain.length = 0;
    const route = this.route;
    for (const c of this.active) {
      if (c.drift) {
        c.mesh.brakes(true);
        this.slide(c, c.drift, dt);
        continue;
      }
      c.turn = damp(c.turn ?? 0, 0, 2, dt);
      if (c.cross) {
        this.crossing(c, dt, bus);
        continue;
      }
      // Free distance to whatever is ahead in this lane.
      let gap = 200;
      let lead = 30;
      for (const o of this.active) {
        if (o === c || o.cross || o.dir !== c.dir) continue;
        const d = route.delta(c.s, o.s) * c.dir;
        if (d > 0 && d < gap) {
          gap = d - 5;
          lead = o.v;
        }
      }
      const lane = route.lane(c.s, c.dir);
      const bd = route.delta(c.s, busS) * c.dir;
      const inLane = Math.abs(busLat - lane) < 2.35;
      let busAhead = false;
      if (inLane && bd > 0 && bd - 8.6 < gap) {
        gap = bd - 8.6;
        lead = c.dir > 0 ? Math.max(0, bus.v) : 0;
        busAhead = true;
      }
      route.signals.forEach((g, i) => {
        if (this.signals.state(i) === 'green') return;
        const d = route.delta(c.s, g) * c.dir - 16;
        if (d > -1 && d < gap && d < 60) {
          gap = d;
          lead = 0;
          busAhead = false;
        }
      });
      const bend = Math.abs(route.at(c.s + c.dir * 12).curve);
      const top = Math.min(c.top, Math.sqrt(3.2 / Math.max(bend, 0.004)));
      const safe = Math.sqrt(Math.max(0, lead * lead + 2 * 3.4 * Math.max(0, gap - 1.5)));
      const want = gap < 1 ? 0 : Math.min(top, safe);
      c.mesh.brakes(want < c.v - .15 || c.v < .4);
      c.v += clamp(want - c.v, -7 * dt, 2.4 * dt);
      c.v = Math.max(0, c.v);
      c.wait = c.v < 0.3 && busAhead && gap < 8 ? c.wait + dt : 0;
      if (c.wait > 5) {
        c.wait = -4;
        this.honk = 1;
      }
      c.s = route.wrap(c.s + c.v * c.dir * dt);
      c.lat = damp(c.lat, route.lane(c.s, c.dir), 1.6, dt);
      c.jolt = damp(c.jolt, 0, 0.5, dt);
      const q = route.offset(c.s, c.lat + c.jolt);
      c.x = q.x;
      c.z = q.z;
      c.yaw = q.yaw + (c.dir < 0 ? Math.PI : 0) + c.turn;
      c.mesh.position.set(q.x, q.y + 0.03, q.z);
      const ahead = route.at(c.s + c.dir * 3).y;
      c.mesh.rotation.set(Math.atan2(ahead - q.y, 3), c.yaw, 0, 'YXZ');
    }
  }

  /** One draw call for the wheels of nearby traffic. A rigid axle keeps
   * them round even when the fender above them is crushed. */
  syncWheels(dt: number, bus: BusPhysics) {
    let count = 0;
    for (const c of this.active) {
      if (c.mesh.userData.kind === 'coach') continue;
      const phase = c.wheelPhase = ((c.wheelPhase ?? 0) - (c.v / .33) * dt) % (2 * Math.PI);
      if ((c.x - bus.x) ** 2 + (c.z - bus.z) ** 2 > 255 ** 2) continue;
      const steer = c.drift || c.cross ? 0 : Math.atan(2.7 * this.route.at(c.s).curve * c.dir);
      const pitch = c.mesh.rotation.x;
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      for (const x of [-.815, .815]) for (const z of [-1.35, 1.35]) {
        this.mount.position.set(c.x + co * x + s * z, c.mesh.position.y + .313 - z * Math.sin(pitch), c.z - s * x + co * z);
        this.mount.rotation.set(phase, c.yaw + (z < 0 ? steer : 0), 0, 'YXZ');
        this.mount.updateMatrix();
        this.wheels.setMatrixAt(count++, this.mount.matrix);
      }
    }
    this.wheels.count = count;
    this.wheels.instanceMatrix.needsUpdate = true;
  }

  private crossing(c: Car, dt: number, bus: BusPhysics) {
    const k = c.cross!;
    const p = this.route.at(this.route.signals[k.i]);
    const ax = -p.tz * k.way;
    const az = p.tx * k.way;
    const busNear = Math.hypot(bus.x - p.x, bus.z - p.z) < 26;
    let want = c.top;
    const toLine = -10.5 - k.u;
    if (toLine > -0.5 && toLine < 26 && (!this.signals.crossOpen(k.i) || busNear)) want = toLine < 0.6 ? 0 : Math.sqrt(2 * 3 * toLine);
    // Last-moment courtesy if the bus is already across the junction.
    const dx = bus.x - (c.x + ax * 6);
    const dz = bus.z - (c.z + az * 6);
    if (k.u > -12 && k.u < 6 && Math.hypot(dx, dz) < 7.5) want = 0;
    c.mesh.brakes(want < c.v - .15 || c.v < .4);
    c.v += clamp(want - c.v, -9 * dt, 2.6 * dt);
    c.v = Math.max(0, c.v);
    k.u += c.v * dt;
    if (k.u > 88) k.u = -88;
    c.jolt = damp(c.jolt, 0, 0.5, dt);
    const lat = 2.2 + c.jolt;
    c.x = p.x + ax * k.u - az * lat;
    c.z = p.z + az * k.u + ax * lat;
    c.yaw = Math.atan2(-ax, -az) + (c.turn ?? 0);
    c.mesh.position.set(c.x, p.y + 0.03, c.z);
    c.mesh.rotation.set(0, c.yaw, 0);
  }

  private body(c: Car): Body {
    if (c.drift) return c.drift;
    const kind = c.mesh.userData.kind;
    const mass = kind === 'van' ? 2370 : kind === 'coach' ? 950 : 1490;
    const hx = kind === 'coach' ? 1.08 : .91;
    const hz = kind === 'van' ? 2.28 : kind === 'coach' ? 1.87 : 2.14;
    return { x: c.x, z: c.z, yaw: c.yaw, hx, hz, mass, inertia: mass * (hx * hx + hz * hz) / 3,
      vx: -Math.sin(c.yaw) * c.v, vz: -Math.cos(c.yaw) * c.v, spin: 0, surface: 'car' };
  }

  // Rejoin the route from the vehicle's actual resting position and heading.
  private anchor(c: Car, b: Body) {
    c.drift = b;
    c.x = b.x;
    c.z = b.z;
    c.yaw = b.yaw;
    let y = 0;
    if (c.cross) {
      const k = c.cross;
      const p = this.route.at(this.route.signals[k.i]);
      const ax = -p.tz * k.way, az = p.tx * k.way;
      const dx = b.x - p.x, dz = b.z - p.z;
      k.u = dx * ax + dz * az;
      c.jolt = -dx * az + dz * ax - 2.2;
      c.turn = wrapAngle(b.yaw - Math.atan2(-ax, -az));
      y = p.y;
    } else {
      const q = this.route.project(b.x, b.z);
      c.s = q.s;
      c.jolt = q.lat - c.lat;
      const p = this.route.at(q.s);
      c.turn = wrapAngle(b.yaw - Math.atan2(-p.tx * c.dir, -p.tz * c.dir));
      y = p.y;
    }
    c.v = Math.max(0, -Math.sin(b.yaw) * b.vx - Math.cos(b.yaw) * b.vz);
    c.mesh.position.set(c.x, y + .03, c.z);
    const sample = this.route.at(c.s);
    const gradient = c.cross ? 0 : (this.route.at(c.s + 1).y - this.route.at(c.s - 1).y) * .5;
    const pitch = gradient * (-Math.sin(c.yaw) * sample.tx - Math.cos(c.yaw) * sample.tz);
    c.mesh.rotation.set(pitch, c.yaw, -clamp(b.spin * .06, -.104, .104), 'YXZ');
  }

  private slide(c: Car, b: Body, dt: number) {
    const speed = Math.hypot(b.vx, b.vz);
    const n = Math.max(1, Math.ceil((speed + Math.abs(b.spin) * b.hz) * dt / .24));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      b.x += b.vx * h;
      b.z += b.vz * h;
      b.yaw += b.spin * h;
      const slow = Math.max(0, 1 - (this.wet ? 5.15 : 6.85) * h / Math.max(.001, Math.hypot(b.vx, b.vz)));
      b.vx *= slow;
      b.vz *= slow;
      b.spin *= Math.exp(-2.1 * h);
      const scrape = (event: Impact | undefined) => {
        if (event) {
          c.mesh.hit(event, b, false);
          this.chain.push(event);
        }
      };
      guardRail(b, this.route, hit => scrape(resolve(b, hit)));
      for (const near of this.col.contacts(b)) {
        const overlap = contact(b, near.other);
        if (!overlap) continue;
        scrape(resolve(b, overlap));
      }
      for (const other of this.active) {
        if (other === c || Math.hypot(other.x - b.x, other.z - b.z) > 5) continue;
        const second = this.body(other);
        const hit = contact(b, second);
        if (!hit) continue;
        const event = resolve(b, hit, second);
        this.anchor(other, second);
        if (event) other.mesh.hit(event, second, true);
        scrape(event);
      }
    }
    this.anchor(c, b);
    if (this.active === this.cars && speed < .2 && Math.abs(b.spin) < .12) c.drift = undefined;
  }

  contact(bus: BusPhysics) {
    for (const c of this.active) {
      if (Math.abs(c.x - bus.x) > 9 || Math.abs(c.z - bus.z) > 9) continue;
      const body = this.body(c);
      const hit = contact(bus, body);
      if (!hit) continue;
      const event = bus.strike(hit, body);
      if (event) c.mesh.hit(event, body, true);
      this.anchor(c, body);
    }
  }

  /** Clear cars from around a point, for resets. */
  clear(s: number, r: number) {
    if (this.active !== this.cars) return;
    for (const c of this.active) {
      if (c.cross) continue;
      const d = this.route.delta(s, c.s);
      if (Math.abs(d) < r) {
        c.drift = undefined;
        c.jolt = c.turn = 0;
        c.s = this.route.wrap(s + (d >= 0 ? r : -r) + d * 0.3);
      }
    }
  }
}
