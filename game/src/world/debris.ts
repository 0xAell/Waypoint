import * as THREE from 'three';
import { enamel, softenHeadlights } from '../core/builder';
import { clamp, Rng } from '../core/math';
import type { Body, Impact, TrimLoss } from './impact';
import type { Terrain } from './terrain';
import type { BusPhysics } from '../bus/physics';
import { discContact, type Colliders, type Hit } from './colliders';

type Triple = [number, number, number];
export interface Fragment {
  size: Triple;
  color: string;
  at: Triple;
  rot: Triple;
}
interface Piece {
  p: THREE.Vector3;
  v: THREE.Vector3;
  w: THREE.Vector3;
  q: THREE.Quaternion;
  size: THREE.Vector3;
  color: THREE.Color;
  ttl: number;
  floor: number;
  radius: number;
  sleep: boolean;
  mesh?: THREE.Mesh;
}
interface Streak {
  p: THREE.Vector3;
  v: THREE.Vector3;
  color: THREE.Color;
  water: boolean;
  life: number;
  floor: number;
}
interface Fountain { x: number; y: number; z: number; t: number; count: number }

const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion();
const vector = new THREE.Vector3(), axis = new THREE.Vector3();
const angular = new THREE.Euler();
const scrap = ['#695e50', '#7d7567', '#d79854', '#9f7249'];
const MAX_BITS = 220, MAX_TRAILS = 420, MAX_WHOLE = 20;

/** Bounded impact effects. Boards carry their original dimensions and
 * orientation into the simulation. Once grounded they go to sleep. */
