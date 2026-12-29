import * as T from 'three';
import type { Game } from '../game';
import type { Interior } from './town';
import { aisleX, frontWall, lastRow } from './layout';

const coachX = aisleX(frontWall),
  reverse = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);

// The walking scene and street have opposite forward axes. Render just the
// neighbouring street from the same eye point, omitting the parked vehicle.
// This three-sided backdrop stands outside the coach. The glass remains the
// ordinary clear material shared with the station scene.
export class Curbside {
  private target = new T.WebGLRenderTarget(4, 4);
  private camera = new T.PerspectiveCamera(60, 1, 0.23, 390);
  private previous = new T.Matrix4();
  private frame = new T.Matrix4();
  private surround = new T.Group();
  private fresh = true;
  constructor() {
    const material = new T.ShaderMaterial({
      uniforms: { street: { value: this.target.texture } },
      side: T.DoubleSide,
      vertexShader: `varying vec4 screen;
        void main(){
          screen=projectionMatrix*modelViewMatrix*vec4(position,1.0);
          gl_Position=screen;
        }`,
      fragmentShader: `uniform sampler2D street;
        varying vec4 screen;
        void main(){
          gl_FragColor=texture2D(street,screen.xy/screen.w*0.5+0.5);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const start = lastRow - 1.24,
      end = frontWall + 0.21;
    for (const side of [-1, 1]) {
      const wall = new T.Mesh(new T.PlaneGeometry(end - start, 4.82), material);
      wall.position.set(coachX + side * 1.438, 1.445, (start + end) * 0.5);
      wall.rotation.y = Math.PI / 2;
      this.surround.add(wall);
    }
    const front = new T.Mesh(new T.PlaneGeometry(2.884, 4.82), material);
    front.position.set(coachX, 1.445, end);
    this.surround.add(front);
    this.surround.name = 'parked-street';
    this.surround.visible = false;
  }
  forget() { this.fresh = true; }

  render(renderer: T.WebGLRenderer, game: Game, world: Interior, eco: boolean) {
    const eye = world.camera;
    const use =
      game.freeDrive &&
      !game.tour &&
      eye.position.z > 9.3 &&
      ['walk', 'sheet', 'aside', 'seat', 'moss', 'gazette', 'hatbox', 'flower', 'visor'].includes(world.view);
    world.bus.station.visible = !use;
    this.surround.visible = use;
    if (!use) {
      this.fresh = true;
      return;
    }
    if (!this.surround.parent) world.bus.root.add(this.surround);
    const car = game.model;
    const cam = this.camera;
    const p = eye.position;
    // The twelve walking rows fit in the full length of the vehicle.
    // Anchor the cab at its front axle and the back seats over the engine.
    cam.position.set(coachX - p.x, car.floorY + p.y, -5.48 + (frontWall - p.z) * 0.912);
    car.body.updateWorldMatrix(true, false);
    cam.position.applyMatrix4(car.body.matrixWorld);
    car.body.getWorldQuaternion(cam.quaternion);
    cam.quaternion.multiply(reverse).multiply(eye.quaternion);
    cam.aspect = eye.aspect;
    cam.fov = eye.fov;
    const window = eye.view;
    if (window?.enabled)
      cam.setViewOffset(
        window.fullWidth,
        window.fullHeight,
        window.offsetX,
        window.offsetY,
        window.width,
        window.height,
      );
    else if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.frame.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const longEdge = eco ? 512 : 864;
    const w = Math.round(longEdge * Math.min(1, cam.aspect)),
      h = Math.round(longEdge * Math.min(1, 1 / cam.aspect));
    // When the player is reading or has stopped walking, reuse the last
    // view. The parked simulation clock is intentionally stationary.
    if (
      !this.fresh &&
      w === this.target.width &&
      h === this.target.height &&
      this.frame.elements.every((a, i) => Math.abs(a - this.previous.elements[i]) < 0.0001)
    )
      return;
    this.target.setSize(w, h);
    const last = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.needsUpdate;
    const visible = car.root.visible;
    try {
      renderer.shadowMap.needsUpdate = false;
      car.root.visible = false;
      renderer.setRenderTarget(this.target);
      renderer.clear();
      game.pavement.withoutReflection(() => renderer.render(game.scene, cam));
      this.previous.copy(this.frame);
      this.fresh = false;
    } finally {
      car.root.visible = visible;
      renderer.setRenderTarget(last);
      renderer.shadowMap.needsUpdate = shadows;
    }
  }
}
