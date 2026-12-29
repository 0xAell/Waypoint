import * as T from 'three';

// Three draws instanced meshes as a single bound. One tree at either
// end of an avenue used to keep the entire grove on every small mirror.
// For a particular eye compact the live rows into a stable prefix, then
// put them back. No extra VAOs, shader variants or simulation state.
class Rows {
  private readonly saved: T.TypedArray;
  constructor(readonly attr: T.InstancedBufferAttribute) {
    this.saved = attr.array.slice();
  }
  private dirty(length: number) {
    const a = this.attr;
    a.clearUpdateRanges();
    a.addUpdateRange(0, length * a.itemSize);
    a.needsUpdate = true;
  }
  pack(order: Uint16Array, keep: number) {
    const { array, itemSize: w } = this.attr;
    this.saved.set(array);
    for (let i = 0; i < keep; i++) {
      const j = order[i];
      if (i !== j) array.copyWithin(i * w, j * w, j * w + w);
    }
    this.dirty(keep);
  }
  restore(n: number) {
    this.attr.array.set(this.saved);
    this.dirty(n);
  }
}
class SetOfDraws {
  private readonly order: Uint16Array;
  private readonly matrix = new T.Matrix4();
  private readonly sphere = new T.Sphere();
  private readonly rows: Rows[];
  private colour?: Rows;
  private used = 0;
  private dirty = false;
  private n = 0;
  constructor(
    readonly mesh: T.InstancedMesh,
    readonly pad: number,
  ) {
    const geo = mesh.geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    this.order = new Uint16Array(mesh.instanceMatrix.count);
    this.rows = [new Rows(mesh.instanceMatrix)];
    for (const attr of Object.values(geo.attributes)) {
      if (attr instanceof T.InstancedBufferAttribute) this.rows.push(new Rows(attr));
    }
  }
  show(eye: T.Camera, screen: T.Frustum, shade?: T.Frustum) {
    const m = this.mesh;
    if (!m.count || !m.visible || !m.layers.test(eye.layers)) return;
    for (let group = m.parent; group; group = group.parent) if (!group.visible) return;
    const s = this.sphere,
      bound = m.geometry.boundingSphere!;
    const shadow = m.castShadow ? shade : undefined;
    const world = m.matrixWorld;
    let keep = 0;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, this.matrix);
      s.copy(bound).applyMatrix4(this.matrix).applyMatrix4(world);
      s.radius += this.pad;
      if (screen.intersectsSphere(s) || shadow?.intersectsSphere(s)) this.order[keep++] = i;
    }
    if (keep === m.count) return;
    this.n = m.count;
    this.dirty = true;
    this.used = keep;
    if (!keep) {
      m.visible = false;
      return;
    }
    // Retain the original sort key, particularly for glass in rain.
    if (!m.boundingSphere) m.computeBoundingSphere();
    if (m.instanceColor && m.instanceColor !== this.colour?.attr) this.colour = new Rows(m.instanceColor);
    for (const row of this.rows) row.pack(this.order, keep);
    this.colour?.pack(this.order, keep);
    m.count = keep;
  }
  restore() {
    if (!this.dirty) return;
    const m = this.mesh;
    if (!this.used) m.visible = true;
    else {
      m.count = this.n;
      for (const row of this.rows) row.restore(this.n);
      this.colour?.restore(this.n);
    }
    this.dirty = false;
  }
}

export class ScreenBatches {
  enabled = true;
  private crop = new T.Frustum();
  private viewProjection = new T.Matrix4();
  private sets: SetOfDraws[] = [];
  constructor(scene: T.Scene, light: T.DirectionalLight) {
    scene.onBeforeRender = (renderer, _scene, camera) => {
      if (!this.enabled || !camera.layers.isEnabled(0)) return;
      this.crop.setFromProjectionMatrix(
        this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        camera.coordinateSystem,
        camera.reversedDepth,
      );
      const map = renderer.shadowMap;
      // An off-screen vehicle can still cast a visible shadow. Union the
      // light volume on the pass that actually refreshes the sun map.
      const shadow =
        map.enabled && (map.needsUpdate || map.autoUpdate) && light.castShadow && light.visible
          ? light.shadow
          : undefined;
      shadow?.updateMatrices(light);
      const cast = shadow?.getFrustum();
      for (const q of this.sets) q.show(camera, this.crop, cast);
    };
    scene.onAfterRender = () => this.restore();
  }
  add(mesh: T.InstancedMesh, pad = 0.063) {
    this.sets.push(new SetOfDraws(mesh, pad));
  }
  restore() {
    for (const q of this.sets) q.restore();
  }
}
