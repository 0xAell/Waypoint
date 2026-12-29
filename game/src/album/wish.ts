import * as T from 'three';
import { CABIN_LAYER, type BusModel } from '../bus/model';
import { Builder } from '../core/builder';
import { smooth } from '../core/math';
import { beam, halo, pool, type XYZ } from '../inside/art';
import { seedPose } from './flight';
import type { Guest } from './travelers';
import type { AlbumFrame } from './types';

const { cos, sin } = Math;

// A real, six-centimetre model. Fluted seed, tapered neck, double ring
// of filaments and a handful of droplets to catch the light at a window.
function parachute() {
  const b = new Builder();
  b.lathe(
    [
      [0.00025, 0],
      [0.0031, 0.003],
      [0.0037, 0.009],
      [0.0028, 0.013],
      [0.0007, 0.019],
    ],
    '#814a27',
    undefined,
    undefined,
    12,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7,
      x = cos(a),
      z = sin(a);
    beam(b, [0.0017 * x, 0.002, 0.0017 * z], [0.00368 * x, 0.009, 0.00368 * z], 0.00057, '#e8913c', 1.24, 5);
    beam(b, [0.00368 * x, 0.009, 0.00368 * z], [0.0006 * x, 0.019, 0.0006 * z], 0.00056, '#f9b44d', 1.42, 5);
  }
  beam(b, [0, 0.018, 0], [0, 0.045, 0], 0.00091, '#ffcf72', 1.69, 8);
  b.ball(0.00336, '#fff6cc', [0, 0.045, 0], 1, 12, 2.73);
  for (let i = 0; i < 44; i++) {
    const a = i * 2.399963,
      x = cos(a),
      z = sin(a);
    const reach = (i % 3 ? 0.024 : 0.016) + 0.0031 * sin(a * 1.91);
    const high = 0.054 + 0.004 * sin(i * 2.81) + (i % 3 ? 0 : 0.005);
    const l: XYZ = [x * 0.011 - z * 0.0008, 0.046 + (high - 0.054) * 0.42, z * 0.011 + x * 0.0008];
    const p: XYZ = [x * reach, high, z * reach];
    const white = i % 4 ? '#fff4d8' : '#ffc96d';
    beam(b, [0.001 * x, 0.045, 0.001 * z], l, 0.00043, white, 1.95, 4);
    beam(b, l, p, 0.00032, white, 2.39, 4);
    if (i % 5 === 1) b.ball(0.00074, '#fff8c2', p, 1, 5, 2.74);
    if (i % 2) beam(b, l, [p[0] - 0.0019 * z, p[1] - 0.0036, p[2] + 0.0019 * x], 0.00023, '#ffe9b0', 1.71, 4);
  }
  return b.geometry();
}

export class Dandelion {
  private readonly group = new T.Group();
  private readonly seed = new T.Mesh(
    parachute(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  private readonly aura = halo(this.seed, [0, 0.043, 0], 0.153, '#ffc663', 0.42);
  private readonly shadow = pool(this.group, -0.291, -5.157, 0.074, 0.085, '#362419', 0.42, 1.2911);
  private readonly glow = pool(this.group, -0.291, -5.157, 0.133, 0.131, '#ffb13a', 0.4, 1.291, true);
  private readonly base = new T.Vector3();
  constructor(private readonly model: BusModel) {
    this.seed.name = 'A wish from Lantern Marsh';
    this.group.add(this.seed);
    this.group.visible = false;
    this.group.traverse((node) => node.layers.enable(CABIN_LAYER));
    model.cabin.add(this.group);
  }
  get subject() {
    return this.group.visible ? this.seed : undefined;
  }
  update(frame: AlbumFrame | null, guest: Guest | undefined, reduced: boolean, extraPaper = 0) {
    this.group.visible = false;
    if (frame?.number !== 119 || frame.time <= 191.72 || frame.time >= 252 || guest?.number !== frame.number) return;
    const lamp = this.model.cabin.worldToLocal(guest.item.getWorldPosition(this.base));
    const p = seedPose(frame.time, [lamp.x, lamp.y, lamp.z], reduced);
    if (!p) return;
    this.group.visible = true;
    this.seed.position.set(p.x, p.y, p.z);
    this.seed.rotation.set(p.pitch, p.turn, p.roll, 'YXZ');
    this.seed.material.opacity = p.alpha;
    const near = 1 - smooth(0.02, 0.126, p.height);
    this.group.position.y = near * extraPaper;
    this.aura.material.opacity = (0.52 - 0.285 * near) * p.alpha;
    this.glow.material.opacity = 0.465 * near * p.alpha;
    this.shadow.material.opacity = 0.76 * near * near * p.alpha;
    this.shadow.visible = this.glow.visible = near > 0;
  }
  dispose() {
    this.group.removeFromParent();
    for (const mesh of [this.seed, this.shadow, this.glow]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.aura.material.dispose();
  }
}
