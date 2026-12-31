import * as T from 'three';
import { relief } from '../core/relief';
import { registerCloth } from './distance';
import { streetLit } from '../bus/passingLamps';
import { lampSpread } from '../core/pigment';
import { clamp01, Rng, smooth } from '../core/math';

export type Point = [x: number, y: number, z: number];
export type Knot = [...Point, radius: number];
export type Ring = [y: number, rx: number, rz: number, z?: number, x?: number, tint?: number];
export type Sample = [...Point, tint?: number, colour?: string | T.Color, jointNormal?: Point];
export const sides = [-1, 1] as const;
export type Side = (typeof sides)[number];
export interface Hem {
  front: T.Bone;
  back: T.Bone;
}
interface SkinOptions {
  centre?: T.Vector3;
  radius?: number;
  hems?: Hem[];
}
interface Flex {
  start: number;
  end: number;
  bone: number;
  from: number;
  to: number;
  radial: boolean;
}
export const tau = 2 * Math.PI;
const { cos, sin } = Math;

export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Bone();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// A single mipmapped swatch. Reverse the twill every eight threads, with
// slight differences in the dye taken up by each yarn. All periods divide
// 128 so that the weave tiles and falls back to a neutral grey at distance.
function swatch() {
  const rng = new Rng(1948);
  const n = 128;
  const data = new Uint8Array(n * n);
  const warp = Array.from({ length: n }, () => rng.range(-11, 11));
  const weft = Array.from({ length: n }, () => rng.range(-6, 6));
  for (let j = 0; j < n; ++j) {
    for (let i = 0; i < n; ++i) {
      const chevron = i % 16 < 8 ? i % 16 : 15 - (i % 16);
      const twill = (j + chevron) % 4 < 2 ? 14 : -14;
      const thread = (i % 2 ? 6 : -6) + (j % 2 ? 4 : -4);
      data[n * j + i] = Math.round(127.5 + warp[i] + weft[j] + twill + thread + rng.range(-22, 22));
    }
  }
  const tex = new T.DataTexture(data, n, n, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Negative lamp weight denotes the soft edge of skin in the existing
// attribute. Glints and fabric keep the stock response. Wrap the *light*
// only. In a dark car, cheek and lip should fall into shadow together.
function skinLight() {
  return T.ShaderChunk.lights_phong_pars_fragment.replace(
    'irradiance * BRDF_Lambert( material.diffuseColor )',
    `wrapDiffuse * BRDF_Lambert( material.diffuseColor )`,
  ).replace(
    'vec3 irradiance = dotNL * directLight.color;',
    `vec3 irradiance = dotNL * directLight.color;
    float wrap = clamp(-vFinish.y,0.,1.);
    float velvet = saturate((dot(geometryNormal,directLight.direction)+.47)/1.47);
    vec3 wrapDiffuse = irradiance + wrap * (velvet-dotNL) * vec3(1.,.782,.664) * directLight.color;`,
  );
}

const grain = swatch();
/** Wool, skin and metal before the lamps of a particular room are applied. */
export function wardrobe() {
  const puppet = new T.MeshPhongMaterial({ vertexColors: true, specular: 0xbdb3a6, shininess: 44 });
  puppet.onBeforeCompile = (shader) => {
    shader.uniforms.thread = { value: grain };
    const common = 'centroid varying vec3 vFinish; centroid varying vec2 vWeave;\n';
    shader.vertexShader = common + 'attribute vec3 finish;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      // The same three floats encode comb coordinates for a ribbon of hair.
      vFinish = finish.z<0.0 ? vec3(.047, .002, .83) : finish;
      vWeave = finish.z<0.0 ? vec2(finish.x, finish.y) :
        vec2(position.x + position.z * .63, position.y - position.z * .42);`,
    );
    shader.fragmentShader = common + 'uniform sampler2D thread;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      // Three wraps of the fine grain per wrap of the broad one. The two
      // edges of a combed lock therefore meet at the same texel on both.
      float grain = texture2D(thread, vWeave * 3.51).r + .53 * texture2D(thread, vWeave * 1.17).r - .765;
      // At a sub-pixel triangle edge MSAA may shade just outside the
      // triangle. Extrapolated colours must remain valid for the root below.
      diffuseColor.rgb = clamp(diffuseColor.rgb,0.0,1.25) * max(.1,1.0 + grain * vFinish.z);
      totalEmissiveRadiance += max(0.,vFinish.y) * diffuseColor.rgb;`,
    ).replace(
      '#include <lights_phong_fragment>',
      `#include <lights_phong_fragment>
      material.specularStrength = clamp(vFinish.x,0.0,1.0);
      material.specularShininess = 15.0 + 77.0 * material.specularStrength;
      float nap = 1.0 - clamp(dot(normalize(vViewPosition),normal),0.0,1.0);
      totalEmissiveRadiance += .146 * vFinish.z * nap * nap * sqrt(diffuseColor.rgb);`,
    ).replace('#include <lights_phong_pars_fragment>', skinLight())
      .replace('#include <lights_pars_begin>', lampSpread(784));
  };

  return puppet;
}

const puppet = wardrobe();
streetLit(puppet, 'rider');

const colours = new Map<string, T.Color>();
const ink = (c: string) => {
  let col = colours.get(c);
  if (!col) colours.set(c, (col = new T.Color(c)));
  return col;
};

function spline(a: number, b: number, c: number, d: number, u: number) {
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
}

/** Catmull-Rom through the control points, including the width at each knot. */
export function sample(path: Knot[], t: number): Knot {
  const end = path.length - 1;
  const i = Math.min(end - 1, Math.max(0, Math.floor(t * end)));
  const u = t * end - i;
  const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(end, i + 2)];
  return [0, 1, 2, 3].map(k => spline(a[k], b[k], c[k], d[k], u)) as Knot;
}

