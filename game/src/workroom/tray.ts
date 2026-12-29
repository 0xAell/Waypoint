import * as T from 'three';
import { Fitter, wood, brass, leaf, pitch, sealing, cream, iron, text, dot, outline, paper } from './craft';
import { Rng } from '../core/math';
import type { Marble } from '../story/machines';

export interface Readout {
  t: number;
  mark: number;
  count: number;
  entered: number[];
  hint: number;
  again: number;
  playing: boolean;
  lamps: number;
  joints: number[];
  light: number[];
  ball: Marble;
  lane: number;
  won: boolean;
}

export type Face = (state: Readout, dt: number) => void;
export type Movement = (tray: Tray) => Face;
export const width = 680,
  height = 324;
const scale = 0.0042,
  range = 7.5;
const { PI, min } = Math;

// No display frame, title or toolbar may move the puzzle relative to
// its hit area. Translate in sensor space to match the actual layout.
export class Tray {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(31, 1, 0.241, 83);
  readonly stage = new T.Group();
  turntable?: T.Group;
  at(x: number, y: number) {
    const area = this.surface.ownerDocument.getElementById('view')!.getBoundingClientRect();
    this.frame(area.width, area.height);
    const target = this.turntable ?? this.stage;
    this.camera.updateMatrixWorld();
    target.updateWorldMatrix(true, false);
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(((x - area.left) * 2) / area.width - 1, 1 - ((y - area.top) * 2) / area.height),
      this.camera,
    );
    const line = ray.ray.applyMatrix4(new T.Matrix4().copy(target.matrixWorld).invert());
    const p = line.at(-line.origin.z / line.direction.z, new T.Vector3());
    return { x: width * 0.5 + p.x, y: height * 0.5 - p.y };
  }
  readonly surface = document.createElement('div');
  readonly face: Face;
  clock = 0;
  hover = -1;
  press = -1;
  private w = 0;
  private h = 0;
  private revision = true;
  private readonly roi = new ResizeObserver(() => {
    this.revision = true;
  });
  private panel?: HTMLElement;
  private active = -1;
  private readonly lamp = new T.DirectionalLight(0xffe3b3, 1.394);
  private readonly controls = new Map<number, HTMLButtonElement>();
  constructor(
    field: HTMLElement,
    readonly reduced: boolean,
    make: Movement,
  ) {
    this.scene.background = new T.Color('#102231');
    this.camera.position.z = range;
    const sky = new T.HemisphereLight(0xfff1db, 0x825366, 0.913);
    const warm = this.lamp;
    warm.position.set(-2.311, 2.561, 5.43);
    warm.castShadow = true;
    warm.shadow.mapSize.set(1024, 1024);
    Object.assign(warm.shadow.camera, { near: 2, far: 11, left: -1.75, right: 1.75, top: 1.19, bottom: -1.19 });
    warm.shadow.camera.updateProjectionMatrix();
    warm.shadow.bias = -0.00017;
    warm.shadow.normalBias = 0.00235;
    warm.shadow.radius = 2;
    const fill = new T.DirectionalLight(0xbeebff, 0.691);
    fill.position.set(3, -0.3, 2);
    const rim = new T.DirectionalLight(0xffcd82, 0.836);
    rim.position.set(-1, 4, -0.3);
    this.scene.add(this.stage, warm, sky, fill, rim);
    this.stage.scale.setScalar(scale);
    this.surface.className = 'instrument';
    field.appendChild(this.surface);
    this.roi.observe(field);
    this.panel = field;
    this.face = make(this);
    this.surface.onpointerleave = () => (this.hover = -1);
    this.surface.onlostpointercapture =
      this.surface.onpointercancel =
      this.surface.onpointerup =
        (event) => {
          if (event.pointerId === this.active) {
            this.press = -1;
            this.active = -1;
          }
        };
  }
  // Dom controls sit on top of the exact face. They retain focus while a
  // pointer advances or a wheel turns, and never replace one another.
  pad(i: number, x: number, y: number, w: number, h: number, label: string, r = '12%') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'inset-key';
    b.dataset.pad = String(i);
    b.setAttribute('aria-label', label);
    Object.assign(b.style, {
      left: (x / width) * 100 + '%',
      top: (y / height) * 100 + '%',
      width: (w / width) * 100 + '%',
      height: (h / height) * 100 + '%',
      borderRadius: r,
    });
    b.onpointerenter = () => {
      this.hover = i;
    };
    b.onpointerleave = () => {
      if (this.hover === i) this.hover = -1;
    };
    b.onpointerdown = (e) => {
      if (!e.button && this.active < 0) {
        this.active = e.pointerId;
        this.press = i;
        b.setPointerCapture(e.pointerId);
      }
    };
    b.onfocus = () => (this.hover = i);
    b.onblur = () => {
      if (this.hover === i) this.hover = -1;
    };
    this.controls.set(i, b);
    this.surface.appendChild(b);
    return b;
  }
  hint(n: number) {
    for (const [i, ctrl] of this.controls) ctrl.classList.toggle('hint', i === n);
  }
  advance(state: Readout, dt: number) {
    this.clock += dt;
    this.face(state, dt);
  }
  frame(w: number, h: number) {
    if ((w === this.w && h === this.h && !this.revision) || !this.panel) return;
    const r = this.panel.getBoundingClientRect();
    const px = Math.max(1, min(r.width, (r.height * width) / height));
    this.surface.style.width = px + 'px';
    this.surface.style.height = (px * height) / width + 'px';
    const cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    this.camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
    this.camera.fov = (Math.atan((width * scale * h) / (2 * px * range)) * 360) / PI;
    this.camera.updateProjectionMatrix();
    this.w = w;
    this.h = h;
    this.revision = false;
  }
  dispose() {
    this.roi.disconnect();
    this.panel = undefined;
    this.lamp.shadow.dispose();
    const meshes = new Set<T.BufferGeometry>();
    const mapped = new Set<T.MeshLambertMaterial>();
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      meshes.add(o.geometry);
      // Lit, solid, bare metal and luminous vertex materials are shared
      // with the town. Only illustrated skins belong to this instrument.
      if (o.material.map || o.material.userData.fitted) mapped.add(o.material);
    });
    for (const geometry of meshes) geometry.dispose();
    for (const material of mapped) {
      material.map?.dispose();
      material.dispose();
    }
  }
}

