import * as T from 'three';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';

// The two lighting rigs stay separate. Draw both directly at display resolution
// from one viewpoint. The depth buffer, including handrails and riders in
// front of the last row, determines visibility. No picture on the end wall.
export interface ThroughView {
  draw(renderer:T.WebGLRenderer, street:T.Scene, camera:T.PerspectiveCamera):void;
}
export class LinePass extends RenderPass {
  aisle?: ThroughView;
  override render(...args:Parameters<RenderPass['render']>) {
    if(!this.aisle)return super.render(...args);
    const [renderer,,buffer]=args;
    renderer.setRenderTarget(this.renderToScreen?null:buffer);
    this.aisle.draw(renderer,this.scene,this.camera as T.PerspectiveCamera);
  }
}

/**
 * The bus and its continuation share an eye, a scale and a floor. Put a
 * depth sample only where a ray actually passes the end of the coach.
 * Clamping a rectangular mesh's four vertices to the camera near plane
 * breaks when two are behind the eye. At a grazing angle that replaced
 * half the view. Here neither lens ever changes, even at exactly z = 0.
 */
export class FloorJoin {
  private readonly section = new T.Scene();
  private readonly space = new T.Matrix4();
  private readonly boundary = new T.Plane();
  private readonly planes = [this.boundary];
  private readonly depth = new T.ShaderMaterial({
    colorWrite: false,
    uniforms: {
      eye: {value: this.space},
      size: {value: new T.Vector2()},
      direction: {value: 1},
    },
    vertexShader: `
      uniform mat4 eye;
      varying vec3 ray;
      void main() {
        vec2 slope = position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        ray = mat3(eye) * vec3(slope, -1.);
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform mat4 eye;
      uniform mat4 projectionMatrix;
      uniform vec2 size;
      uniform float direction;
      varying vec3 ray;
      void main() {
        float crossed = -ray.z * direction;
        if(crossed <= .0000001) discard;
        float d = max(.000001, eye[3].z * direction) / crossed;
        if(any(greaterThan(abs(eye[3].xy + d * ray.xy), size))) discard;
        gl_FragDepth = clamp(.5 + .5 * (projectionMatrix[3][2] / d - projectionMatrix[2][2]), 0., 1.);
        gl_FragColor = vec4(0.);
      }`,
  });
  private readonly geometry = new T.PlaneGeometry(2, 2);
  constructor(width: number, height: number) {
    this.depth.uniforms.size.value.set(width / 2, height / 2);
    const section = new T.Mesh(this.geometry, this.depth);
    section.frustumCulled = false;
    this.section.add(section);
  }

  draw(renderer: T.WebGLRenderer, street: T.Scene, bus: T.PerspectiveCamera, hall: T.Scene, walk: T.PerspectiveCamera,
       sill: T.Matrix4, edge: number, height: number, aboard: boolean) {
    const near = aboard ? street : hall, camera = aboard ? bus : walk;
    const auto = renderer.autoClear, background = near.background;
    const shadow = renderer.shadowMap.needsUpdate, update = renderer.shadowMap.autoUpdate;
    const clips = renderer.clippingPlanes;
    try {
      renderer.autoClear = false;
      renderer.clear();
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = !aboard && shadow;
      if (aboard) {
        renderer.render(hall, walk);
        this.space.copy(sill);
      } else {
        // From the counter we see the *inside* of the coach, including
        // its real passengers and passing street. Cull the outer boot.
        this.boundary.normal.set(0, 0, 1);
        this.boundary.constant = 0;
        this.boundary.applyMatrix4(sill);
        renderer.clippingPlanes = this.planes;
        renderer.render(street, bus);
        renderer.clippingPlanes = clips;
        this.space.makeTranslation(0, height * .5, edge);
      }
      this.space.invert().multiply(camera.matrixWorld);
      this.depth.uniforms.direction.value = aboard ? 1 : -1;
      renderer.clearDepth();
      renderer.render(this.section, camera);
      renderer.shadowMap.needsUpdate = aboard && shadow;
      if (background instanceof T.Color) near.background = null;
      renderer.render(near, camera);
    } finally {
      near.background = background;
      renderer.clippingPlanes = clips;
      renderer.autoClear = auto;
      renderer.shadowMap.autoUpdate = update;
    }
  }
  dispose() { this.geometry.dispose(); this.depth.dispose(); }
}
