import * as T from 'three';
import { Walker } from '../inside/quays';
import { Pip } from '../inside/pip';
import { clamp, damp, wrapAngle } from '../core/math';
import type { Input } from '../core/input';
import type { Sound } from '../core/audio';
import type { AlbumFrame } from '../album/types';
import { mark } from '../album/symbols';
import { byNumber } from '../waypoint/radio';
import { ArcadeLine, Stroll, span } from './itinerary';
import { boardwalk } from './hall';
import { clearLens } from './entrance';
import './promenade.css';

export interface MusicPass {
  line():ArcadeLine;
  tune():void;
  windowSeat():void;
  frame():AlbumFrame|null;
  select(number:number):void;
}

export const arcadePanel=`
<div class="arc-edge">
  <button type="button" data-do="market" aria-label="Clock Market" title="Return to Clock Market · Esc">${mark('left')} <span>Clock Market</span></button>
  <em>Lantern Arcade</em>
</div>
<div class="arc-track">
  <div class="arc-board">
    <button data-do="prior-bay" aria-label="Walk to the previous print">${mark('left')}</button>
    <button data-do="listen-bay" title="Play this song · E">
      <i>${mark('record')}</i>
      <span><small></small><strong></strong><b></b></span>
    </button>
    <button data-do="next-bay" aria-label="Walk to the next print">${mark('right')}</button>
  </div>
  <button data-do="stroll" title="Toggle automatic walk · Space">${mark('steps')} <span></span></button>
</div>
<p class="arc-lyric" hidden lang="en"></p>`;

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
  private focus:number|null=null;
  private lyric?:HTMLElement;
  private song?:HTMLButtonElement;
  private stroll?:HTMLButtonElement;
  constructor(private input:Input,private sound:Sound, private parent:HTMLElement) {}

  enter(ride:MusicPass,reduced:boolean) {
    if (this.player!==ride){
      this.trail=new Stroll();
      this.route=ride.line();
    }
    this.player=ride;
    this.trail.auto=!reduced;
    this.trail.target=undefined;
    this.trail.speed=this.trail.lateral=0;
    this.walker.reset({x:this.trail.side,z:-this.trail.offset});
    this.walker.angle=this.pan=this.pitch=0;
    this.input.resetLook();
    this.label=this.next='';
    this.lyric=this.get('.arc-lyric');
    this.song=this.get('[data-do=listen-bay]') as HTMLButtonElement;
    this.stroll=this.get('[data-do=stroll]') as HTMLButtonElement;
    this.actor.root.visible=this.actor.shadow.visible=true;
    this.actor.dress(false,true);
    this.actor.root.rotation.y=0;
    this.focus=null;
    this.update(0,reduced);
  }
  leave(){
    this.actor.root.visible=this.actor.shadow.visible=false;
    this.lyric=this.song=this.stroll=undefined;
    this.input.clear();
  }
  action(key:string){
    const t=this.trail;
    switch(key){
      case 'stroll':
        if(t.auto||t.target!==undefined)t.stop();
        else {t.auto=true;this.input.resetLook()}
        break;
      case 'prior-bay':
      case 'next-bay':
        t.to((t.target??t.bay)+(key==='prior-bay'?-1:1));
        this.input.resetLook();
        break;
      case 'listen-bay':this.listen(this.route.at(t.bay));break;
      case 'centre':this.input.resetLook();break;
    }
  }
  private listen(n:number){
    const now=this.player?.frame();
    if(n===now?.number && !now.preview) {
      this.player?.tune();
      return;
    }
    this.player?.select(n);
    this.sound.fx('button');
    this.focus=n;
  }
  tap(x:number,y:number){
    if(this.hall.hit(this.camera,x/innerWidth*2-1,1-2*y/innerHeight))return this.player?.tune();
    const choice=this.bays.tap(this.camera,x,y);
    if(choice)this.listen(choice);
    else if(y>innerHeight*.33)this.action('stroll');
  }
  private controls(f:AlbumFrame|null){
    const t=this.trail;
    const moving=t.auto||t.target!==undefined;
    const n=this.route.at(t.bay);
    const rec=byNumber.get(n)!;
    if(f&&this.focus===f.number)this.focus=null;
    const label=[t.bay,moving,f?.number,f?.preview,this.focus].join('.');
    if(this.label!==label) {
      this.label=label;
      const active=n===f?.number&&!f.preview;
      const place=(t.bay<0?'West ':'East ')+String(t.bay<0?-t.bay:t.bay+1).padStart(2,'0');
      this.song!.dataset.track=String(n);
      this.song!.classList.toggle('is-playing',active);
      this.song!.querySelector('small')!.textContent=place+'  ·  '+rec.place;
      this.song!.querySelector('strong')!.textContent=rec.titleEn;
      const verb=active?'Open jukebox':this.focus===n?'Tuning in':n===f?.number&&f.preview?'Retry song':'Play on the bus';
      this.song!.querySelector('b')!.textContent=verb;
      this.song!.setAttribute('aria-label',(active?'Open jukebox for ':'Play ')+rec.titleEn+' · '+rec.place);
      this.stroll!.querySelector('span')!.textContent=moving?'Stop walking':'Keep walking';
      this.stroll!.setAttribute('aria-pressed',String(moving));
    }
    const words=f?.cue?.text??'';
    if(this.next!==words){
      this.lyric!.textContent=this.next=words;
      this.lyric!.hidden=!words;
    }
  }

  update(dt:number,reduced:boolean){
    const p=this.walker,t=this.trail;
    const {throttle,reverse,steer}=this.input.controls();
    const travel=throttle-reverse;
    const {moved,crossed}=t.advance(dt,travel,-steer);
    if(crossed)this.actor.root.position.z+=crossed*span;
    p.x=t.side; p.z=-t.offset;
    p.vz=-t.speed; p.vx=t.lateral;
    if(p.speed>.06)p.angle=Math.atan2(-p.vx,-p.vz);
    if(p.speed>.01)p.pace(Math.hypot(moved,p.vx*dt));
    this.clock+=dt;
    this.actor.update(p,this.clock,dt,undefined,reduced);
    this.hall.locate(t.bay);
    this.bays.arrange(this.route,t.bay);
    this.sky.move(dt,t.metres,p.z,reduced);
    this.controls(this.player?.frame()??null);

    const cam=this.camera;
    const ratio=innerWidth/Math.max(1,innerHeight);
    const narrow=ratio<.89;
    const fov=narrow?74:ratio>2.1?51:58;
    if(fov!==cam.fov||ratio!==cam.aspect) {
      cam.aspect=ratio;cam.fov=fov;cam.updateProjectionMatrix();
    }
    const goal=clamp(this.input.lookX,-1.34,1.34);
    const tilt=clamp(this.input.lookY,-.35,.51);
    this.pan=reduced?goal:this.pan+wrapAngle(goal-this.pan)*(dt?1-Math.exp(-12*dt):1);
    this.pitch=reduced?tilt:damp(this.pitch,tilt,12,dt);
    const x=clamp(p.x*.62+(narrow?.12:.46)+Math.sin(this.pan)*2.34,-1.51,1.51);
    const z=p.z+(narrow?3.27:3.66)*Math.cos(this.pan*.71);
    const high=1.55+this.pitch*1.61;
    cam.position.set(clearLens(x,z-t.bay*span),high,z);
    cam.lookAt(p.x*.55-.11-Math.sin(this.pan)*4.26,1.42-this.pitch*2.42+(narrow?.55:0),p.z-3.72*Math.cos(this.pan));
    cam.updateMatrixWorld(true);
  }
}
