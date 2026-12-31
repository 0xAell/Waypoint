import * as T from 'three';
import { Walker } from '../inside/quays';
import { Pip } from '../inside/pip';
import { clamp, damp, smooth, wrapAngle } from '../core/math';
import type { Input } from '../core/input';
import type { Sound } from '../core/audio';
import type { AlbumFrame } from '../album/types';
import { mark } from '../album/symbols';
import { byNumber } from '../waypoint/radio';
import { ArcadeLine, Stroll, span } from './itinerary';
import { boardwalk } from './hall';
import { cabinetX, cabinetZ, entranceZ } from './entrance';
import './promenade.css';

export interface WalkPose {
  x:number; y:number; z:number;
  yaw:number; pitch:number; roll:number; fov:number;
}
export interface MusicPass {
  through(pose:WalkPose):void;
  line():ArcadeLine;
  tune():void;
  windowSeat():void;
  frame():AlbumFrame|null;
}

export const rideControls = (gallery: boolean) => `
<div class="arc-ride">
  <button type="button" data-do="arc-menu" aria-controls="arc-drawer" aria-expanded="false" aria-label="Ride controls" title="Ride controls">
    ${mark('menu')}
  </button>
  <div id="arc-drawer" class="arc-drawer" role="group" aria-label="Ride controls" hidden>
    <div class="arc-edge">
      <button type="button" data-do="arc-seat" title="Return to a window seat · Esc">${mark('seat')} <span>Window seat</span></button>
      ${gallery ? `<button type="button" data-do="market">${mark('steps')} <span>Clock Market</span></button>` : ''}
    </div>
    ${gallery ? `<div class="arc-track">
      <div class="arc-board"><small></small><strong></strong></div>
      <div class="arc-steps">
        <button type="button" data-do="prior-bay" aria-label="Walk to the previous print">${mark('left')}</button>
        <button type="button" data-do="stroll" title="Toggle automatic walk · Space"><span></span></button>
        <button type="button" data-do="next-bay" aria-label="Walk to the next print">${mark('right')}</button>
      </div>
    </div>` : ''}
  </div>
</div>`;

export class LanternArcade {
  private readonly hall=boardwalk();
  readonly scene=this.hall.scene;
  readonly camera=new T.PerspectiveCamera(57,1,.04,180);
  private walker=new Walker(()=>this.sound.fx('step',.94+.065*Math.sin(this.walker.stride)));
  private actor=new Pip(this.scene);
  private sky=this.hall.sky;
  private bays=this.hall.bays;
  private route!:ArcadeLine;
  private trail=new Stroll();
  private label='';
  private clock=0;
  private pan=0;
  private pitch=0;
  private player?:MusicPass;
  private get(s:string){return this.parent.querySelector<HTMLElement>(s)!}
  private next='';
  private lyric?:HTMLElement;
  private board?:HTMLElement;
  private stroll?:HTMLButtonElement;
  constructor(private input:Input,private sound:Sound, private parent:HTMLElement) {}

