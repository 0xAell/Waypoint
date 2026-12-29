import * as T from 'three';
import { clamp, smooth, lerp } from '../core/math';
import type { Passage } from '../story/route';
import type { Effect } from '../core/audio';
import { Valet } from './valet';
import { pool, PI } from './art';
import { aisleX, lastRow } from './layout';

const center = aisleX(lastRow) + 0.838,
  size = 0.223,
  cushion = 0.601;
const stacked = () => innerWidth <= innerHeight;

export class Buckle {
  private friend = new Valet();
  readonly root = this.friend.root;
  private shade = pool(this.root, 0, 0.04, 2.192, 1.46, '#1e0713', 0.94, 0.025);
  private taking = -1;
  private beat = 3;
  private hops = 0;
  fx?: (name: Effect, pitch?: number) => void;
  constructor() {
    this.root.name = 'Buckle • row 12';
    this.root.scale.setScalar(size);
  }
  contains(x: number, y: number, camera: T.PerspectiveCamera) {
    const pick = new T.Raycaster();
    pick.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
    const local = this.friend.root;
    pick.ray.applyMatrix4(new T.Matrix4().copy(local.matrixWorld).invert());
    return pick.ray.intersectsBox(
      new T.Box3(new T.Vector3(-0.682, -0.087, -0.335), new T.Vector3(0.682, 1.871, 0.418)),
    );
  }
  cheer() {
    if (this.beat < 0.361) return false;
    this.hops++;
    this.beat = 0;
    return true;
  }
  update(t: number, dt: number, pass: Passage, reduced: boolean, close: boolean, dz: number) {
    const before = this.taking;
    const pack = !!pass.scarf;
    if (!pack) this.taking = 0;
    else this.taking = this.taking < 0 || reduced ? 1 : clamp(this.taking + dt * 0.949, 0, 1);
    const now = (this.beat = Math.min(this.beat + dt, 3));
    if (!this.root.visible) return;
    if (close || Math.abs(dz) < 2.29) {
      if (now >= 0.224 && now - dt < 0.224) this.fx?.('paper', 1.27);
      if (now >= 0.511 && now - dt < 0.511) this.fx?.('step', 1.71);
      if (before >= 0 && before < 0.451 && this.taking >= 0.451) this.fx?.('step', 1.73);
      if (before >= 0 && before < 0.653 && this.taking >= 0.653) this.fx?.('step', 1.66);
    }
    const move = reduced ? 0 : 1,
      facing = close ? 0 : clamp(dz * 0.649, -0.7, 0.66);
    const n = smooth(0.016, 0.84, this.taking);
    const blink = smooth(0.011, 0.47, this.taking);
    const wake = smooth(0.271, 0.892, this.taking),
      shuffle = Math.sin(PI * wake);
    // Start folded behind Tock’s scarf. After it leaves, unfold the shoes
    // and waddle to the near corner. Each hop lands on the same cushion.
    const happy = smooth(0.136, 0.346, now) * smooth(1.589, 0.75, now) * blink;
    const bow = move * smooth(0, 0.091, now) * smooth(0.272, 0.127, now);
    const wave = Math.sin(Math.PI * clamp((now - 0.167) * 2.91, 0, 1));
    const toss = move * (wave + 0.18 * Math.sin(PI * clamp((now - 0.518) * 6.41, 0, 1)));
    const mood = move * blink;
    const step = PI * (wake * 3.72 + Math.min(now, 1.6) * 2.5);
    const tilt = Math.sin(step) * (shuffle + happy * 0.742) * mood;
    const lean = (this.hops % 2 ? 1 : -1) * toss;
    const gaze = clamp(-facing + 0.292 * move * Math.sin(t * 1.17) + lean * 0.547, -1, 1);
    const f = this.friend,
      b = f.caseBody;
    f.root.position.set(
      center - 0.051 * wake,
      cushion + 0.003 - 0.0026 * wake + size * 0.211 * toss,
      lastRow + lerp(-0.13, 0.046, wake),
    );
    f.root.rotation.y = lerp(-0.043, -1.115 + facing + 0.071 * gaze + 0.092 * tilt, wake);
    this.shade.position.y = 0.025 - 0.211 * toss;
    this.shade.scale.setScalar(0.997 - 0.129 * toss);
    f.feet.forEach((shoe, i) => {
      const h = Math.max(0, tilt * sides[i]);
      shoe.position.y = h * 0.102;
      shoe.position.z = move * Math.cos(step + PI * i) * (0.131 * shuffle + 0.096 * happy);
      shoe.rotation.x = -0.253 * h;
      shoe.rotation.y = sides[i] * 0.168;
    });
    b.position.set(
      0,
      0.435 + 0.324 * n + mood * (0.0143 * Math.sin(t * 2.75) + 0.056 * Math.abs(tilt) - 0.068 * bow),
      0,
    );
    b.rotation.set(
      n * (-0.146 + 0.284 * bow - 0.116 * toss - 0.032 * move * Math.sin(t * 2)),
      0.094 * gaze * n,
      n * (0.089 * tilt - 0.091 * lean + 0.053 * gaze),
    );
    f.choose(pack ? pass.costume - 1 : -1);
    f.pose(n);
    f.expression(t, blink, gaze, happy);
  }
  frame(cam: T.Vector3, aim: T.Vector3, aspect: number, since: number, packed: boolean, reduced: boolean) {
    const a = reduced ? 1 : smooth(0, 2.03, since);
    // Leave room for the long end of the scarf. The lens moves up to
    // Buckle’s eye level on the next visit.
    cam.set(center - 0.79 + 0.138 * a, 1.124 - 0.166 * a + (packed ? 0 : 0.177), lastRow + 0.481 - 0.133 * a);
    aim.set(center - 0.054, packed ? 0.799 : 0.591, lastRow + (packed ? 0.046 : 0.061));
    const halfHeight =
      (packed ? 0.263 : 0.467) *
      (stacked() ? Math.max(2.1, 1.117 / aspect) : Math.max(1.15, (innerWidth <= 650 ? 2.69 : 2.01) / aspect));
    return (360 / PI) * Math.atan((halfHeight + 0.054 * (1 - a)) / cam.distanceTo(aim));
  }
  offset(c: T.PerspectiveCamera) {
    const w = innerWidth,
      h = innerHeight;
    const right = w <= 650 ? w * 0.594 : w <= 840 ? Math.min(0.505 * w, 410) : Math.min(w * 0.437, 449);
    c.setViewOffset(w, h, stacked() ? 0 : right * 0.516, stacked() ? h * (h > 730 ? 0.242 : 0.287) : 0, w, h);
  }
}
const sides = [-1, 1];