export class Debris {
  readonly group = new THREE.Group();
  private chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({
    roughness: .51, metalness: .09,
  }), MAX_BITS);
  private lines: THREE.LineSegments;
  private xyz = new THREE.BufferAttribute(new Float32Array(MAX_TRAILS * 6), 3);
  private rgb = new THREE.BufferAttribute(new Float32Array(MAX_TRAILS * 6), 3);
  private rng = new Rng(1013);
  private pieces: Piece[] = [];
  private streaks: Streak[] = [];
  private jets: Fountain[] = [];
  private spare: THREE.Mesh[] = [];

  constructor(private terrain: Terrain, private col: Colliders) {
    softenHeadlights(this.chunks.material);
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', this.xyz.setUsage(THREE.DynamicDrawUsage));
    lines.setAttribute('color', this.rgb.setUsage(THREE.DynamicDrawUsage));
    lines.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.lines.frustumCulled = this.chunks.frustumCulled = false;
    this.chunks.count = 0;
    this.chunks.castShadow = this.chunks.receiveShadow = true;
    this.chunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.chunks, this.lines);
    this.group.visible = false;
  }

  get count() { return this.pieces.length; }
  get fountains() { return this.jets.length; }

  private release(bit: Piece) {
    if (!bit.mesh) return;
    bit.mesh.visible = false;
    this.spare.push(bit.mesh);
  }

  reset() {
    for (const bit of this.pieces) this.release(bit);
    this.pieces.length = this.streaks.length = this.jets.length = 0;
    this.chunks.count = 0;
    this.lines.geometry.setDrawRange(0, 0);
    this.group.visible = false;
    this.rng = new Rng(1013);
  }

  private streak(x: number, y: number, z: number, floor: number, vx: number, vy: number, vz: number, water: boolean) {
    if (this.streaks.length >= MAX_TRAILS) return;
    this.streaks.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), floor,
      water, color: new THREE.Color(water ? '#87d3ff' : this.rng.pick(['#ffda73', '#ff8532', '#fffcb9'])),
      life: water ? 2.1 : this.rng.range(.12, .67) });
  }

  scatter(hit: Impact, pose?: THREE.Matrix4, parts?: Fragment[], geometry?: THREE.BufferGeometry) {
    if (hit.closing < 1.45 && !hit.broken) return;
    const { x, z, nx, nz, closing } = hit;
    const kind = hit.broken && hit.other.breakable?.kind;
    const rng = this.rng;
    const floor = this.terrain.ground(x, z);
    const push = Math.min(23, closing);
    const transform = pose ?? new THREE.Matrix4().makeRotationY(hit.other.yaw).setPosition(hit.other.x, floor, hit.other.z);
    const rotation = new THREE.Quaternion().setFromRotationMatrix(transform);
    const launch = (shape: Fragment, full?: THREE.BufferGeometry, trim?: TrimLoss) => {
      const p = new THREE.Vector3(...shape.at).applyMatrix4(transform);
      const q = new THREE.Quaternion().setFromEuler(angular.set(...shape.rot)).premultiply(rotation);
      const offset = (p.x - x) * nz - (p.z - z) * nx;
      const power = kind ? push * rng.range(.65, 1.32) : -rng.range(.2, 1.4);
      const side = clamp(offset * 2.6 + rng.range(-.43, .43) * push, -9, 9);
      const up = Math.min(8, .4 + rng.range(.1, .5) * push);
      const v = new THREE.Vector3(nz * side - nx * power, up, -nx * side - nz * power);
      if (trim) {
        const speed = Math.sign(shape.at[0]) * rng.range(1.45, 4.75);
        v.set(trim.vx * .74 + Math.cos(trim.yaw) * speed, up * .69, trim.vz * .74 - Math.sin(trim.yaw) * speed);
      }
      const w = new THREE.Vector3(rng.range(-9, 9), rng.range(-6, 6), rng.range(-9, 9));
      const bit: Piece = { p, q, v, w, color: new THREE.Color(shape.color), size: new THREE.Vector3(...shape.size),
        ttl: kind ? 24 : trim ? 16 : 5, floor, sleep: false,
        radius: clamp(Math.hypot(...shape.size) * (full ? .33 : .17), .036, .43) };
      if (this.pieces.length >= MAX_BITS) this.release(this.pieces.shift()!);
      if (full) {
        if (!this.spare.length) {
          const bodies = this.pieces.filter(o => o.mesh);
          if (bodies.length >= MAX_WHOLE) this.release(this.pieces.splice(this.pieces.indexOf(bodies[0]), 1)[0]);
        }
        bit.mesh = this.spare.pop() ?? new THREE.Mesh(full, enamel);
        bit.mesh.geometry = full;
        bit.mesh.visible = bit.mesh.castShadow = bit.mesh.receiveShadow = true;
        if (!bit.mesh.parent) this.group.add(bit.mesh);
      }
      this.pieces.push(bit);
    };
    if (parts?.length && kind) {
      for (const board of parts) launch(board);
    } else if (geometry && kind) {
      const h = kind === 'cone' ? .7 : kind === 'bin' ? 1.11 : 1;
      launch({ size: [hit.other.hx * 2, h, hit.other.hz * 2], at: [0, h / 2, 0], rot: [0, 0, 0], color: '#ffffff' }, geometry);
    }
    if (kind === 'hydrant') {
      if (this.jets.length >= 2) this.jets.shift();
      this.jets.push({ x: hit.other.x, z: hit.other.z, y: floor, t: 14, count: 0 });
    }
    if (kind === 'pane' || kind === 'crate' || kind === 'barrier') {
      const glass = kind === 'pane';
      const n = glass ? 58 : 13;
      for (let i = 0; i < n; i++) launch({
        size: [rng.range(.025, .15), .016, rng.range(.055, .21)],
        color: glass ? rng.pick(['#99d2e0', '#e0ffff', '#77adc7']) : rng.pick(scrap),
        at: [rng.range(-1, 1) * hit.other.hx, rng.range(.21, glass ? 2.45 : 1.05), 0],
        rot: [rng.range(-1, 1), rng.range(-2, 2), 0],
      });
    }
    for (const trim of hit.trim ?? []) {
      transform.makeRotationY(trim.yaw).setPosition(trim.x, this.terrain.ground(trim.x, trim.z), trim.z);
      rotation.setFromRotationMatrix(transform);
      for (const sign of [-1, 1]) {
        const fragment = (size: Triple, at: Triple, color: string) =>
          launch({ size, at, rot: [0, 0, 0], color }, undefined, trim);
        fragment([.885, .135, .118], [sign * .443, .448, 0], '#35343a');
        fragment([.88, .025, .073], [sign * .44, .504, 0], '#a4aaa9');
        for (let i = 0; i < 6; i++) {
          fragment([rng.range(.025, .112), .017, rng.range(.025, .08)],
            [sign * rng.range(.5, .8), .73, 0], trim.rear ? '#c42516' : '#b3deee');
        }
      }
    }
    if (hit.surface !== 'timber' && hit.surface !== 'rubber' && closing > 1.7) {
      const amount = Math.min(50, 6 + Math.floor(push * 3.6));
      for (let i = 0; i < amount; i++) {
        const side = rng.range(-1, 1) * Math.min(10, push * .6);
        const dir = rng.range(-2, 3);
        this.streak(x, floor + rng.range(.32, .98), z, floor, side * nz + nx * dir, rng.range(-2, 5), -side * nx + nz * dir, false);
      }
    }
  }

  // Loose fragments are much lighter than the coach. Solve their bounce
  // in the frame of the moving contact surface without kicking a ten-ton
  // bus a second time. Offset contact transfers some speed into tumbling.
  private deflect(o: Piece, hit: Hit, vx: number, vz: number) {
    const { nx, nz, depth } = hit;
    o.p.x += nx * (depth + .001);
    o.p.z += nz * (depth + .001);
    const approach = (vx - o.v.x) * nx + (vz - o.v.z) * nz;
    if (approach <= 0) return;
    const tangent = (vx - o.v.x) * nz - (vz - o.v.z) * nx;
    const friction = clamp(tangent * .26, -approach * .45, approach * .45);
    const bounce = approach * 1.31;
    o.v.x += nx * bounce + nz * friction;
    o.v.z += nz * bounce - nx * friction;
    const torque = Math.min(6, approach * .56);
    o.w.x -= nz * torque;
    o.w.z += nx * torque;
    o.w.y += friction;
    o.sleep = false;
  }

  private coach(o: Piece, bus: BusPhysics) {
    const dx = o.p.x - bus.x, dz = o.p.z - bus.z;
    if (dx * dx + dz * dz > 41 || o.p.y - o.radius > bus.y + 3.1) return;
    // Splinters on the ground fit beneath the chassis.
    if (o.p.y + o.radius < bus.y + .27) return;
    const hit = discContact(o.p.x, o.p.z, o.radius, bus);
    if (!hit) return;
    const vx = bus.fx * bus.v - bus.fz * bus.side + bus.spin * dz;
    const vz = bus.fz * bus.v + bus.fx * bus.side - bus.spin * dx;
    this.deflect(o, hit, vx, vz);
  }

  private integrate(o: Piece, dt: number, bus: BusPhysics, cars: readonly Body[]) {
    const { p, v, w, size, q } = o;
    v.y -= 9.81 * dt;
    p.addScaledVector(v, dt);
    this.coach(o, bus);
    if (p.y + o.radius > o.floor + .22 && p.y - o.radius < o.floor + 1.54) {
      for (const car of cars) {
        const dx = p.x - car.x, dz = p.z - car.z;
        if (dx * dx + dz * dz > 10) continue;
        const hit = discContact(p.x, p.z, o.radius, car);
        if (hit) this.deflect(o, hit, car.vx + car.spin * dz, car.vz - car.spin * dx);
      }
    }
    const barrier = this.col.circle(p.x, p.z, o.radius, true);
    if (barrier) this.deflect(o, barrier, 0, 0);
    const speed = w.length();
    if (speed > .001) q.premultiply(spin.setFromAxisAngle(axis.copy(w).normalize(), speed * dt)).normalize();
    const e = matrix.makeRotationFromQuaternion(q).elements;
    const support = (Math.abs(e[1]) * size.x + Math.abs(e[5]) * size.y + Math.abs(e[9]) * size.z) * .5;
    if (Math.abs(p.y - o.floor) <= support + 1 || v.y < 0) o.floor = this.terrain.ground(p.x, p.z);
    if (p.y - support > o.floor) return;
    p.y = o.floor + support;
    const bounce = Math.max(0, -v.y);
    v.y = bounce < .84 ? 0 : bounce * .31;
    const drag = Math.max(0, 1 - .62 * (bounce + v.y + dt * 9.81) / Math.max(.01, Math.hypot(v.x, v.z)));
    v.x *= drag;
    v.z *= drag;
    w.multiplyScalar(.75);
    if (v.lengthSq() < .06 && w.lengthSq() < .8) {
      // Settle on a broad face, keeping the random heading.
      const min = Math.min(size.x, size.y, size.z);
      axis.set(Number(min === size.x), 0, 0);
      if (min === size.y) axis.set(0, 1, 0);
      else if (min === size.z) axis.set(0, 0, 1);
      axis.applyQuaternion(q);
      q.premultiply(spin.setFromUnitVectors(axis, vector.set(0, axis.y < 0 ? -1 : 1, 0)));
      p.y = o.floor + min * .5;
      o.sleep = true;
    }
  }

  update(dt: number, bus: BusPhysics, cars: readonly Body[]) {
    this.group.visible = !!(this.pieces.length || this.streaks.length || this.jets.length);
    if (!this.group.visible) return;
    let used = 0;
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const o = this.pieces[i];
      o.ttl -= dt;
      if (o.ttl <= 0) {
        this.release(o);
        this.pieces.splice(i, 1);
        continue;
      }
      if (o.sleep) this.coach(o, bus);
      if (!o.sleep) this.integrate(o, dt, bus, cars);
      const scale = Math.min(1, o.ttl);
      if (o.mesh) {
        o.mesh.scale.setScalar(scale);
        o.mesh.position.copy(o.p).add(vector.set(0, -o.size.y * .5 * scale, 0).applyQuaternion(o.q));
        o.mesh.quaternion.copy(o.q);
      } else {
        this.chunks.setMatrixAt(used, matrix.compose(o.p, o.q, vector.copy(o.size).multiplyScalar(scale)));
        this.chunks.setColorAt(used++, o.color);
      }
    }
    this.chunks.count = used;
    this.chunks.instanceMatrix.needsUpdate = true;
    if (this.chunks.instanceColor) this.chunks.instanceColor.needsUpdate = true;
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const jet = this.jets[i];
      jet.t -= dt;
      jet.count += dt * 86;
      const power = Math.min(1, jet.t / 3);
      while (jet.count >= 1) {
        jet.count--;
        const side = this.rng.range(-1.45, 1.45);
        this.streak(jet.x, jet.y + .11, jet.z, jet.y, side + .57, this.rng.range(6, 10) * power, this.rng.range(-1.25, 1.25), true);
      }
      if (jet.t <= 0) this.jets.splice(i, 1);
    }
    let vertex = 0;
    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const o = this.streaks[i];
      const { p, v, color } = o;
      o.life -= dt;
      v.y -= (o.water ? 9.81 : 14) * dt;
      p.addScaledVector(v, dt);
      if (p.y < o.floor || o.life < 0) {
        this.streaks.splice(i, 1);
        continue;
      }
      const a = o.water ? .74 : Math.min(5.6, o.life * 15);
      this.xyz.setXYZ(vertex, p.x, p.y, p.z);
      this.rgb.setXYZ(vertex++, color.r * a, color.g * a, color.b * a);
      const k = o.water ? .049 : .028;
      this.xyz.setXYZ(vertex, p.x - v.x * k, p.y - v.y * k, p.z - v.z * k);
      this.rgb.setXYZ(vertex++, color.r * a * .12, color.g * a * .12, color.b * a * .12);
    }
    this.lines.geometry.setDrawRange(0, vertex);
    this.xyz.needsUpdate = this.rgb.needsUpdate = true;
  }
}
