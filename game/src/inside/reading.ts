import * as T from 'three';
import { clamp, smooth } from '../core/math';

/** x is local to the open book. Moving a finger by half a spread
 * turns one leaf. Releasing in the original half lets it fall back. */
export class Leaf {
  private held?: { id: number; x: number; y: number; u: number; from: boolean; angle: number };
  private flat = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private spot = new T.Vector3();
  private raycaster = new T.Raycaster();
  private inverse = new T.Matrix4();
  angle = 0;
  second = false;
  zoom = false;
  near = 0;
  constructor(private book: T.Group) {}
  reset() {
    this.cancel();
    this.angle = this.near = 0;
    this.zoom = this.second = false;
  }
  private at(e: PointerEvent, camera: T.PerspectiveCamera, local: T.Object3D) {
    this.raycaster.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    );
    return this.raycaster.ray.applyMatrix4(this.inverse.copy(local.matrixWorld).invert());
  }
  touches(e: PointerEvent, camera: T.PerspectiveCamera, head: T.Object3D, body: T.Group) {
    if (this.at(e, camera, head).intersectsSphere(new T.Sphere(new T.Vector3(), 0.127))) return true;
    return this.at(e, camera, body).intersectsBox(
      new T.Box3(new T.Vector3(-0.108, 0, -0.21), new T.Vector3(0.108, 0.192, 0.19)),
    );
  }
  grab(e: PointerEvent, camera: T.PerspectiveCamera) {
    if (this.held || !this.book.visible) return false;
    const p = this.at(e, camera, this.book).intersectPlane(this.flat, this.spot);
    if (!p || Math.abs(p.x) > 0.281 || Math.abs(p.z) > 0.188) return false;
    this.held = { id: e.pointerId, x: e.clientX, y: e.clientY, u: p.x, from: this.second, angle: this.angle };
    return true;
  }
  drag(e: PointerEvent, camera: T.PerspectiveCamera, reduced: boolean) {
    const a = this.held;
    if (!a || a.id !== e.pointerId) return;
    const p = this.at(e, camera, this.book).intersectPlane(this.flat, this.spot);
    if (p && !reduced) this.angle = clamp(a.angle + (a.u - p.x) / 0.312, 0, 1);
  }
  cancel(id?: number) {
    if (id === undefined || id === this.held?.id) this.held = undefined;
  }
  release(e: PointerEvent) {
    const a = this.held;
    if (!a || a.id !== e.pointerId) return;
    this.held = undefined;
    const d = e.clientX - a.x;
    if (Math.hypot(d, e.clientY - a.y) < 8) return a.from ? 0 : 1;
    const flick = Math.abs(d) > Math.min(innerWidth * 0.116, 62);
    const change = flick ? d < 0 : this.angle > 0.5;
    if (a.from !== change) return change ? 1 : 0;
  }
  tick(dt: number, reduced: boolean) {
    const settle = (a: number, target: boolean, speed: number) =>
      reduced ? Number(target) : clamp(a + dt * speed * (target ? 1 : -1), 0, 1);
    this.near = settle(this.near, this.zoom, 2.291);
    if (!this.held) this.angle = settle(this.angle, this.second, 1.225);
    return smooth(0, 1, this.angle);
  }
}
