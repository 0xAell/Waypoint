import * as T from 'three';
import { CueWheel } from './wheel';
import type { Change } from './mechanism';
import { Levers } from './levers';
import { damp, smooth } from '../../core/math';
import { PrintingPress, u, v } from './strips';
import { faceHeight, faceWidth, keys, titleSlots } from './face';

type Cap = { key:string; x:number; y:number; z:number; top:number; index:number; count:number };

/** One moving mesh for ivory keys and paper. Every ticket has two
 * fixed halves and a single hinged leaf printed on both sides. */
export class Panel {
  readonly levers:Levers;
  readonly wheel:CueWheel;
  readonly caps: Cap[]=[];
  readonly mesh: T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  readonly sleeves: {x:number; y:number; top:number; half:number; index:number; face:number}[]=[];
  private readonly press=new PrintingPress();
  private turn = .459;
  private readonly paper:T.BufferAttribute;
  private readonly light:T.BufferAttribute;
  private readonly hits=new T.Raycaster();
  private readonly pointer=new T.Vector2();
  private readonly local=new T.Vector3();
  private readonly edge:number[]=[];
  private readonly positions:T.BufferAttribute;
  private finger='';
  private glow='';
  private aim=-1;
  private decay=0;
  private readonly focus=new Map<number,number>();
  private pressTime=0;
  private pressed='';

  constructor(map:T.CanvasTexture, width:number){
    const unit=width/faceWidth;
    const positions:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[];
    let moving=false;
    const rectangle=(x:number,y:number,w:number,h:number,z:number,k:number)=>{
      for(const corner of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        const tx=x+corner[0]*w/2,ty=y+corner[1]*h/2;
        positions.push((tx-faceWidth/2)*unit,(faceHeight-ty)*unit,z);
        if(moving)uv.push(u(tx),v(ty));
        else uv.push(tx/faceWidth,1-ty/faceHeight);
        colors.push(k,k,k);
      }
    };
    const flank=(start:number)=>{
      for(let i=0;i<4;i++){
        const l=start+i,r=start+(i+1)%4;
        indices.push(l,r,r+4,l,r+4,l+4);
      }
    };
    const raised=(x:number,y:number,w:number,h:number,top:number,key='')=>{
      const index=positions.length/3;
      const start=indices.length/3;
      rectangle(x,y,w,h,.002,.24);
      rectangle(x,y,w,h,top-.003,.76);
      rectangle(x,y,w-2.5,h-2.5,top,1);
      flank(index);flank(index+4);
      const a=index+8;
      indices.push(a,a+1,a+2,a,a+2,a+3);
      if(!key)return;
      this.caps.push({key,top,x:(x-faceWidth/2)*unit,y:(faceHeight-y)*unit,z:top,index:index+4,count:8});
      this.edge.push(start);
    };
    // The light tubes sample the existing chrome at cabinet resolution.
    for(const s of [-1,1]) {
      raised(336+s*294,676,17,565,.012);
      for(const x of [155,179,203])raised(336+s*x,841,13,249,.009);
    }
    const finish=(texture:T.Texture)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(indices);
      g.computeBoundingSphere();
      return new T.Mesh(g,new T.MeshBasicMaterial({map:texture,vertexColors:true,toneMapped:false,fog:false}));
    };
    const tubes=finish(map);
    positions.length=uv.length=colors.length=indices.length=0;
    moving=true;
    for(let i=0;i<keys.length;i++)raised(124+23.5*i,655.5,20,35,.031,keys[i]);
    for(const [x,key] of [[86,'<'],[586,'>']] as const)raised(x,651,30,44,.041,key);

