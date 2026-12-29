import { Box3, Frustum, Light, Matrix4, Mesh, InstancedMesh, SkinnedMesh, Object3D, Vector3 } from 'three';
import type { Interior } from './town';

// The passenger can see straight from the platform to the shops. Keep
// the ceiling, walls and floor on both sides of this generous opening.
const mouth = new Box3(new Vector3(-1.64, -0.31, 7.84), new Vector3(1.64, 3.39, 8.64));

/** Narrow the primary view only. Reflection cameras, souvenir prints,
 * interaction rays and the next frame always get the full set again. */
export class Sight {
  private turn = new Matrix4();
  private frame = new Frustum();
  private hidden: Object3D[] = [];
  private opaque: { part: Object3D; bounds: Box3 }[] = [];
  private town: Object3D[];
  private coach: Object3D[];
  private riders: Object3D[];

  constructor(
    private w: Interior,
    arch: Object3D,
    shared: Object3D[],
  ) {
    const { bus, scene, pip, moss, finch, linnet } = w;
    this.riders = [moss.root, finch.root, linnet.root];
    // Keep the same active lights on both banks of the water. Adding
    // one lamp as the camera turns would recompile every lit material.
    const keep = new Set([arch, bus.root, ...this.riders, pip.root, pip.shadow, ...shared]);
    const unlit = (o: Object3D) => !(o instanceof Light);
    this.town = scene.children.filter((o) => !keep.has(o) && unlit(o));
    // The station spire is visible over both rows of shops on narrow
    // screens, even if the arch itself is entirely off camera.
    this.coach = bus.root.children.filter((o) => o !== bus.station && unlit(o));
    // The largest opaque batches are fixed, already in world coordinates.
    // Don't apply the tighter test to moving parts or shadow casters.
    for (const part of bus.batches) {
      for (const obj of part.children) {
        if (
          !(obj instanceof Mesh) ||
          obj.castShadow ||
          obj instanceof InstancedMesh ||
          obj instanceof SkinnedMesh ||
          (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) < 3000
        )
          continue;
        obj.updateMatrix();
        if (!obj.matrix.equals(this.turn)) continue;
        obj.geometry.computeBoundingBox();
        const bounds = obj.geometry.boundingBox.clone().expandByScalar(0.045);
        this.opaque.push({ part: obj, bounds });
      }
    }
  }
  private hide(o: Object3D) {
    if (!o.visible) return;
    this.hidden.push(o);
    o.visible = false;
  }
  narrow() {
    const { camera } = this.w;
    const { x, y, z } = camera.position;
    this.turn.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frame.setFromProjectionMatrix(this.turn);
    for (const { part, bounds } of this.opaque) if (!this.frame.intersectsBox(bounds)) this.hide(part);
    if (z < 7.6 && !this.frame.intersectsBox(mouth)) {
      for (const o of this.coach) this.hide(o);
      for (const o of this.riders) this.hide(o);
    } else if (z > 15.14 && x > 1.32 && x < 3.84 && y > 0 && y < 2.39) {
      if (!this.frame.intersectsBox(mouth)) {
        for (const o of this.town) this.hide(o);
      } else {
        const dz = z - 8.22;
        // Project each resident's envelope back onto the arch plane.
        // Even a fully extended hand and the tallest hat fit inside.
        for (const { body, dot, shadow } of this.w.residents) {
          const p = body.root.position;
          const t = dz / (z - p.z);
          const mid = x + (p.x - x) * t;
          if (Math.abs(mid) > 1.76 + 2.5 * t) {
            this.hide(body.root);
            this.hide(dot);
            this.hide(shadow);
          }
        }
      }
    }
  }
  restore() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }
}
