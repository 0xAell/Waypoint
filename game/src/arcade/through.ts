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
  // Submit both views to the driver's parallel compiler before the first
  // draw needs the result. Booking every material, including those behind
  // us or miles away, would delay the view and waste program memory.
  private warmed?: T.WebGLInfo;
  private queue(renderer:T.WebGLRenderer, scene:T.Scene, camera:T.PerspectiveCamera) {
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld();
    const clip = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const visible = new T.Group();
    scene.traverseVisible(o => {
      if (o.children.length || !o.layers.test(camera.layers)) return;
      if (!(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points)) return;
      if (!Array.isArray(o.material) && !o.material.visible) return;
      if (o.frustumCulled && !clip.intersectsObject(o)) return;
      // A borrowed list of leaf drawables only. Never reparent a mesh
      // or include a second copy of one of the scene's lights.
      visible.children.push(o);
    });
    renderer.compile(visible,camera,scene);
  }

  private readonly section = new T.Scene();
  private readonly space = new T.Matrix4();
  private readonly boundary = new T.Plane();
  private readonly cut = new T.Vector4();
  private readonly far = new T.Vector4();
  private readonly original = new T.Matrix4();
  private readonly inverse = new T.Matrix4();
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

  /** See the coach from its open end. The first crossing used to request
   * a second clipped shader for every street material and stall right as
   * the last row passed the eye. Instead use the same oblique projection
   * as the river reflections. Only change the depth row for the far pass.
   * The other two rows stay identical, down to the shared edge pixel. */
  private coach(renderer:T.WebGLRenderer, street:T.Scene, bus:T.PerspectiveCamera, sill:T.Matrix4) {
    const plane=this.boundary;
    plane.normal.set(0,0,1);
    plane.constant=0;
    plane.applyMatrix4(sill).applyMatrix4(bus.matrixWorldInverse);
    // Right at the shoulder a pure oblique cut goes through the eye.
    // Combine it with the ordinary near plane for the last few cm. Both
    // half spaces retain the floor and rails beyond the joint. Keeping
    // the depth scale prevents fine seat trim from fighting for pixels.
    const distance=Math.max(0,-plane.constant);
    const support=Math.max(0,1-distance/bus.near);
    const n=plane.normal;
    const cut=this.cut.set(n.x,n.y,n.z-support,-Math.max(bus.near,distance));
    this.far.set(Math.sign(cut.x),Math.sign(cut.y),1,1).applyMatrix4(bus.projectionMatrixInverse);
    const reach=cut.dot(this.far);
    if(reach<=.000001)return;
    cut.multiplyScalar(2/reach);
    this.original.copy(bus.projectionMatrix);
    this.inverse.copy(bus.projectionMatrixInverse);
    const a=bus.projectionMatrix.elements;
    try {
      a[2]=cut.x;a[6]=cut.y;a[10]=cut.z+1;a[14]=cut.w;
      bus.projectionMatrixInverse.copy(bus.projectionMatrix).invert();
      renderer.render(street,bus);
    } finally {
      bus.projectionMatrix.copy(this.original);
      bus.projectionMatrixInverse.copy(this.inverse);
    }
  }

  draw(renderer: T.WebGLRenderer, street: T.Scene, bus: T.PerspectiveCamera, hall: T.Scene, walk: T.PerspectiveCamera,
       sill: T.Matrix4, edge: number, height: number, aboard: boolean) {
    if (this.warmed !== renderer.info) {
      this.warmed = renderer.info;
      if (renderer.extensions.has('KHR_parallel_shader_compile')) {
        this.queue(renderer,hall,walk);
        this.queue(renderer,street,bus);
      }
    }
    const near = aboard ? street : hall, camera = aboard ? bus : walk;
    const auto = renderer.autoClear, background = near.background;
    const shadow = renderer.shadowMap.needsUpdate, update = renderer.shadowMap.autoUpdate;
    try {
      renderer.autoClear = false;
      renderer.clear();
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = !aboard && shadow;
      if (aboard) {
        renderer.render(hall, walk);
        this.space.copy(sill);
      } else {
        this.coach(renderer,street,bus,sill);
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
      renderer.autoClear = auto;
      renderer.shadowMap.autoUpdate = update;
    }
  }
  dispose() { this.geometry.dispose(); this.depth.dispose(); }
}
