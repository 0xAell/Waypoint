import * as T from 'three';
import type { Sound } from '../core/audio';
import { approach, clamp, damp, smooth } from '../core/math';
import { finderM, finderX } from './floorplan';
import { span, type Stroll } from './itinerary';

const east=-Math.PI/2;
const lunarYaw=-Math.atan2(.738,1),lunarPitch=Math.atan2(.318,Math.hypot(.738,1));

/** One eye, including at full magnification. Walk to the instrument,
 * lean in, then turn its two bearings. The magnified houses, moon and
 * passing traffic are still the ones outside the opening. */
export class Observer {
  private yaw=lunarYaw;
  private pitch=lunarPitch;
  private aim=lunarYaw;
  private height=lunarPitch;
  private field=27;
  private zoom=27;
  private reached=false;
  private lift=0;
  private readonly target:number;
  private readonly fork:T.Object3D;
  private readonly tube:T.Object3D;
  private readonly pose=new T.Quaternion();
  private readonly back=new T.Vector3();
  leaving=false;
  constructor(instrument:T.Group,bay:number,private sound:Sound){
    this.target=bay*span+finderM;
    this.fork=instrument.getObjectByName('Azimuth')!;
    this.tube=instrument.getObjectByName('Elevation')!;
  }
  clear(){
    this.fork.rotation.y=east;
    this.tube.rotation.x=0;
  }
  centre(){
    this.aim=lunarYaw;
    this.height=lunarPitch;
    this.zoom=27;
  }
  turn(yaw:number,down:number) {
    const gain=this.field/61;
    this.aim=clamp(this.aim+yaw*gain,-2.845,-.325);
    this.height=clamp(this.height-down*gain,-.662,.826);
  }
  focus(delta:number) {
    this.zoom=clamp(this.zoom+delta*.036,12.4,34);
  }
  guide(t:Stroll,dt:number,still:boolean) {
    const dm=this.target-t.metres;
    const goal=finderX-.752;
    if(!this.reached&&!this.leaving&&Math.abs(dm)<.038&&Math.abs(goal-t.side)<.043
        &&Math.abs(t.speed)+Math.abs(t.lateral)<.29){
      this.reached=true;
      this.sound.fx('gear',.684);
    }
    this.lift=approach(this.lift,this.leaving||!this.reached?0:1,still?1:dt/(this.leaving?.964:1.065));
    if(this.leaving||this.reached)return {along:0,across:0};
    // Reach the opening before moving off the centre runner. Turning
    // around the last armrest on a diagonal would go through the post.
    const aim=T.MathUtils.lerp(1.252,goal,smooth(2.211,1.073,Math.abs(dm)));
    return {along:clamp(dm*.826,-.566,.566),across:clamp((aim-t.side)*1.048,-.85,.85)};
  }
  get done(){return this.leaving&&this.lift<=0}
  apply(cam:T.PerspectiveCamera,dt:number,still:boolean){
    if(!this.lift)return;
    const k=still?1:1-Math.exp(-dt*13.5);
    this.yaw=T.MathUtils.lerp(this.yaw,this.aim,k);
    this.pitch=T.MathUtils.lerp(this.pitch,this.height,k);
    this.field=still?this.zoom:damp(this.field,this.zoom,10,dt);
    const span=smooth(.346,1,this.lift), contact=smooth(0,.569,this.lift);
    this.fork.rotation.y=T.MathUtils.lerp(east,this.yaw,span);
    this.tube.rotation.x=this.pitch*span;
    // The eyepiece itself drives the world-space pose. Keep the last
    // 9 cm between the cornea and the leather edge on both axes.
    this.tube.getWorldQuaternion(this.pose);
    this.tube.localToWorld(this.back.set(0,0,.384));
    cam.position.lerp(this.back,contact);
    cam.quaternion.slerp(this.pose,contact);
    // A portrait phone frames the top and bottom of the eye cup. On
    // landscape displays the leather falls at its left and right edges.
    const field=Math.min(34,this.field*(1+.245*smooth(1.06,.55,cam.aspect)));
    cam.fov=T.MathUtils.lerp(cam.fov,field,smooth(.012,.918,this.lift));
    cam.updateProjectionMatrix();
  }
}