// The same worktop follows its maker's hands. Edge props are real depth,
// out of reach. The vignette and blur follow the focus of the camera.
export function workshop(tray: Tray, tint: string, id: number) {
  const b = new Fitter();
  const rng = new Rng(130 + id);
  b.panel(
    0,
    0,
    -41,
    1650,
    970,
    (c, w, h) => {
      c.fillStyle = '#0d1822';
      c.fillRect(0, 0, w, h);
      for (let j = -1; j < 9; j++) {
        const yy = j * 138 + 43;
        c.save();
        c.translate(0, yy);
        c.beginPath();
        c.rect(0, 0, w, 135);
        c.clip();
        wood(c, w, 135, ['#4f2b2b', '#50262a', '#683530', '#442126'][(j + 1) & 3], j + 22 + id);
        c.fillStyle = '#ffc28038';
        c.fillRect(0, 0, w, 2);
        c.restore();
      }
    },
    1,
  );
  b.block(0, 0, -37, 826, 439, 5.4, 26, '#39212c', 2);
  b.panel(
    0,
    0,
    -34.2,
    824,
    436,
    (c, w, h) => {
      paper(c, w, h, tint, 26, 0.11);
      c.setLineDash([3.9, 3.9]);
      outline(c, 7, 7, w - 14, h - 14, 21, '#fff0ac99', 1.38);
      c.setLineDash([]);
      outline(c, 13, 13, w - 26, h - 26, 16, '#2116207e', 1.5);
      const shadow = c.createRadialGradient(w / 2, h / 2, h * 0.31, w / 2, h / 2, w * 0.578);
      shadow.addColorStop(0, '#02071294');
      shadow.addColorStop(0.62, '#0612231b');
      shadow.addColorStop(1, '#1a121c58');
      c.fillStyle = shadow;
      c.fillRect(0, 0, w, h);
    },
    1.51,
    25,
  );
  for (let j = 0; j < 5; j++) {
    const x = -442 + rng.range(-47, 39),
      y = 147 - j * 59.14;
    const gear = new Fitter();
    const r = [34, 21, 18, 44, 34][j];
    gear.wheel(r, Math.round(r * 0.69), j % 2 ? '#b97747' : '#8e5c39');
    gear.join(tray.stage, x, y, x < -408 ? -37 : -31, rng.next());
  }
  // Marking pencil with a worn end and brass ferrule.
  const pen = new Fitter();
  pen.base.cyl(6, 6, 233, plumWood(id), [0, 0, 0], undefined, 6);
  pen.base.cyl(6, 0.7, 27, '#e9b971', [0, -129, 0], undefined, 6);
  pen.base.cyl(2, 0.4, 6, iron, [0, -142, 0], undefined, 12);
  pen.brass.cyl(6.4, 6.4, 18, brass, [0, 114, 0], undefined, 12);
  for (let i = 0; i < 3; i++) pen.brass.cyl(6.64, 6.64, 0.7, leaf, [0, 108 + i * 5, 0], undefined, 14);
  pen.base.cyl(5.95, 5.95, 17, sealing, [0, 130, 0], undefined, 12);
  pen.join(tray.stage, 374, -4, -26, -0.114);
  // A duplicate from the paper roll, owner number already stamped.
  const stub = new Fitter();
  stub.block(0, 0, 0, 123, 201, 2, 3, '#a07856', 0.71);
  stub.panel(
    0,
    0,
    1.3,
    122,
    200,
    (c, w, h) => {
      paper(c, w, h, cream, id, 0.22);
      outline(c, 7, 7, w - 14, h - 14, 2, iron, 1.4);
      text(c, 'LINE 13', 61, 25, 15, iron);
      text(c, '13', 61, 69, 55, iron);
      text(c, 'ALDERWICK', 61, 109, 11, sealing);
      c.setLineDash([4, 4]);
      outline(c, 0, 130, w * 2, h, 1, pitch, 1.26);
      c.setLineDash([]);
      text(c, 'Nº ' + String(73081 + id), 61, 155, 17, iron);
      for (let i = 0; i < 6; i++) dot(c, 18 + i * 17, 179, 3, i === id % 6 ? pitch : brass);
    },
    1.3,
  );
  stub.join(tray.stage, 493, 38, -29, -0.38);
  b.join(tray.stage);
}
function plumWood(i: number) {
  return i % 2 ? '#a3322b' : '#d38b31';
}
