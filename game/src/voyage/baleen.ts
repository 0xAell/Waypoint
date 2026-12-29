import * as T from 'three';
import { clamp01, lerp, noise2, Rng, smooth } from '../core/math';

// Profile of the sky swimmers in body lengths. The rostrum stays broad
// and flat up to the crown. The underside expands all the way to the
// pectoral roots, then narrows to a vertical keel before the flukes.
// [station, half breadth, back height, throat, mouth line]
const adult = [
  [0, 0.002, 0.008, 0.005, 0.005],
  [0.005, 0.027, 0.012, -0.003, 0.005],
  [0.02, 0.047, 0.019, -0.018, 0.006],
  [0.062, 0.067, 0.03, -0.043, 0.003],
  [0.137, 0.082, 0.046, -0.063, -0.008],
  [0.2, 0.092, 0.069, -0.076, -0.025],
  [0.256, 0.094, 0.088, -0.087, -0.034],
  [0.318, 0.1, 0.098, -0.093, -0.04],
  [0.39, 0.092, 0.095, -0.087, -0.044],
  [0.48, 0.079, 0.082, -0.077, -0.042],
  [0.589, 0.058, 0.073, -0.061, -0.04],
  [0.689, 0.042, 0.061, -0.049, -0.034],
  [0.76, 0.03, 0.05, -0.041, -0.026],
  [0.84, 0.017, 0.043, -0.033, -0.02],
  [0.908, 0.012, 0.029, -0.026, -0.013],
  [0.96, 0.018, 0.014, -0.015, -0.009],
  [0.98, 0.021, 0.006, -0.007, -0.004],
  [0.99, 0.001, 0.001, -0.001, 0],
];
const tau = 2 * Math.PI,
  origin = 0.385;
const count = 16;
function profile(t: number, field: number) {
  let i = 0;
  while (i < adult.length - 2 && adult[i + 1][0] < t) i++;
  const a = adult[Math.max(0, i - 1)],
    b = adult[i],
    c = adult[i + 1],
    d = adult[Math.min(adult.length - 1, i + 2)];
  const k = c[0] - b[0],
    f = clamp01((t - b[0]) / k);
  const l = ((c[field] - a[field]) * k) / (c[0] - a[0]),
    r = ((d[field] - b[field]) * k) / (d[0] - b[0]);
  return lerp(b[field], c[field], f * f * (3 - 2 * f)) + f * (1 - f) * ((1 - f) * l - f * r);
}
const dusk = new T.Color(0x2b3a5e),
  jade = new T.Color(0x326083),
  ocean = new T.Color(0x198589);
const ice = new T.Color(0xe3efdb),
  silver = new T.Color(0x8bbdc1),
  shade = new T.Color(0x6585a1);
const seam = new T.Color(0x171b30),
  amber = new T.Color(0xf9b256),
  iris = new T.Color(0x996a34);
const glow = new T.Color(2.74, 1.78, 0.76),
  ivory = new T.Color(1.2, 1.42, 1.35);
const ink = new T.Color(),
  white = new T.Color();

/** A single skinned draw for face, ventral pleats, shoulders, knuckles
 * and fins. Stations follow the vertebrae, fins have their own paddles. */
