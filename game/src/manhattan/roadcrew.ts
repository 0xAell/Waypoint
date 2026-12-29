import * as T from 'three';
import { Builder, canvasTexture, matte } from '../core/builder';
import { Local, Beat } from '../world/footfall';
import { dress } from '../world/nightDress';
import { Sculpt } from '../passengers/sculpt';
import type { Colliders, Box } from '../world/colliders';
import type { Route } from '../world/route';
import type { BusPhysics } from '../bus/physics';
import { delineator, deflect, type Cone } from './trainingBay';
import { elevation } from './line';
import { posted, type WorkOrder } from './works';

const black = '#282827',
  steel = '#697477',
  orange = '#f86812',
  gold = '#feb532',
  silver = '#ebe7d5',
  tire = '#171c21';
const side: [number, number, number] = [0, 0, Math.PI / 2];
const along: [number, number, number] = [Math.PI / 2, 0, 0];

// Local +z faces approaching vehicles. The sign's backing and feet are
// part of the flatbed, not luminous sprites over the windscreen.
function speedPlate(end: boolean) {
  const map = canvasTexture(240, 306, (g, w, h) => {
    g.fillStyle = '#f6f4e4';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = '#171d24';
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.textAlign = 'center';
    g.font = 'bold 42px sans-serif';
    if (end) {
      g.fillText('SPEED', 120, 60);
      g.fillText('LIMIT', 120, 109);
    } else {
      g.fillStyle = '#ff7c17';
      g.fillRect(9, 9, w - 18, 43);
      g.fillStyle = '#161517';
      g.font = 'bold 32px sans-serif';
      g.fillText('WORK ZONE', 120, 43, 209);
      g.font = 'bold 35px sans-serif';
      g.fillText('SPEED LIMIT', 120, 103, 209);
    }
    g.font = 'bold 180px sans-serif';
    g.fillText(end ? '25' : '15', 120, 266, 202);
  });
  return new T.Mesh(new T.PlaneGeometry(0.715, 0.91), new T.MeshBasicMaterial({ map }));
}

function sign(b: Builder, y: number) {
  const x = -1.31,
    z = 13;
  b.box(1.99, 1.13, 0.15, black, [x, y + 2.34, z]);
  b.box(2.08, 0.08, 0.22, steel, [x, y + 2.95, z]);
  b.box(1.87, 0.99, 0.018, '#171914', [x, y + 2.34, z + 0.08]);
  for (const k of [-1, 1]) {
    b.box(0.083, 1.5, 0.078, steel, [x + k * 0.645, y + 1.21, z]);
    b.box(0.17, 0.17, 1.86, orange, [x + k * 0.73, y + 0.36, z]);
    b.cyl(0.27, 0.27, 0.187, tire, [x + k * 0.872, y + 0.31, z - 0.28], side);
    b.cyl(0.13, 0.13, 0.192, silver, [x + k * 0.872, y + 0.31, z - 0.28], side);
    b.box(0.065, 0.34, 0.065, steel, [x + k * 0.55, y + 0.19, z + 0.76]);
    b.box(0.245, 0.039, 0.21, black, [x + k * 0.55, y + 0.039, z + 0.76]);
    b.box(0.052, 0.58, 0.052, steel, [x + k * 0.8, y + 0.78, z + 0.45]);
    b.cyl(0.079, 0.079, 0.166, gold, [x + k * 0.8, y + 1.143, z + 0.45]);
  }
  b.box(1.51, 0.25, 1.59, steel, [x, y + 0.445, z]);
  b.box(1.21, 0.55, 0.76, orange, [x, y + 0.813, z]);
  b.box(1.72, 0.25, 0.08, silver, [x, y + 0.5, z + 0.85]);
  for (let i = 0; i < 8; i++) b.box(0.135, 0.25, 0.09, orange, [x - 0.69 + i * 0.19, y + 0.5, z + 0.85], [0, 0, -0.41]);
  const panels: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  for (let i = 0; i < 3; i++) {
    const lens = new Builder();
    for (let j = -3; j <= 3; j++) {
      const p: [number, number, number] = [
        x + (i - 1) * 0.57 + 0.138 * Math.abs(j) - 0.215,
        y + 2.34 + j * 0.119,
        z + 0.13,
      ];
      b.cyl(0.084, 0.084, 0.099, black, p, along);
      lens.cyl(0.056, 0.056, 0.024, '#ffffff', [p[0], p[1], p[2] + 0.055], along);
    }
    const geometry = lens.mesh().geometry;
    panels.push(new T.Mesh(geometry, new T.MeshBasicMaterial({ color: '#ffc82c' })));
  }
  return panels;
}

