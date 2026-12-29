import * as T from 'three';
import { clamp, smooth } from '../core/math';
import type { Impact } from '../world/impact';
import { BUS } from './physics';

const stock = new T.Vector3(), panel = new T.Vector3();

/** A local load on the dressed outer skin. Each pressing has only the
 * clearance between it and the coach frame to fold into. Repeated blows
 * compress what remains of that space rather than moving the frame. */
export class Crease {
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
  readonly force: number;
  readonly radius: number;

  constructor(hit: Impact, yaw: number, damage: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.dx = hit.nx * c - hit.nz * s;
    this.dz = hit.nx * s + hit.nz * c;
    this.x = clamp(hit.lx, -BUS.width / 2, BUS.width / 2);
    this.z = clamp(hit.lz, -BUS.length / 2, BUS.length / 2);
    this.radius = Math.min(1.46, .51 + damage * .028);
    this.force = Math.min(1, .167 * Math.sqrt(damage));
  }

  private pressure(offset: number) {
    const d = offset / this.radius;
    const k = Math.max(0, 1 - d * d);
    return k * k * this.force;
  }

  private flank(x: number, y: number, z: number, p: T.Vector3) {
    // Keep the steps, wheel returns and the long brass mouldings in
    // place. The pressed sheet can crease in the bays between them.
    const side = Math.sign(x), normal = -this.dx * side;
    if (normal < .01 || x * this.x < 0 || Math.abs(x) < 1.17 || y < .399 || y > 1.04) return;
    const arch = Math.min(Math.abs(z - BUS.front), Math.abs(z - BUS.rear));
    const door = side < 0 ? 1 : Math.min(Math.abs(z + 4.45) - .6, Math.abs(z) - .7);
    const band = smooth(.399, .592, y) * (1 - smooth(.866, 1.04, y));
    const free = smooth(.658, .973, arch) * smooth(.054, .296, door) * band;
    const fold = .84 + .16 * Math.sin(z * 16 - y * 9);
    const room = Math.max(0, .043 - Math.abs(p.x - x));
    p.x += this.dx * room * free * fold * this.pressure(z - this.z);
  }

  private end(x: number, y: number, z: number, p: T.Vector3) {
    const radius = Math.abs(x), depth = Math.abs(z);
    if (depth < 5.184 || z * this.z < 0 || -Math.sign(z) * this.dz < .01) return;
    // Press lamps and the registration plate into their seats as units.
    // The grille is a stiff frame too. Let the narrow webs between the
    // frames and the bright metal below them absorb most of the crease.
    let at = x, h = y;
    if (depth > 5.5 && y > .532) {
      if (z < 0 && y < 1.036) {
        if (radius < .578) at = 0;
        else if (radius > .636 && radius < 1.107) at = Math.sign(x) * .88;
      } else if (z > 0) {
        if (radius < .37 && y < .996) at = 0;
        else if (radius > .387 && radius < .833 && y < .955) at = Math.sign(x) * .612;
        else if (radius > .88 && radius < 1.15 && y < 1.086) {
          at = Math.sign(x) * 1.021;
          h = .806;
        }
      }
    }
    const load = this.pressure(at - this.x);
    if (!load) return;
    const sheet = smooth(5.184, 5.5, depth) * (1 - smooth(1.036, 1.107, h));
    // The floor and end linings reach 5.504 m. The bumper projects much
    // further than the sheet, with room for a conspicuous rolled crease.
    const bumper = 1 - smooth(.518, .532, y);
    const travel = clamp((depth - 5.513) * .827, 0, .145);
    const tilt = at === 0 && z < 0 ? .035 + .011 * x * clamp(this.x, -1, 1) : .037;
    const bevel = Math.min(tilt, Math.max(0, depth - 5.512));
    const room = Math.max(0, bevel + (travel - bevel) * bumper - Math.abs(p.z - z));
    const u = x - this.x;
    const fold = .626 * Math.sin(u * 7 + .34) + .374 * Math.sin(u * 15 + y * 4);
    const push = load * sheet * room * (1 - bumper * (.116 + fold * .11));
    p.z += this.dz * push;
    p.y += Math.abs(this.dz) * push * (.166 * fold - .026) * bumper;
  }

  apply({ x, y, z }: T.Vector3, p: T.Vector3) {
    this.flank(x, y, z, p);
    this.end(x, y, z, p);
  }
}

/** Keep body space common to the folded sheet, signwriter's enamel,
 * number plate and luminous faces, even on individually mounted lamps. */
export class Pressing {
  readonly original: Float32Array;
  private vertices: Uint32Array;
  private toBody?: T.Matrix4;
  private fromBody?: T.Matrix4;
  private normals?: Float32Array;
  private changed = false;

  constructor(private geometry: T.BufferGeometry, mount?: T.Mesh) {
    if (mount) {
      mount.updateMatrix();
      this.toBody = mount.matrix.clone();
      this.fromBody = mount.matrix.clone().invert();
    }
    const p = geometry.attributes.position;
    this.original = new Float32Array(p.array);
    const active: number[] = [];
    for (let i = 0; i < p.count; i++) {
      stock.fromBufferAttribute(p, i);
      if (this.toBody) stock.applyMatrix4(this.toBody);
      if (stock.y < 1.109 && (Math.abs(stock.x) > 1.17 || Math.abs(stock.z) > 5.184)) active.push(i);
    }
    this.vertices = new Uint32Array(active);
  }

  dent(load: Crease) {
    const g = this.geometry;
    const { position, normal } = g.attributes;
    let touched = false;
    for (const i of this.vertices) {
      stock.fromArray(this.original, 3 * i);
      if (this.toBody) stock.applyMatrix4(this.toBody);
      if (Math.abs(stock.x - load.x) > load.radius + .58 ||
          Math.abs(stock.z - load.z) > load.radius + .12) continue;
      panel.fromBufferAttribute(position, i);
      if (this.toBody) panel.applyMatrix4(this.toBody);
      const x = panel.x, z = panel.z;
      load.apply(stock, panel);
      if (x === panel.x && z === panel.z) continue;
      if (this.fromBody) panel.applyMatrix4(this.fromBody);
      position.setXYZ(i, panel.x, panel.y, panel.z);
      touched = true;
    }
    if (!touched) return;
    this.changed = true;
    this.normals ??= new Float32Array(normal.array);
    position.needsUpdate = true;
    g.computeVertexNormals();
    // Do not change the factory-smooth shading on untouched surfaces.
    for (let i = 0; i < position.array.length; i += 3) {
      if (this.original[i] !== position.array[i] || this.original[i + 1] !== position.array[i + 1] ||
          this.original[i + 2] !== position.array[i + 2]) continue;
      normal.array[i] = this.normals[i];
      normal.array[i + 1] = this.normals[i + 1];
      normal.array[i + 2] = this.normals[i + 2];
    }
    if (g.boundingSphere) g.computeBoundingSphere();
  }

  repair() {
    if (!this.changed) return;
    const { position, normal } = this.geometry.attributes;
    position.array.set(this.original);
    normal.array.set(this.normals!);
    position.needsUpdate = normal.needsUpdate = true;
    if (this.geometry.boundingSphere) this.geometry.computeBoundingSphere();
    this.changed = false;
  }
}
