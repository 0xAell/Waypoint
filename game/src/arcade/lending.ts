import * as T from 'three';
import { labelFor } from '../album/stereo/codes';
import type { Sound } from '../core/audio';
import { canvasTexture } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { Grip, gripOn } from '../core/grip';
import { damp, lerp, smooth } from '../core/math';
import { beam, brass, gold, half, ink, Paint, PI, pool, star, type XYZ } from '../inside/art';
import { surfaceFrame } from '../inside/cabinet';
import { byNumber } from '../waypoint/radio';
import type { ArcadeLine } from './itinerary';

const oxblood='#812d22', coal='#321e24', bevel='#bb7641', ivory='#ffedca';
const direction=.47, level=.143, centre=-.083, slot=.028;
const flat:XYZ=[half,0,0], spindle:XYZ=[0,0,half];
const feedHeight=(z:number)=>level-Math.tan(direction)*(z-slot);

// A brass index ticket for the actual print on the promenade. The two
// characters on the stamp correspond to a key pair on the single jukebox.
function imprint(c:CanvasRenderingContext2D, number:number, issue:number){
  const place=byNumber.get(number)!;
  const red='#a23625', pine='#152f31';
  c.fillStyle='#ffedbe';
  c.fillRect(0,0,768,416);
  c.lineWidth=6;
  c.strokeStyle=pine;
  c.strokeRect(13,13,742,390);
  c.lineWidth=2;
  c.strokeRect(24,24,720,368);
  c.fillStyle=red;
  c.fillRect(36,46,696,66);
  c.fillStyle=ivory;
  c.font='bold 42px "Barlow Condensed", sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText('L A N T E R N   A R C A D E',384,80,655);
  c.fillStyle=pine;
  c.font='bold 62px Georgia,serif';
  c.fillText(place.place,384,177,655);
  c.fillRect(51,225,666,4);
  c.textAlign='left';
  c.font='bold 34px "Overpass Mono",monospace';
  c.fillText('PRINT  '+String(issue+1).padStart(2,'0'),56,278,220);
  c.font='bold italic 36px Georgia,serif';
  c.fillText(place.titleEn,56,338,452);
  c.translate(624,310);
  c.rotate(-.16);
  c.fillStyle=red;c.strokeStyle=red;
  for(const q of [65,71]){
    c.beginPath();c.arc(0,0,q,0,PI*2);c.stroke();
  }
  c.font='bold 72px "Barlow Condensed", sans-serif';
  c.textAlign='center';
  c.fillText(labelFor(number),0,1,109);
  c.resetTransform();
}

function volumes(p:Paint) {
  const {b}=p;
  let y=.002;
  for(const [h,col,tilt,x,w] of [
    [.053,'#233d45',.065,.243,.207],[.037,'#712921',-.037,.235,.206],[.058,'#145152',.075,.244,.195],
  ] as const){
    const pos=(u:number,dy:number,v:number):XYZ=>[x+Math.cos(tilt)*u+Math.sin(tilt)*v,y+dy,.02+Math.cos(tilt)*v-Math.sin(tilt)*u];
    const angle:XYZ=[0,tilt,0];
    b.box(w-.012,h-.006,.266,'#cfaa74',pos(0,h/2,0),angle);
    for(let i=0;i<5;i++)
      b.box(w-.019,.001,.267,i%2?'#f5daa0':'#ab8455',pos(0,h*(.18+.148*i),0),angle);
    for(const dy of [.003,h-.003])plate(b,w,.28,.006,.006,col,pos(0,dy,0),[half,0,-tilt]);
    ease(b,.02,h,.278,.006,col,pos(w/2-.007,h/2,0),angle);
    for(const v of [-.107,-.088,.088,.107])
      b.box(.018,h+.002,.004,brass,pos(w/2-.004,h/2,v),angle);
    const q=h+.0008;
    if(y>.077){
      for(const s of [-1,1]){
        b.box(.003,.002,.238,brass,pos(s*.079,q,0),angle);
        b.box(.161,.002,.003,brass,pos(0,q,s*.119),angle);
      }
      b.cyl(.054,.054,.002,gold,pos(0,q,0),undefined,26);
      b.cyl(.049,.049,.003,col,pos(.013,q+.001,-.011),undefined,26);
      b.box(.024,.003,.07,oxblood,pos(-.026,.008,.13),angle);
    }
    y+=h;
  }
}