    // Two fixed halves, followed by recto and verso sharing the hinge.
    for (const {x,y} of titleSlots) {
      const top=.013,half=22*unit;
      const card=(at:number,reverse=false)=>{
        const i=positions.length/3;
        rectangle(x+72,at,144,22,top,1);
        if(reverse)indices.push(i,i+2,i+1,i,i+3,i+2);
        else indices.push(i,i+1,i+2,i,i+2,i+3);
      };
      const face=indices.length/3;
      card(y+11);card(y+33);
      this.sleeves.push({
        x:(x+72-faceWidth/2)*unit, y:(faceHeight-y-22)*unit, top,half,index:positions.length/3,face,
      });
      card(y+11);card(y+11,true);
    }
    this.mesh=finish(this.press.map);
    this.mesh.add(tubes);
    const movingPart=(key:string)=>(this.mesh.geometry.getAttribute(key) as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    this.positions=movingPart('position');
    this.paper=movingPart('uv');
    this.light=movingPart('color');
    this.mesh.name='Ivory plungers and selection levers';
    this.levers=new Levers(this.mesh);
    this.wheel=new CueWheel(this.mesh,map);
  }
  dispose(){this.press.map.dispose()}
  inReach(camera:T.PerspectiveCamera) {
    // A hand must be in front of the glass. The bevels are double-edged
    // in profile, so a side view of the shell cannot operate the rack.
    const eye=this.mesh.worldToLocal(this.local.copy(camera.position));
    // Use one reach limit at the middle of the rack. Comparing each
    // key's depth independently used to send K and 9 to different UIs.
    return eye.z>.04&&Math.hypot(eye.x,eye.y-.635,eye.z-.029)<=2.045;
  }
  grip(camera:T.PerspectiveCamera,event:PointerEvent,stop:()=>void,turn:(key:string)=>void,change?:Change){
    if(!this.inReach(camera))return;
    const handle=this.levers.grip(camera,event,stop,turn);
    if(handle)return handle;
    const u=event.clientX/innerWidth*2-1,v=1-event.clientY/innerHeight*2;
    const key=this.contact(camera,u,v);
    if(!key||this.aim!==-1||!keys.includes(key))return change&&this.wheel.grip(camera,event,stop,change);
    // Lock the key under the fingertip before it sinks. A second ray on
    // release could otherwise catch its neighbour at a grazing angle.
    stop();
    this.finger=key;
    const radius=event.pointerType==='touch'?16:10;
    return {
      held:true,
      move:(dx:number,dy:number)=>{
        if(Math.hypot(dx,dy)>radius)this.finger='';
        return true;
      },
      release:(cancel:boolean)=>{
        const engage=this.finger===key && !cancel;
        this.finger='';
        if(!engage)return;
        this.push(key);
        turn(key);
      },
    };
  }
  nameplate(camera:T.PerspectiveCamera,x:number,y:number) {
    this.hits.setFromCamera(this.pointer.set(x,y),camera);
    this.trace.copy(this.hits.ray).applyMatrix4(this.view.copy(this.mesh.matrixWorld).invert());
    const p=this.trace.intersectPlane(this.plate,this.local);
    return p && Math.abs(p.x)<.138 && Math.abs(p.y-.891)<.039;
  }
  private readonly trace=new T.Ray();
  private readonly view=new T.Matrix4();
  private readonly plate=new T.Plane(new T.Vector3(0,0,1),-.001);
  contact(camera:T.PerspectiveCamera,x:number,y:number) {
    this.aim=-1;
    if(!this.inReach(camera))return;
    this.hits.setFromCamera(this.pointer.set(x,y),camera);
    this.hits.far=2.49;
    const lever=this.levers.contact(this.hits);
    if(lever)return lever;
    if(this.wheel.hit(this.hits))return 'play';
    if(this.nameplate(camera,x,y))return 'inspect';
    const hit=this.hits.intersectObject(this.mesh,false)[0];
    const face=hit?.faceIndex;
    if(face==null)return;
    const i=this.edge.findIndex(n=>face>=n&&face<n+18);
    if(i>=0)return this.caps[i].key;
    // Only the face of a readable strip takes a selection. Farther away,
    // a tap still opens the accessible, large-print version of the rack.
    const card=this.sleeves.findIndex(s=>face>=s.face&&face<s.face+8);
    if(card>=0){
      this.aim=card;
      return String(card+1);
    }
  }
  hover(camera:T.PerspectiveCamera,x:number,y:number){
    const key=this.contact(camera,x,y);
    this.glow=key??'';
    this.decay=.92;
    return key;
  }
  clearAim(){
    this.decay=0;
    this.aim=-1;
    this.glow='';
  }
  private illuminate(dt:number,still:boolean){
    this.decay=Math.max(0,this.decay-dt);
    const key=this.finger||(this.decay?this.glow:'');
    const cap=key?this.caps.find(c=>c.key===key):undefined;
    const paper=key&&this.aim>=0&&!this.finger?this.sleeves[this.aim].index-8:-1;
    const enamel=cap?cap.index+4:-1;
    if(paper>=0&&!this.focus.has(paper))this.focus.set(paper,0);
    if(enamel>=0&&!this.focus.has(enamel))this.focus.set(enamel,0);
    for(const [offset,previous] of this.focus){
      const to=offset===paper||offset===enamel?1:0;
      if(previous===to)continue;
      const t=still?to:damp(previous,to,to?21:18,dt);
      const lit=Math.abs(t-to)<.002?to:t;
      if(!lit)this.focus.delete(offset);
      else this.focus.set(offset,lit);
      const length=offset<this.sleeves[0].index-8?4:8;
      for(let i=0;i<length;i++)this.light.setXYZ(offset+i,1+.38*lit,1+.025*lit,1-.39*lit);
      this.light.needsUpdate=true;
    }
  }
  push(key:string){
    if(key==='play')this.wheel.push();
    this.levers.push(key);
    this.pressed=key;
    this.pressTime=.16;
  }
  private changePage(dt:number,still:boolean) {
    if(this.turn>=.46)return;
    this.turn=still?.46:Math.min(.46,this.turn+dt);
    const next=this.press.slot,old=1-next;
    const side=(i:number,y:number,h:number,slot:number)=>{
      this.paper.setY(i,v(y,slot));this.paper.setY(i+3,v(y,slot));
      this.paper.setY(i+1,v(y+h,slot));this.paper.setY(i+2,v(y+h,slot));
    };
    for(const [i,s] of this.sleeves.entries()){
      const t=this.turn-Math.floor(i/3)*.042-(i%3)*.009;
      const fraction=smooth(0,.34,t);
      const moving=fraction>0&&fraction<1;
      const y=titleSlots[i].y;
      // The next title is behind the previous face and its artist is
      // printed on the back of that falling leaf. No scrolling text.
      side(s.index-8,y,22,fraction===0?old:next);
      side(s.index-4,y+22,22,fraction===1?next:old);
      side(s.index,y,22,old);
      side(s.index+4,y+44,-22,next);
      const angle=fraction*Math.PI;
      const rise=moving?s.half*Math.cos(angle):0;
      const out=moving?s.half*Math.sin(angle):0;
      for(let j=0;j<8;j++){
        const hinge=j%4===1||j%4===2;
        const k=1-(j<4?.7:.2)*Math.sin(angle);
        this.light.setXYZ(s.index+j,k,k,k);
        this.positions.setY(s.index+j,s.y+(hinge?0:rise));
        this.positions.setZ(s.index+j,s.top+(moving?.00055:0)+(hinge?0:out));
      }
    }
    this.positions.needsUpdate=this.paper.needsUpdate=this.light.needsUpdate=true;
  }
  step(display:string,dt:number,still:boolean,number:number) {
    this.levers.step(dt,still);
    if(this.press.print(display,number))this.turn=0;
    this.changePage(dt,still);
    this.illuminate(dt,still);
    this.pressTime=Math.max(0,this.pressTime-dt);
    for(const c of this.caps) {
      const down=c.key===this.finger||c.key===this.pressed&&this.pressTime>0;
      const to=c.top-(down?.021:display.includes(c.key)?.009:0);
      if(c.z===to)continue;
      const z=still?to:damp(c.z,to,down?40:18,dt);
      c.z=Math.abs(z-to)<.00008?to:z;
      for(let i=0;i<c.count;i++)this.positions.setZ(c.index+i,c.z-(i<4?.003:0));
      this.positions.needsUpdate=true;
    }
  }
}
