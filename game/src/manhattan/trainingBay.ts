import * as T from 'three';
import { Builder, canvasTexture, matte } from '../core/builder';
import { clamp } from '../core/math';
import { BUS, type BusPhysics } from '../bus/physics';
import { dock, elevation } from './line';
import { stations } from './shunting';
import type { Route } from '../world/route';

const orange = '#ec5a17',
  bands = '#fff5cf',
  rubber = '#24272b';
export function delineator(paddle: boolean) {
  const parts = new Builder();
  parts.box(0.38, 0.041, 0.38, rubber, [0, 0.021, 0]);
  parts.box(0.35, 0.019, 0.35, '#454445', [0, 0.049, 0]);
  const strips = [0.055, 0.296, 0.41, 0.452, 0.565, 0.666];
  const radius = (h: number) => 0.161 - 0.185 * h;
  for (let i = 1; i < strips.length; i++) {
    const a = strips[i - 1],
      b = strips[i];
    parts.cyl(radius(b), radius(a), b - a, i % 2 ? orange : bands, [0, (a + b) / 2, 0], undefined, 16);
  }
  parts.cyl(0.041, 0.041, 0.021, rubber, [0, 0.668, 0]);
  if (paddle) {
    parts.cyl(0.022, 0.022, 0.675, '#66615e', [0, 1.005, 0], undefined, 12);
    parts.box(0.342, 0.405, 0.047, rubber, [0, 1.249, 0]);
  }
  return parts.mesh(matte, true);
}

function tag(text: string) {
  const map = canvasTexture(128, 160, (g, w, h) => {
    g.fillStyle = '#ffc341';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 6;
    g.strokeStyle = g.fillStyle = '#171e20';
    g.strokeRect(6, 6, w - 12, h - 12);
    g.textAlign = 'center';
    g.font = '900 106px sans-serif';
    g.fillText(text, w / 2, 104);
    g.font = '800 20px sans-serif';
    g.fillText(text === 'A' ? 'FRONT' : 'REAR', w / 2, 135);
  });
  return new T.Mesh(new T.PlaneGeometry(0.325, 0.389), new T.MeshBasicMaterial({ map }));
}
export type Cone = {
  mesh: T.Mesh;
  at: T.Vector3;
  fallen: boolean;
  lean: number;
  tilt: T.Vector3;
  hit: number;
};
/** Breakaway rubber foot markers. No iron collider across the live lane.
 * They tip about the base on contact rather than throwing the coach back. */
export class TrainingBay {
  readonly root = new T.Group();
  private posts: Cone[] = [];
  private tags: ReturnType<typeof tag>[] = [];
  private circles: T.Mesh;
  private marks: T.Mesh;
  private shapes = [delineator(false), delineator(true)];
  private turn = new T.Quaternion();
  constructor(route: Route, origin: number) {
    this.root.name = 'Operator school • curb lane';
    const p = route.offset(origin, dock(route, origin));
    const chalk = new Builder(),
      foot = new Builder();
    const paint = (s: number, color: string) => {
      const z = p.z + s;
      const y = elevation(z) + 0.063;
      chalk.box(2.91, 0.005, 0.205, color, [p.x, y, z]);
      for (const side of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          const at = z + i * 0.48;
          chalk.box(0.204, 0.006, 0.105, color, [p.x + side * 1.35, elevation(at) + 0.063, at]);
        }
      }
      for (let k = -3; k <= 3; k++) chalk.box(0.168, 0.004, 0.049, '#373635', [p.x + k * 0.421, y + 0.004, z]);
    };
    const a = stations.a + BUS.length / 2,
      b = stations.b - BUS.length / 2;
    for (const s of [a, -8.83, -14.8, -20.8, -25.68, b]) {
      const tall = s === a || s === b;
      const cone = this.shapes[+tall].clone(),
        x = p.x + 1.855,
        z = p.z + s;
      cone.position.set(x, elevation(z) + 0.038, z);
      if (tall) {
        const plate = tag(s === a ? 'A' : 'B');
        plate.position.set(0, 1.249, s === a ? -0.025 : 0.025);
        if (s === a) plate.rotateY(Math.PI);
        this.tags.push(plate);
        cone.add(plate);
      }
      foot.cyl(0.25, 0.25, 0.004, '#3a3431', [x, cone.position.y + 0.005, z], undefined, 16);
      this.posts.push({ mesh: cone, at: cone.position.clone(), fallen: false, lean: 0, tilt: new T.Vector3(), hit: 0 });
      this.root.add(cone);
    }
    paint(a, '#ffcd41');
    paint(b, '#ffcd41');
    this.circles = foot.mesh(matte, false);
    this.marks = chalk.mesh(matte, false);
    this.root.add(this.marks, this.circles);
  }
  step(dt: number, b: BusPhysics, reduced: boolean) {
    return deflect(this.posts, this.turn, dt, b, reduced);
  }
  reset() {
    for (const post of this.posts) {
      post.mesh.position.copy(post.at);
      post.mesh.quaternion.identity();
      post.fallen = false;
      post.lean = post.hit = 0;
    }
  }
  dispose() {
    this.root.removeFromParent();
    for (const mesh of this.tags) {
      mesh.material.map?.dispose();
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
    for (const mesh of [this.circles, this.marks, ...this.shapes]) mesh.geometry.dispose();
  }
}

export function deflect(posts: Cone[], turn: T.Quaternion, dt: number, b: BusPhysics, reduced: boolean) {
  const cs = Math.cos(b.yaw),
    sn = Math.sin(b.yaw);
  let count = 0;
  for (const post of posts) {
    const { mesh, at } = post;
    const dx = at.x - b.x,
      dz = at.z - b.z;
    if (!post.fallen) {
      if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue;
      const x = cs * dx - sn * dz,
        z = sn * dx + cs * dz;
      if (Math.hypot(x - clamp(x, -b.hx, b.hx), z - clamp(z, -b.hz, b.hz)) > 0.153) continue;
      post.fallen = true;
      // Fold with the bumper and stay out of the running lane.
      const forward = b.v >= 0 ? 1 : -1;
      post.tilt.set(-cs * forward, 0, sn * forward - 0.16).normalize();
      count++;
    }
    if (post.hit >= 1) continue;
    post.hit = reduced ? 1 : Math.min(1, post.hit + dt * (3.4 + 0.23 * Math.abs(b.v)));
    const q = post.hit;
    post.lean = 1.425 * (1 - Math.pow(1 - q, 3)) + Math.sin(q * 14) * 0.196 * (1 - q);
    turn.setFromAxisAngle(post.tilt, post.lean);
    mesh.quaternion.copy(turn);
    mesh.position.y = at.y + Math.sin(post.lean) * 0.19;
  }
  return count;
}