// The paper leaves a slot in the front casting and travels down the
// same inclined plane from the moment the rollers catch it to the stop.
function casting(){
  const p=new Paint(), {b}=p;
  volumes(p);
  pool(p.group,0,0,.874,.578,'#170613',.84,.0015);
  plate(b,.407,.373,.034,.038,coal,[centre,.02,.004],flat);
  plate(b,.4,.364,.007,.03,brass,[centre,.037,.004],flat);
  plate(b,.389,.354,.009,.023,ink,[centre,.043,.004],flat);
  const y=feedHeight(.097);
  b.box(.306,.016,.213,coal,[centre,y-.013,.097],[direction,0,0]);
  b.box(.298,.005,.205,'#5a392c',[centre,y-.006,.097],[direction,0,0]);
  for(const s of [-1,1]){
    const x=centre+s*.159;
    b.box(.012,.017,.211,brass,[x,y-.002,.097],[direction,0,0]);
    ease(b,.022,.188,.202,.011,oxblood,[centre+s*.17,.141,-.056]);
    b.cyl(.032,.032,.197,bevel,[x,.143,-.055],[half,0,0]);
    b.cyl(.011,.011,.204,gold,[x,.143,-.054],[half,0,0]);
  }
  ease(b,.34,.078,.148,.013,ink,[centre,.09,-.059]);
  ease(b,.37,.095,.187,.013,oxblood,[centre,.207,-.061]);
  for (const h of [.179,.227,.25])
    plate(b,.364,.185,.005,.018,bevel,[centre,h,-.061],flat);
  // A toothed tear line, a pair of date wheels and a polished anvil.
  b.cyl(.017,.017,.304,coal,[centre,level+.022,slot-.003],spindle,18);
  b.cyl(.014,.014,.308,brass,[centre,level+.022,slot+.004],spindle,18);
  for(let i=-19;i<=19;i++)
    b.box(.0045,.007,.008,ivory,[centre+i*.0076,.149,slot+.009],[0,0,PI*.25]);
  for(let i=-4;i<=4;i++){
    b.cyl(.023,.023,.022,coal,[centre+.025*i,.215,.024],spindle);
    b.box(.016,.018,.004,ivory,[centre+.025*i,.215,.047]);
    b.box(.009,.007,.002,oxblood,[centre+.025*i,.215,.05]);
  }
  b.cyl(.071,.078,.019,bevel,[centre,.263,-.056],undefined,24);
  b.cyl(.064,.063,.024,ink,[centre,.274,-.056],undefined,24);
  b.torus(.038,.004,gold,[centre,.285,-.056],flat);
  b.cyl(.031,.031,.005,'#9b3925',[centre,.286,-.056],undefined,18);
  for(const s of [-1,1]){
    const x=centre+s*.139;
    b.cyl(.018,.031,.019,brass,[x,.262,-.05]);
    b.cyl(.015,.015,.036,ink,[x,.268,-.05]);
  }
  return p.finish();
}

function handle(){
  const p=new Paint(), {b}=p;
  b.cyl(.041,.041,.036,bevel,[0,0,0],flat,24);
  b.cyl(.029,.029,.04,ink,[0,0,0],flat,24);
  star(b,[0,0,.022],.028,gold);
  beam(b,[0,0,0],[-.106,.131,0],.013,brass,1,10);
  b.ball(.033,coal,[-.111,.139,0],[1,1,1.31]);
  b.ball(.028,oxblood,[-.111,.139,.02]);
  b.cyl(.013,.013,.004,gold,[-.111,.139,.047],flat);
  const lever=p.finish();
  lever.position.set(centre-.132,.218,.056);
  return lever;
}

export class LendingDesk {
  readonly root=surfaceFrame(4,1);
  readonly arm=handle();
  private readonly paper=canvasTexture(768,416,()=>{});
  readonly card=new T.Mesh(
    new T.PlaneGeometry(.282,.153),
    new T.MeshBasicMaterial({map:this.paper,color:0xffecc8}),
  );
  private time=-1;
  private held=false;
  number=0;
  issue=-1;

  constructor(){
    this.root.name='Lending desk · the next print';
    this.card.rotation.x=direction-half;
    this.root.add(casting(),this.arm,this.card);
    this.clear();
  }
  clear(){
    this.held=false;
    this.time=this.issue=-1;
    this.number=this.arm.rotation.z=0;
    this.card.visible=false;
    this.feed(0);
  }
  private feed(f:number){
    const z=lerp(-.046,.117,f);
    this.card.position.set(centre,feedHeight(z),z);
  }
  grip(cam:T.Camera,pointer:PointerEvent,sound:Sound,stop:()=>void){
    if(this.time>=0)return;
    const knob=(a:number)=>new T.Vector3(-.111,.139,.021).applyAxisAngle(new T.Vector3(0,0,1),a).add(this.arm.position);
    const start=knob(this.arm.rotation.z), end=knob(.95);
    if(!gripOn(cam,this.root,pointer,start,end,25))return;
    return new Grip(start,end,f=>{
      if(!this.held)stop();
      this.held=true;
      this.arm.rotation.z=f*.95;
    },(f,cancel)=>{
      this.held=false;
      if(cancel)this.arm.rotation.z=0;
      else if(f>.59){
        this.start(sound);
        this.time=.246*f;
      }
    });
  }
  start(sound:Sound){
    if(this.time>=0||this.held)return;
    this.time=0;
    sound.fx('press',.97);
  }
  step(dt:number, sound:Sound, reduced:boolean, line:ArcadeLine){
    if(this.held)return;
    if(this.time<0){
      const a=this.arm.rotation.z;
      if(a)this.arm.rotation.z=reduced||a<.002?0:damp(a,0,18,dt);
      return;
    }
    const before=this.time;
    this.time+=dt;
    const t=this.time;
    const down=smooth(.01,.246,t)*(1-smooth(.38,.624,t));
    this.arm.rotation.z=reduced?0:down*.95;
    if(t<.362){
      if(this.issue>=0)this.feed(1-smooth(0,.328,t));
      return;
    }
    if(before<.362){
      this.issue=(this.issue+1)%line.size;
      this.number=line.at(this.issue);
      imprint(this.paper.image.getContext('2d')!,this.number,this.issue);
      this.paper.needsUpdate=true;
      this.card.visible=true;
      sound.fx('stamp',.86);
    }
    if(before<.573&&t>=.573)sound.fx('paper',.84);
    const f=smooth(.516,1.2,t);
    this.feed(reduced?1:f+.008*Math.sin(t*49.13)*Math.sin(f*PI));
    if(t>=1.21)this.time=-1;
  }
}
