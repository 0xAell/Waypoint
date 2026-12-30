import * as T from 'three';
import { deck } from '../../bus/saloon';
import { smooth } from '../../core/math';
import { boardwalk, type Boardwalk } from '../../arcade/hall';
import { entranceZ } from '../../arcade/entrance';
import { StereoFace } from './face';
import { Jukebox } from './cabinet';
import { vestibule } from './vestibule';
import type { AlbumFrame } from '../types';

const edge = 4.764,
  width = 2.363,
  height = 2.253;
const floor = deck + 0.012;
const rollIn = 6.9;
const angles = new T.Euler(0, 0, 0, 'YXZ');
const cabin = new T.Quaternion();
const gaze = new T.Quaternion();
const home = new T.Vector3();

/** The aisle opens directly into the walking scene. Project the visible
 * portion against the terminal cross-section of the bus. The off-axis
 * frustum gives a seated passenger and a standing one different sightlines
 * without letting any of the larger interior show from the street. */
export class RearAisle {
  readonly dial = new StereoFace();
  private readonly texture = new T.CanvasTexture(this.dial.canvas);
  readonly machine = new Jukebox(this.texture);
  private hall?: Boardwalk;
  private readonly target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false });
  private readonly finish = new T.MeshBasicMaterial({ map: this.target.texture, fog: false });
  readonly opening = new T.Mesh(new T.PlaneGeometry(width, height), this.finish);
  readonly eye = new T.PerspectiveCamera(63, 1, 0.03, 180);
  private readonly sill = vestibule(width, height);
  private readonly ray = new T.Raycaster();
  private readonly cursor = new T.Vector2();
  private readonly matrix = new T.Matrix4();
  private readonly frustum = new T.Frustum();
  private readonly local = new T.Vector3();
  private readonly box = new T.Box3(
    new T.Vector3(-width / 2, floor, edge - 0.01),
    new T.Vector3(width / 2, floor + height, edge + 0.01),
  );
  private frame: AlbumFrame | null = null;
  private still = true;
  private age = -1;
  private held = false;
  private elapsed = 0;
  private last = new T.Vector3(0, 0, 100);
  get showing() {
    return this.age >= 0;
  }

  constructor(private parent: T.Group) {
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.target.texture.colorSpace = T.SRGBColorSpace;
    this.opening.rotation.y = Math.PI;
    this.opening.position.set(0, floor + height / 2, edge);
    this.opening.name = 'Last row · open aisle to Lantern Arcade';
    this.opening.visible = false;
    this.opening.add(this.sill.woodwork);
    parent.add(this.opening);
    this.update(null, true);
  }
  reveal(hold = false) {
    this.age = 0;
    this.held = hold;
  }
  resumeTour() {
    this.held = false;
  }
  dismiss() {
    this.age = -1;
    this.held = false;
  }
  advance(dt: number, aboard: boolean, freeze: boolean) {
    if (!aboard) {
      this.dismiss();
      return;
    }
    if (this.showing && !freeze) {
      this.age = this.held ? Math.min(3.65, this.age + dt) : this.age + dt;
      if (this.age >= rollIn) this.dismiss();
    }
  }
  pose(cam: T.PerspectiveCamera) {
    if (!this.showing) return;
    const narrow = smooth(1.43, 0.56, cam.aspect);
    const walk = this.still ? 0.55 : smooth(0, 3.65, this.age);
    const t = this.held || this.still ? 0 : T.MathUtils.clamp((this.age - 3.9) / (rollIn - 3.9), 0, 1);
    const homeward = smooth(0, 1, t);
    const arc = smooth(0.16, 0.58, t) * (1 - smooth(0.71, 1, t));
    const body = this.parent.parent!;
    body.getWorldQuaternion(cabin);
    home.copy(cam.position).applyMatrix4(this.matrix.copy(body.matrixWorld).invert());
    const far = cam.fov;
    const pitch = -0.021;
    // Back down the centre aisle before sliding into the window seat.
    // Turning around a local vertical axis keeps the horizon level and
    // avoids sweeping the lens through another passenger's head.
    this.local.set(
      T.MathUtils.lerp(0.055 + 0.18 * narrow, home.x, smooth(0.51, 0.969, t)),
      T.MathUtils.lerp(1.57 + 0.11 * narrow, home.y, homeward) + 0.415 * arc,
      T.MathUtils.lerp(edge - 2.13 + walk * 0.48 - 0.25 * narrow, home.z, smooth(0, 0.56, t)) - 0.321 * arc,
    );
    cam.position.copy(this.local).applyMatrix4(body.matrixWorld);
    gaze.copy(cabin).invert().multiply(cam.quaternion);
    angles.setFromQuaternion(gaze, 'YXZ');
    angles.set(
      T.MathUtils.lerp(pitch, angles.x, smooth(0.34, 1, t)),
      T.MathUtils.lerp(Math.PI, angles.y, smooth(0.085, 1, t)),
      angles.z * homeward,
    );
    cam.quaternion.copy(cabin).multiply(gaze.setFromEuler(angles));
    cam.fov = T.MathUtils.lerp(65 + narrow * 34, far, homeward);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }
  update(frame: AlbumFrame | null, reduced: boolean) {
    this.frame = frame;
    this.still = reduced;
    if (this.dial.paint(frame, reduced)) this.texture.needsUpdate = true;
  }
  get promenade() {
    if (!this.hall) {
      this.hall = boardwalk();
      this.hall.install(this.machine.root);
    }
    return this.hall;
  }
  prepare(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, dt: number, aboard: boolean, eco: boolean) {
    const plane = this.opening;
    plane.visible = false;
    if (!aboard) return;
    const model = this.parent.matrixWorld;
    this.local.copy(cam.position).applyMatrix4(this.matrix.copy(model).invert());
    const gap = edge - this.local.z;
    if (gap < 0.055 || Math.abs(this.local.x) > 1.22 || this.local.y > 2.73 || this.local.y < floor) return;
    this.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(model);
    if (!this.frustum.setFromProjectionMatrix(this.matrix).intersectsBox(this.box)) return;
    plane.visible = true;
    const quality = eco ? 640 : 1024;
    const size = gap > 5 ? 320 : gap > 2.4 ? 512 : quality;
    this.elapsed += dt;
    if (
      this.target.width === size &&
      this.last.distanceToSquared(this.local) < 0.000001 &&
      this.elapsed < 1 / (eco ? 24 : 48)
    )
      return;
    this.last.copy(this.local);
    this.target.setSize(size, size);
    const c = this.eye;
    const x = -this.local.x,
      y = this.local.y - floor;
    c.position.set(x, y, entranceZ + gap);
    c.quaternion.identity();
    // The bus threshold IS the near clipping plane, so objects behind the
    // observer or on the bus side of the join can never cross the aisle.
    c.near = gap;
    c.projectionMatrix.makePerspective(-width / 2 - x, width / 2 - x, height - y, -y, gap, c.far);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld(true);
    const hall = this.promenade;
    hall.locate(0);
    hall.bays.arrange(hall.order(this.frame?.number), 0);
    hall.sky.move(Math.min(0.1, this.elapsed), -entranceZ, entranceZ, this.still);
    this.elapsed = 0;
    const previous = renderer.getRenderTarget();
    const automatic = renderer.autoClear;
    const shadows = renderer.shadowMap.autoUpdate;
    try {
      renderer.autoClear = true;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(this.target);
      renderer.render(hall.scene, c);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.autoUpdate = shadows;
      renderer.autoClear = automatic;
    }
  }
  /** Keyboard interaction follows the same projection and hit test as a tap. */
  inSight(camera: T.PerspectiveCamera) {
    if (!this.opening.visible || !this.showing) return false;
    const { width, height } = this.opening.geometry.parameters;
    const p = this.machine.front.getWorldPosition(new T.Vector3()).project(this.eye);
    p.set(p.x * width / 2, p.y * height / 2, 0).applyMatrix4(this.opening.matrixWorld).project(camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1) return false;
    return this.hit(camera, (1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2, []) === 'radio';
  }
  hit(camera: T.PerspectiveCamera, x: number, y: number, glass: T.Object3D[]) {
    this.cursor.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    this.ray.setFromCamera(this.cursor, camera);
    this.ray.far = 12;
    const tail = this.opening.visible && this.ray.intersectObject(this.opening, false)[0];
    this.ray.far = 2.65;
    const monitor = this.ray.intersectObjects(glass, false)[0];
    if (monitor && (!tail || monitor.distance < tail.distance)) return;
    if (!tail || !tail.uv) return;
    return this.promenade.hit(this.eye, tail.uv.x * 2 - 1, tail.uv.y * 2 - 1) ? 'radio' : 'arcade';
  }
  dispose() {
    this.hall?.remove(this.machine.root);
    this.machine.dispose();
    this.sill.dispose();
    this.opening.removeFromParent();
    this.opening.geometry.dispose();
    this.finish.dispose();
    this.target.dispose();
    this.texture.dispose();
  }
}