function sculpture(calf: boolean) {
  const xyz: number[] = [],
    tint: number[] = [],
    face: number[] = [],
    joint: number[] = [],
    weight: number[] = [];
  function paint(x: number, y: number, z: number, c: T.Color, anchor = z, fin = -1, q = 0) {
    xyz.push(x, y, z - origin);
    tint.push(c.r, c.g, c.b);
    const u = clamp01(anchor) * count,
      lower = Math.floor(u),
      f = u - lower;
    // Three weighted vertebrae prevent a hard angle where the narrow
    // tail meets the flat flukes. The fourth influence lifts each fin.
    const left = 0.5 * (1 - f) * (1 - f),
      middle = 0.5 + f * (1 - f),
      right = 0.5 * f * f;
    joint.push(Math.max(0, lower - 1), lower, Math.min(lower + 1, count), fin < 0 ? 0 : count + 1 + fin);
    weight.push((1 - q) * left, (1 - q) * middle, (1 - q) * right, q);
  }
  function ring(rows: number, n: number, at: (u: number, a: number) => void, invert = false) {
    const offset = xyz.length / 3;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < n; j++) {
        at(i / rows, (j * tau) / n);
        if (i === rows) continue;
        const a = offset + i * n + j,
          b = offset + i * n + ((j + 1) % n);
        if (invert) face.push(a, a + n, b, b, b + n, a + n);
        else face.push(a, b, a + n, b, b + n, a + n);
      }
  }
  function node(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: T.Color, parts = 7) {
    ring(Math.max(4, Math.floor(parts * 0.6)), parts, (u, a) => {
      const f = Math.sin(Math.PI * u);
      paint(x + rx * f * Math.cos(a), y + ry * f * Math.sin(a), z - rz * Math.cos(Math.PI * u), c);
    });
  }
  const neck = calf ? 1.083 : 1;
  function skin(t: number, a: number, apply: boolean) {
    const side = Math.cos(a),
      up = Math.sin(a);
    const w = profile(t, 1) * neck,
      back = profile(t, 2) * neck,
      belly = profile(t, 3) * neck;
    const mouth = profile(t, 4) * neck;
    const jaw = 1 - smooth(0.248, 0.38, t);
    const y0 = lerp((back + belly) * 0.5, mouth, jaw);
    const ventral = Math.max(0, -up);
    const rib = smooth(0.007, 0.049, t) * (1 - smooth(0.344, 0.57, t)) * smooth(0.03, 0.39, ventral);
    const groove = 0.5 + 0.5 * Math.cos(46 * a + Math.sin(t * 6.9) * 0.42);
    const tuck = groove * groove * groove * rib;
    const under = up > 0 ? 0 : 1;
    const bridge =
      Math.exp(-Math.pow(side * 6, 2)) * smooth(0, 0.04, t) * (1 - smooth(0.18, 0.23, t)) * Math.max(0, up);
    const lip = jaw * Math.exp(-Math.pow(up * 24, 2));
    const x = side * (w - 0.0018 * tuck - 0.003 * lip + 0.002 * under * jaw * smooth(0.001, 0.05, t));
    const y = y0 + up * ((up > 0 ? back - y0 : y0 - belly) - 0.0021 * tuck) + 0.004 * bridge;
    if (apply) {
      const patch = noise2(17 * t + 4.63, 12.2 * side + up * 5) + 0.33 * noise2(63 * t, 34 * side + up * 29);
      const crossing = -0.46 + 0.065 * Math.sin(t * 14) + 0.087 * Math.sin(t * 41 + 0.7) + 0.21 * (patch - 0.5);
      const lower = lerp(crossing, -0.1, jaw);
      const blue = (calf ? 0.73 : 0.41) + 0.31 * up + 0.17 * Math.sin(18 * t);
      ink
        .copy(dusk)
        .lerp(jade, clamp01(0.32 + 0.9 * patch))
        .lerp(ocean, clamp01(blue * 0.46));
      ink.multiplyScalar(0.51 + patch * 0.57 + 0.13 * Math.cos(50 * t + 7 * up));
      white
        .copy(shade)
        .lerp(silver, clamp01(patch))
        .lerp(ice, clamp01(0.62 + 0.45 * ventral - 0.36 * t - 0.39 * patch));
      white.multiplyScalar(1 - 0.58 * tuck);
      ink.lerp(white, smooth(-0.07, 0.02, lower - up));
      ink.lerp(seam, lip);
      paint(x, y, t, ink);
    }
    return { x, y, z: t };
  }
  ring(calf ? 86 : 113, calf ? 68 : 92, (u, a) => skin(0.99 * (0.5 - 0.5 * Math.cos(Math.PI * u)), a, true));
  // Black cut line under the lip. The eyes sit just above the end
  // of this seam, below the shoulder, with a ring of copper.
  const rand = new Rng(calf ? 719 : 671);
  for (const s of [-1, 1]) {
    ring(50, 6, (u, a) => {
      const p = skin(0.005 + 0.271 * u, s > 0 ? 0 : Math.PI, false),
        h = 0.00143 * Math.sin(u * Math.PI) ** 0.34;
      paint(p.x + s * 0.0027 + h * Math.cos(a), p.y + h * Math.sin(a), p.z, seam);
    });
    const eye = skin(0.245, s > 0 ? 0.027 : Math.PI - 0.027, false),
      r = calf ? 0.0095 : 0.0067;
    node(eye.x + 0.003 * s, eye.y, eye.z, 0.0065, 1.18 * r, 1.87 * r, dusk, 12);
    node(eye.x + 0.006 * s, eye.y, eye.z, 0.0056, r, 1.36 * r, seam, 16);
    node(eye.x + 0.0105 * s, eye.y, eye.z - 0.001, 0.00177, 0.79 * r, 0.83 * r, iris, 16);
    node(eye.x + 0.0116 * s, eye.y, eye.z - 0.0016, 0.00151, 0.64 * r, 0.54 * r, seam, 12);
    node(eye.x + 0.013 * s, eye.y + 0.26 * r, eye.z - 0.53 * r, 0.00081, 0.23 * r, 0.22 * r, ivory, 8);
    node(s * 0.009, 0.07 * neck, 0.204, 0.004, 0.0028, 0.013, seam);
    // Rounded rostral tubercles and a broken line of pale markings,
    // mirrored only in the general pattern, never one for one.
    for (let j = 0; j < 8; j++) {
      const t = 0.023 + j * 0.0208;
      const a = 0.33 + 0.074 * Math.sin(15 * t);
      const p = skin(t, s > 0 ? a : Math.PI - a, false);
      const k = rand.range(0.0029, 0.0046);
      node(p.x, p.y, p.z, k, k, k * 1.19, j % 3 ? jade : silver);
    }
    for (let j = 0; j < 58; j++) {
      const t = rand.range(0.21, 0.866);
      const g = rand.range(-0.09, 0.14) + 0.137 + 0.16 * Math.sin(t * 17 + 0.2 * s);
      const p = skin(t, s > 0 ? g : Math.PI - g, false);
      const h = rand.range(0.0008, 0.0023) * (j % 7 ? 1 : 1.81);
      node(p.x, p.y, p.z, 0.0017, h, h * 1.47, j % 7 ? white.copy(silver).lerp(ice, rand.next()) : glow, 5);
    }
    // Long knuckled paddles. Each has a pale underside, a dark scalloped
    // leading edge, an ivory tip, and one small ochre band on the calf.
    ring(
      41,
      18,
      (u, a) => {
        const h = Math.sin(Math.PI * (0.152 + u * 0.848)) ** 0.55;
        const w = h * (0.048 - 0.021 * u);
        const edge = Math.max(0, -Math.cos(a));
        const x = s * (0.064 + 0.237 * u),
          y = -0.028 - 0.078 * u - 0.022 * Math.sin(Math.PI * u) + (0.015 - 0.008 * u) * h * Math.sin(a);
        const z = 0.326 + 0.171 * u + 0.046 * u * u + w * Math.cos(a) - 0.006 * edge * h * Math.cos(42 * u);
        ink.copy(jade).lerp(silver, 0.45 + 0.24 * Math.sin(8 * u + 2 * Math.sin(a)));
        ink.lerp(ice, smooth(0.07, 0.54, -Math.sin(a)) * 0.93);
        ink.lerp(white.copy(ivory), Math.max(smooth(0.74, 0.84, edge), smooth(0.77, 0.836, u)));
        if (calf && Math.abs(u - 0.68) < 0.041) ink.lerp(amber, 0.92);
        paint(x, y, z, ink, 0.343, s < 0 ? 0 : 1, smooth(0, 0.24, u));
      },
      s > 0,
    );
    // Tapered, notched tail with a central ridge and an uneven trailing edge.
    ring(
      41,
      20,
      (u, a) => {
        const h = (1 - u * u) ** 0.65,
          edge = Math.cos(a),
          wave = 0.0034 * Math.sin(u * 39);
        const x = s * (0.003 + 0.175 * u);
        const y = (0.014 - 0.008 * u) * h * Math.sin(a) + 0.017 * Math.sin(u * 3.7) - 0.006 * u;
        const z =
          0.944 +
          0.051 * u ** 1.81 +
          (0.052 + 0.007 * Math.sin(u * Math.PI)) * h * edge +
          edge * (wave + 0.009 * Math.sin(8.14 * u) * h - 0.018 * Math.exp(-u * 12));
        ink.copy(dusk).lerp(jade, 0.4 + 0.39 * Math.cos(21 * u + Math.sin(a)));
        if (Math.sin(a) < -0.08 && u > 0.05) ink.lerp(ice, smooth(0.15, 0.64, noise2(u * 7 + 4 * s, a * 3)) * 0.99);
        ink.lerp(silver, 0.42 * smooth(0.85, 1, edge));
        paint(x, y, z, ink, 0.951 + 0.048 * edge);
      },
      s > 0,
    );
  }
  // Low dorsal scythe and six smaller ridges along the tail stock.
  for (let i = 0; i < 7; i++) {
    const t = i === 0 ? 0.676 : 0.722 + 0.026 * i,
      z0 = profile(t, 2) * neck;
    const h = i === 0 ? 1 : 0.29 - 0.019 * i;
    ring(
      12,
      12,
      (u, a) => {
        const v = h * (1 - u) ** 0.76;
        paint(
          0.011 * v * Math.cos(a),
          z0 + h * (0.048 * u - 0.014),
          t + 0.045 * h * Math.sin(u * 1.7) + 0.056 * v * Math.sin(a),
          ink.copy(dusk).lerp(jade, Math.sin(a) * 0.43 + 0.49),
          t,
        );
      },
      true,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joint, 4));
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4));
  geo.setIndex(face);
  geo.computeVertexNormals();
  return geo;
}

