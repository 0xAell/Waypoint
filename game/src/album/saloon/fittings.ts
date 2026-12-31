import * as T from 'three';
import { Builder, canvasTexture, enamel } from '../../core/builder';
import { ease, plate } from '../../core/joinery';
import { pilot } from '../../bus/cockpit';
import { deck } from '../../bus/aisle-fit';
import { Grip } from '../../core/grip';
import { damp } from '../../core/math';
import type { Fare } from '../../manhattan/schedule';
import { doorKey, doorLine } from '../../manhattan/boarding';
import { GripZone } from '../../manhattan/palm';
import type { Duty } from '../../manhattan/duty';
import { rearPost } from '../stereo/mount';
import { StepPost } from './stepPost';
import { StopBlind } from './blind';
import { StopCords, type Cord } from './cord';

type Act = 'stop' | 'door' | 'scenery' | 'relief' | 'alight';
type XYZ = [number, number, number];
const black = '#191917', edge = '#7d5733', brass = '#d0a269', ivory = '#ffe6af';
const end: XYZ = [Math.PI/2,0,0];
const veneer = { stop:'#951e18', alight:'#bb2c1a', door:'#315749', scenery:'#112c31', relief:'#2a3534' };

/** Real contacts. A stop plunger on each grab post, and three small controls
 * on the driver's desk, plus the driver’s own exit request. All distances and travel are in bus-local metres. */
