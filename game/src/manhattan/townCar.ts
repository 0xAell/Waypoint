import * as T from 'three';
import { Builder } from '../core/builder';
import { clamp } from '../core/math';
import { occupied as hired } from './taxiStand';
import type { Kind, CarState } from './flow';

// Seats and wheel are in driver-local coordinates. A van moves the *whole*
// driving position forward and up, including shoulders, hands and sight line.
const black = '#191e27',
  leather = '#28313d',
  welt = '#404759',
  metal = '#81888b',
  screen = '#6fa5b4';
const skin = '#fac8a5',
  coat = '#7c4561',
  hair = '#563a2c';
export const tones = ['#854a36', '#d58758', '#a96243', '#f0b68b', '#a56845', '#d8a37f', '#844430', '#efad7c'];
export const threads = ['#295357', '#653e2a', '#583551', '#243248', '#85292c', '#c29850', '#234665', '#5d7259'];
const x = -0.389;

function interior(van: boolean) {
  const b = new Builder('indexed');
  const y = van ? 1.177 : 0.957;
  const t = van ? -0.53 : 0;
  const up = van ? 0.389 : 0;
  const shelf = van ? -1.556 : -1.014;
  const span = van ? 3.91 : 2.636,
    origin = van ? 0.286 : 0.212;
  b.box(1.714, 0.037, span, black, [0, van ? y - 0.283 : 0.352, origin]);
  for (const s of [-1, 1]) {
    b.box(1.714, 0.32, 0.037, leather, [0, y - 0.139, origin + s * (span * 0.5 - 0.021)]);
    if (s < 0 || van) b.box(0.078, 0.27, span, leather, [s * 0.81, y - 0.16, origin]);
    else {
      b.box(0.081, 0.574, 1.202, leather, [0.81, 0.649, -0.494]);
      b.box(0.081, 0.574, 0.603, leather, [0.81, 0.649, 1.216]);
      b.box(0.111, 0.044, 0.826, metal, [0.848, 0.346, 0.534]);
    }
    b.box(0.514, 0.13, 0.432, leather, [s * 0.389, 0.742 + up, t - 0.19]);
    b.box(0.223, 0.075, 0.043, black, [s * 0.656, y - 0.107, t - 0.23]);
    b.box(0.128, 0.021, 0.024, metal, [s * 0.628, y - 0.082, t - 0.23]);
  }
  b.box(0.174, 0.2, 0.55, welt, [0, y - 0.154, t - 0.212]);
  if (!van) {
    b.box(1.552, 0.173, 0.505, leather, [0, 0.568, 0.71]);
    b.box(1.433, 0.15, 0.473, black, [0, 0.429, 0.71]);
    for (const s of [-1, 0, 1]) b.box(0.408, 0.232, 0.123, welt, [s * 0.5, 0.908, 0.94], [-0.16, 0, 0]);
  }
  b.box(1.59, 0.123, van ? 0.48 : 0.423, leather, [0, y + 0.024, shelf + 0.112]);
  b.box(1.58, 0.037, 0.021, metal, [0, y + 0.044, shelf + 0.33]);
  b.box(0.259, 0.119, 0.067, black, [0, y + 0.079, shelf + 0.327]);
  b.box(0.228, 0.086, 0.019, screen, [0, y + 0.085, shelf + 0.359], undefined, 1.4);
  b.ball(0.185, leather, [x, y + 0.056, shelf + 0.23], [1, 0.48, 0.64], 8);
  b.box(0.29, 0.069, 0.051, black, [x, y + 0.071, shelf + 0.323]);
  for (const s of [-1, 1]) {
    // Conceal the stampings from the inside. The cutout above this waist
    // is shared with the existing glass geometry and rubber strips.
    if (s < 0 || van) {
      b.box(0.05, 0.148, van ? 3.55 : 2.42, leather, [s * 0.848, y - 0.049, van ? 0.33 : 0.127]);
      b.box(0.029, 0.04, 1.82, welt, [s * 0.817, y - 0.009, t + 0.16]);
    } else {
      b.box(0.05, 0.148, 1.182, leather, [0.848, 0.908, -0.492]);
      b.box(0.05, 0.148, 0.417, leather, [0.848, 0.908, 1.132]);
    }
    const a = s * 0.389;
    b.box(0.533, 0.396, 0.122, leather, [a, 0.992 + up, t + 0.069], [-0.17, 0, 0]);
    b.box(0.456, 0.244, 0.056, welt, [a, 1.064 + up, t - 0.003], [-0.17, 0, 0]);
    for (const side of [-1, 1]) {
      b.cyl(0.011, 0.011, 0.16, metal, [a + side * 0.064, 1.194 + up, t + 0.097], undefined, 6);
      b.ball(0.065, leather, [a + side * 0.22, 1.002 + up, t + 0.021], [1, 2.63, 1.53], 6);
    }
    b.box(0.268, 0.173, 0.117, leather, [a, 1.245 + up, t + 0.11], [-0.06, 0, 0]);
    b.box(0.239, 0.102, 0.128, welt, [a, 1.27 + up, t + 0.105]);
    if (!van) {
      b.box(0.212, 0.124, 0.122, leather, [a, 1.111, 1.032]);
      b.box(0.063, 0.021, 0.281, black, [s * 0.712, 1.394, 0.185]);
    }
  }
  if (van) {
    b.box(1.64, 0.94, 0.064, black, [0, 1.567, -0.146]);
    for (let i = 0; i < 9; i++) b.box(0.036, 0.696, 0.046, welt, [(i - 4) * 0.158, 1.601, -0.182]);
  } else {
    b.box(1.501, 0.21, 0.149, leather, [0, 0.95, 1.046], [-0.16, 0, 0]);
    b.box(1.45, 0.03, 0.329, black, [0, 0.982, 1.275]);
  }
  // Rear-view mirror, liner, sun shades and wheel.
  const mirror = van ? -1.091 : -0.526;
  const roof = van ? 1.982 : 1.424;
  b.box(1.38, 0.035, van ? 3.26 : 1.333, welt, [0, roof, van ? 0.58 : 0.262]);
  b.box(0.028, 0.15, 0.026, black, [0, roof - 0.064, mirror + 0.08]);
  b.box(0.265, 0.078, 0.036, black, [0, roof - 0.115, mirror + 0.078]);
  for (const s of [-1, 1]) b.box(0.483, 0.027, 0.19, leather, [s * 0.39, roof - 0.016, mirror + 0.19]);
  b.add(new T.TorusGeometry(0.176, 0.016, 5, 24), black, [x, 1.044 + up, -0.509 + t], [-0.37, 0, 0]);
  b.box(0.337, 0.026, 0.028, black, [x, 1.043 + up, -0.509 + t]);
  b.cyl(0.059, 0.064, 0.224, leather, [x, 1.013 + up, -0.565 + t], [1.23, 0, 0], 9);
  return b.geometry();
}

