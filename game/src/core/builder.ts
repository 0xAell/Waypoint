import * as THREE from 'three';
import { painted, lampSpread } from './pigment';

type V3 = [number, number, number];

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const c = new THREE.Color();
const p = new THREE.Vector3(),
  ratio = new THREE.Vector3();
const normal = new THREE.Matrix3();
const empty = new Float32Array(0);
const block = new THREE.BoxGeometry();
const spheres = new Map<number, THREE.SphereGeometry>();
const cylinders = new Map<number, THREE.CylinderGeometry>();
const cones = new Map<number, THREE.ConeGeometry>();
const origin: V3 = [0, 0, 0];

/** Everything matte in the game shares this one vertex-coloured material. */
export const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
painted(matte);
/** Slightly glossy variant for vehicles and enamel. */
export const enamel = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.38,
  metalness: 0.12,
});
export function softenHeadlights(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (shader) => {
    const lights = lampSpread(23);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_pars_begin>', lights);
  };
}
softenHeadlights(enamel);

/** Unlit; colours above 1 are picked up by the bloom pass. */
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

/**
 * Collects primitive shapes into one merged, vertex-coloured geometry.
 * A whole character limb or a whole street of lamps becomes one draw call.
 */
export class Builder {
  // Vehicle paint and damage use offsets into the expanded triangle
  // stream. Scenery can keep the original indices, applying the transform
  // just once to each vertex and preserving every hard edge and paint seam.
  constructor(private readonly topology: 'flat' | 'indexed' = 'flat') {}
  private order?: Uint32Array;
  private corners = 0;
  private used = 0;
  private positions = empty;
  private normals = empty;
  private colours = empty;
  get vertexCount() {
    return this.used / 3;
  }
  get empty() {
    return this.used === 0;
  }

  private reserve(components: number) {
    const n = this.used + components;
    if (n <= this.positions.length) return;
    const size = Math.max(144, n, this.positions.length * 2);
    const expand = (current: Float32Array) => {
      const a = new Float32Array(size);
      a.set(current);
      return a;
    };
    this.positions = expand(this.positions);
    this.normals = expand(this.normals);
    this.colours = expand(this.colours);
  }

  private appendIndices(n: number, indices?: ArrayLike<number>) {
    const required = this.corners + n;
    if (!this.order || this.order.length < required) {
      const next = new Uint32Array(Math.max(48, required, (this.order?.length ?? 0) * 2));
      if (this.order) next.set(this.order);
      this.order = next;
    }
    const offset = this.vertexCount;
    for (let i = 0; i < n; i++) this.order[this.corners + i] = offset + (indices ? indices[i] : i);
    this.corners = required;
  }

  private write(
    vertices: ArrayLike<number>,
    normals: ArrayLike<number>,
    count: number,
    indices?: ArrayLike<number>,
    shades?: Float32Array,
    indexCount = indices?.length ?? 0,
  ) {
    if (this.topology === 'indexed') {
      this.appendIndices(indices ? indexCount : count, indices);
      indices = undefined;
    } else if (indices) count = indexCount;
    this.reserve(count * 3);
    const a = m4.elements,
      b = normal.getNormalMatrix(m4).elements;
    const pos = this.positions,
      nor = this.normals,
      rgb = this.colours;
    let j = this.used;
    for (let i = 0; i < count; i++, j += 3) {
      const k = 3 * (indices ? indices[i] : i);
      const x = vertices[k],
        y = vertices[k + 1],
        z = vertices[k + 2];
      pos[j] = a[0] * x + a[4] * y + a[8] * z + a[12];
      pos[j + 1] = a[1] * x + a[5] * y + a[9] * z + a[13];
      pos[j + 2] = a[2] * x + a[6] * y + a[10] * z + a[14];
      const u = normals[k],
        v = normals[k + 1],
        w = normals[k + 2];
      const nx = b[0] * u + b[3] * v + b[6] * w;
      const ny = b[1] * u + b[4] * v + b[7] * w;
      const nz = b[2] * u + b[5] * v + b[8] * w;
      const unit = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      nor[j] = nx * unit;
      nor[j + 1] = ny * unit;
      nor[j + 2] = nz * unit;
      rgb[j] = shades ? shades[k] : c.r;
      rgb[j + 1] = shades ? shades[k + 1] : c.g;
      rgb[j + 2] = shades ? shades[k + 2] : c.b;
    }
    this.used = j;
    return this;
  }