function fitting(kind: Act, label: string) {
  const base = new Builder('indexed'), button = new Builder('indexed');
  const rail = kind === 'stop';
  const lever = kind === 'scenery';
  const exit = kind === 'alight';
  const w = rail ? .113 : exit ? .106 : .097, h = rail ? .171 : exit ? .151 : .137;
  if (rail) {
    for(const s of [-1,1]) {
      base.cyl(.027,.027,.025,edge,[0,s*.082,-.047],undefined,18);
      base.cyl(.028,.028,.008,brass,[0,s*.089,-.047],undefined,18);
      ease(base,.054,.022,.043,.004,black,[0,s*.066,-.032]);
    }
  }
  if(exit){
    // A shallow bracket, fixed to the top of the left switch bank.
    // Keep the sightline down the left side of the windshield clear.
    for(const side of [-1,1]) {
      const x=side*.032;
      ease(base,.014,.128,.032,.004,black,[x,-.076,-.019],[-.19,0,0]);
      base.box(.027,.012,.057,edge,[x,-.135,-.029],[-.82,0,0]);
      base.cyl(.006,.006,.004,brass,[x,-.097,.004],end,10);
    }
  }
  plate(base,w,h,.044,.023,black,[0,0,0]);
  plate(base,w-.004,h-.004,.019,.021,brass,[0,0,.018]);
  plate(base,w-.009,h-.009,.009,.019,edge,[0,0,.026]);
  plate(base,w-.013,h-.013,.008,.017,rail?'#322424':black,[0,0,.03]);
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      const x=s*(w/2-.017), y=j*(h/2-.016);
      base.cyl(.003,.003,.002,brass,[x,y,.034],end,9);
      base.box(.004,.0008,.001,edge,[x,y,.035],[0,0,s*.53]);
    }
  }
  const r=rail?.037:exit?.033:.029;
  if(lever){
    plate(base,.022,.059,.007,.01,'#6b5439',[0,0,.035]);
    plate(base,.017,.057,.007,.008,'#070706',[0,0,.036]);
    for(let i=-2;i<=2;i++)for(const s of [-1,1])
      base.box(.008,.001,.001,brass,[s*.02,i*.012,.035]);
    button.cyl(.004,.006,.042,brass,[0,0,.023],end,12);
    ease(button,.056,.022,.022,.009,'#c18b53',[0,0,.04]);
    ease(button,.053,.018,.014,.006,ivory,[0,0,.047]);
    for(let i=-3;i<=3;i++)button.box(.001,.012,.001,'#a17245',[i*.006,0,.054]);
  }else{
    const y=rail?-.011:-.01;
    base.cyl(r+.006,r+.009,.009,edge,[0,y,.036],end,24);
    base.torus(r+.003,.003,brass,[0,y,.04]);
    base.cyl(r+.001,r+.001,.005,'#0e0c0b',[0,y,.041],end,24);
    button.cyl(r-.001,r,.016,veneer[kind],[0,0,0],end,24);
    button.torus(r-.0032,.0025,veneer[kind],[0,0,.008]);
    button.cyl(r-.004,r-.003,.004,veneer[kind],[0,0,.008],end,24);
    button.torus(r-.007,.0008,ivory,[0,0,.011]);
    // The leaf of each folding door on the push cap.
    if(kind==='door'){
      for(const s of [-1,1]) {
        button.box(.011,.023,.001,ivory,[s*.007,0,.011]);
        button.box(.005,.011,.001,'#1c443b',[s*.007,.003,.0117]);
      }
    }else if(exit){
      // A left-hand jamb, open door and the arrow out to the street.
      button.box(.003,.029,.001,ivory,[-.014,0,.011]);
      for(const sign of [-1,1]){
        button.box(.019,.003,.001,ivory,[-.006,sign*.013,.011]);
        button.box(.013,.0036,.001,ivory,[.012,sign*.004,.011],[0,0,-sign*.79]);
      }
      button.box(.024,.004,.001,ivory,[.004,0,.011]);
    }else if(kind==='relief'){
      button.torus(.014,.0015,ivory,[0,0,.011]);
      button.box(.027,.003,.001,ivory,[0,0,.011]);
      button.box(.003,.014,.001,ivory,[0,-.007,.011]);
    }else{
      button.box(.036,.007,.001,ivory,[0,0,.011]);
    }
  }
  const geometry = base.geometry(), keyGeometry = button.geometry();
  const face = canvasTexture(384,128,(g,w,h)=>{
    g.fillStyle=lever?'#192429':rail||exit?'#701b14':'#18312b';
    g.fillRect(0,0,w,h);
    g.strokeStyle='#e7be81';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#fff2c6';g.font='bold 99px Arial, sans-serif';g.fillText(label,w/2,h*.54,w-26);
  });
  const cancel = rail ? canvasTexture(384,128,(g,w,h)=>{
    g.fillStyle='#3e2115';g.fillRect(0,0,w,h);
    g.strokeStyle='#f9bf64';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);
    g.fillStyle='#ffd193';g.font='bold 100px Arial, sans-serif';g.textBaseline='middle';g.textAlign='center';
    g.fillText('CANCEL',w/2,h*.54,w-24);
  }):undefined;
  const legend = new T.MeshBasicMaterial({map:face, toneMapped:false});
  const signs=new T.PlaneGeometry(w-.025,(w-.025)/3);
  const bulb = new T.SphereGeometry(.005,10,6);
  const glow = new T.MeshBasicMaterial({color:'#5e4837',toneMapped:false});
  const lamp = new T.Color(rail||exit?'#ffb84c':'#a6f1bd');
  const off = new T.Color('#563421');
  const light = kind==='door' ? new T.Mesh(new T.TorusGeometry(.032,.0034,6,32),glow) : undefined;
  const amber = new T.Color('#ffbb54');
  const alt = lever ? canvasTexture(384,128,(g,w,h)=>{
    g.fillStyle='#122025';g.fillRect(0,0,w,h);
    g.fillStyle='#fff1c9';g.font='bold 97px Arial, sans-serif';g.textAlign='center';g.fillText('CITY',w/2,h*.78,w-28);
  }):undefined;
  const other = alt ? new T.MeshBasicMaterial({map:alt,toneMapped:false}) : undefined;
  const create = () => {
    const root=new T.Group();
    const head = new T.Mesh(keyGeometry,enamel);
    if (light) {
      light.name='Door key surround';
      light.position.z=.006;
      light.visible=false;
      head.add(light);
    }
    const sign = new T.Mesh(signs,legend);
    sign.position.set(0,rail?.046:.04,.035);
    if(other){
      const lower=new T.Mesh(signs,other);
      lower.position.set(0,-.041,.0355);
      root.add(lower);
    }else{
      const indicator=new T.Mesh(bulb,glow);
      indicator.position.set(0,rail?-.066:-.052,.035);
      root.add(indicator);
    }
    head.position.set(0,lever?0:rail?-.011:-.01,lever?.038:.051);
    root.add(new T.Mesh(geometry,enamel),sign,head);
    return {root,head,kind,touch:false};
  };
  return {
    create,
    tell(on:boolean, cue?:string){
      if(light)light.visible=doorKey(cue);
      glow.color.copy(light?.visible&&!on?amber:on?lamp:off);
      if(cancel)legend.map=on?cancel:face;
    },
    dispose(){
      geometry.dispose();keyGeometry.dispose();face.dispose();cancel?.dispose();legend.dispose();
      light?.geometry.dispose();
      signs.dispose();bulb.dispose();glow.dispose();other?.dispose();alt?.dispose();
    },
  };
}

