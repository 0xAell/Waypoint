import * as T from 'three';
import { Walker } from '../inside/quays';
import { clamp, damp, smooth, wrapAngle } from '../core/math';
import { aisleLens, aislePace, bob, type Stride } from '../core/stride.ts';
import type { Input } from '../core/input';
import type { Sound } from '../core/audio';
import type { Change } from '../album/stereo/mechanism';
import type { AlbumFrame } from '../album/types';
import { mark } from '../album/symbols';
import { byNumber } from '../waypoint/radio';
import { ArcadeLine, Stroll } from './itinerary';
import { gallery, origin } from './course';
import type { Volume } from './posters';
import { RackView } from './rack';
import { Observer } from './observe';
import { Rest } from './rest';
import { boardwalk } from './hall';
import { arcadeX, cabinetX, cabinetZ, depthWeight, entranceZ, pathX, bearing } from './entrance';
import './promenade.css';

export interface WalkPose {
  x:number; y:number; z:number;
  yaw:number; pitch:number; roll:number; fov:number;
  stride?:Stride;
  strolling?:boolean;
  goal?:'wheel'|'stop'|'seat';
}
export interface MusicPass {
  through(pose:WalkPose):void;
  line():ArcadeLine;
  tune(key?:string):void;
  cue:Change;
  captions():boolean;
  windowSeat():void;
  frame():AlbumFrame|null;
}