  private start?:WalkPose;
  private headingBack=false;
  private elapsed=0;
  private resumeAt?:number;
  private readonly view=new T.Matrix4();
  private readonly frustum=new T.Frustum();
  private readonly coach=new T.Box3(new T.Vector3(-1.23,0,entranceZ-.01),new T.Vector3(1.23,2.32,entranceZ+.01));
  get shift(){return this.trail.bay*span}
  get nearBus(){
    const t=this.trail;
    if(t.bay<0||t.bay>4)return false;
    // The nearest face must remain eligible inside the lens near distance.
    if(-t.metres>=entranceZ-.125)return true;
    const z=entranceZ+t.bay*span;
    this.coach.min.z=z-.025;this.coach.max.z=z+.12;
    this.view.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
    return this.frustum.setFromProjectionMatrix(this.view).intersectsBox(this.coach);
  }
  enter(ride:MusicPass,reduced:boolean,from?:WalkPose) {
    if(this.player!==ride){
      this.route=ride.line();
      this.resumeAt=undefined;
    }
    this.player=ride;
    this.headingBack=false;
    this.elapsed=0;
    this.start=from;
    this.trail=new Stroll();
    const t=this.trail;
    if(from){
      t.side=from.x;
      t.offset=-from.z;
    } else if(this.resumeAt!==undefined) {
      t.bay=this.resumeAt;
    }
    t.auto=!reduced||!!from;
    this.walker.reset({x:t.side,z:-t.offset});
    this.walker.angle=0;
    this.pan=from?wrapAngle(from.yaw):0;
    this.pitch=from?.pitch??0;
    this.input.resetLook();
    this.input.lookX=this.pan;
    this.input.lookY=-this.pitch;
    this.label=this.next='';
    this.lyric=this.get('.arc-lyric');
    this.board=this.get('.arc-board');
    this.stroll=this.get('[data-do=stroll]') as HTMLButtonElement;
    this.actor.root.visible=this.actor.shadow.visible=true;
    this.actor.dress(false,true);
    this.actor.root.rotation.y=0;
    this.update(0,reduced);
  }
  restoreGaze(){
    this.input.lookX=this.pan;
    this.input.lookY=-this.pitch;
  }
  leave(){
    if(this.trail.bay>0)this.resumeAt=this.trail.bay;
    this.actor.root.visible=this.actor.shadow.visible=false;
    this.lyric=this.board=this.stroll=undefined;
    this.input.clear();
  }
  action(key:string){
    const t=this.trail;
    const wasReturning=this.headingBack;
    this.headingBack=false;
    switch(key){
      case 'stroll':
        if(wasReturning||t.auto||t.target!==undefined)t.stop();
        else {t.auto=true;this.input.resetLook()}
        break;
      case 'prior-bay':
      case 'next-bay':
        if(key==='prior-bay'&&(t.target??t.bay)<=0){this.walkHome();break;}
        t.to(Math.max(0,(t.target??t.bay)+(key==='prior-bay'?-1:1)));
        this.input.resetLook();
        break;
      case 'centre':this.input.resetLook();break;
    }
  }
  private walkHome(){
    this.trail.stop();
    this.headingBack=true;
    this.input.lookX=this.pan<0?-Math.PI:Math.PI;
    this.input.lookY=.075;
  }
  // Only the cabinet at the threshold has a record selector. The walk
  // recentres for rendering, so measure reach in unwrapped metres.
  useCabinet() {
    const t = this.trail;
    const dx=cabinetX-t.side,dz=cabinetZ+t.metres;
    if (Math.hypot(dx,dz)<=4.25 && -dx*Math.sin(this.pan)-dz*Math.cos(this.pan)>0) {
      this.player?.tune();
    }
  }
  tap(x:number,y:number){
    if (this.hall.hit(this.camera, x/innerWidth*2-1, 1-2*y/innerHeight)) return this.player?.tune();
    if(Math.cos(this.pan)<-.36){this.walkHome();return}
    const bay=this.bays.tap(this.camera,x,y);
    if(bay!==undefined&&bay>=0) {
      this.headingBack=false;
      // Look at the print. A zero is the entrance exhibit, not a miss.
      this.trail.to(bay);
      this.input.resetLook();
      this.input.lookX=.78;
    } else if(y>innerHeight*.33)this.action('stroll');
  }
  private controls(f:AlbumFrame|null){
    const t=this.trail;
    const moving=t.auto||t.target!==undefined||this.headingBack;
    const label=t.bay+'.'+moving;
    if(this.label!==label) {
      this.label=label;
      const n=this.route.at(t.bay);
      const rec=byNumber.get(n)!;
      const place=(t.bay<0?'West ':'East ')+String(t.bay<0?-t.bay:t.bay+1).padStart(2,'0');
      this.board!.dataset.track=String(n);
      this.board!.querySelector('small')!.textContent='Lantern Arcade  ·  '+place;
      this.board!.querySelector('strong')!.textContent=rec.place;
      this.stroll!.querySelector('span')!.textContent=moving?'Stop walking':'Keep walking';
      const previous=this.get('[data-do=prior-bay]');
      previous.title=t.bay<=0?'Walk back to the bus':'Walk to the previous print';
      previous.setAttribute('aria-label',previous.title);
      this.stroll!.setAttribute('aria-pressed',String(moving));
    }
    const words=f?.cue?.text??'';
    if(this.next!==words){
      this.lyric!.textContent=this.next=words;
      this.lyric!.hidden=!words;
    }
  }

