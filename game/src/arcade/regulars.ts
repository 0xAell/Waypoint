import * as T from 'three';
import type { Seat } from '../bus/model';
import { SeatPose } from '../bus/seatPose';
import type { Activity, Hand, Identity } from '../company/casting';
import type { CompanyContext, Response } from '../company/company';
import { style } from '../company/styles';
import { tailor } from '../company/wardrobe';
import { canvasTexture } from '../core/builder';

// The regulars catch the same service every night. They live in the
// reading rooms, never on the boarding manifest or the timetable.
interface Character {
  name:string;
  look:number;
  activity:Activity;
  hand:Hand;
  tempo:number;
  greeting:string;
}
// Window light picks up the same claret, green leather, blue enamel
// and old gold used by the cart, the brass pulls and the ticket machine.
const dyes=[
  ['#7b3138','#a75b55','#f0d1a4'],
  ['#253751','#405477','#d9a660'],
  ['#1d605b','#409289','#f1aa69'],
  ['#624137','#966a4e','#ecdcc2'],
];
const cast:Character[]=[
  {name:'Odette',look:64317,activity:'reader', hand:'wave',tempo:.89,greeting:'Keeps her place with her thumb'},
  {name:'Silvio',look:98177,activity:'cup', hand:'raise',tempo:.96,greeting:'Raises his cup'},
  {name:'Maribel',look:29163,activity:'sketch', hand:'brow',tempo:1.14,greeting:'Looks up from her drawing'},
  {name:'Étienne',look:88619,activity:'photo', hand:'chest',tempo:1.03,greeting:'Holds the photograph close'},
];

let contact:T.Mesh|undefined;
function shadow() {
  if(!contact) {
    const map=canvasTexture(192,176,(g,w,h)=>{
      const gradient=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      gradient.addColorStop(0,'#ffffff');
      gradient.addColorStop(.3,'#ffffffef');
      gradient.addColorStop(1,'#ffffff00');
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
    });
    contact=new T.Mesh(new T.PlaneGeometry(.87,.83),
      new T.MeshBasicMaterial({map,color:'#170d15',transparent:true,depthWrite:false,opacity:.88}));
    contact.rotation.x=-Math.PI/2;
  }
  return contact.clone();
}

/** Four reusable rigs, attached to the actual tangent of their bench.
 * The walking camera stays in gallery space. Transform just the gaze
 * target into the seated actor's local row for the normal eye solver. */
export class Regular {
  readonly home=new T.Group();
  readonly reply:Response;
  readonly name:string;
  private readonly actor:ReturnType<typeof tailor>;
  private readonly seat:Seat={x:0,y:0,z:0,vip:false,taken:true};
  private readonly observer:CompanyContext={position:'aisle',event:'ordinary',quiet:true,night:true};
  private readonly point=new T.Vector3();
  private readonly shoe=shadow();
  private time=0;
  private address=-1;
  constructor(readonly index:number) {
    const {name,activity,look,tempo,hand,greeting}=cast[index];
    this.name=name;
    const gesture={hand,then:'nod' as const,reaction:greeting};
    const part:Identity={id:901+index,name,card:false,activity,look,tempo,
      delay:.116,handover:gesture,again:gesture};
    const suit=style(part);
    [suit.wool,suit.trim,suit.cloth]=dyes[index];
    suit.skin.detail=true;
    if(index===1)suit.skin.beard=.53;
    const {fig}=this.actor=tailor(part,false,suit);
    this.reply={id:part.id,name,x:0,y:1.37,z:0,seat:0,gesture:hand,reaction:greeting,event:'idle',time:14};
    this.home.name='A regular at the window';
    this.home.add(fig.root,this.shoe);
    this.home.visible=false;
    fig.root.name=name;
    fig.sitTarget=fig.sit=1;
    fig.seatPose=new SeatPose();
    fig.focus=fig.onboard=true;
    this.time=4.1+index*5.85;
  }
  place(room:T.Group,bench:T.Object3D,bay:number,side:number,pad:number){
    const f=this.actor.fig;
    this.home.position.copy(bench.position);
    this.home.rotation.y=bench.rotation.y+Math.PI;
    const x=this.seat.x=this.reply.x=-side*pad*.63;
    this.shoe.position.set(x,.012,-.457);
    f.root.position.set(x,0,0);
    f.seatSide=Math.sign(x);
    if(this.address!==bay){
      this.address=bay;
      this.reply.event='idle';
      this.reply.time=14;
      this.animate(1);
    }
    this.home.visible=true;
    room.add(this.home);
  }
  greet(){
    if(this.reply.time<1.75)return;
    this.reply.event='greet';
    this.reply.time=0;
  }
  private animate(dt:number){
    const {fig,performance}=this.actor,pose=fig.seatPose!;
    pose.follow(fig,this.seat,dt);
    // The bench pan is 5 cm higher than the sprung seat in the coach.
    // Raise the hip target while solving both shoes against deck level.
    pose.height=.625;
    performance.step(fig,this.reply,undefined,this.observer,dt,this.time,null);
    fig.update(dt,this.time);
  }
  step(dt:number,cam:T.PerspectiveCamera,reduced:boolean){
    if(!this.home.visible||dt<=0)return;
    const p=this.home.worldToLocal(this.point.copy(cam.position));
    this.reply.time+=dt;
    if(this.reply.time>5.8)this.reply.event='idle';
    this.time+=dt;
    this.observer.x=p.x;
    this.observer.y=p.y;
    this.observer.z=p.z;
    this.observer.reduced=reduced;
    this.animate(dt);
  }
}
