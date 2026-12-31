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

const plane=new T.Plane(), clip=new T.Vector4(), corner=new T.Vector4();
const projection=new T.Matrix4();

// Tilt just the distant half's near clip to the floor seam. This removes
// the closed exterior of the coach when looking back, whilst keeping its
// live passengers, moving streets, screens and driver exactly in place.
function beyond(renderer:T.WebGLRenderer, scene:T.Scene, eye:T.PerspectiveCamera, boundary:T.Plane) {
  plane.copy(boundary).applyMatrix4(eye.matrixWorldInverse);
  const p=eye.projectionMatrix, e=p.elements;
  projection.copy(p);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,Math.min(-.001,plane.constant));
  corner.set(Math.sign(clip.x)/e[0], Math.sign(clip.y)/e[5], -1, 1/eye.far);
  clip.multiplyScalar(2/Math.max(.0001,clip.dot(corner)));
  e[2]=clip.x; e[6]=clip.y; e[10]=clip.z+1; e[14]=clip.w;
  eye.projectionMatrixInverse.copy(p).invert();
  try { renderer.render(scene,eye); }
  finally {
    p.copy(projection);
    eye.projectionMatrixInverse.copy(p).invert();
  }
}

export class FloorJoin {
  private readonly section=new T.Scene();
  // Within the last centimetre the camera's normal near clip would chop
  // this cross-section diagonally. Clamp only the written depth; keep the
  // exact x/y projection so the exterior bulkhead cannot flash through.
  private readonly depth=new T.ShaderMaterial({
    colorWrite:false,side:T.DoubleSide,
    vertexShader:`void main(){
      vec4 v=projectionMatrix*modelViewMatrix*vec4(position,1.);
      v.z=max(-.999*v.w,v.z);
      gl_Position=v;
    }`,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  });
  private readonly mask:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private readonly cut=new T.Plane();
  private readonly inverse=new T.Matrix4();
  private readonly offset=new T.Vector3();
  private readonly cornerRay=new T.Vector3();
  private readonly rays=new T.Matrix4();

  // Once the entire view lies beyond the last trim, the near side no
  // longer contributes even one pixel. Check all four frustum corners.
  private clearSight(camera:T.PerspectiveCamera,aboard:boolean) {
    const eye=this.offset;
    if(Math.abs(eye.z)>.25)return false;
    this.rays.multiplyMatrices(this.inverse,camera.matrixWorld);
    const p=camera.projectionMatrix.elements;
    for(const x of [-1,1])for(const y of [-1,1]){
      const d=this.cornerRay.set(x/p[0],y/p[5],-1).transformDirection(this.rays);
      if((aboard?d.z:-d.z)>=-.001)return false;
      const t=-eye.z/d.z;
      if(Math.abs(eye.x+t*d.x)>.98||Math.abs(eye.y+t*d.y)>.89)return false;
    }
    return true;
  }

  constructor(width:number,height:number) {
    this.mask=new T.Mesh(new T.PlaneGeometry(width,height),this.depth);
    this.mask.matrixAutoUpdate=false;
    this.mask.frustumCulled=false;
    this.section.add(this.mask);
  }
  draw(renderer:T.WebGLRenderer, street:T.Scene, bus:T.PerspectiveCamera, hall:T.Scene, walk:T.PerspectiveCamera,
       sill:T.Matrix4, edge:number, height:number, aboard:boolean) {
    const near=aboard?street:hall, camera=aboard?bus:walk;
    const auto=renderer.autoClear, background=near.background;
    const shadow=renderer.shadowMap.needsUpdate;
    const update=renderer.shadowMap.autoUpdate;
    try {
      renderer.autoClear=false;
      renderer.clear();
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=!aboard&&shadow;
      this.cut.normal.set(0,0,-1);
      this.cut.constant=edge;
      if(!aboard){this.cut.constant=0;this.cut.applyMatrix4(sill).negate();}
      beyond(renderer,aboard?hall:street,aboard?walk:bus,this.cut);
      renderer.clearDepth();
      // Write the depth of the open cross-section, never a colour surface.
      if(aboard)this.mask.matrix.copy(sill);
      else this.mask.matrix.makeTranslation(0,height*.5,edge);
      const local=this.offset.copy(camera.position).applyMatrix4(this.inverse.copy(this.mask.matrix).invert());
      if(this.clearSight(camera,aboard))return;
      if(Math.abs(local.z)<.001)this.mask.matrix.multiply(this.inverse.makeTranslation(0,0,(aboard?-1:1)*.001));
      this.mask.matrixWorldNeedsUpdate=true;
      renderer.render(this.section,camera);
      renderer.shadowMap.needsUpdate=aboard&&shadow;
      if(background instanceof T.Color)near.background=null;
      renderer.render(near,camera);
    } finally {
      near.background=background;
      renderer.autoClear=auto;
      renderer.shadowMap.autoUpdate=update;
    }
  }
  dispose(){this.mask.geometry.dispose();this.depth.dispose()}
}