export class Swimmer {
  readonly body;
  private bones: T.Bone[] = [];
  private night = { value: 0 };
  constructor(calf: boolean) {
    const coating = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.08,
      roughness: 0.356,
      side: T.DoubleSide,
    });
    coating.onBeforeCompile = (shader) => {
      shader.uniforms.dusk = this.night;
      shader.fragmentShader =
        'uniform float dusk;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          /*glsl*/ `
      #include <emissivemap_fragment>
      float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      totalEmissiveRadiance+=vec3(.074,.31,.4)*grazing*(.32+dusk*.6);
      totalEmissiveRadiance+=diffuseColor.rgb*(.094+dusk*.37);
      totalEmissiveRadiance+=vec3(1.,.654,.265)*max(0.,vColor.r-1.2)*1.4;
     `,
        );
    };
    const m = (this.body = new T.SkinnedMesh(sculpture(calf), coating));
    m.name = calf ? 'Moon calf' : 'Sounding';
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    for (let i = 0; i <= count; i++) {
      const b = new T.Bone();
      b.position.z = i === 0 ? -origin : 1 / count;
      (i === 0 ? m : this.bones[i - 1]).add(b);
      this.bones.push(b);
    }
    for (const s of [-1, 1]) {
      const b = new T.Bone();
      b.position.set(0.073 * s, -0.043, 0.332 - 5 / count);
      this.bones[5].add(b);
      this.bones.push(b);
    }
    m.bind(new T.Skeleton(this.bones));
  }
  stroke(phase: number, turn: number, night: number, small: boolean) {
    this.night.value = night;
    for (let i = 1; i <= count; i++) {
      const p = i / count;
      const w = (small ? 0.73 : 1) * smooth(0.245, 0.846, p);
      const b = this.bones[i];
      b.rotation.x = w * (0.105 * Math.sin(phase - 5.36 * p) + 0.049 * Math.cos(phase * 2 - 4 * p));
      if (i === count || i === count - 1) b.rotation.x -= 0.21 * Math.sin(phase - 5.04);
      b.rotation.y = w * (0.011 * Math.sin(phase * 0.571 - 3.5 * p) + 0.032 * turn);
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        b = this.bones[count + 1 + i];
      b.rotation.z = s * (0.18 * Math.sin(phase - 0.64) - 0.1 + turn * s * 0.2);
      b.rotation.x = 0.17 * Math.cos(phase + 0.64 * s);
    }
  }
  dispose() {
    this.body.removeFromParent();
    this.body.geometry.dispose();
    this.body.skeleton.dispose();
    this.body.material.dispose();
  }
}