/**
 * Indexed surfaces in joint-local space. Hinges are hidden under overlapping
 * cuffs, boots and collars. The hem follows the legs below the waist.
 * Each passenger can be posed independently in a single draw.
 */
export class Sculpt {
  private vertices: number[] = [];
  private patches: number[] = [];
  private index: number[] = [];
  private rgb: number[] = [];
  private binding: number[] = [];
  private bevels: number[] = [];
  private combSeams: number[] = [];
  private finish: number[] = [];
  private bones: T.Bone[] = [];
  private bends: Flex[] = [];
  private accents: number[] = [];
  private current = 0;
  private gloss = .015;
  private emission = 0;
  private nap = .63;
  private matrix?: T.Matrix4;
  private temp = new T.Vector3();

  on(bone: T.Bone, build: () => void) {
    const prev = this.current;
    this.current = this.bones.indexOf(bone);
    if (this.current < 0) this.current = this.bones.push(bone) - 1;
    build();
    this.current = prev;
  }

  /** Blend the lower part of a painted surface towards a second joint. */
  flex(bone: T.Bone, from: number, to: number, build: () => void, radial = false) {
    let index = this.bones.indexOf(bone);
    if (index < 0) index = this.bones.push(bone) - 1;
    const start = this.vertices.length / 3;
    build();
    this.bends.push({ start, end: this.vertices.length / 3, bone: index, from, to, radial });
  }

  /** Layer a small local movement over a hinge. The original blend
   * between the first two bones is preserved outside its painted mask. */
  accent(bone: T.Bone, weight: (x: number, y: number, z: number) => number, build: () => void) {
    let index = this.bones.indexOf(bone);
    if (index < 0) index = this.bones.push(bone) - 1;
    const start = this.vertices.length;
    build();
    for (let i = start; i < this.vertices.length; i += 3) {
      const w = Math.round(255 * clamp01(weight(this.vertices[i], this.vertices[i + 1], this.vertices[i + 2])));
      if (w) this.accents.push(i / 3, index, w);
    }
  }