type Pad = ReturnType<ReturnType<typeof fitting>['create']>;
export type Contact = import('../worlds/platform').Keepsake | Pad | Cord | Fare | 'front' | 'wheel' | 'board' | 'approach' | number;

export class RideButtons {
  readonly pads: Pad[] = [];
  private readonly parts = {
    stop:fitting('stop','STOP'), alight:fitting('alight','EXIT'), door:fitting('door','DOORS'),
    scenery:fitting('scenery','TOUR'), relief:fitting('relief','RELIEF'),
  };
  readonly post:StepPost;
  readonly blind:StopBlind;
  readonly cords:StopCords;
  private readonly stand:T.Mesh;
  private readonly ray=new T.Raycaster();
  private readonly screen=new T.Vector2();
  private readonly inverse=new T.Matrix4();
  private readonly contact=new T.Ray();
  private readonly local=new T.Ray();
  private readonly point=new T.Vector3();
  private readonly box=new T.Box3();
  private readonly rim=new GripZone();
  private readonly face=new T.Sphere(new T.Vector3(),.158);
  private down?:Pad;
  private drag?:number;
  private hold=0;

  constructor(private readonly parent:T.Group){
    const pad=(kind:Act, name:string, anchor:XYZ, yaw:number, pitch=0)=>{
      const p=this.parts[kind].create();
      p.root.name=name;
      p.root.position.set(...anchor);
      p.root.rotation.set(pitch,yaw,0,'YXZ');
      if(kind==='stop')p.root.translateZ(.047);
      else if(kind!=='alight')p.root.scale.setScalar(.9);
      this.parent.add(p.root);
      this.pads.push(p);
      return p;
    };
    pad('stop','Rear stop',[-rearPost.x,1.62,rearPost.z],2.68);
    pad('stop','Aisle stop',[.574,1.655,2.722],-1.78);
    pad('stop','Centre stop',[.814,1.63,-.793],-.98);
    pad('stop','Front stop',[1.114,1.615,-2.723],-1.74);
    const post=pad('stop','Step request',[1.138,1.677,-3.774],-1.24);
    this.post=new StepPost(post.root);
    this.blind=new StopBlind(this.parent);
    this.cords=new StopCords(this.parent);
    // One bank of three switches, bolted through the desktop. The pitch
    // follows the instrument binnacle, clear of the lyric glass on its right.
    const anchor:XYZ=[-.276,1.394,-5.044], yaw=-.48, pitch=-.36;
    const block = new Builder('indexed');
    plate(block,.291,.142,.051,.022,black,[0,0,-.025]);
    plate(block,.288,.138,.012,.019,edge,[0,0,-.003]);
    plate(block,.285,.135,.006,.018,'#382625',[0,0,.004]);
    for (const side of [-1,1]) {
      ease(block,.031,.116,.058,.004,black,[side*.098,-.071,-.031],[.36,0,0]);
      ease(block,.043,.009,.084,.003,edge,[side*.098,-.124,-.052],[.36,0,0]);
    }
    const stand = this.stand = new T.Mesh(block.geometry(),enamel);
    stand.position.set(...anchor);
    stand.rotation.set(pitch,yaw,0,'YXZ');
    this.parent.add(stand);
    const at=(i:number):XYZ=>[anchor[0]+i*.091*Math.cos(yaw),anchor[1],anchor[2]-i*.091*Math.sin(yaw)];
    pad('door','Door control',at(-1),yaw,pitch);
    pad('scenery','Scenery',at(0),yaw,pitch);
    pad('relief','Relief',at(1),yaw,pitch);
    pad('alight','Driver exit',[-1.081,1.627,-5.183],.17,-.16);
  }

  press(pad:Pad,d:Duty){
    if(pad.kind==='door'||pad.kind==='scenery')this.reach(d,pad);
    this.down=pad;
    this.hold=.145;
  }

