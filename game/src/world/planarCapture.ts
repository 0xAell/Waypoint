import * as THREE from 'three';

/** Planar capture for wet asphalt or the visible side of the coach. The
 * main camera's projection may have a view offset (title or mobile). */
export class PlanarCapture {
  readonly image = new THREE.Matrix4();
  private view = new THREE.PerspectiveCamera();
  private target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  private plane = new THREE.Plane();
  private direction = new THREE.Vector3();
  private clip = new THREE.Vector4();
  private farCorner = new THREE.Vector4();
  private size = new THREE.Vector2();
  private at = NaN;
  private origin = new THREE.Vector3();
  private rotation = new THREE.Quaternion();
  private normal = new THREE.Vector3();
  private constant = 0;
  private projection = new THREE.Matrix4();

  private steady(eye: THREE.PerspectiveCamera, n: THREE.Vector3) {
    if (
      this.origin.distanceToSquared(eye.position) > 0.00072 ||
      Math.abs(this.rotation.dot(eye.quaternion)) < 0.99999912 ||
      this.normal.dot(n) < 0.999998 ||
      Math.abs(this.constant - this.plane.constant) > 0.006
    )
      return false;
    const a = this.projection.elements,
      b = eye.projectionMatrix.elements;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.001) return false;
    return true;
  }

  dispose() {
    this.target.dispose();
    this.forget();
  }

  forget() {
    this.at = NaN;
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    n: THREE.Vector3,
    point: THREE.Vector3,
    maxSize: number,
    exclude: THREE.Object3D,
    time = NaN,
  ) {
    const distance = this.plane.setFromNormalAndCoplanarPoint(n, point).distanceToPoint(camera.position);
    const last = this.at,
      elapsed = time - last;
    this.forget();
    if (distance < 0.1) return null;
    const size = renderer.getDrawingBufferSize(this.size);
    const scale = Math.min(0.56, maxSize / Math.max(size.x, size.y));
    const width = Math.max(1, Math.floor(size.x * scale)),
      height = Math.max(1, Math.floor(size.y * scale));
    // Preserve the projection that made the reflection. While parked,
    // slow raindrops still drift every frame but the street only needs
    // a new exposure at film cadence. A turn or close pass forces one.
    if (
      elapsed > 0 &&
      elapsed < 1 / 24 &&
      this.target.width === width &&
      this.target.height === height &&
      this.steady(camera, n)
    ) {
      this.at = last;
      return this.target.texture;
    }
    this.origin.copy(camera.position);
    this.rotation.copy(camera.quaternion);
    this.projection.copy(camera.projectionMatrix);
    this.normal.copy(n);
    this.constant = this.plane.constant;
    camera.updateMatrixWorld();
    const { view } = this;
    view.position.copy(camera.position).addScaledVector(n, -2 * distance);
    view.up.setFromMatrixColumn(camera.matrixWorld, 1).reflect(n);
    view.lookAt(camera.getWorldDirection(this.direction).reflect(n).add(view.position));
    view.updateMatrixWorld();
    view.projectionMatrix.copy(camera.projectionMatrix);
    const a = view.projectionMatrix.elements;
    a[8] *= -1;
    this.image.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);

    // Oblique near-plane clipping (Lengyel) rejects the part of the
    // scene behind the reflecting surface, such as terrain under a bridge.
    const plane = this.plane.applyMatrix4(view.matrixWorldInverse);
    const cut = this.clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const q = this.farCorner
      .set(Math.sign(cut.x), Math.sign(cut.y), 1, 1)
      .applyMatrix4(view.projectionMatrixInverse.copy(view.projectionMatrix).invert());
    if (cut.dot(q) < 0.001) return null;
    cut.multiplyScalar(2 / cut.dot(q));
    a[2] = cut.x;
    a[6] = cut.y;
    a[10] = cut.z + 1;
    a[14] = cut.w;
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();

    this.target.setSize(width, height);
    const prev = renderer.getRenderTarget();
    const shown = exclude.visible;
    exclude.visible = false;
    try {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, view);
      this.at = time;
    } finally {
      renderer.setRenderTarget(prev);
      exclude.visible = shown;
    }
    return this.target.texture;
  }
}