  surface(gloss: number, nap: number, build: () => void, emission = 0) {
    const g = this.gloss, e = this.emission, n = this.nap;
    this.gloss = gloss;
    this.nap = nap;
    this.emission = emission;
    build();
    this.gloss = g;
    this.nap = n;
    this.emission = e;
  }
  skin(gloss: number, nap: number, build: () => void) { this.surface(gloss, nap, build, -.82); }
  metal(build: () => void) { this.surface(.49, .09, build); }
  light(brightness: number, build: () => void) { this.surface(.02, 0, build, brightness); }

  place(at: Point, angles: Point, build: () => void, scale: Point = [1, 1, 1]) {
    const saved = this.matrix;
    this.matrix = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...angles)), new T.Vector3(...scale));
    if (saved) this.matrix.premultiply(saved);
    build();
    this.matrix = saved;
  }

  private point(base: string, [x, y, z, tint = 1, c = base, normal]: Sample) {
    // Soft transitions between overlapping surfaces (the cheek and the
    // moving lid, for example). Normals live in joint coordinates.
    if (normal) {
      this.temp.set(...normal).normalize();
      this.bevels.push(this.vertices.length / 3, this.temp.x, this.temp.y, this.temp.z);
    }
    if (this.matrix) {
      this.temp.set(x, y, z).applyMatrix4(this.matrix);
      this.vertices.push(this.temp.x, this.temp.y, this.temp.z);
    } else this.vertices.push(x, y, z);
    const col = typeof c === 'string' ? ink(c) : c;
    this.rgb.push(col.r * tint, col.g * tint, col.b * tint);
    this.finish.push(this.gloss, this.emission, this.nap);
    this.binding.push(this.current, 0, 0, 0);
  }

  /** Rows go bottom to top, columns left to right in X. Front faces -Z. */
  grid(c: string, cols: number, rows: number, fn: (u: number, v: number, i: number, j: number) => Sample, loop = false, reverse = false) {
    const start = this.vertices.length / 3;
    const stride = cols + (loop ? 0 : 1);
    this.patches.push(start, cols, rows, Number(loop) + Number(reverse) * 2);
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        this.point(c, fn(i / cols, j / rows, i, j));
        if (!j || i === cols) continue;
        const a = start + (j - 1) * stride + i;
        const b = loop && i === cols - 1 ? a - i : a + 1;
        if (reverse) this.index.push(a, b, a + stride, b, b + stride, a + stride);
        else this.index.push(a, a + stride, b, b, a + stride, b + stride);
      }
    }
  }

  /** Cross sections with independent width, depth, centre and colour wash. */
  loft(c: string, rings: Ring[], seg = 20, shape?: (p: Sample, a: number, j: number) => void) {
    this.grid(c, seg, rings.length - 1, (u, _v, _i, j) => {
      const [y, x, z, cz = 0, cx = 0, tint = 1] = rings[j];
      const a = u * tau;
      const p: Sample = [cx + x * sin(a), y, cz - z * cos(a), tint];
      shape?.(p, a, j);
      return p;
    }, true);
  }

  bead(c: string, at: Point, size: number | Point, seg = 10, tilt = 0) {
    const [w, h, d] = typeof size === 'number' ? [size, size, size] : size;
    const cx = cos(tilt), sx = sin(tilt);
    this.grid(c, seg, Math.max(4, Math.round(.59 * seg)), (u, v) => {
      const a = u * tau, b = (v - .5) * Math.PI;
      const x = w * sin(a) * cos(b), y = h * sin(b);
      return [at[0] + cx * x - sx * y, at[1] + sx * x + cx * y, at[2] - d * cos(a) * cos(b), .91 + .12 * sin(b)];
    }, true);
  }

  /** Tapered sweep with the flat dimension facing the viewer where possible. */
  stroke(c: string, path: Knot[], steps = (path.length - 1) * 3, sides = 7, flat = 1, comb?:string) {
    const index = this.finish.length;
    const shine = comb ? ink(comb) : undefined;
    const colour = ink(c);
    const tint = comb ? new T.Color() : undefined;
    const tangent = new T.Vector3(), across = new T.Vector3(), depth = new T.Vector3();
    const data = Array.from({ length: steps + 1 }, (_, j) => sample(path, j / steps));
    const phase = data[0][1] * 0.183 + data[0][0] * 2.426;
    this.grid(c, sides, steps, (u, v, i, j) => {
      const [x, y, z, width] = data[j];
      if (!i) {
        const a = data[Math.max(0, j - 1)], b = data[Math.min(steps, j + 1)];
        tangent.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        if (!j) {
          if (Math.abs(tangent.z) > .99) across.set(1, 0, 0);
          else across.set(tangent.y, -tangent.x, 0).normalize();
        } else across.addScaledVector(tangent, -tangent.dot(across)).normalize();
        depth.crossVectors(across, tangent);
      }
      const a = u * tau;
      const wave = shine ? cos(7 * a + 1.52 * v - 0.41) : 0;
      const r = Math.max(.00005, width) * (1 + wave * .046);
      const h = sin(a) * r, d = cos(a) * r * flat;
      // Vary the sweep of reflected light from one lock to the next, keeping
      // the hairline dark and the pigment continuous at the closing edge.
      const band = shine ? .5 - .5 * cos(tau * v + .52 * sin(a + phase * 6.1) + phase) : 0;
      const hue = shine && tint ? tint.copy(colour).lerp(shine, .061 + .198 * band ** 2 + .053 * wave) : c;
      const root = shine ? .79 + .21 * smooth(0, .3, v) : 1;
      return [x + across.x * h - depth.x * d, y + across.y * h - depth.y * d, z + across.z * h - depth.z * d,
        root * (.85 + .15 * cos(a) + wave * .053), hue];
    }, !shine);
    if (shine) {
      // Texels flow along the tapered lock. The tiny twist stops the
      // highlights looking machine-cut. Nothing extra to bind or draw.
      for (let j = 0; j <= steps; j++) {
        const v = j / steps;
        const twist = .038 * sin(2.81 * v + 8.1 * phase);
        const first = index / 3 + j * (sides + 1);
        this.combSeams.push(first, first + sides);
        for (let i = 0; i <= sides; i++) {
          const at = 3 * (first + i);
          this.finish[at] = (i / sides) / 1.17 + twist + phase;
          this.finish[at + 1] = phase + .031 * v;
          this.finish[at + 2] = -1;
        }
      }
    }
  }

  /** Elliptical trim parallel to XY. */
  rim(c: string, at: Point, w: number, h: number, r: number, n = 20, tilt = 0) {
    this.grid(c, n, 5, (u, v) => {
      const a = tau * u, b = tau * v;
      const x = (w + r * cos(b)) * sin(a), y = (h + r * cos(b)) * cos(a);
      return [at[0] + x * cos(tilt) - y * sin(tilt), at[1] + x * sin(tilt) + y * cos(tilt), at[2] - r * sin(b)];
    }, true, true);
  }

  /** Rounded case with a soft bevel on front and back. */
  box(c: string, at: Point, [width, height, depth]: Point, bevel = .008) {
    const w = width * .5, h = height * .5, d = depth * .5;
    const r = Math.min(w * .98, d * .98, bevel), y = Math.min(r, h * .72);
    const rings: Ring[] = [
      [-h, 0, 0], [-h, w - r, d - r], [-h + y, w, d],
      [h - y, w, d], [h, w - r, d - r], [h, 0, 0],
    ];
    this.loft(c, rings, 12, (p, a, j) => {
      const [cy, rx, rz] = rings[j];
      const round = j === 2 || j === 3 ? r : 0;
      const i = Math.round(a * 12 / tau);
      const angle = (Math.floor(i / 3) + (i % 3) / 2) * Math.PI / 2;
      const q = Math.floor(a * 2 / Math.PI + .001) * Math.PI / 2 + Math.PI / 4;
      p[0] = at[0] + Math.sign(sin(q)) * (rx - round) + round * sin(angle);
      p[1] = at[1] + cy;
      p[2] = at[2] - Math.sign(cos(q)) * (rz - round) - round * cos(angle);
    });
  }

  bind(root: T.Object3D, {centre = new T.Vector3(0, 1, 0), radius = 1.54, hems}: SkinOptions = {}) {
    const g = new T.BufferGeometry();
    g.setIndex(this.index);
    const positions = new Float32Array(this.vertices);
    g.setAttribute('position', new T.BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute('finish', new T.Float32BufferAttribute(this.finish, 3));
    const weights = new Uint8Array(this.binding.length);
    const folded = this.bones.length;
    const coat = hems?.[0].front.parent;
    if (hems) for (const {front, back} of hems) this.bones.push(front, back);
    for (let i = 0, j = 1; i < weights.length; i += 4, j += 3) {
      let w = 0;
      if (coat && this.bones[this.binding[i]] === coat && this.vertices[j] < .052) {
        // Both front panels share a strip across the middle so there is no
        // hard seam between the thigh moving forward and the trailing side.
        const first = folded + Number(this.vertices[j+1] > 0);
        this.binding[i + 1] = first;
        this.binding[i + 2] = first + 2;
        w = Math.round(255 * smooth(.052, -.047, this.vertices[j]));
        weights[i + 1] = Math.round(w * clamp01(.5 - this.vertices[j-1] * 8.71));
        weights[i + 2] = w - weights[i + 1];
      }
      weights[i] = 255 - w;
    }
    for (const {start, end, bone, from, to, radial} of this.bends) {
      for (let i=start; i<end; i++) {
        // For the lips blend from the centre to both outer corners along X.
        const side = radial ? clamp01((Math.abs(this.vertices[3*i])-from)/(to-from)) : 0;
        const blend = radial ? 1 - (1-side*side)**.69 : smooth(from,to,this.vertices[3*i+1]);
        const w = Math.round(255*blend);
        this.binding[i*4+1] = bone;
        weights[i*4] = 255 - w;
        weights[i*4+1] = w;
      }
    }
    for (let j = 0; j < this.accents.length; j += 3) {
      const i = this.accents[j] * 4;
      this.binding[i + 2] = this.accents[j + 1];
      const base = 255 - (weights[i + 2] = this.accents[j + 2]);
      weights[i + 1] = Math.round(weights[i + 1] * base / 255);
      weights[i] = base - weights[i + 1];
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.binding, 4));
    g.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights, 4, true));
    const normals = relief(positions, this.index);
    g.setAttribute('normal', normals);
    // A lock needs two texture coordinates at the parting but only one
    // normal. Otherwise a window reflection breaks sharply at this seam.
    for (let i = 0; i < this.combSeams.length; i += 2) {
      const a = this.combSeams[i], b = this.combSeams[i + 1];
      const n = this.temp.set(
        normals.getX(a) + normals.getX(b),
        normals.getY(a) + normals.getY(b),
        normals.getZ(a) + normals.getZ(b),
      ).normalize();
      normals.setXYZ(a, n.x, n.y, n.z);
      normals.setXYZ(b, n.x, n.y, n.z);
    }
    const bevel = this.bevels;
    for (let i = 0; i < bevel.length; i += 4)
      normals.setXYZ(bevel[i], bevel[i + 1], bevel[i + 2], bevel[i + 3]);
    registerCloth(g, this.patches);
    const mesh = new T.SkinnedMesh(g, puppet);
    const skeleton = new T.Skeleton(this.bones, this.bones.map(() => new T.Matrix4()));
    mesh.bind(skeleton, new T.Matrix4());
    mesh.boundingSphere = new T.Sphere(centre, radius);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
}