  private reach(d:Duty, pad:Pad){
    if(d.relief.operating||d.model.windshield.reduced)return;
    const {head,root}=pad;
    const lever=pad.kind==='scenery', start=head.rotation.x;
    const wristAngle=new T.Euler(-.064,-.43,.96);
    root.updateMatrix();
    let grabbed=this.drag!==undefined;
    d.model.gesture.useDesk(lever?'tour-lever':'door-cap',{
      holder:pad,
      held:()=>lever && this.drag!==undefined,
      aim:(point,normal,wrist,press,slide)=>{
        if(lever){
          const stop=d.voyage.sceneryChoice.cityOnly?.36:-.32;
          grabbed ||= this.drag!==undefined;
          const to=this.drag??stop;
          head.rotation.x=grabbed?to:start+(to-start)*slide;
        } else head.position.z=.051-.012*press;
        head.updateMatrix();
        point.set(0,0,lever?.054:.011).applyMatrix4(head.matrix).applyMatrix4(root.matrix);
        point.x-=pilot.x;point.y-=deck;point.z-=pilot.z;
        normal.set(0,0,1).applyQuaternion(head.quaternion).applyQuaternion(root.quaternion);
        wrist.setFromEuler(wristAngle);
      },
    });
  }

  lever(cam:T.PerspectiveCamera, pad:Pad, d:Duty, commit:()=>void) {
    const city=d.voyage.sceneryChoice.cityOnly;
    const from=city?.36:-.32, to=city?-.32:.36;
    const at=(angle:number)=>new T.Vector3(0,-.052*Math.sin(angle),.038+.052*Math.cos(angle))
      .applyMatrix4(pad.root.matrixWorld).project(cam);
    return new Grip(at(from),at(to),
      t=>{
        const first=this.drag===undefined;
        this.drag=from+(to-from)*t;
        if(first)this.reach(d,pad);
      },
      (t,cancel)=>{
        this.drag=undefined;
        if(!cancel && t>=.54 && d.voyage.sceneryChoice.cityOnly===city)commit();
      });
  }

  update(d:Duty,dt:number,reduced:boolean){
    this.hold=Math.max(0,this.hold-dt);
    const city=d.voyage.sceneryChoice.cityOnly;
    this.parts.door.tell(d.model.stepwells.frontTarget>0||d.model.stepwells.rearTarget>0,doorLine(d));
    this.parts.stop.tell(d.relief.exitRequested);
    this.post.update(d);
    this.blind.update(d,dt,reduced);
    this.cords.update(dt,reduced);
    this.parts.alight.tell(d.relief.exitRequested || d.status==='curb');
    this.parts.relief.tell(d.relief.operating);
    for(const pad of this.pads){
      const {head,kind}=pad;
      if(d.model.gesture?.holding(pad)){
        if(kind==='scenery'&&this.drag!==undefined)head.rotation.x=this.drag;
        continue;
      }
      const active=pad.touch||(pad===this.down&&this.hold>0);
      if(kind==='scenery'){
        const to=city ? .36 : -.32;
        head.rotation.x=this.drag ?? (reduced?to:damp(head.rotation.x,to,26,dt));
      }else{
        const to=active?.039:.051;
        head.position.z=reduced?to:damp(head.position.z,to,active?41:24,dt);
      }
    }
  }

