import * as T from 'three';
import type { Sound } from '../core/audio';
import { arcadeX, depth } from './entrance';
import type { ArcadeLine } from './itinerary';
import { NightTea } from './tea';
import { LendingDesk } from './lending';

function box(x:number,y:number,z:number,w:number,h:number,d:number){
  return new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d));
}

/** Both counter mats have local axes aligned to the curved joinery.
 * Cast in that frame so that the visible width, depth and working edge
 * follow each counter. Never take a touch meant for a drawer below. */
export class CounterService {
  readonly root = new T.Group();
  readonly tea = new NightTea();
  readonly desk = new LendingDesk();
  private readonly handles = [
    {fixture:this.tea,parts:[box(-.129,.179,0,.452,.358,.315),box(.201,.073,0,.336,.146,.322)]},
    {fixture:this.desk,parts:[box(-.091,.145,0,.411,.29,.372),box(-.293,.281,.052,.206,.244,.113)]},
  ];
  private readonly ray=new T.Raycaster();
  private readonly touch=new T.Vector2();
  private readonly local=new T.Ray();
  private readonly inverse=new T.Matrix4();
  private readonly point=new T.Vector3();
  private inUse=false;
  constructor(){
    this.root.add(this.tea.root,this.desk.root);
    this.root.position.set(arcadeX,0,-depth);
  }
  find(camera:T.PerspectiveCamera,u:number,v:number){
    this.ray.setFromCamera(this.touch.set(u,v),camera);
    if(this.ray.ray.direction.y>-.11)return;
    for(const {fixture,parts} of this.handles){
      this.local.copy(this.ray.ray).applyMatrix4(this.inverse.copy(fixture.root.matrixWorld).invert());
      for(const part of parts){
        if(this.local.intersectBox(part,this.point)&&this.point.distanceToSquared(this.local.origin)<2.49)
          return fixture;
      }
    }
  }
  grip(cam:T.PerspectiveCamera,pointer:PointerEvent,sound:Sound,stop:()=>void){
    const hold=()=>{this.inUse=true;stop()};
    return this.tea.grip(cam,pointer,sound,hold)??this.desk.grip(cam,pointer,sound,hold);
  }
  use(unit:NightTea|LendingDesk,sound:Sound){
    this.inUse=true;
    unit.start(sound);
  }
  clear(){
    this.tea.clear();
    this.desk.clear();
    this.inUse=false;
  }
  step(dt:number,sound:Sound,reduced:boolean,line:ArcadeLine,metres:number){
    if(!this.inUse)return;
    if(metres>18){this.clear();return}
    this.tea.step(dt,sound,reduced);
    this.desk.step(dt,sound,reduced,line);
  }
}
