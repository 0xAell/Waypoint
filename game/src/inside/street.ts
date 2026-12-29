import * as T from 'three';
import type { Game } from '../game';

// A driver's-eye insert in the luggage HUD. The two scenes share a clock,
// while the bodywork and every pane of the coach stay untouched.
export class StreetView {
  private readonly street = new T.PerspectiveCamera(43, 2, 0.16, 420);
  private readonly clearColor = new T.Color();
  // The view on the luggage round is of the running, full-size road scene.
  showStreet(renderer: T.WebGLRenderer, game: Game, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const camera = this.street,
      b = game.bus;
    const pos = b.toWorld(1.55, 5.75, 14.9),
      aim = b.toWorld(0, 1.4, -7.5);
    camera.position.set(pos.x, pos.y, pos.z);
    camera.lookAt(aim.x, aim.y, aim.z);
    if (camera.aspect !== r.width / r.height) {
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    }
    const shadows = renderer.shadowMap.needsUpdate;
    const clear = renderer.autoClear;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(this.clearColor);
    const y = innerHeight - r.bottom;
    try {
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setClearColor(game.sky.fog.color, 1);
      renderer.clear(true, true, false);
      game.pavement.withoutReflection(() => renderer.render(game.scene, camera));
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
      renderer.setClearColor(this.clearColor, alpha);
      renderer.autoClear = clear;
      renderer.shadowMap.needsUpdate = shadows;
    }
  }
}