  hit(d:Duty,cam:T.PerspectiveCamera,x:number,y:number):Contact|undefined {
    this.screen.set(2*x/innerWidth-1,1-2*y/innerHeight);
    this.ray.setFromCamera(this.screen,cam);
    const ray=this.local.copy(this.ray.ray).applyMatrix4(this.inverse.copy(this.parent.matrixWorld).invert());
    const {foot,relief}=d;
    const {walk}=foot;
    const box=(x:number,y:number,z:number,a:number,b:number,c:number,reach:number)=>{
      this.box.min.set(x-a,y-b,z-c);
      this.box.max.set(x+a,y+b,z+c);
      const at=ray.intersectBox(this.box,this.point);
      return !!at && at.distanceTo(ray.origin)<reach;
    };
    if(walk.active){
      if(foot.crossingStep)return;
      const stop=walk.pointAt(this.ray.ray);
      if(stop)return stop;
      // Up close, only the real opening can be used. At a distance
      // take the walk back by tapping a visible part of the coach.
      if(walk.inside||walk.returning||walk.distance>42)return;
      const onStep=ray.origin.x>=1.15&&box(1.226,1.42,-4.38,.12,1.08,.58,39);
      if(!onStep){
        if(walk.distance<2.47||!box(0,1.52,0,1.235,1.19,5.522,39))return;
        if(ray.origin.distanceTo(this.point)<1.72||Math.abs(this.point.y-2.71)<.0001)return;
      }
      const reach=this.point.distanceTo(ray.origin);
      if(walk.seesCoach(this.ray.ray,reach))return onStep&&walk.canBoard?'board':'approach';
      return;
    }
    if(foot.crossingStep)return;
    let hit:Pad|undefined;
    let closest=3.65;
    for(const pad of this.pads){
      if((pad.kind==='stop')!==relief.operating)continue;
      const r=this.contact.copy(this.ray.ray).applyMatrix4(this.inverse.copy(pad.root.matrixWorld).invert());
      if(r.origin.z<=0||r.direction.z>=-.16)continue;
      const distance=(.044-r.origin.z)/r.direction.z;
      if(distance<0||distance>=closest)continue;
      const at=r.at(distance,this.point);
      // Additional finger room on distant hand posts, never enough
      // for neighbouring desk keys to overlap.
      const margin=pad.kind==='stop'?Math.min(.098,distance*.042):.002;
      if(Math.abs(at.x)<.048+margin&&Math.abs(at.y)<.078+margin){
        closest=distance;hit=pad;
      }
    }
    if(!relief.operating)return hit;
    // Use the animated face, not the chair or the nearest rider to the aisle.
    // The fare is stable across a nod between press and release. Hands,
    // eyes and voices all stay with that passenger when the bus turns.
    let person:Fare|undefined;
    if(!foot.sitting&&!relief.exitRequested&&!foot.aisleGuide){
      const gaze=this.ray.ray;
      for(const p of d.coach.people){
        const r=p.rider;
        if(r.state!=='seated'||p.guest||!r.fig.root.visible)continue;
        const at=this.face.center.set(0,.014,0).applyMatrix4(r.fig.head.matrixWorld);
        if(at.distanceToSquared(gaze.origin)>1.89**2||!gaze.intersectSphere(this.face,this.point))continue;
        const reach=this.point.distanceTo(gaze.origin);
        if(reach<closest){
          closest=reach;
          person=p.ticket;
        }
      }
    }
    if(person)return person;
    if(hit)return hit;
    if(!relief.exitRequested&&!foot.aisleGuide){
      const cord=this.cords.hit(ray);
      if(cord)return cord;
    }
    if(box(1.22,1.4,-4.38,.12,1.05,.57,3.2))return 'front';
    // From the aisle offer the same tilted rim, spokes and centre pad
    // you can take hold of once seated. Keep the chair as a second target.
    if(!relief.exitRequested && (box(pilot.x,1.47,pilot.z,.264,.52,.33,4.7) ||
       this.rim.hit({wheel:d.model.wheel,cam},this.screen,4.7)))return 'wheel';
    if(foot.sitting||relief.exitRequested)return;
    // The pack of folding seats under the rear lounge is not in use.
    // Probe each pan and upright separately. An occupied place stops
    // the ray before a free cushion beyond it, just like its timber back.
    let nearest=1.85;
    let chair:number|undefined;
    for(let i=0;i<d.model.seats.length;i++){
      const seat=d.model.seats[i];
      const {x,y,z}=seat;
      if(seat.visitor||seat.stowed||Math.abs(z-ray.origin.z)>nearest+.29)continue;
      const half=seat.narrow?.19:.205;
      // Prefer the first visible surface, including when looking down
      // between two rows or leaning over the handle on an empty chair.
      if(!box(x,y+.441,z+.01,half,.049,.188,nearest)&&
         !box(x,y+.786,z+.216,half,.337,.062,nearest))continue;
      nearest=ray.origin.distanceTo(this.point);
      chair=seat.taken?undefined:i;
    }
    return chair;
  }

  dispose(){
    for(const {root} of this.pads)root.removeFromParent();
    this.stand.removeFromParent();
    this.stand.geometry.dispose();
    this.post.dispose();this.blind.dispose();this.cords.dispose();
    for(const kit of Object.values(this.parts))kit.dispose();
    this.pads.length=0;
  }
}
