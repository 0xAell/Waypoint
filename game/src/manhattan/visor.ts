import * as T from 'three';
import { LinkQueue } from '../core/linkQueue';
import { Builder, enamel } from '../core/builder';
import { plate, ease } from '../core/joinery';
import { approach, clamp, damp, lerp, smooth } from '../core/math';
import type { DragControl } from '../core/grip';
import { CABIN_LAYER } from '../bus/model';
import { roofEye } from '../bus/cockpit';
import type { Duty } from './duty';

// Mirror dimensions are independent of aspect ratio. The frame fits into
// the old visor, between its left clip and the souvenir on the right.
const x = -0.621,
  y = 2.327,
  z = -5.219,
  pitch = 0.371,
  yaw = 0.104;
const halfW = 0.213,
  halfH = 0.0575;
const pivot = new T.Vector3(x, y, z);
const brass = '#bb9158',
  walnut = '#46291e',
  rubber = '#171a1c';
const forward: [number, number, number] = [Math.PI / 2, 0, 0];

function bracket() {
  const b = new Builder('indexed');
  plate(b, 0.127, 0.072, 0.039, 0.014, rubber, [x, 2.391, -5.312], [0.143, 0, 0]);
  plate(b, 0.118, 0.063, 0.009, 0.012, brass, [x, 2.391, -5.291], [0.143, 0, 0]);
  for (const sign of [-1, 1]) {
    b.cyl(0.007, 0.007, 0.006, walnut, [x + sign * 0.045, 2.395, -5.284], forward, 10);
    b.box(0.001, 0.01, 0.001, brass, [x + sign * 0.045, 2.395, -5.28], [0, 0, sign * 0.55]);
  }
  b.cyl(0.019, 0.019, 0.044, rubber, [x, 2.386, -5.272], forward, 14);
  b.cyl(0.018, 0.013, 0.09, brass, [x, 2.36, -5.252], [0.77, 0, 0], 16);
  b.cyl(0.023, 0.023, 0.034, walnut, [x, y, z], [0, 0, Math.PI / 2], 14);
  return b.mesh(enamel);
}

function rim() {
  const b = new Builder('indexed');
  plate(b, 0.466, 0.15, 0.032, 0.032, rubber, [0, 0, 0.017]);
  plate(b, 0.461, 0.147, 0.019, 0.031, walnut, [0, 0, 0.029]);
  plate(b, 0.456, 0.142, 0.011, 0.029, brass, [0, 0, 0.039]);
  plate(b, 0.45, 0.136, 0.009, 0.026, '#291f1a', [0, 0, 0.044]);
  plate(b, 0.44, 0.127, 0.005, 0.023, '#967658', [0, 0, 0.048]);
  plate(b, 0.436, 0.123, 0.004, 0.022, '#10191a', [0, 0, 0.05]);
  for (const side of [-1, 1]) {
    b.cyl(0.0054, 0.0054, 0.005, '#b29165', [side * 0.221, 0, 0.049], forward, 12);
    b.box(0.007, 0.0013, 0.001, rubber, [side * 0.221, 0, 0.052], [0, 0, side * 0.64]);
  }
  // Leather tab with three ribs where the driver's thumb finds the edge.
  ease(b, 0.057, 0.018, 0.025, 0.004, walnut, [0, -0.077, 0.024], [-0.24, 0, 0]);
  for (let i = -1; i <= 1; i++) b.box(0.002, 0.01, 0.003, brass, [0.007 * i, -0.078, 0.037]);
  return b.mesh(enamel);
}

/** A slightly convex face gives more of the glass to the centre aisle.
 * X reverses at the silver backing. The driver's right is the front door. */
function silver() {
  const g = new T.PlaneGeometry(halfW * 2, halfH * 2, 48, 16);
  const p = g.getAttribute('position'),
    uv = g.getAttribute('uv');
  const colours = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const corner = 0.019;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      h = Math.max(0, Math.abs(b) - halfH + corner);
    const px = a * (1 - (corner - Math.sqrt(Math.max(0, corner * corner - h * h))) / halfW);
    const u = px / halfW,
      v = b / halfH;
    const edge = u * u + 0.1 * v * v;
    p.setXYZ(i, px, b, 0.0108 * (1 - u * u) + 0.001 * (1 - v * v));
    uv.setXY(i, 0.5 - 0.5 * u * (0.785 + 0.215 * u * u), 0.5 + 0.5 * v * (0.84 + 0.16 * edge));
    const fade = 1 - 0.18 * u * u - 0.073 * v * v;
    colours.setXYZ(i, fade * 0.922, fade * 0.977, fade);
  }
  g.setAttribute('color', colours);
  const glass = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  glass.name = 'Aisle mirror';
  glass.userData.glass = true;
  glass.position.z = 0.053;
  return glass;
}