function shoulders() {
  const b = new Builder('indexed');
  b.ball(0.197, coat, [0, -0.205, 0.012], [1.1, 1.39, 0.641], 8);
  b.cyl(0.07, 0.091, 0.148, skin, [0, -0.108, 0], undefined, 8);
  b.cyl(0.111, 0.136, 0.057, black, [0, -0.123, 0.014], [0.071, 0, 0], 9);
  b.box(0.044, 0.465, 0.028, black, [0.042, -0.248, -0.133], [0, 0, 0.716]);
  for (const d of [-1, 1]) {
    b.ball(0.075, coat, [d * 0.184, -0.194, -0.012], [1, 1.25, 1.31], 8);
    b.cyl(0.068, 0.058, 0.209, coat, [d * 0.199, -0.256, -0.046], [0.51, 0, 0], 8);
    b.ball(0.059, coat, [d * 0.197, -0.335, -0.094], [1, 1, 1], 7);
    b.cyl(0.043, 0.057, 0.262, coat, [d * 0.185, -0.227, -0.208], [-0.839, 0, d * 0.139], 8);
    b.cyl(0.047, 0.048, 0.055, black, [d * 0.172, -0.151, -0.293], [-0.839, 0, 0], 8);
    b.ball(0.049, skin, [d * 0.162, -0.118, -0.319], [0.77, 0.977, 1.18], 7);
    b.ball(0.019, skin, [d * 0.129, -0.106, -0.288], [0.91, 0.97, 1.46], 5);
  }
  return b.geometry();
}
// A cab carrying a fare has a dimmed roof sign, even in the far tier.
export { hired };