  update(dt:number,reduced:boolean):WalkPose|undefined {
    const p=this.walker,t=this.trail;
    const {throttle,reverse,steer}=this.input.controls();
    const travel=throttle-reverse;
    if(travel||steer)this.headingBack=false;
    this.elapsed+=dt;
    const start=this.start;
    const blend=start?smooth(0,1.5,this.elapsed):1;
    const a=wrapAngle(this.input.lookX-this.pan), tilt=clamp(-this.input.lookY,-.84,.81);
    this.pan+=a*(reduced?1:1-Math.exp(-12*dt));
    this.pitch=reduced?tilt:damp(this.pitch,tilt,12,dt);

    // Walk in the direction of the gaze. The same measured stride carries
    // the eye along the runner, across the seam and back to the last row.
    const c=Math.cos(this.pan), s=Math.sin(this.pan);
    if(t.auto&&Math.cos(this.input.lookX)<-.12)t.stop();
    const oriented=this.input.dragging||Math.abs(this.input.lookX-(start?wrapAngle(start.yaw):0))>.012;
    const forward=travel*c-steer*s, right=-steer*c-(oriented?travel*s:0);
    const distance=t.metres+entranceZ;
    const pace=.41+.32*smooth(.4,3,distance)+(this.input.running?.21:0);
    const guide=this.headingBack?-.48*smooth(.1,.9,-c):forward*pace;
    if(this.headingBack || travel || steer)t.stop();
    const {moved,crossed}=t.advance(dt,guide,right*pace,true,this.headingBack);
    const here=t.metres+entranceZ;
    // Marble promenade fans out from the narrow runner. Taper back into
    // its centreline on the return walk so both shoulders clear the rails.
    const open=smooth(-.52,1.46,here);
    const axis=-(.065+.104*smooth(.72,1.53,-here)*(1-smooth(2.12,2.64,-here)));
    const center=axis+(start?(start.x-axis)*(1-blend):0);
    t.side=clamp(t.side,center-.11-1.57*open,center+.11+1.57*open);
    if(crossed)this.actor.root.position.z+=crossed*span;
    p.x=t.side; p.z=-t.offset;
    p.vz=-t.speed;p.vx=t.lateral;
    if(p.speed>.06)p.angle=Math.atan2(-p.vx,-p.vz);
    if(p.speed>.01)p.pace(Math.hypot(moved,p.vx*dt));
    this.clock+=dt;
    // Pip guides from a few paces ahead, never occupying the rider's eye.
    const guideIn=smooth(.18,2.52,here);
    this.actor.root.visible=this.actor.shadow.visible=guideIn>0;
    if(guideIn>0){
      p.x=T.MathUtils.lerp(2.96,t.side*.49+.28,guideIn);
      p.z-=3.75;
      this.actor.update(p,this.clock,dt,undefined,reduced);
      p.z+=3.75;p.x=t.side;
    }
    this.hall.locate(t.bay);
    this.bays.arrange(this.route,t.bay);
    this.sky.move(dt,t.metres,p.z,reduced);
    this.controls(this.player?.frame()??null);

    const cam=this.camera,ratio=innerWidth/Math.max(1,innerHeight);
    const seat=ratio<.95?91:73;
    const fov=T.MathUtils.lerp(seat,ratio<.89?80:64,smooth(-.8,2.7,here));
    cam.aspect=ratio;cam.fov=T.MathUtils.lerp(start?.fov??fov,fov,blend);
    cam.updateProjectionMatrix();
    const bob=reduced?0:Math.sin(p.stride*5.1)*.012*Math.min(1,p.speed*.6);
    cam.position.set(t.side,T.MathUtils.lerp(start?.y??1.615,1.615,blend)+bob,p.z);
    cam.rotation.set(this.pitch,this.pan,(start?.roll??0)*(1-blend),'YXZ');
    cam.updateMatrixWorld(true);
    if(dt>0&&here<-.44&&moved<0&&t.bay===0) {
      return {x:t.side,y:cam.position.y,z:-t.metres,yaw:this.pan,pitch:this.pitch,roll:0,fov:cam.fov};
    }
  }
}
