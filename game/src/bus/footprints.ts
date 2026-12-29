import * as T from 'three';
import { smooth } from '../core/math';
import { softSprite } from '../world/props';
import type { Figure } from '../passengers/figure';
import type { Landing } from './stepwell';

// One batch for the pavement and another travelling with the coach. Allow
// for the full saloon plus the people arriving at a stop or walking away.
const capacity = 48;
const marks = 4; // Torso, both soles, and the ferrule of a walking stick.
const stride = 4 * marks, indices = 6 * marks;
const corners = [[-1,-1], [-1,1], [1,1], [1,-1]];
const batches = new WeakMap<T.Object3D, Footprints>();
const pelvis = new T.Matrix4(), foot = new T.Matrix4();
const tip = new T.Vector3();

export function footprints(parent: T.Object3D) {
  let batch = batches.get(parent);
  if (!batch) {
    batch = new Footprints();
    parent.add(batch.mesh);
    batches.set(parent, batch);
  }
  return batch;
}

class Footprints {
  private slots = new Uint8Array(capacity);
  private top = 0;
  private points = new T.BufferAttribute(new Float32Array(capacity * stride * 3), 3).setUsage(T.DynamicDrawUsage);
  // Strength and the signed distances to the step and kerb. Clip in
  // the fragment shader so a heel can come right up to a sharp edge.
  private limits = new T.BufferAttribute(new Float32Array(capacity * stride * 3), 3).setUsage(T.DynamicDrawUsage);
  readonly mesh: T.Mesh;

  constructor() {
    const geo = new T.BufferGeometry();
    const uv = new Float32Array(stride * 2 * capacity), index = new Uint16Array(capacity * indices);
    for (let i = 0; i < capacity * marks; i++) {
      const n = 4 * i;
      uv.set([0,1,0,0,1,0,1,1], 8 * i);
      index.set([n,n+1,n+2,n,n+2,n+3], 6 * i);
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(new T.BufferAttribute(index, 1));
    geo.setAttribute('position', this.points);
    geo.setAttribute('limits', this.limits);
    const shade = new T.MeshBasicMaterial({
      color: '#0d0912', map: softSprite, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    });
    shade.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute vec3 limits; varying vec3 support;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsupport = limits;');
      shader.fragmentShader = 'varying vec3 support;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          diffuseColor.a *= support.x * smoothstep(0., .026, min(support.y, support.z));
        `);
    };
    this.mesh = new T.Mesh(geo, shade);
    this.mesh.name = 'Rider contact shadows';
    this.mesh.renderOrder = 2.5;
    this.mesh.layers.enable(1);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  claim() {
    const slot = this.slots.indexOf(0);
    if (slot < 0) return slot;
    this.slots[slot] = 1;
    this.top = Math.max(this.top, slot + 1);
    this.mesh.visible = true;
    this.mesh.geometry.setDrawRange(0, indices * this.top);
    return slot;
  }

  release(slot: number) {
    if (slot < 0) return;
    this.slots[slot] = 0;
    this.limits.array.fill(0, 3 * stride * slot, 3 * stride * (slot + 1));
    this.limits.needsUpdate = true;
    while (this.top && !this.slots[this.top - 1]) this.top--;
    this.mesh.geometry.setDrawRange(0, indices * this.top);
    this.mesh.visible = !!this.top;
  }

  private mark(i: number, surface: Landing, x: number, z: number, yaw: number, w: number, d: number,
    k: number, slab = surface.edge(x, z) >= 0) {
    const s = Math.sin(yaw) / 2, c = Math.cos(yaw) / 2;
    const inside = surface.inside && x < 1.21;
    const at = inside ? surface.deck(x, z) + .004 : surface.street(x, z, slab) + .007;
    for (const [a, b] of corners) {
      const u = a * w * c + b * d * s, v = -a * w * s + b * d * c;
      const step = surface.inside ? (inside ? 1 : -1) * (1.21 - x - u) : 1;
      const kerb = inside ? 1 : (slab ? 1 : -1) * surface.edge(x + u, z + v);
      this.points.setXYZ(i, x + u, inside ? at : at + u * surface.gx + v * surface.gz, z + v);
      this.limits.setXYZ(i++, k, step, kerb);
    }
  }

  update(slot: number, actor: Figure, surface: Landing) {
    if (slot < 0) return;
    const { root, hips, scale } = actor;
    const { x, z } = root.position;
    let ix = stride * slot;
    this.mark(ix, surface, x, z, root.rotation.y, 1.16 * scale, 1.05 * scale, .44);
    // Only update the short chain down to each ankle. All these matrices
    // are relative to the same support, including while boarding.
    root.updateMatrix();
    hips.updateMatrix();
    pelvis.multiplyMatrices(root.matrix, hips.matrix);
    for (const { thigh, shin, shoe } of actor.legs) {
      thigh.updateMatrix();
      shin.updateMatrix();
      shoe.updateMatrix();
      const m = foot.copy(pelvis).multiply(thigh.matrix).multiply(shin.matrix).multiply(shoe.matrix).elements;
      const x = m[12] - .046 * m[8], z = m[14] - .046 * m[10];
      const margin = Math.hypot(.08 * (surface.nx * m[0] + surface.nz * m[2]),
        .134 * (surface.nx * m[8] + surface.nz * m[10]));
      const slab = surface.edge(x, z) > -margin;
      const y = surface.inside && x < 1.21 ? surface.deck(x, z) : surface.street(x, z, slab);
      const lift = Math.max(0, (m[13] - y) / scale - .095);
      this.mark(ix += 4, surface, x, z, Math.atan2(m[8], m[10]),
        (.35 + lift) * scale, (.578 + lift) * scale, .93 * smooth(.175, .007, lift), slab);
    }
    const staff = actor.extras.staff;
    if (staff) {
      tip.set(0, actor.role === 'yaga' ? -.778 : -.773, 0);
      for (let node: T.Object3D | null = staff; node && node !== hips; node = node.parent) {
        node.updateMatrix();
        tip.applyMatrix4(node.matrix);
      }
      tip.applyMatrix4(pelvis);
      const y = surface.inside && tip.x < 1.21 ? surface.deck(tip.x, tip.z) : surface.street(tip.x, tip.z);
      const lift = Math.max(0, tip.y - y);
      this.mark(ix + 4, surface, tip.x, tip.z, 0, .128 + lift, .142 + lift, .86 * smooth(.145, .002, lift));
    }
    this.points.needsUpdate = this.limits.needsUpdate = true;
  }
}