function face(rider = false) {
  const b = new Builder('indexed');
  if (rider) {
    b.ball(0.183, coat, [0, -0.203, 0], [1.134, 1.532, 0.72], 8);
    b.cyl(0.069, 0.074, 0.107, skin, [0, -0.104, 0], undefined, 8);
    for (const k of [-1, 1]) {
      b.cyl(0.056, 0.065, 0.258, coat, [k * 0.175, -0.226, -0.047], [0.492, 0, k * 0.08], 7);
      b.box(0.05, 0.229, 0.061, '#e3d5bc', [k * 0.07, -0.213, -0.119], [0.12, 0, -0.21 * k]);
    }
    b.box(0.047, 0.398, 0.019, '#29232c', [0, -0.238, -0.128], [-0.033, 0.08, -0.773]);
    b.cyl(0.123, 0.138, 0.064, '#a05534', [0, -0.123, -0.004], [-0.095, 0, 0.103], 9);
    b.ball(0.088, hair, [0, 0.084, 0.089], [1.04, 0.889, 0.892], 7);
  }
  b.ball(0.099, skin, [0, 0.013, -0.008], [0.934, 1.192, 1.042], 11);
  b.ball(0.072, skin, [0, -0.046, -0.032], [0.979, 0.95, 1.018], 9);
  b.ball(0.019, skin, [0, -0.006, -0.099], [0.83, 1.5, 1], 7);
  b.ball(0.102, hair, [0, 0.058, 0.011], [0.966, 0.916, 1.075], 10);
  b.ball(0.079, hair, [0, 0.024, 0.068], [1.086, 1.21, 0.563], 8);
  b.ball(0.062, hair, [-0.022, 0.092, -0.062], [1.18, 0.566, 0.891], 8);
  b.ball(0.018, '#6b3932', [0, -0.051, -0.102], [1.23, 0.193, 0.27], 6);
  for (const d of [-1, 1]) {
    b.ball(0.016, skin, [0.087 * d, -0.003, -0.002], [1, 1.784, 1.056], 7);
    b.ball(0.018, black, [0.034 * d, 0.011, -0.101], [0.83, 0.402, 0.259], 6);
    b.ball(0.022, hair, [0.037 * d, 0.039, -0.098], [1.067, 0.214, 0.293], 7);
    b.box(0.021, 0.06, 0.041, hair, [0.074 * d, 0.045, 0.005]);
  }
  return b.geometry();
}

// Separate transparent panes from the existing opaque stampings. The
// original atlas remains intact for distant silhouettes and cargo doors.
function panes(g: T.BufferGeometry) {
  const indices = g.index!.array,
    { uv, position } = g.attributes;
  const body: number[] = [],
    glass: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (uv.getY(indices[i]) < 0.573) {
      body.push(indices[i], indices[i + 1], indices[i + 2]);
      continue;
    }
    for (let j = 0; j < 3; j++) {
      const k = indices[i + j];
      glass.push(position.getX(k), position.getY(k), position.getZ(k));
    }
  }
  g.setIndex(body);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(glass, 3));
  geo.computeVertexNormals();
  return geo;
}