export const rideControls = (gallery: boolean) => `
<div class="arc-ride">
  <button type="button" data-do="arc-menu" aria-controls="arc-drawer" aria-expanded="false" aria-label="Ride controls" title="Ride controls">
    ${mark('menu')}
  </button>
  ${gallery ? '<span class="arc-reader-summary" role="status" aria-atomic="true" lang="en"></span>' : ''}
  <div id="arc-drawer" class="arc-drawer" role="group" aria-label="Ride controls" hidden>
    <div class="arc-edge">
      ${gallery ? `<button type="button" data-do="arc-wheel" title="Walk to the wheel · B">${mark('wheel')} <span>Drive</span></button>
      <button type="button" data-do="arc-stop" title="Get off at the next safe stop · Q">${mark('doors')} <span>Get off</span></button>` : ''}
      <button type="button" data-do="arc-seat" title="Return to a window seat · Esc">${mark('seat')} <span>Window seat</span></button>
      ${gallery ? `<button type="button" data-do="market" title="Read the illustrated Clock Market story">${mark('steps')} <span>Storybook</span></button>` : ''}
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
  readonly reading=this.hall.reading;
  readonly camera=new T.PerspectiveCamera(57,1,.04,180);
  private walker=new Walker(()=>this.sound.fx('step',.94+.065*Math.sin(this.walker.stride)));
  private sky=this.hall.sky;
  private bays=this.hall.bays;
  private route!:ArcadeLine;
  private trail=new Stroll();
  private label='';
  private pan=0;
  private pitch=0;
  private player?:MusicPass;
  private get(s:string){return this.parent.querySelector<HTMLElement>(s)!}
  private next='';
  private lyric?:HTMLElement;
  private summary?:HTMLElement;
  private board?:HTMLElement;
  private stroll?:HTMLButtonElement;
  constructor(private input:Input,private sound:Sound, private parent:HTMLElement) {}

  private start?:WalkPose;
  private headingBack=false;
  private rest?:Rest;
  private viewer?:Observer;
  private rack?:RackView;
  private raise(){
    if(!this.rack)return false;
    this.rack.leaving=true;
    return true;
  }
  inspect(){
    if(this.raise())return true;
    const panel=this.hall.panel;
    if(!panel||!panel.inReach(this.camera)||this.trail.metres>-5.84||this.rest||this.viewer)return false;
    const here=panel.mesh.localToWorld(new T.Vector3(0,.847,0)).project(this.camera);
    if(Math.abs(here.z)>1||Math.abs(here.x)>1.17||Math.abs(here.y)>1.15)return false;
    this.trail.stop();
    this.headingBack=false;
    this.goal=undefined;
    this.rack=new RackView(panel.mesh,this.camera);
    this.input.magnify=delta=>this.rack?.focus(delta);
    return true;
  }
  standBack(){return this.raise()||this.lowerGlass()}
  lowerGlass(){
    if(!this.viewer)return false;
    this.viewer.leaving=true;return true;
  }
  private observe(unit:T.Group,bay:number) {
    this.trail.stop();
    this.headingBack=false;
    this.goal=undefined;
    this.viewer=new Observer(unit,bay,this.sound);
    this.input.magnify=delta=>this.viewer?.focus(delta);
    this.input.lookX=-Math.PI*.5;this.input.lookY=0;
  }
  get seated(){return !!this.rest?.seated}
  private goal?:WalkPose['goal'];
  private elapsed=0;
  private resumeAt?:number;
  private readonly view=new T.Matrix4();
  private readonly frustum=new T.Frustum();
  private readonly coach=new T.Box3(new T.Vector3(-1.23,0,entranceZ-.01),new T.Vector3(1.23,2.32,entranceZ+.01));
  get shift(){return origin(this.trail.bay)}
  get depthWeight(){return depthWeight(this.trail.metres+entranceZ)}
  get nearBus(){
    const t=this.trail;
    if(t.bay<0||t.bay>3)return false;
    // The nearest face must remain eligible inside the lens near distance.
    if(-t.metres>=entranceZ-.125)return true;
    const z=entranceZ+this.shift;
    this.coach.min.z=z-.025;this.coach.max.z=z+.12;
    this.view.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
    return this.frustum.setFromProjectionMatrix(this.view).intersectsBox(this.coach);
  }
  enter(ride:MusicPass,reduced:boolean,from?:WalkPose) {
    if(this.player!==ride){
      this.route=ride.line();
      this.resumeAt=undefined;
    }
    this.viewer?.clear();
    this.viewer=undefined;
    this.rack=undefined;
    this.input.magnify=undefined;
    this.player=ride;
    this.hall.drawers.putAway();
    this.rest=undefined;
    this.headingBack=false;
    this.goal=undefined;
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
    const gait=from?.stride;
    t.auto=gait?!!from?.strolling:!reduced||!!from;
    // Manual look has the same gain and response on either side of
    // the last row. Only scripted turns need interpolation.
    this.input.rollCloser=(x,y)=>!this.input.dragging && this.trail.metres< -5.84 &&
      this.hall.hit(this.camera,x/innerWidth*2-1,1-y/innerHeight*2) && this.inspect();
    this.input.grasp=event=>{
      if(this.reading.active)return this.reading.swipe(this.camera);
      if(this.rest||this.viewer)return;
      const stop=()=>{this.trail.stop();this.headingBack=false;this.goal=undefined};
      if(this.trail.metres>=-5.84){
        const item=this.bays.tap(this.camera,event.clientX,event.clientY);
        if(item?.volume)return this.reading.grip(item.volume,this.sound,stop);
        return;
      }
      const u=event.clientX/innerWidth*2-1,v=1-2*event.clientY/innerHeight;
      if(this.hall.hit(this.camera,u,v)){
        const frame=this.player?.frame();
        const turn=frame&&!frame.preview?this.player?.cue:undefined;
        return this.hall.panel?.grip(this.camera,event,stop,key=>this.player?.tune(key),turn);
      }
      return this.hall.service.grip(this.camera,event,this.sound,stop)??
        this.hall.drawers.grip(this.camera,u,v,event,this.sound,stop);
    };
    this.input.turnView=(yaw,down)=>{
      if(this.viewer&&!this.viewer.leaving)return this.viewer.turn(yaw,down);
      if(this.rack&&!this.rack.leaving)return this.rack.turn(yaw,down);
      this.pan=wrapAngle(this.pan+yaw);
      this.pitch=clamp(this.pitch-down,-1.21,1.26);
      this.restoreGaze();
    };
    if(gait){
      t.speed=gait.along;
      t.lateral=gait.across;
      this.walker.stride=gait.metres;
      this.walker.phase=gait.heel;
    }
    this.walker.reset({x:t.side,z:-t.offset});
    this.walker.angle=0;
    this.pan=from?wrapAngle(from.yaw):0;
    this.pitch=from?.pitch??0;
    this.input.resetLook();
    this.input.lookX=this.pan;
    this.input.lookY=-this.pitch;
    this.label=this.next='';
    this.lyric=this.get('.arc-lyric');
    this.summary=this.get('.arc-reader-summary');
    this.board=this.get('.arc-board');
    this.stroll=this.get('[data-do=stroll]') as HTMLButtonElement;
    this.update(0,reduced);
  }
  restoreGaze(){
    this.input.lookX=this.pan;
    this.input.lookY=-this.pitch;
  }
  leave(){
    this.reading.clear();
    this.viewer?.clear();this.viewer=undefined;
    this.input.magnify=undefined;
    if(this.trail.bay>0)this.resumeAt=this.trail.bay;
    this.lyric=this.board=this.stroll=this.summary=undefined;
    this.rack=undefined;
    this.input.rollCloser=undefined;
    this.input.grasp=this.input.turnView=undefined;
    this.input.clear();
  }
  action(key:string){
    this.reading.close();
    if(this.viewer&&key==='centre'){this.viewer.centre();return}
    this.standBack();
    const t=this.trail;
    const wasReturning=this.headingBack;
    if(this.rest)this.rest.leaving=true;
    this.headingBack=false;
    this.goal=undefined;
    switch(key){
      case 'arc-seat':this.walkHome('seat');break;
      case 'arc-wheel':this.walkHome('wheel');break;
      case 'arc-stop':this.walkHome('stop');break;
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
  private walkHome(goal?:WalkPose['goal']){
    if(this.rest)this.rest.leaving=true;
    if(this.trail.bay>0)this.resumeAt=this.trail.bay;
    this.goal=goal;
    this.trail.stop();
    this.headingBack=true;
    this.input.lookX=this.pan<0?-Math.PI:Math.PI;
    this.input.lookY=.075;
  }
  private handle(u:number,v:number,tryOnly=false){
    if(this.trail.metres>=-5.84)return false;
    const service=this.hall.service;
    const machine=service.find(this.camera,u,v);
    if(machine){
      if(!tryOnly){
        this.trail.stop();
        this.headingBack=false;
        this.goal=undefined;
        service.use(machine,this.sound);
      }
      return true;
    }
    const desk=this.hall.drawers;
    const unit=desk.find(this.camera,u,v);
    if(!unit)return false;
    if(!tryOnly){
      this.trail.stop();
      this.headingBack=false;
      this.goal=undefined;
      desk.pull(unit);
      this.sound.fx('wood',.86+unit.y*.41);
    }
    return true;
  }
  // Only the cabinet at the threshold has a record selector. The walk
  // recentres for rendering, so measure reach in unwrapped metres.
  private read(volume:Volume){
    this.trail.stop();
    this.headingBack=false;
    this.goal=undefined;
    this.reading.open(volume,this.sound);
  }
  useCabinet() {
    if(this.reading.close()||this.lowerGlass())return;
    if(this.rest){this.rest.leaving=true;return}
    if(this.rack)return this.player?.tune();
    if(this.handle(0,0))return;
    const t = this.trail;
    if(t.metres>-5.87){
      const item=this.bays.tap(this.camera,innerWidth/2,innerHeight/2);
      if(item?.glass)return this.observe(item.glass,item.bay);
      if(item?.volume)return this.read(item.volume);
      if(item?.person)return item.person.greet();
      if(item?.side)this.sit(item.bay,item.side,item.pad);
      return;
    }
    const dx=cabinetX-pathX(-t.metres,t.side),dz=cabinetZ+t.metres;
    const angle=this.pan+bearing(t.metres);
    if (this.hall.faceVisible(this.camera) && Math.hypot(dx,dz)<=4.25 && -dx*Math.sin(angle)-dz*Math.cos(angle)>0) {
      this.player?.tune();
    }
  }
  private sit(bay:number,side:number,pad:number) {
    this.headingBack=false;
    this.goal=undefined;
    this.trail.stop();
    this.rest=new Rest(bay,side,pad);
  }
  interactive(x:number,y:number){
    if(this.viewer||this.reading.active)return true;
    if(this.rest&&!this.rest.leaving)return true;
    if(this.trail.metres>-5.87 && this.bays.tap(this.camera,x,y))return true;
    const u=x/innerWidth*2-1,v=1-2*y/innerHeight;
    if(this.handle(u,v,true))return true;
    if(!this.hall.hit(this.camera,u,v)){
      this.hall.panel?.clearAim();
      return false;
    }
    const key=this.hall.panel?.hover(this.camera,u,v);
    if(key==='inspect')return this.rack?'zoom-out':'zoom-in';
    if(key==='<'||key==='>'||key==='play')return 'grab';
    return true;
  }
  tap(x:number,y:number){
    if(this.lowerGlass())return;
    if(this.reading.active){this.reading.tap(x,this.camera);return}
    if(this.rest) {
      const person=this.rest.seated&&this.bays.tap(this.camera,x,y)?.person;
      if(person)return person.greet();
      this.rest.leaving=true;return
    }
    const u=x/innerWidth*2-1,v=1-2*y/innerHeight;
    if(this.handle(u,v))return;
    if (this.hall.hit(this.camera,u,v)) {
      const key=this.hall.panel?.contact(this.camera,u,v);
      if(key==='inspect'){this.inspect();return}
      if(key){
        this.hall.panel?.push(key);
        this.trail.stop();
        this.headingBack=false;
        this.goal=undefined;
      }
      return this.player?.tune(key);
    }
    if(this.raise())return;
    const item=this.bays.tap(this.camera,x,y);
    if(item?.glass)return this.observe(item.glass,item.bay);
    if(item?.volume&&this.trail.metres>-5.87)return this.read(item.volume);
    if(item?.person)return item.person.greet();
    if(item?.side&&this.trail.metres>-5.87){this.sit(item.bay,item.side,item.pad);return}
    if(Math.cos(this.pan)<-.36){this.walkHome();return}
    if(item&&!item.side&&item.bay>=0) {
      this.headingBack=false;
      // Look at the print. A zero is the entrance exhibit, not a miss.
      this.trail.to(item.bay);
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
    const summary=this.summary;
    if(summary&&summary.textContent!==this.reading.summary)summary.textContent=this.reading.summary;
    const words=!this.viewer&&!this.reading.active&&this.player?.captions() ? f?.cue?.text??'' : '';
    if(this.next!==words){
      this.lyric!.textContent=this.next=words;
      this.lyric!.hidden=!words;
    }
  }

  update(dt:number,reduced:boolean):WalkPose|undefined {
    const p=this.walker,t=this.trail;
    const {throttle,reverse,steer}=this.input.controls();
    const travel=throttle-reverse;
    if(travel||steer){
      this.reading.close();
      this.standBack();
      this.headingBack=false;
      this.goal=undefined;
      if(this.rest)this.rest.leaving=true;
    }
    const watch=this.viewer?.guide(t,dt,reduced);
    if(this.viewer?.done){
      this.viewer.clear();
      this.viewer=undefined;
      this.input.magnify=undefined;
    }
    const sit=this.rest;
    const approach=sit?.step(t,dt,reduced);
    if(sit?.clear)this.rest=undefined;
    if(sit&&!sit.seated&&!sit.leaving&&sit.handover&&!this.input.dragging){
      this.input.lookX+=wrapAngle(sit.bearing-this.input.lookX)*(reduced?1:1-Math.exp(-dt*5.7*sit.handover));
      this.input.lookY=damp(this.input.lookY,-.065,4,dt);
    }
    this.elapsed+=dt;
    const start=this.start;
    const blend=start?smooth(0,1.5,this.elapsed):1;
    const a=wrapAngle(this.input.lookX-this.pan), tilt=clamp(-this.input.lookY,-1.21,1.26);
    // A guided U-turn takes a step. Do not apply a pointer-sized lag
    // coefficient to a half-circle commanded by a button in one frame.
    const turn=a*(reduced?1:1-Math.exp(-12*dt));
    this.pan+=(this.headingBack||sit||this.viewer)&&!reduced?clamp(turn,-2.61*dt,2.61*dt):turn;
    this.pitch=reduced?tilt:damp(this.pitch,tilt,12,dt);

    // Walk in the direction of the gaze. The same measured stride carries
    // the eye along the runner, across the seam and back to the last row.
    const c=Math.cos(this.pan), s=Math.sin(this.pan);
    if(t.auto&&Math.cos(this.input.lookX)<-.12)t.stop();
    const oriented=!!start?.stride||this.input.dragging||Math.abs(this.input.lookX-(start?wrapAngle(start.yaw):0))>.012;
    const forward=travel*c-steer*s, right=-steer*c-(oriented?travel*s:0);
    const distance=t.metres+entranceZ;
    const pace=aislePace(this.input.running,travel,steer,smooth(.4,3,distance));
    if(this.headingBack && this.input.dragging && Math.cos(this.input.lookX)>.1){
      this.headingBack=false;this.goal=undefined;
    }
    const hurry=.48+.39*smooth(7,12,distance);
    const guide=this.headingBack?-hurry*smooth(.1,.9,-c):forward*pace/3.95;
    if(this.headingBack || travel || steer)t.stop();
    const lastSide=t.side;
    const {moved,stride}=t.advance(dt,this.rack?0:watch?.along??approach??guide,
      this.rack?0:watch?.across??(sit?0:right*pace/2.6),true,!watch&&(this.headingBack||!!sit),this.route);
    const here=t.metres+entranceZ;
    const lateral=sit ? T.MathUtils.lerp(t.side,sit.seatX,sit.across) : t.side;
    const promenade = t.metres > 0 ? gallery(t.metres,lateral) : undefined;
    const centre = gallery(t.metres);
    p.x=promenade ? arcadeX+promenade.x : pathX(-t.metres,lateral);
    p.z=(promenade?.z ?? centre.z)+this.shift;
    p.vz=dt?-stride/dt:-t.speed;
    // The bookcase is solid. Pushing against it contributes no stride,
    // sound, bob or carry-over when backing up onto the coach.
    p.vx=dt?(t.side-lastSide)/dt:t.lateral;
    if(p.speed>.01)p.pace(Math.hypot(stride,p.vx*dt));
    this.hall.locate(t.bay);
    this.hall.drawers.step(dt,p.x,-t.metres,reduced);
    this.hall.service.step(dt,this.sound,reduced,this.route,t.metres);
    this.bays.arrange(this.route,t.bay);
    this.sky.move(dt,t.metres,centre.z+this.shift,reduced);
    this.controls(this.player?.frame()??null);

    const cam=this.camera,ratio=innerWidth/Math.max(1,innerHeight);
    const fov=aisleLens(ratio);
    cam.aspect=ratio;cam.fov=T.MathUtils.lerp(start?.fov??fov,fov,blend);
    cam.updateProjectionMatrix();
    // Integrate the same stride on both sides of the last row. An
    // arrival from the opening seated shot still rises from the seat.
    const first=start?.stride;
    const base=(start?.y??1.615)-(first&&!reduced?bob(first.metres,Math.hypot(first.along,first.across)):0);
    const height=T.MathUtils.lerp(base,1.615,blend)+(reduced?0:bob(p.stride,p.speed));
    cam.position.set(
      p.x,
      sit ? T.MathUtils.lerp(height,1.349,sit.settle) : height,
      p.z
    );
    // The yaw is relative to the physical tangent. A rider walks out
    // and back with the same eye, stride and continuous look controls.
    cam.rotation.set(this.pitch,this.pan+bearing(t.metres),(start?.roll??0)*(1-blend),'YXZ');
    this.viewer?.apply(cam,dt,reduced);
    this.rack?.apply(cam,dt,reduced);
    if(this.rack?.done){
      this.rack=undefined;
      this.input.magnify=undefined;
    }
    cam.updateMatrixWorld(true);
    this.bays.observe(dt,cam,reduced);
    this.reading.step(dt,cam,reduced,this.sky.dials.time);
    if(dt>0&&here<-.44&&moved<0&&t.bay===0) {
      return {x:t.side,y:cam.position.y,z:-t.metres,yaw:this.pan,pitch:this.pitch,roll:0,fov:cam.fov,
        stride:{along:t.speed,across:p.vx,metres:p.stride,heel:p.phase%1},
        goal:this.headingBack?this.goal:undefined};
    }
  }
}