/** Convex mirror over the rolled visor. The full view takes in the street
 * outside both doors. Compact rendering uses the saloon layer only. */
export class AisleMirror {
  readonly mount = new T.Group();
  readonly bezel = new T.Group();
  readonly glass = silver();
  private eye = new T.PerspectiveCamera(36.5, halfW / halfH, 0.081, 24);
  private observer = new T.Vector3(roofEye.x, roofEye.y, roofEye.z);
  private normal = new T.Vector3();
  private rotated = new T.Vector3();
  private direction = new T.Vector3();
  private spot = new T.Vector3();
  private screen = new T.Vector2();
  private cast = new T.Raycaster();
  private saved = new T.Color();
  private age = 1;
  private inverse = new T.Matrix4();
  private pan = 0;
  private tilt = 0;
  private wantPan = 0;
  private wantTilt = 0;
  private reading = false;
  private peek = 0;
  private watch = 0;
  private priorX = 0;
  private priorY = 0;
  private moving = false;
  private readonly links = new LinkQueue();
  private readonly probes = new T.Group();
  private readonly front: T.Object3D[] = [];
  private readonly coaches: T.Object3D[] = [];
  private lead = 0;
  private texture?: T.WebGLRenderTarget;
  constructor(
    private body: T.Group,
    private print: T.Object3D,
  ) {
    this.bezel.add(rim(), this.glass);
    this.bezel.position.copy(pivot);
    this.bezel.rotation.set(pitch, yaw, 0, 'YXZ');
    this.mount.add(bracket(), this.bezel);
    this.mount.name = 'Passenger mirror bracket';
    this.mount.visible = this.glass.visible = false;
    this.body.add(this.mount);
    this.eye.layers.set(CABIN_LAYER);
  }
  reset() {
    this.reading = false;
    this.watch = this.peek = 0;
    this.pan = this.tilt = this.wantTilt = this.wantPan = 0;
    this.bezel.rotation.set(pitch, yaw, 0, 'YXZ');
    this.mount.visible = this.glass.visible = this.moving = false;
    this.expire();
  }
  expire() {
    this.age = 1;
  }
  mail(cam: T.PerspectiveCamera, px: number, py: number) {
    if (!this.mount.visible || !this.print.visible) return false;
    this.screen.set((2 * px) / innerWidth - 1, 1 - (2 * py) / innerHeight);
    this.cast.setFromCamera(this.screen, cam);
    this.cast.ray.applyMatrix4(this.inverse.copy(this.print.matrixWorld).invert());
    const ray = this.cast.ray;
    if (ray.direction.z >= -0.1 || ray.origin.z < 0.07) return false;
    const p = ray.at(-ray.origin.z / ray.direction.z, this.spot);
    return Math.abs(p.x) < 0.099 && Math.abs(p.y) < 0.072;
  }
  hit(cam: T.PerspectiveCamera, px: number, py: number) {
    if (!this.mount.visible || !this.glass.visible) return false;
    this.screen.set((2 * px) / innerWidth - 1, 1 - (2 * py) / innerHeight);
    this.cast.setFromCamera(this.screen, cam);
    this.cast.ray.applyMatrix4(this.inverse.copy(this.bezel.matrixWorld).invert());
    const a = this.cast.ray;
    if (a.direction.z >= -0.1 || a.origin.z < 0.07) return false;
    const p = a.at((0.059 - a.origin.z) / a.direction.z, this.spot);
    return Math.abs(p.x) < 0.237 && Math.abs(p.y + 0.003) < 0.087;
  }
  grasp(): DragControl {
    const beginX = this.wantPan,
      beginY = this.wantTilt;
    const length = Math.max(120, Math.min(innerHeight, innerWidth) * 0.33);
    const drag = {
      held: false,
      move: (dx: number, dy: number) => {
        if (!drag.held && Math.hypot(dx, dy) < 7) return true;
        this.moving = drag.held = true;
        this.wantPan = clamp(beginX + (dx * 0.22) / length, -0.17, 0.19);
        this.wantTilt = clamp(beginY + (dy * 0.18) / length, -0.105, 0.16);
        return true;
      },
      release: (cancel: boolean) => {
        this.moving = false;
        this.wantPan = cancel ? beginX : Math.abs(this.wantPan) < 0.019 ? 0 : this.wantPan;
        this.wantTilt = cancel ? beginY : Math.abs(this.wantTilt) < 0.014 ? 0 : this.wantTilt;
        this.expire();
      },
    };
    return drag;
  }
  tap(d: Duty, x: number, y: number, letter = false) {
    // A passing glance must not displace the road while driving.
    if (Math.abs(d.bus.v) > 0.115) return;
    if (this.peek && this.reading !== letter) {
      this.watch = 0;
      return;
    }
    this.reading = letter;
    this.watch = this.watch > 0 ? 0 : letter ? 6.5 : 3.7;
    this.priorX = x;
    this.priorY = y;
    this.expire();
  }
  step(d: Duty, dt: number, reduced: boolean, leave: boolean, driving: boolean, x: number, y: number) {
    this.mount.visible = d.circulate;
    if (!this.mount.visible) return;
    this.age += dt;
    if (leave || (this.reading && !this.print.visible)) this.watch = this.peek = 0;
    if (driving || Math.abs(d.bus.v) > 0.115 || Math.abs(x - this.priorX) + Math.abs(y - this.priorY) > 0.001)
      this.watch = 0;
    else if (!this.moving) this.watch = Math.max(0, this.watch - dt);
    this.peek = reduced
      ? +(this.watch > 0)
      : approach(this.peek, +(this.watch > 0), dt * (this.watch > 0 ? 2.64 : 3.21));
    this.pan = reduced ? this.wantPan : damp(this.pan, this.wantPan, 28, dt);
    this.tilt = reduced ? this.wantTilt : damp(this.tilt, this.wantTilt, 28, dt);
    this.bezel.rotation.set(pitch + this.tilt, yaw + this.pan, 0, 'YXZ');
  }
  pose(cam: T.PerspectiveCamera, target: T.Vector3) {
    if (!this.mount.visible) return;
    // The incident ray follows the fitted seat. Looking left or right
    // rotates the camera about this point without swivelling the glass.
    this.observer.copy(cam.position).applyMatrix4(this.inverse.copy(this.body.matrixWorld).invert());
    if (!this.peek) return;
    const f = smooth(0, 1, this.peek);
    if (this.reading) {
      // Move the eye before narrowing the lens. Both the paper and the
      // brass clasp stay where they are, including on a narrow phone.
      const lean = smooth(0, 0.83, this.peek);
      const reach = this.spot.set(0.244, 0.164, -0.119).add(this.observer).applyMatrix4(this.body.matrixWorld);
      cam.position.lerp(reach, lean);
      const page = this.spot.setFromMatrixPosition(this.print.matrixWorld).sub(cam.position);
      const halfHeight = Math.max(0.091, 0.115 / cam.aspect);
      const fov = (2 * Math.atan2(halfHeight, page.length()) * 180) / Math.PI;
      target.lerp(page.setLength(cam.position.distanceTo(target)).add(cam.position), lean);
      cam.fov = lerp(cam.fov, clamp(fov, 8, cam.fov), smooth(0.24, 1, this.peek));
      return;
    }
    const centre = this.spot.copy(pivot).applyMatrix4(this.body.matrixWorld).sub(cam.position);
    const span = centre.length();
    centre.setLength(cam.position.distanceTo(target)).add(cam.position);
    target.lerp(centre, f);
    const focus = (2 * Math.atan(0.238 / Math.max(0.01, span * cam.aspect * 0.73)) * 180) / Math.PI;
    cam.fov = lerp(cam.fov, clamp(focus, 22, cam.fov), f);
  }
  private aim(centre: T.Vector3, compact: boolean) {
    // Reflect the incident ray about the ball joint. Changing the aim
    // moves the reflected field twice as far as the case.
    const eye = this.eye;
    this.normal.set(0, 0, 1).applyQuaternion(this.bezel.quaternion);
    this.direction
      .copy(pivot)
      .sub(this.observer)
      .reflect(this.normal)
      .transformDirection(this.body.matrixWorld);
    eye.layers.set(compact ? CABIN_LAYER : 0);
    eye.position.copy(centre);
    eye.lookAt(this.rotated.copy(centre).add(this.direction));
    eye.updateMatrixWorld();
    return eye;
  }
  private target(compact: boolean) {
    // Downsample a single reflection. MSAA would compile another set of
    // pipelines for everything in view the first time the mirror lights up.
    const target = (this.texture ??= compact
      ? new T.WebGLRenderTarget(448, 122, {
          generateMipmaps: true,
          minFilter: T.LinearMipmapLinearFilter,
        })
      : new T.WebGLRenderTarget(864, 234, {
          generateMipmaps: true,
          minFilter: T.LinearMipmapLinearFilter,
        }));
    return target;
  }