  private stamp(
    geo: THREE.BufferGeometry,
    color: THREE.ColorRepresentation,
    pos = origin,
    rot = origin,
    scale: V3 | number = 1,
    intensity = 1,
  ) {
    m4.compose(
      p.set(...pos),
      q.setFromEuler(e.set(...rot)),
      typeof scale === 'number' ? ratio.setScalar(scale) : ratio.set(...scale),
    );
    c.set(color).multiplyScalar(intensity);
    const { position, normal: n } = geo.attributes;
    // The built-in shapes are plain float triplets. Keep the public add
    // method compatible with compressed or interleaved custom attributes.
    const unpack = (a: typeof position) => {
      if (a instanceof THREE.BufferAttribute && !a.normalized && a.itemSize === 3) return a.array;
      const out = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) p.fromBufferAttribute(a, i).toArray(out, i * 3);
      return out;
    };
    return this.write(unpack(position), unpack(n), position.count, geo.index?.array);
  }

  add(
    geo: THREE.BufferGeometry,
    color: THREE.ColorRepresentation,
    pos?: V3,
    rot?: V3,
    scale: V3 | number = 1,
    intensity = 1,
  ) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    this.stamp(geo, color, pos, rot, scale, intensity);
    geo.dispose();
    return this;
  }

  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, pos?: V3, rot?: V3, k = 1) {
    if (Math.min(w, h, d) <= 0) return this.add(new THREE.BoxGeometry(w, h, d), color, pos, rot, 1, k);
    return this.stamp(block, color, pos, rot, [Math.fround(w), Math.fround(h), Math.fround(d)], k);
  }
  ball(r: number, color: THREE.ColorRepresentation, pos?: V3, scale: V3 | number = 1, seg = 14, k = 1) {
    let sphere = spheres.get(seg);
    if (!sphere) {
      sphere = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)));
      spheres.set(seg, sphere);
    }
    const s: V3 | number = typeof scale === 'number' ? r * scale : [r * scale[0], r * scale[1], r * scale[2]];
    return this.stamp(sphere, color, pos, origin, s, k);
  }
  cyl(rt: number, rb: number, h: number, color: THREE.ColorRepresentation, pos?: V3, rot?: V3, seg = 12, k = 1) {
    if (rt !== rb || rt <= 0 || h <= 0)
      return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, pos, rot, 1, k);
    let cylinder = cylinders.get(seg);
    if (!cylinder) {
      cylinder = new THREE.CylinderGeometry(1, 1, 1, seg);
      cylinders.set(seg, cylinder);
    }
    return this.stamp(cylinder, color, pos, rot, [rt, h, rt], k);
  }
  cone(r: number, h: number, color: THREE.ColorRepresentation, pos?: V3, rot?: V3, seg = 12) {
    if (r <= 0 || h <= 0) return this.add(new THREE.ConeGeometry(r, h, seg), color, pos, rot);
    let cone = cones.get(seg);
    if (!cone) {
      cone = new THREE.ConeGeometry(1, 1, seg);
      cones.set(seg, cone);
    }
    return this.stamp(cone, color, pos, rot, [r, h, r]);
  }
  capsule(r: number, len: number, color: THREE.ColorRepresentation, pos?: V3, rot?: V3, scale: V3 | number = 1) {
    return this.add(new THREE.CapsuleGeometry(r, len, 4, 10), color, pos, rot, scale);
  }
  torus(r: number, tube: number, color: THREE.ColorRepresentation, pos?: V3, rot?: V3, arc = Math.PI * 2, k = 1) {
    return this.add(new THREE.TorusGeometry(r, tube, 7, 20, arc), color, pos, rot, 1, k);
  }
  /** Extrude a flat shape; the shape lies in XY and grows along +Z. */
  extrude(
    shape: THREE.Shape,
    depth: number,
    color: THREE.ColorRepresentation,
    pos?: V3,
    rot?: V3,
    bevel = 0,
    curve = 10,
  ) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: curve,
    });
    return this.add(geo, color, pos, rot);
  }
  lathe(profile: [number, number][], color: THREE.ColorRepresentation, pos?: V3, rot?: V3, seg = 16) {
    return this.add(
      new THREE.LatheGeometry(
        profile.map((p) => new THREE.Vector2(p[0], p[1])),
        seg,
      ),
      color,
      pos,
      rot,
    );
  }
  /** Fold another builder in under a transform. */
  merge(other: Builder, pos: V3 = [0, 0, 0], rotY = 0, scale = 1) {
    m4.compose(p.set(...pos), q.setFromEuler(e.set(0, rotY, 0)), ratio.setScalar(scale));
    return this.write(other.positions, other.normals, other.vertexCount, other.order, other.colours, other.corners);
  }

  geometry() {
    if (this.empty) throw new Error('Builder: nothing to merge');
    const attr = (values: Float32Array) =>
      new THREE.BufferAttribute(values.length === this.used ? values : values.slice(0, this.used), 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(this.positions));
    g.setAttribute('normal', attr(this.normals));
    g.setAttribute('color', attr(this.colours));
    if (this.order) {
      const span = this.order.subarray(0, this.corners);
      // 65535 is the restart index on WebGL2.
      const order = this.vertexCount <= 65535 ? new Uint16Array(span) : this.order.slice(0, this.corners);
      g.setIndex(new THREE.BufferAttribute(order, 1));
      this.order = undefined;
      this.corners = 0;
    }
    this.positions = this.normals = this.colours = empty;
    this.used = 0;
    return g;
  }
  mesh(material: THREE.Material = matte, shadow = true) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    return mesh;
  }
}

export const roundedRect = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  path: THREE.Path | THREE.Shape = new THREE.Shape(),
) => {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
};

export const canvasTexture = (
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true,
) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  // Static atlases are painted on the CPU, many are then tinted via
  // getImageData. Avoid a GPU fence for every sheet before WebGL upload.
  const g = cv.getContext('2d', {willReadFrequently:true})!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
