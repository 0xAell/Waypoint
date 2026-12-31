import * as T from 'three';
import { Grip, gripOn } from '../core/grip';
import { damp, lerp, smooth } from '../core/math';
import type { Sound } from '../core/audio';
import { plate } from '../core/joinery';
import { Paint, PI, beam, curve, gold, half, ink, pool, star, type XYZ } from '../inside/art';
import { steam } from '../inside/counters';
import { surfaceFrame } from '../inside/cabinet';

const enamel = '#156262', shade = '#112f36', copper = '#b96632';
const axle = -.149, pivot = .228, spout = [.229,.07,0] as XYZ;
const flat: XYZ = [half,0,0];

function cradle() {
  const p = new Paint(), { b } = p;
  // Separate trestles keep the trunnions of the pot clear of the hot plate.
  plate(b,.35,.31,.026,.052,shade,[axle,.016,0],flat);
  plate(b,.345,.305,.006,.047,copper,[axle,.029,0],flat);
  plate(b,.334,.294,.006,.047,'#301f21',[axle,.034,0],flat);
  b.cyl(.088,.101,.042,ink,[axle,.057,0],undefined,24);
  for (let i=0;i<18;i++) {
    const a=2*PI*i/18;
    p.l.box(.013,.015,.003,'#f29a42',[axle+.096*Math.sin(a),.058,.096*Math.cos(a)],[0,a,0]);
  }
  b.cyl(.094,.094,.006,copper,[axle,.082,0],undefined,24);
  b.cyl(.084,.084,.005,ink,[axle,.086,0],undefined,24);
  for (const d of [-1,1]) {
    const z=d*.129;
    for (const dir of [-1,1]) {
      const x=axle+dir*.086;
      beam(b,[x,.038,z],[axle,pivot,z],.011,copper,1,10);
      beam(b,[x,.04,z+.009],[axle,pivot,z+.009],.003,gold);
      b.cyl(.021,.025,.014,shade,[x,.043,z]);
      b.cyl(.018,.018,.005,gold,[x,.05,z]);
    }
    b.cyl(.018,.018,.061,copper,[axle,pivot,z],flat);
    b.cyl(.026,.026,.008,gold,[axle,pivot,z+d*.025],flat,18);
    b.cyl(.021,.021,.011,enamel,[axle,pivot,z+d*.028],flat,18);
  }
  star(b,[axle,pivot,.165],.019,gold,1.35);
  // Enamel pedestal supporting a two-place revolving salver.
  b.cyl(.102,.121,.019,shade,[.188,.011,0],undefined,28);
  b.cyl(.102,.103,.006,copper,[.188,.023,0],undefined,28);
  b.cyl(.161,.121,.009,ink,[.188,.029,0],undefined,36);
  pool(p.group,-.008,.009,.924,.508,'#27150e',.81,.0015);
  return p.finish();
}

function teapot() {
  const p=new Paint(), { b }=p;
  b.lathe([[0,-.118],[.065,-.118],[.066,-.108],[.098,-.072],[.116,-.028],[.117,.004],
    [.112,.03],[.096,.055],[.065,.073],[.064,.085],[0,.085]],enamel,undefined,undefined,32);
  for(const [h,r,t,col] of [[-.11,.066,.004,copper],[-.078,.095,.002,gold],[-.072,.098,.0018,copper],
     [.005,.117,.003,copper],[.012,.116,.001,gold],[.079,.065,.004,gold],[.085,.069,.004,copper]] as const)
    b.torus(r,t,col,[0,h,0],flat);
  for(let i=0;i<20;i++){
    const a=i*PI/10,s=Math.sin(a),c=Math.cos(a);
    beam(b,[s*.116,.014,c*.116],[s*.105,.04,c*.105],.0013,'#31807a');
    b.box(.011,.011,.002,i%2?'#cd9746':'#f1d38f',[s*.116,-.019,c*.116],[0,a,PI/4]);
    beam(b,[s*.116,-.024,c*.116],[s*.109,-.048,c*.109],.0015,gold);
  }
  b.ball(.068,shade,[0,.086,0],[1,.45,1],20);
  b.cyl(.019,.031,.012,copper,[0,.118,0]);
  b.ball(.02,'#651e13',[0,.134,0],[1.04,.77,1.04]);
  b.cyl(.008,.012,.005,gold,[0,.149,0]);
  curve(b,[[-.089,.048,0],[-.178,.073,0],[-.2,.026,0],[-.173,-.038,0],[-.087,-.064,0]],.013,shade);
  curve(b,[[-.094,.052,0],[-.178,.08,0],[-.211,.022,0],[-.176,-.045,0],[-.098,-.064,0]],.0038,gold);
  for(const y of [-.062,.049])b.ball(.019,copper,[-.099,y,0]);
  const path=new T.CatmullRomCurve3([[.084,-.04,0],[.156,-.008,0],[.191,.054,0],spout].map(v=>new T.Vector3(...v)));
  // A flared open lip. Its axis is carried by the pot, the stream by gravity.
  for(let i=0;i<9;i++) {
    const a=path.getPoint(i/9),dest=path.getPoint((i+1)/9);
    const r=(i:number)=>.012+.024*(1-smooth(0,6,i))+.005*smooth(7,9,i);
    const g=new T.CylinderGeometry(r(i+1),r(i),dest.distanceTo(a)+.001,12);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dest.clone().sub(a).normalize()));
    b.add(g,i===8?gold:enamel,a.lerp(dest,.5).toArray() as XYZ);
  }
  b.cyl(.012,.012,.004,'#341714',spout,[0,0,-1.45],16);
  const o=p.finish();
  o.position.set(axle,pivot,0);
  return o;
}