function tools(b: Builder, h: (z: number) => number) {
  // Portable compressor, two pneumatic hoses, coupling, reel, meter lid
  // and a stack of spare pipe. Leave a clear path to the valve at z=2.
  const x = -1.22,
    y = h(-6);
  b.box(1.12, 0.187, 2.32, black, [x, y + 0.393, -6]);
  b.box(1.08, 0.883, 1.98, '#cf7430', [x, y + 0.901, -6]);
  b.box(1.03, 0.13, 1.93, gold, [x, y + 1.401, -6]);
  b.box(0.88, 0.57, 0.046, black, [x, y + 0.898, -4.991]);
  for (let i = 0; i < 9; i++) b.box(0.827, 0.014, 0.05, steel, [x, y + 0.67 + i * 0.06, -4.976]);
  for (const s of [-1, 1]) {
    b.cyl(0.327, 0.327, 0.213, tire, [x + s * 0.65, y + 0.346, -6.08], side);
    b.cyl(0.17, 0.17, 0.227, '#c7b493', [x + s * 0.65, y + 0.346, -6.08], side);
    b.box(0.038, 0.522, 1.32, gold, [x + s * 0.55, y + 0.936, -5.932]);
    b.box(0.042, 0.16, 0.96, silver, [x + s * 0.56, y + 1.026, -5.932]);
    b.cyl(0.051, 0.051, 0.394, steel, [x + s * 0.42, y + 0.206, -5.115]);
    b.box(0.167, 0.033, 0.17, black, [x + s * 0.42, y + 0.025, -5.115]);
  }
  b.cyl(0.069, 0.069, 0.39, steel, [x + 0.3, y + 1.59, -6.458]);
  b.cyl(0.093, 0.093, 0.05, black, [x + 0.3, y + 1.792, -6.458]);
  for (const k of [0, 1]) {
    const a = x - 0.33 + k * 0.5;
    const hose = new T.CatmullRomCurve3([
      new T.Vector3(a, y + 0.62, -4.945),
      new T.Vector3(a, h(-4.62) + 0.55, -4.62),
      new T.Vector3(a - 0.125, h(-3.99) + 0.045, -3.99),
      new T.Vector3(a - 0.16, h(-1.973) + 0.033, -1.973),
      new T.Vector3(a + 0.282, h(-0.27) + 0.036, -0.27),
      new T.Vector3(a + 0.09, h(1.22) + 0.083, 1.22),
    ]);
    b.add(new T.TubeGeometry(hose, 28, 0.031, 7, false), k ? '#bd522e' : black);
  }
  const v = h(2);
  b.cyl(0.683, 0.683, 0.065, tire, [x, v + 0.053, 2], undefined, 24);
  b.cyl(0.55, 0.55, 0.026, steel, [x, v + 0.096, 2], undefined, 24);
  for (let j = -4; j <= 4; j++) b.box(0.038, 0.017, 1 - Math.abs(j * 0.085), black, [x + j * 0.1, v + 0.12, 2]);
  b.cyl(0.11, 0.145, 0.58, steel, [x, v + 0.41, 2]);
  b.torus(0.251, 0.029, '#be3623', [x, v + 0.73, 2], along);
  b.box(0.46, 0.031, 0.038, '#be3623', [x, v + 0.73, 2]);
  b.box(0.038, 0.033, 0.46, '#be3623', [x, v + 0.73, 2]);
  for (let i = 0; i < 7; i++) b.torus(0.43, 0.05, '#344044', [-1.24, h(8) + 0.23 + i * 0.075, 8], along);
  for (const z of [6.5, 9.5]) b.box(1.52, 0.18, 0.22, '#895c39', [-1.22, h(z) + 0.101, z]);
  const base = h(-11);
  for (const z of [-9.8, -12.2]) b.box(1.58, 0.15, 0.19, '#99603c', [x, h(z) + 0.1, z]);
  for (const [u, w] of [
    [-0.42, 0.38],
    [0, 0.38],
    [0.42, 0.38],
    [-0.21, 0.739],
    [0.21, 0.739],
  ]) {
    b.cyl(0.21, 0.21, 4, '#536972', [x + u, base + w, -11], along, 18);
    for (const s of [-1, 1]) {
      b.cyl(0.177, 0.177, 0.02, '#171e22', [x + u, base + w, -11 + 2 * s], along, 18);
      b.cyl(0.22, 0.22, 0.085, gold, [x + u, base + w, -11 + 1.49 * s], along, 18);
    }
  }
}

