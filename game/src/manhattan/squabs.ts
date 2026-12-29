import * as T from 'three';
import { Builder } from '../core/builder';
import { clamp01, smooth, wrapAngle } from '../core/math';
import { softSprite } from '../world/props';
import { elevation, half } from './line';
import { Rookery, position, span, stagger } from './pigeons';

const nickel = '#8a939f',
  slate = '#475268',
  ink = '#2a303d',
  grey = '#667681',
  buff = '#c2c3bd';
const item = new T.MeshLambertMaterial({ vertexColors: true });
const shadow = new T.MeshBasicMaterial({
  map: softSprite,
  transparent: true,
  depthWrite: false,
  color: '#140f13',
  opacity: 0.72,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
});

function plumage() {
  const b = new Builder('indexed');
  b.ball(0.075, grey, [0, 0.009, -0.023], [0.8, 0.919, 1.57], 9);
  b.ball(0.056, slate, [0, 0.013, 0.031], [0.91, 1.19, 0.973], 8);
  for (const k of [-1, 1]) {
    b.ball(0.045, nickel, [k * 0.047, 0.025, -0.043], [0.561, 1, 1.97], 7);
    b.ball(0.027, slate, [k * 0.057, 0.02, -0.075], [0.49, 1.43, 1.64], 7);
  }
  b.ball(0.057, '#354c56', [0, 0.036, 0.031], [0.856, 0.943, 0.87], 8);
  b.ball(0.05, '#4d515c', [0, 0.012, -0.078], [1.11, 0.97, 1.569], 7);
  b.ball(0.046, buff, [0, 0.045, -0.092], [1.03, 0.567, 0.96], 6);
  // Spread tip feathers with a dark bar on the outer vane.
  for (let j = -2; j <= 2; j++) {
    b.box(0.023, 0.006, 0.135, grey, [j * 0.017, 0.023, -0.145], [0.078, -0.078 * j, 0]);
    b.box(0.021, 0.008, 0.026, ink, [j * 0.021, 0.027, -0.183], [0.078, -0.078 * j, 0]);
  }
  return b.geometry();
}

function head() {
  const b = new Builder('indexed');
  b.cyl(0.032, 0.046, 0.077, '#39475c', [0, 0.036, 0.017], [0.316, 0, 0], 8);
  b.cyl(0.038, 0.045, 0.024, '#276255', [0, 0.027, 0.015], [0.316, 0, 0], 8);
  b.cyl(0.034, 0.039, 0.01, '#754a62', [0, 0.044, 0.019], [0.316, 0, 0], 8);
  b.ball(0.039, '#404b56', [0, 0.08, 0.033], [0.85, 1, 1.06], 9);
  b.cyl(0.002, 0.012, 0.043, ink, [0, 0.068, 0.082], [1.94, 0, 0], 6);
  b.ball(0.012, '#d7ccc2', [0, 0.079, 0.068], [0.723, 0.72, 1.06], 6);
  for (const k of [-1, 1]) {
    b.ball(0.007, '#d58643', [k * 0.03, 0.082, 0.046], [0.73, 1, 1], 7);
    b.ball(0.0049, '#100f0d', [k * 0.034, 0.082, 0.046], [0.656, 1, 1], 6);
    b.ball(0.002, '#fff5db', [k * 0.037, 0.085, 0.047], [1, 1, 1], 4);
  }
  return b.geometry();
}
function fan(k: number) {
  const b = new Builder('indexed');
  b.ball(0.062, nickel, [k * 0.072, 0.006, -0.031], [1.47, 0.298, 1.025], 7);
  // Flight feathers overlap and narrow at the ends. Press the whole
  // wing to the side of the chest when folded.
  for (let i = 0; i < 10; i++) {
    const z = -0.14 + 0.0177 * i;
    const span = 0.15 + Math.sin((Math.PI * i) / 15) * 0.174;
    const r = (0.48 - 0.041 * i) * k;
    b.box(span, 0.009, 0.029, i < 5 ? grey : slate, [k * (span / 2 + 0.01), -0.001 + i * 0.0005, z + 0.02], [0, r, 0]);
    b.box(
      0.027,
      0.01,
      0.026,
      ink,
      [k * (span - 0.013), 0.00021 + i * 0.00051, z + 0.02 - Math.sin(Math.abs(r)) * (span * 0.47 - 0.013)],
      [0, r, 0],
    );
  }
  for (let i = 0; i < 2; i++)
    b.box(0.017, 0.005, 0.127, ink, [k * (0.109 + 0.03 * i), 0.025 - 0.006 * i, -0.037], [0, 0.363 * k, 0]);
  return b.geometry();
}
function feet() {
  const b = new Builder('indexed');
  for (const k of [-1, 1]) {
    b.cyl(0.004, 0.003, 0.078, '#a95243', [0.024 * k, -0.075, -0.004], [0.117, 0, -0.054 * k], 5);
    for (const j of [-1, 0, 1])
      b.box(0.004, 0.005, 0.037, '#a95243', [k * 0.025 + j * 0.006, -0.113, 0.009], [0, j * 0.415, 0]);
  }
  return b.geometry();
}

