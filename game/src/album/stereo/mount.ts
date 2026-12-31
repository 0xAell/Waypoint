import * as T from 'three';
import { lastTread, walkFloor as floor } from '../../bus/aisle-fit';
import { smooth, wrapAngle } from '../../core/math';
import { boardwalk, type Boardwalk } from '../../arcade/hall';
import { FloorJoin } from '../../arcade/through';
import { depthWeight, entranceZ } from '../../arcade/entrance';
import { StereoFace } from './face';
import { Jukebox } from './cabinet';
import { vestibule } from './vestibule';
import type { AlbumFrame } from '../types';

const edge = lastTread,
  width = 2.363,
  height = 2.253;
export const rearPost = {x:width/2-.104, z:edge-.155};
const rollIn = 6.9;
const angles = new T.Euler(0, 0, 0, 'YXZ');
const cabin = new T.Quaternion();
const gaze = new T.Quaternion();
const home = new T.Vector3();

/** Both sides share one physical path, expressed in metres from the first print.
 * Local Z increases to the back of the coach and decreases down the street. */
export const aisleOrigin = entranceZ + edge;
export const walkFloor = floor;
export class RearAisle {
  readonly dial = new StereoFace();
  private readonly texture = new T.CanvasTexture(this.dial.canvas);
  readonly machine = new Jukebox(this.texture);
  private hall?: Boardwalk;
  private readonly join=new FloorJoin(width,height);
  readonly opening=new T.Group();
  // One warm practical at the last pair of seats. Keep it attached to
  // the coach. Turning around mustn't turn the light on or off.
  private readonly readingLamp=new T.PointLight('#ffddaf',3.68,3.85,1.58);
  private walk?:T.PerspectiveCamera;
  private drawing=false;
  private aboard=true;
  private gap=Infinity;
  private shift=0;
  private autoReturn=false;
  private distance=0;
  private readonly path=new T.Matrix4();
  private readonly align=new T.Quaternion();
  private readonly point=new T.Vector3();
  private readonly cross=new T.Plane(new T.Vector3(0,0,1),-edge);
  private readonly localRay=new T.Ray();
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
  walkWhenReady=false;
  private back=0;
  private direction=0;
  private bias=0;
  private readonly from=new T.Vector3();
  private readonly fromRotation=new T.Quaternion();
  private fromFov=65;
  get showing() {
    return this.age >= 0;
  }

