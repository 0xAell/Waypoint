import { InstancedMesh, Matrix4, Vector3, type Object3D } from 'three';
import { MADISON, FIFTH } from '../../manhattan/line';
type Road = { x: number; z: number; v: number; yaw: number };

/** Use the actual wading bird in front of a window. The geometry pass can
 * reorder instances on every draw, so a cached instance index is unsafe.
 * Stick to one adult across the cut, including while stopped. An avenue
 * without a visible adult keeps the regular street camera instead. */
export class FlockLens {
  private birds?: InstancedMesh;
  private at = new Vector3();
  private candidate = new Vector3();
  private basis = new Matrix4();
  private side = 1;
  private forward = 1;

  release() {
    this.birds = undefined;
  }

  open(scene: Object3D) {
    const flock = scene.getObjectByName('White flight');
    this.birds = flock instanceof InstancedMesh ? flock : undefined;
    this.at.set(0, -200, 0);
  }

  find(bus: Road) {
    const flock = this.birds;
    if (!flock?.parent || !flock.visible) return false;
    const first = this.at.y < -150;
    let best = first ? 58 ** 2 : 9 ** 2;
    let found = false;
    const ref = this.candidate.copy(this.at);
    for (let i = 0; i < flock.count; i++) {
      const m = this.basis;
      flock.getMatrixAt(i, m);
      if (Math.abs(m.getMaxScaleOnAxis() - 1.08) > 0.001) continue;
      const { 12: x, 13: y, 14: z, 10: axis } = m.elements;
      const dir = Math.sign(axis);
      const dx = x - (first ? bus.x : ref.x);
      const dz = z - (first ? bus.z : ref.z);
      const d = dx * dx + dz * dz;
      if (d >= best) continue;
      if (first) {
        // Skip a departing flock behind a waiting bus. A lead should
        // stay in the scene even at a red light on the low-detail preset.
        const relative = dir * 9.7 + Math.cos(bus.yaw) * bus.v;
        if (Math.abs(dz + 4.68 * relative) > 59) continue;
        const street = Math.abs(x - FIFTH) < Math.abs(x - MADISON) ? FIFTH : MADISON;
        this.side = Math.sign(x - street) || 1;
        this.forward = dir || 1;
      }
      this.at.set(x, y, z);
      best = d;
      found = true;
    }
    return found;
  }

  follow(eye: Vector3, aim: Vector3, t: number) {
    eye.set(this.side * (3.95 - 1.99 * t), 1.037 - 0.809 * t, this.forward * (2.94 + t * 0.74)).add(this.at);
    aim.set(-this.side * (0.71 - t * 0.56), 0.054, -this.forward * (0.519 - t * 0.482)).add(this.at);
  }
}
