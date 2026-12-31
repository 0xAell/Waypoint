import * as T from 'three';
import { approach, clamp, damp, lerp, smooth, wrapAngle } from '../core/math';

/** Bend down into reading distance, keeping the same lens, near plane,
 * physical title strips and gaze on the way back out. A zoom only changes
 * the field of view. No copy of the controls lives in front of the eye. */
export class RackView {
  private raised=0;
  private detail=0;
  private target=0;
  private pan=0;
  private tilt=0;
  private readonly anchor=new T.Vector3();
  private readonly bearing:number;
  private readonly duration:number;
  leaving=false;
  get done(){return this.leaving&&this.raised===0}

  constructor(cabinet:T.Object3D,camera:T.PerspectiveCamera){
    this.anchor.set(0,1.054,.951).applyMatrix4(cabinet.matrixWorld);
    const axis=new T.Vector3(0,0,1).transformDirection(cabinet.matrixWorld);
    this.bearing=Math.atan2(axis.x,axis.z);
    const angular=Math.abs(wrapAngle(camera.rotation.y-this.bearing));
    this.duration=Math.max(.64,.65*this.anchor.distanceTo(camera.position),angular*.66);
  }

  turn(yaw:number,down:number){
    if(this.leaving)return;
    this.pan=clamp(this.pan+yaw*(.69-.32*this.detail),-.39,.39);
    this.tilt=clamp(this.tilt-down*(.61-.26*this.detail),-.48,.42);
  }
  focus(delta:number){
    if(this.leaving)return;
    this.target=clamp(this.target-delta/370,-.36,1);
    if(this.target<=-.24)this.leaving=true;
  }
  apply(cam:T.PerspectiveCamera,dt:number,still:boolean) {
    const to=this.leaving?0:1;
    this.raised=still?to:approach(this.raised,to,dt/(this.duration*(this.leaving?.84:1)));
    if(this.raised<=0)return;
    const amount=smooth(0,1,this.raised);
    this.detail=still?this.target:damp(this.detail,this.target,13,dt);
    // Both ends of the keybed must stay in frame when the phone turns.
    const area=Math.max(1.131,.898/cam.aspect);
    const closer=lerp(.532,.603,smooth(.86,1.23,cam.aspect));
    const field=2*Math.atan(area*(1-closer*Math.max(0,this.detail))/1.932)*180/Math.PI;
    cam.fov=lerp(cam.fov,field,amount);
    cam.updateProjectionMatrix();
    cam.position.lerp(this.anchor,amount);
    cam.rotation.y+=wrapAngle(this.bearing+this.pan-cam.rotation.y)*amount;
    cam.rotation.x=lerp(cam.rotation.x,-.245-.075*this.detail+this.tilt,amount);
    cam.rotation.z*=1-amount;
  }
}