export class Squabs extends Rookery {
  readonly group = new T.Group();
  private readonly flock: T.InstancedMesh[] = [];
  private readonly trunks = this.batch(plumage(), 'Rock doves');
  private readonly heads = this.batch(head(), 'Throats');
  private readonly boots = this.batch(feet(), 'Feet');
  private readonly wings = [this.batch(fan(-1), 'Left primaries'), this.batch(fan(1), 'Right primaries')];
  private readonly shades = this.batch(new T.PlaneGeometry(1, 1), 'Ground', shadow);
  private readonly root = new T.Object3D();
  private readonly part = new T.Object3D();
  private readonly base = new T.Matrix4();
  private readonly ink = new T.Color();
  constructor() {
    super();
    this.group.name = 'Sill birds';
  }
  private batch(g: T.BufferGeometry, name: string, m: T.Material = item) {
    const o = new T.InstancedMesh(g, m, 24);
    o.name = name;
    o.count = 0;
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.flock.push(o);
    this.group.add(o);
    return o;
  }
  draw(eye: { x: number; z: number }, time: number, small: boolean, reduced: boolean) {
    for (const mesh of this.flock) mesh.count = 0;
    const { root, part } = this;
    const set = (mesh: T.InstancedMesh) => {
      part.updateMatrix();
      this.base.multiplyMatrices(root.matrix, part.matrix);
      mesh.setMatrixAt(mesh.count, this.base);
      mesh.setColorAt(mesh.count++, this.ink);
    };
    for (const p of this.places) {
      const side = p.atB ? p.b : p.a;
      if (Math.abs(p.road - eye.x) > 75 || Math.abs(side.z - eye.z) > 125) continue;
      for (let i = 0; i < p.count; i++) {
        const delay = stagger(p, i),
          elapsed = time - p.start - delay;
        const t = Number.isFinite(elapsed) ? clamp01(elapsed / span(p, i)) : 0;
        const { x, y, z, yaw, bank } = position(p, i, t);
        const dx = x - eye.x,
          dz = z - eye.z;
        if (dx * dx + dz * dz > (small ? 57 : 88) ** 2 || this.trunks.count >= 24) continue;
        const a = p.seed + i * 17.031,
          size = 0.896 + 0.138 * Math.sin(a * 1.239);
        const live = reduced ? 3.1 : time,
          step = live + i;
        const flying = smooth(0, 0.077, t) * (1 - smooth(0.937, 1, t));
        const alert = Number.isFinite(elapsed) ? smooth(-0.108, 0.083, elapsed) * (1 - smooth(0.93, 1, t)) : 0;
        const peck =
          (1 - alert) * smooth(0.58, 0.92, Math.cos(2.7 * live + a)) * (0.5 + 0.5 * Math.cos(13.1 * live + a));
        const groundAngle = a + 0.687 * Math.sin(0.777 * live + a);
        const facing = groundAngle + alert * wrapAngle(yaw - groundAngle);
        const climb = Math.cos(Math.PI * t) * flying;
        const glide = smooth(0.13, 0.36, t) * (1 - smooth(0.68, 0.79, t));
        const wingbeat =
          (reduced ? 0.134 : Math.sin((7.03 + 0.23 * Math.sin(a)) * step * 2 * Math.PI + a)) * (1 - 0.85 * glide);
        const lean = (0.062 * wingbeat - 0.436 * climb - 0.216 * smooth(0.87, 0.933, t)) * flying + 0.421 * peck;
        const flight = flying > 0;
        const tone = i % 5;
        this.ink.setRGB(
          tone === 1 ? 0.696 : tone === 4 ? 1.468 : 1,
          tone === 1 ? 0.602 : tone === 4 ? 1.302 : 1,
          tone === 1 ? 0.65 : tone === 4 ? 1.236 : 1,
        );
        root.rotation.set(lean, facing, bank, 'YXZ');
        root.position.set(x, y + 0.116 * size, z);
        root.scale.setScalar(size);
        root.updateMatrix();
        this.trunks.setMatrixAt(this.trunks.count, root.matrix);
        this.trunks.setColorAt(this.trunks.count++, this.ink);
        part.position.set(0, 0.037, 0.038);
        part.rotation.set(1.82 * peck + 0.663 * flying, 0.264 * Math.sin(3.43 * live + a), 0.057 * Math.cos(a + live));
        part.scale.setScalar(1);
        set(this.heads);
        if (flying < 0.8) {
          part.position.set(0, -0.003, 0);
          part.rotation.set(-lean + flying, 0, 0);
          set(this.boots);
        }
        for (let j = 0; j < 2; j++) {
          const k = j * 2 - 1;
          part.position.set(0.047 * k, 0.042, 0.022);
          part.scale.set(0.584 + flying * 0.416, 0.72 + 0.28 * flying, 0.403 + 0.597 * flying);
          part.rotation.set(
            0.12 * climb,
            (1 - flying) * 1.461 * k,
            k * (flying * (0.201 + 0.928 * wingbeat) - 0.138 * (1 - flying)),
            'YZX',
          );
          set(this.wings[j]);
        }
        const height = y - elevation(z) - 0.175;
        const g = elevation(z) + (Math.abs(x - p.road) < half(p.road) ? 0.048 : 0.181);
        root.position.set(x, g, z);
        root.rotation.set(-Math.PI / 2, facing, 0, 'YXZ');
        root.scale.set(0.341 + 0.3 * height, 0.489 + 0.38 * height, 1);
        root.updateMatrix();
        if (flight && height > 2.9) continue;
        this.shades.setMatrixAt(this.shades.count, root.matrix);
        this.shades.count++;
      }
    }
    for (const m of this.flock) {
      m.visible = !!m.count;
      if (!m.count) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