function surveyor() {
  const anchor = new T.Group(),
    body = new Sculpt();
  const tech = new Local(
    'ledger',
    Beat.strip(0),
    {
      coat: '#f26c24',
      trim: '#f9ed8b',
      hat: 'peak',
      skin: '#955137',
      hair: '#2a211a',
      cloth: '#365062',
      scale: 1.035,
      width: 1.076,
      beard: true,
      glasses: true,
      uniform: true,
    },
    14571,
  );
  dress(body, tech, 2);
  anchor.add(tech.root);
  const mesh = body.bind(anchor);
  return { anchor, tech, mesh };
}

export class RoadCrew {
  readonly root = new T.Group();
  readonly markers: Cone[] = [];
  private lamps: ReturnType<typeof sign>;
  private turn = new T.Quaternion();
  private guards: Box[] = [];
  private worker = surveyor();
  private signs: ReturnType<typeof speedPlate>[] = [];
  private origin = new T.Vector3();
  private shape = delineator(false);
  constructor(
    readonly order: WorkOrder,
    route: Route,
    scene: T.Scene,
    private col: Colliders,
  ) {
    const p = route.at(order.mid),
      dir = Math.sign(p.tz);
    const h = (z: number) => elevation(p.z - dir * z) - p.y;
    const curb = route.offset(order.mid, p.hw);
    const frame = new T.Group(),
      b = new Builder(),
      paint = new Builder();
    frame.rotation.y = Math.atan2(-p.tx, -p.tz);
    this.origin.set(curb.x, p.y + 0.036, curb.z);
    frame.position.copy(this.origin);
    this.root.name = 'Street repairs · Water main ' + order.start + '–' + order.end;
    this.root.add(frame);
    for (const z of [-posted, posted]) {
      b.box(0.063, 2.71, 0.063, steel, [0.17, h(z) + 1.385, z]);
      b.box(0.74, 0.94, 0.038, black, [0.17, h(z) + 2.226, z]);
      const plate = speedPlate(z < 0);
      plate.position.set(0.17, h(z) + 2.226, z + 0.025);
      frame.add(plate);
      this.signs.push(plate);
    }
    // Taper boards follow the actual grade. Skip work paint on crosswalks.
    for (const z of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const tail = (17 + i * 2.75) * z;
        const inset = 2.51 - (i / 5) ** 1.35 * 2.16;
        const mesh = this.shape.clone();
        mesh.position.set(curb.x + dir * inset, this.origin.y + h(tail), curb.z - dir * tail);
        this.root.add(mesh);
        this.markers.push({ mesh, at: mesh.position.clone(), fallen: false, lean: 0, tilt: new T.Vector3(), hit: 0 });
      }
    for (let z = -70; z <= 70; z += 2.65) {
      const s = order.mid - z;
      if (Math.abs(Math.abs(z) - 38) < 10) continue;
      const shift = order.shift(s, 2.29);
      const at = h(z) + 0.027;
      for (const offset of [1, -1]) {
        const edge = -2.25 - shift + offset * 1.495;
        paint.box(0.136, 0.004, 1.6, '#ffb314', [edge, at, z], [0, Math.atan(order.slope(s, 2.29)), 0]);
        paint.box(0.176, 0.029, 0.13, '#ffdf56', [edge, at + 0.008, z + 0.869]);
      }
    }
    for (let i = 0; i < 10; i++) {
      const z = i * 3 - 13.5,
        y = h(z);
      // Sloped precast divider and reflective caps.
      const x = -2.35;
      b.box(0.571, 0.19, 2.95, '#948c83', [x, y + 0.089, z]);
      b.box(0.262, 0.768, 2.915, '#c4b9a7', [x, y + 0.445, z]);
      b.box(0.18, 0.47, 2.94, '#b2a898', [x - 0.138, y + 0.369, z], [0, 0, -0.31]);
      b.box(0.311, 0.073, 2.933, silver, [x, y + 0.814, z]);
      for (const off of [-1.11, 0, 1.11])
        b.box(0.047, 0.309, 0.49, orange, [x - 0.139, y + 0.622, z + off], [0.36, 0, 0]);
      b.box(0.055, 0.177, 0.113, black, [x, y + 0.913, z]);
      b.box(0.057, 0.116, 0.119, gold, [x, y + 0.94, z]);
      b.box(0.107, 0.064, 0.213, tire, [x - 0.249, y + 0.034, z + 0.973]);
      b.box(0.107, 0.064, 0.213, tire, [x - 0.249, y + 0.034, z - 0.973]);
    }
    // Protect the pit and crew on all four sides with positive barriers.
    for (const s of [-1, 1]) {
      const z = 15.15 * s,
        y = h(z);
      b.box(2.635, 0.839, 0.446, '#ccbca3', [-1.327, y + 0.429, z]);
      b.box(2.52, 0.27, 0.482, silver, [-1.317, y + 0.665, z]);
      for (let i = 0; i < 9; i++)
        b.box(0.173, 0.272, 0.491, orange, [-2.438 + 0.281 * i, y + 0.669, z], [0, 0, 0.42 * s]);
    }
    for (let k = -5; k <= 5; k++) {
      const z = k * 2.913;
      b.cyl(0.03, 0.03, 1.12, steel, [-0.083, h(z) + 0.57, z]);
      b.box(0.156, 0.115, 0.267, tire, [-0.083, h(z) + 0.069, z]);
      if (k < 5) for (const v of [0.476, 0.9]) b.box(0.045, 0.118, 2.941, orange, [-0.081, h(z) + v, z + 1.456]);
    }
    this.lamps = sign(b, h(13));
    frame.add(...this.lamps);
    tools(b, h);
    const { anchor, tech } = this.worker;
    anchor.position.set(-1.046, h(3.838), 3.838);
    anchor.rotation.y = 0.566;
    tech.pose(0, false, true);
    frame.add(anchor);
    const gear = b.mesh(matte, true);
    gear.receiveShadow = true;
    frame.add(gear, paint.mesh(matte, false));
    // One convex face avoids pinching a long body at the barrier seams.
    const barrier: Box = { x: curb.x + dir * 1.325, z: curb.z, hx: 1.325, hz: 15.4, yaw: 0, surface: 'masonry' };
    this.guards.push(barrier);
    col.add(barrier);
    scene.add(this.root);
  }
  step(time: number, dt: number, bus: BusPhysics, reduced: boolean) {
    const near = Math.hypot(this.origin.x - bus.x, this.origin.z - bus.z) < 54;
    if (this.root.visible) {
      const state = (time * 1.1) % 1;
      this.lamps.forEach((panel, i) =>
        panel.material.color.set(reduced || (state < 0.92 && state >= (2 - i) * 0.23) ? '#ffce30' : '#67442c'),
      );
      this.worker.tech.pose(time, false, reduced);
    }
    return near ? deflect(this.markers, this.turn, dt, bus, reduced) : 0;
  }
  dispose() {
    this.root.removeFromParent();
    this.worker.mesh.skeleton.dispose();
    for (const face of this.signs) {
      face.material.map?.dispose();
      face.material.dispose();
    }
    for (const panel of this.lamps) panel.material.dispose();
    const geo = new Set<T.BufferGeometry>();
    this.root.traverse((v) => {
      if (v instanceof T.Mesh) geo.add(v.geometry);
    });
    for (const g of geo) g.dispose();
    for (const b of this.guards) this.col.remove(b);
  }
}