function placeSetting(x:number, d:number) {
  const p=new Paint(), {b}=p, glaze=d<0?'#fff1d6':'#d5eadc';
  b.lathe([[0,.002],[.049,.002],[.075,.011],[.074,.014],[.047,.008],[.001,.008]],glaze,[x,0,0],undefined,24);
  b.torus(.074,.0018,gold,[x,.013,0],flat);
  b.torus(.053,.0012,enamel,[x,.01,0],flat);
  b.lathe([[.003,.008],[.032,.008],[.033,.014],[.043,.028],[.052,.068],
    [.052,.073],[.048,.073],[.046,.045],[.039,.027],[.027,.016],[0,.016]],glaze,[x,0,0],undefined,28);
  b.torus(.05,.002,gold,[x,.073,0],flat);
  b.torus(.05,.002,enamel,[x,.061,0],flat);
  b.torus(.045,.002,copper,[x,.036,0],flat);
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    b.box(.007,.007,.0025,enamel,[x+.048*Math.sin(a),.049,.048*Math.cos(a)],[0,a,PI*.25]);
  }
  curve(b,[[x,.059,d*.047],[x,.065,d*.072],[x,.053,d*.083],
    [x,.034,d*.074],[x,.029,d*.042]],.0055,glaze,12);
  const surface=new Paint();
  surface.b.cyl(.047,.047,.003,'#843308',[0,0,0],undefined,28);
  surface.b.torus(.04,.0014,'#ffc566',[0,.0016,0],flat);
  for(const [r,u,v] of [[.0025,.012,.034],[.003,.016,.03],[.0017,.02,.028]])
    surface.b.ball(r,gold,[u,.002,v],[1,.22,1],7);
  const liquid=surface.finish();
  liquid.position.x=x;
  liquid.visible=false;
  const vapour=new T.Group();
  const rise=steam(vapour,x,.072,0,.092,2+d);
  vapour.visible=false;
  return { body:p, surface:liquid, vapour, rise };
}

function twoPlaces() {
  const p=new Paint(), { b }=p;
  b.cyl(.172,.163,.011,copper,[0,-.006,0],undefined,40);
  b.cyl(.169,.169,.006,'#274444',[0,-.003,0],undefined,40);
  b.torus(.17,.0027,gold,[0,0,0],flat);
  // Both settings rotate together. The two infusions rise independently.
  const cups=[placeSetting(-.087,-1),placeSetting(.087,1)];
  for(const c of cups){
    p.group.add(c.body.finish(),c.vapour,c.surface);
  }
  const tray=p.finish();
  tray.position.set(.188,.046,0);
  return {tray,cups};
}

export class NightTea {
  readonly root=surfaceFrame(2,-1);
  readonly kettle=teapot();
  readonly tray:T.Group;
  readonly cups:ReturnType<typeof placeSetting>[];
  readonly stream=new T.Mesh(
    new T.CylinderGeometry(.0065,.004,1,8),
    new T.MeshBasicMaterial({color:'#e18a34'}),
  );
  private clock=0;
  private time=-1;
  private held=false;
  private served=0;
  private turning=false;
  private turns=0;

