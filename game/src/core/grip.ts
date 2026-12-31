import * as T from 'three';
import { clamp01 } from './math.ts';

export interface DragControl {
  readonly held:boolean;
  move(x:number,y:number):boolean;
  release(cancel:boolean):void;
}

/** A hinge or slide has a real starting and ending point. Project both
 * before the stroke. A sideways swipe still pans, a tap still clicks. */
export class Grip implements DragControl {
  private fraction=0;
  private readonly dx:number;
  private readonly dy:number;
  private readonly length:number;
  held=false;
  constructor(a:T.Vector3,b:T.Vector3, private readonly set:(t:number)=>void,
    private readonly drop:(value:number,cancel:boolean)=>void) {
    this.dx=(b.x-a.x)*innerWidth*.5;
    this.dy=(a.y-b.y)*innerHeight*.5;
    this.length=Math.hypot(this.dx,this.dy);
  }
  move(x:number,y:number){
    const travel=Math.hypot(x,y);
    if(!this.held && travel<7)return true;
    const distance=(x*this.dx+y*this.dy)/Math.max(.1,this.length);
    if(!this.held && (distance<travel*.56||this.length<3))return false;
    this.held=true;
    this.fraction=clamp01(distance/Math.max(27,this.length));
    this.set(this.fraction);
    return true;
  }
  release(cancel:boolean){
    if(this.held)this.drop(this.fraction,cancel);
  }
}

/** Test the handle itself, including a little extra reach for fingertips.
 * The rest of a piece of furniture remains a look surface. */
export function gripOn(camera:T.Camera,group:T.Object3D,pointer:PointerEvent,
  start:T.Vector3,end:T.Vector3,radius:number){
  start.applyMatrix4(group.matrixWorld);
  if(start.distanceToSquared(camera.position)>4.67)return false;
  start.project(camera);
  if(Math.abs(start.z)>1)return false;
  const x=(1+start.x)*innerWidth/2,y=(1-start.y)*innerHeight/2;
  if(Math.hypot(pointer.clientX-x,pointer.clientY-y)>radius+(pointer.pointerType==='touch'?10:0))return false;
  end.applyMatrix4(group.matrixWorld).project(camera);
  return true;
}