type Part = T.InstancedMesh<T.BufferGeometry, T.Material>;
function tint(g: T.BufferGeometry) {
  const { color } = g.attributes,
    swatches = [skin, coat, hair].map((k) => new T.Color(k));
  const which = new Uint8Array(color.count);
  for (let i = 0; i < which.length; i++)
    for (let j = 0; j < swatches.length; j++) {
      const q = swatches[j];
      if (Math.abs(color.getX(i) - q.r) + Math.abs(color.getY(i) - q.g) + Math.abs(color.getZ(i) - q.b) < 0.0001)
        which[i] = j + 1;
    }
  g.setAttribute('region', new T.BufferAttribute(which, 1));
  for (const attr of ['flesh', 'thread'])
    g.setAttribute(attr, new T.InstancedBufferAttribute(new Float32Array(90 * 3), 3).setUsage(T.DynamicDrawUsage));
  return g;
}
function fabric() {
  const material = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#291e1c', emissiveIntensity: 0.17 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 flesh; attribute vec3 thread; attribute float region;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
     #include <color_vertex>
     if(region==1.)vColor.xyz=flesh;
     if(region==2.)vColor.xyz=thread;
     if(region==3.)vColor.xyz=color*clamp((flesh.g*3.1+.146),.19,1.33);
  `,
      );
  };
  return material;
}

function windshield(night: { value: number }) {
  const mat = new T.MeshPhongMaterial({
    transparent: true,
    depthWrite: false,
    shininess: 92,
    color: '#415063',
    side: T.FrontSide,
    specular: '#acb5be',
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.late = night;
    shader.fragmentShader =
      'uniform float late;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 viewRay=normalize(vViewPosition);
      float rime=pow(max(0.,1.-abs(dot(viewRay,normal))),3.);
      vec3 ray=transformDirectionByInverseViewMatrix(reflect(-viewRay,normal),viewMatrix);
      float high=smoothstep(-.32,.42,ray.y);
      float longBand=smoothstep(.47,.49,ray.y)-smoothstep(.51,.536,ray.y);
      float g=clamp(dot(reflectedLight.directSpecular,vec3(.35)),0.,1.);
      diffuseColor.a=.26+.29*high+.21*rime+.17*g;
      outgoingLight+=mix(vec3(.085,.182,.248),vec3(.012,.022,.035),late)*high*(1.+rime)+(.13-.107*late)*longBand;
      outgoingLight/=1.+max(vec3(0.),outgoingLight-.57)*2.6;
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

export class TownCars {
  private readonly parts: Part[] = [];
  private readonly seat: Part;
  private readonly cab: Part;
  readonly windows = {} as Record<Kind, Part>;
  private readonly coats: Part;
  readonly heads: Part;
  readonly fares: Part;
  private readonly faces = tones.map((c) => new T.Color(c));
  private readonly shirts = threads.map((c) => new T.Color(c));
  private readonly night = { value: 0 };
  private readonly pane = windshield(this.night);
  private readonly transform = new T.Object3D();
  private readonly base = new T.Matrix4();
  private readonly result = new T.Matrix4();
  constructor(private root: T.Group) {
    const padding = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    const cloth = fabric();
    this.seat = this.add(interior(false), padding, 'Front bench');
    this.cab = this.add(interior(true), padding, 'Van trim');
    this.heads = this.add(tint(face()), cloth, 'Drivers · eyes');
    this.fares = this.add(tint(face(true)), cloth, 'Taxi · back seat');
    this.coats = this.add(tint(shoulders()), cloth, 'Drivers · jackets');
  }
  private add(g: T.BufferGeometry, m: T.Material, name: string) {
    const a = new T.InstancedMesh(g, m, 90);
    a.frustumCulled = false;
    a.count = 0;
    a.name = name;
    a.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.root.add(a);
    this.parts.push(a);
    return a;
  }
  installDoor(g: T.BufferGeometry) {
    return this.add(panes(g), this.pane, 'Taxi · rear quarter glass');
  }
  install(k: Kind, body: T.BufferGeometry) {
    this.windows[k] = this.add(panes(body), this.pane, k + ' · glass');
  }
  begin(night: number) {
    this.night.value = night;
    for (const m of this.parts) m.count = 0;
  }
  put(c: CarState, basis: T.Matrix4, time: number, outside = false) {
    const van = c.kind === 'van';
    const panes = this.windows[c.kind];
    const seat = van ? this.cab : this.seat;
    seat.setMatrixAt(seat.count++, basis);
    panes.setMatrixAt(panes.count++, basis);
    if (!c.speed) return;
    const id = c.badge ?? 0;
    const s = this.faces[(id * 3 + Math.floor(id / 3)) % this.faces.length],
      a = this.shirts[(id * 7 + Math.floor(id / 5)) % this.shirts.length];
    const row = this.heads.count;
    const nod = 0.024 * Math.sin(1.72 * time + id);
    const yaw = clamp(c.spin * 1.11 + 0.034 * Math.cos(time * 0.75 + id), -0.47, 0.47);
    this.base.makeTranslation(x, 1.215 + (van ? 0.389 : 0), -0.211 - (van ? 0.53 : 0));
    this.base.premultiply(basis);
    const eye = this.transform;
    eye.rotation.set(nod, yaw, nod * 0.57, 'YXZ');
    eye.updateMatrix();
    this.result.multiplyMatrices(this.base, eye.matrix);
    this.heads.setMatrixAt(this.heads.count++, this.result);
    this.coats.setMatrixAt(this.coats.count++, this.base);
    if (hired(c) && !outside) {
      const period = time * 0.59 + id;
      const glance = Math.sin(period) * 0.113 - 0.109 - 0.19 * Math.cos(period * 0.271);
      this.base.makeTranslation(0.427, 1.184 + 0.009 * Math.sin(period), 0.723);
      this.base.premultiply(basis);
      eye.rotation.set(0.052 * Math.sin(period * 1.117), glance, 0.035 * Math.sin(period + 0.29), 'YXZ');
      eye.updateMatrix();
      this.result.multiplyMatrices(this.base, eye.matrix);
      const seat = this.fares.count++,
        attr = this.fares.geometry.attributes;
      this.fares.setMatrixAt(seat, this.result);
      const face = this.faces[(id * 5 + 2) % this.faces.length],
        dress = this.shirts[(id * 7 + 5) % this.shirts.length];
      attr.flesh.setXYZ(seat, face.r, face.g, face.b);
      attr.thread.setXYZ(seat, dress.r, dress.g, dress.b);
    }
    for (const m of [this.heads, this.coats]) {
      const attr = m.geometry.attributes;
      attr.flesh.setXYZ(row, s.r, s.g, s.b);
      attr.thread.setXYZ(row, a.r, a.g, a.b);
    }
  }
  finish() {
    for (const m of this.parts) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      const a = m.instanceMatrix;
      a.clearUpdateRanges();
      a.addUpdateRange(0, m.count * 16);
      a.needsUpdate = true;
      if (m.geometry.attributes.flesh) {
        m.geometry.attributes.flesh.needsUpdate = true;
        m.geometry.attributes.thread.needsUpdate = true;
      }
    }
  }
}