  // The compact mirror sees a different set of lights. In Eco the
  // coach is also rendered straight to the screen, so program variants
  // for a linear offscreen reflection are missing on the first turn.
  // Borrow only visible drawables, never lights or subtrees. Allow the
  // landing and the first frame to finish before any of this work.
  private approach(r: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, eco: boolean) {
    if (this.links.resetIfChanged(r)) {
      this.coaches.length = this.front.length = this.lead = 0;
    }
    this.links.resolve(r);
    if (this.lead < 8) {
      if (++this.lead < 8 || this.glass.visible) return;
      const eye = this.aim(this.glass.getWorldPosition(this.spot), true);
      const visible = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      );
      const mirrors = new Set<string>(),
        coach = new Set<string>();
      // Both axles are siblings of the sprung body. They share visible
      // materials with trim, but instanced and plain geometry link apart.
      const assembly = this.body.parent ?? this.body;
      assembly.traverseVisible(o => {
        if (!(o instanceof T.Mesh) || o.children.length || Array.isArray(o.material) || !o.material.visible)
          return;
        const key = [
          o.material.id,
          +(o instanceof T.InstancedMesh),
          +(o instanceof T.InstancedMesh && !!o.instanceColor),
          o.geometry.attributes.color?.itemSize ?? 0,
        ].join('.');
        if (
          !mirrors.has(key) &&
          o.layers.test(eye.layers) &&
          (!o.frustumCulled || visible.intersectsObject(o))
        ) {
          mirrors.add(key);
          this.coaches.push(o);
        }
        if (eco && !coach.has(key) && o.layers.test(cam.layers)) {
          coach.add(key);
          this.front.push(o);
        }
      });
    }
    const reflect = !!this.coaches.length;
    const batch = reflect ? this.coaches : this.front;
    if (!batch.length) return;
    const saved = r.getRenderTarget(),
      first = r.info.programs?.length ?? 0;
    const probes = this.probes;
    try {
      r.setRenderTarget(reflect ? this.target(true) : null);
      for (let i = 0; i < 2 && batch.length; i++) probes.children.push(batch.pop()!);
      r.compile(probes, reflect ? this.eye : cam, scene);
      this.links.collect(r, first);
    } finally {
      probes.children.length = 0;
      r.setRenderTarget(saved);
    }
  }
  render(r: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, compact: boolean, eco = false) {
    if (!this.mount.visible) return;
    if (compact) this.approach(r, scene, cam, eco);
    const centre = this.glass.getWorldPosition(this.spot);
    if (centre.distanceToSquared(cam.position) > 39) return;
    const p = this.rotated.copy(centre).project(cam);
    if (Math.abs(p.x) > 1.65 || Math.abs(p.y) > 1.31 || Math.abs(p.z) >= 1) return;
    const close = this.peek > 0.05 || this.moving;
    if (this.age < 1 / (close ? 30 : compact ? 8 : 15)) return;
    const target = this.target(compact);
    if (this.glass.material.map !== target.texture) {
      this.glass.material.map = target.texture;
      this.glass.material.needsUpdate = true;
    }
    const eye = this.aim(centre, compact);
    const previous = r.getRenderTarget(),
      clear = r.getClearColor(this.saved),
      alpha = r.getClearAlpha();
    try {
      this.glass.visible = false;
      r.setClearColor(scene.fog?.color ?? 0x343845, 1);
      r.setRenderTarget(target);
      r.render(scene, eye);
      this.age = 0;
    } finally {
      this.glass.visible = true;
      r.setRenderTarget(previous);
      r.setClearColor(clear, alpha);
    }
  }
}