  constructor(){
    const places=twoPlaces();
    this.cups=places.cups;
    this.tray=places.tray;
    this.stream.visible=false;
    this.root.name='Driver’s blend · cloves and orange';
    this.root.add(cradle(),this.kettle,this.tray,this.stream);
  }
  clear(){
    this.time=-1;
    this.held=false;
    this.served=this.turns=this.clock=0;
    this.kettle.rotation.z=this.tray.rotation.y=0;
    this.stream.visible=false;
    for(const c of this.cups)c.surface.visible=c.vapour.visible=false;
  }
  grip(cam:T.Camera,pointer:PointerEvent,sound:Sound,stop:()=>void){
    if(this.time>=0||this.served)return;
    const handle=(a:number)=>new T.Vector3(-.2,.026,0).applyAxisAngle(new T.Vector3(0,0,1),a).add(this.kettle.position);
    const start=handle(this.kettle.rotation.z),end=handle(-.508);
    if(!gripOn(cam,this.root,pointer,start,end,25))return;
    return new Grip(start,end,f=>{
      if(!this.held)stop();
      this.held=true;
      this.kettle.rotation.z=-.329*f;
    },(f,cancel)=>{
      this.held=false;
      if(cancel)this.kettle.rotation.z=0;
      else if(f>.58){
        this.start(sound);
        this.time=.033+.267*f;
      }
    });
  }
  start(sound:Sound){
    if(this.time>=0||this.held)return;
    this.time=0;
    this.turning=this.served>0;
    sound.fx(this.turning?'gear':'switch',.78);
  }
  step(dt:number, sound:Sound, reduced:boolean){
    if(!reduced)this.clock+=dt;
    for(const cup of this.cups)if(cup.vapour.visible)cup.rise(this.clock);
    if(this.held)return;
    if(this.time<0){
      const angle=this.kettle.rotation.z;
      if(angle)this.kettle.rotation.z=reduced||angle>-.002?0:damp(angle,0,18,dt);
      return;
    }
    this.time+=dt;
    const change=this.turning ? .71 : 0;
    if(this.turning){
      const u=reduced?1:smooth(0,change,this.time);
      this.tray.rotation.y=(this.turns+u)*PI;
    }
    const t=this.time-change;
    if(t<0)return;
    if(this.served===2){
      // Let the player put either cup nearest the bus without refilling
      // a full one. Only clear the settings when the counter is out of sight.
      this.turns=(this.turns+1)%2;
      this.time=-1;
      sound.fx('china',1.1);
      return;
    }
    const cup=this.cups[this.served];
    const pour=smooth(.047,.462,t)*(1-smooth(1.5,2.04,t));
    const a=reduced?0:-.508*pour;
    this.kettle.rotation.z=a;
    const fill=smooth(.376,1.665,t);
    if(fill>0){
      if(!cup.surface.visible)sound.fx('pour',.86+.19*this.served);
      cup.surface.visible=true;
      cup.surface.position.y=lerp(.017,.066,fill);
      cup.surface.scale.setScalar(.76+.26*Math.sqrt(fill));
      cup.vapour.visible=fill>.4 && !reduced;
    }
    const flow=smooth(.354,.471,t)*(1-smooth(1.483,1.622,t));
    this.stream.visible=!reduced && flow>.01;
    if(this.stream.visible){
      const px=axle+spout[0]*Math.cos(a)-spout[1]*Math.sin(a);
      const py=pivot+spout[0]*Math.sin(a)+spout[1]*Math.cos(a);
      const dy=py-(this.tray.position.y+.017+.049*fill);
      const dx=px-(this.tray.position.x-.087+.003*Math.sin(t*15));
      const width=flow*(1+.057*Math.sin(t*28.6));
      this.stream.position.set(px-dx/2,py-dy/2,0);
      this.stream.rotation.z=-Math.atan2(dx,dy);
      this.stream.scale.set(width,Math.hypot(dx,dy)+.002,width);
    }
    if(t>=2.04){
      this.served++;
      if(this.turning)this.turns++;
      this.time=-1;
      sound.fx('china',.82);
    }
  }
}