  constructor(private parent: T.Group) {
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.opening.rotation.y = Math.PI;
    this.opening.position.set(0, floor + height / 2, edge);
    this.opening.name = 'Last row · open aisle to Lantern Arcade';
    this.opening.visible = false;
    this.opening.add(this.sill.woodwork);
    this.readingLamp.name='Last reading light';
    this.readingLamp.position.set(.025,2.205,edge-.344);
    parent.add(this.opening,this.readingLamp);
    this.update(null, true);
  }
  reveal(hold = false, cam?:T.PerspectiveCamera) {
    this.age = 0;
    this.distance=0;
    this.held = hold;
    this.back = hold && cam && !this.still ? 0 : 1;
    this.direction=1;
    this.autoReturn=!hold;
    this.bias=0;
    if(cam && !this.back) {
      const body=this.parent.parent!;
      this.from.copy(cam.position).applyMatrix4(this.matrix.copy(body.matrixWorld).invert());
      this.fromRotation.copy(body.getWorldQuaternion(cabin)).invert().multiply(cam.quaternion);
      this.fromFov=cam.fov;
      // An exterior film shot has no walkable path to the back row.
      if(Math.abs(this.from.x)>1.2||Math.abs(this.from.z)>5||this.from.y>2.65)this.back=1;
    }
  }
  requestWalk(cam:T.PerspectiveCamera) {
    // A tap as the camera settles toward the window should turn back
    // from that exact angle. A turn already in progress can continue.
    if(!this.showing||this.direction<0)this.reveal(true,cam);
    this.walkWhenReady=true;
  }
  resumeTour() { this.held=false;this.autoReturn=true; }
  dismiss(ease=false) {
    this.walkWhenReady=false;
    if(ease && this.showing && !this.still){
      this.held=false;
      this.age=3.9+(1-this.back)*(rollIn-3.9);
      this.direction=-1;
      this.autoReturn=false;
      return;
    }
    this.age=-1;
    this.held=false;
    this.back=0;
  }
  get ready(){return this.showing&&this.back>.97}
  advance(dt:number, aboard:boolean, freeze:boolean, clock:number) {
    this.hall?.clock.set(clock);
    if(!aboard){this.dismiss();return}
    if(!this.showing||freeze)return;
    if(this.direction>0 && this.back<1) {
      this.back=Math.min(1,this.back+dt/1.45);
      return;
    }
    if(this.held)this.age=Math.min(3.65,this.age+dt);
    else this.age+=dt*(this.direction<0&&!this.autoReturn?1.65:1);
    if(this.direction>0)this.distance=smooth(0,3.65,this.age);
    if(this.age>=rollIn)this.dismiss();
    else if(this.age>3.9&&!this.still) {
      this.direction=-1;
      this.back=(rollIn-this.age)/(rollIn-3.9);
    }
  }
  pose(cam:T.PerspectiveCamera) {
    if(!this.showing)return;
    const narrow=smooth(1.43,.56,cam.aspect);
    const approach=this.still?.55:this.distance;
    const t=1-this.back, homeward=smooth(0,1,t);
    const body=this.parent.parent!;
    body.getWorldQuaternion(cabin);
    let far=cam.fov;
    if(this.direction>0&&this.back<1) {
      home.copy(this.from);gaze.copy(this.fromRotation);far=this.fromFov;
    } else {
      home.copy(cam.position).applyMatrix4(this.matrix.copy(body.matrixWorld).invert());
      gaze.copy(cabin).invert().multiply(cam.quaternion);
    }
    const pitch=-.058;
    const bearing=Math.PI+.096+.091*narrow;
    angles.setFromQuaternion(gaze,'YXZ');
    // Choose the short arc once, then unwrap each update relative to it.
    const delta=wrapAngle(angles.y-bearing);
    this.bias+=wrapAngle(delta-this.bias);
    const arc=smooth(.06,.49,t)*(1-smooth(.57,1,t));
    const runner=smooth(.28,.97,t);
    this.local.set(
      T.MathUtils.lerp(-.074-.006*narrow,home.x,runner),
      T.MathUtils.lerp(1.77+.065*narrow,home.y,homeward)+.303*arc,
      T.MathUtils.lerp(edge-2.04+approach*.41-.13*narrow,home.z,smooth(0,.63,t))-.155*arc,
    );
    cam.position.copy(this.local).applyMatrix4(body.matrixWorld);
    angles.set(T.MathUtils.lerp(pitch,angles.x,homeward),bearing+this.bias*homeward,angles.z*homeward);
    cam.quaternion.copy(cabin).multiply(gaze.setFromEuler(angles));
    cam.fov=T.MathUtils.lerp(63+narrow*29,far,homeward);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }
  update(frame: AlbumFrame | null, reduced: boolean, dt=0) {
    this.frame = frame;
    this.still = reduced;
    const visible = (this.machine.root.visible && (this.opening.visible || !!this.walk)) || !!this.dial.canvas.closest?.('dialog[open]');
    if (this.dial.paint(frame, reduced,visible)) this.texture.needsUpdate = true;
    this.machine.panel.step(this.dial.selection,dt,reduced);
  }
  get promenade() {
    if (!this.hall) {
      this.hall = boardwalk();
      this.hall.install(this.machine.root,this.machine.panel);
    }
    return this.hall;
  }
  /** Map the same lens to either coordinate frame, including coach roll. */
  private basis(shift=0) {
    // Preparing a frame updates the suspension before the district traversal.
    // Sample all the way to the coach root, even after a long outdoor walk.
    this.parent.updateWorldMatrix(true,false);
    this.path.copy(this.parent.matrixWorld).multiply(this.matrix.makeRotationY(Math.PI).setPosition(0,floor,aisleOrigin+shift));
    this.align.setFromRotationMatrix(this.path);
  }
  departure(cam:T.PerspectiveCamera) {
    this.basis();
    const at=cam.position.clone().applyMatrix4(this.matrix.copy(this.path).invert());
    const rot=new T.Euler().setFromQuaternion(this.align.invert().multiply(cam.quaternion),'YXZ');
    return { x:at.x,y:at.y,z:at.z,yaw:rot.y,pitch:rot.x,roll:rot.z,fov:cam.fov };
  }
  follow(cam:T.PerspectiveCamera,walk:T.PerspectiveCamera,shift:number){
    this.shift=shift;
    this.basis(shift);
    cam.position.copy(walk.position).applyMatrix4(this.path);
    cam.quaternion.copy(this.align).multiply(walk.quaternion);
    cam.fov=walk.fov;cam.aspect=walk.aspect;
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  }
  prepare(cam:T.PerspectiveCamera,dt:number,aboard:boolean,walk?:T.PerspectiveCamera) {
    this.walk=walk;
    if(!walk)this.shift=0;
    this.opening.visible=this.drawing=false;
    if(!aboard)return;
    const model=this.parent.matrixWorld;
    this.local.copy(cam.position).applyMatrix4(this.matrix.copy(model).invert());
    const gap=walk?walk.position.z-entranceZ-this.shift:edge-this.local.z;
    this.gap=gap;
    this.aboard=gap>=0;
    if(walk&&this.aboard) {
      this.box.min.z=edge-.015;
      this.box.max.z=edge+.15;
      this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(model);
      if(!this.frustum.setFromProjectionMatrix(this.matrix).intersectsBox(this.box))return;
    }
    this.box.max.z=edge+.01;
    if(!walk&&(gap<.02||Math.abs(this.local.x)>1.22||this.local.y>2.73||this.local.y<floor))return;
    this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(model);
    if(!this.frustum.setFromProjectionMatrix(this.matrix).intersectsBox(this.box)&&!walk)return;
    this.opening.visible=true;
    this.drawing=true;
    if(walk)return;
    this.basis();
    const c=this.eye;
    c.position.copy(cam.position).applyMatrix4(this.matrix.copy(this.path).invert());
    c.quaternion.copy(this.align.invert()).multiply(cam.quaternion);
    c.aspect=cam.aspect;c.fov=cam.fov;
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
    const hall=this.promenade;
    hall.locate(0);
    hall.bays.arrange(hall.order(this.frame?.number),0);
    hall.sky.move(dt,-entranceZ,entranceZ,this.still);
  }
  get joined(){return this.drawing}
  // The final depth samples use the near camera's clip range. At the
  // floor joint itself the far half has a flat depth value, so give
  // screen-space contact shadows less weight as the eye approaches it.
  // Lighting, geometry and parallax are always drawn at full intensity.
  get depthEye(){return this.aboard ? undefined : this.walk}
  get depthWeight(){return depthWeight(this.gap)}
  draw(renderer:T.WebGLRenderer,street:T.Scene,cam:T.PerspectiveCamera) {
    this.join.draw(renderer,street,cam,this.promenade.scene,this.walk??this.eye,
      this.opening.matrixWorld,entranceZ+this.shift,height,this.aboard);
  }
  inSight(camera:T.PerspectiveCamera) {
    if(!this.opening.visible)return false;
    const p=this.machine.front.getWorldPosition(this.point).project(this.eye);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1)return false;
    return this.hit(camera,(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2,[])==='radio';
  }
  hit(camera:T.PerspectiveCamera,x:number,y:number,glass:T.Object3D[]) {
    if(!this.opening.visible)return;
    this.cursor.set(2*x/innerWidth-1,1-2*y/innerHeight);
    this.ray.setFromCamera(this.cursor,camera);
    const ray=this.localRay.copy(this.ray.ray).applyMatrix4(this.matrix.copy(this.parent.matrixWorld).invert());
    const at=ray.intersectPlane(this.cross,this.point);
    if(!at||Math.abs(at.x)>width/2||at.y<floor||at.y>floor+height)return;
    this.ray.far=Math.min(2.65,at.distanceTo(ray.origin));
    if(this.ray.intersectObjects(glass,false)[0])return;
    return this.promenade.hit(this.eye,this.cursor.x,this.cursor.y)?'radio':'arcade';
  }
  dispose() {
    this.hall?.remove(this.machine.root);
    this.machine.dispose();
    this.sill.dispose();
    this.opening.removeFromParent();
    this.readingLamp.removeFromParent();
    this.readingLamp.dispose();
    this.join.dispose();
    this.texture.dispose();
  }
}
