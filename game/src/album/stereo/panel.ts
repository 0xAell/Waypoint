import * as T from 'three';
import { CueWheel } from './wheel';
import type { Change } from './mechanism';
import { Levers } from './levers';
import { damp } from '../../core/math';
import { faceHeight, faceWidth, keys, titleSlots } from './face';

type Cap = { key:string; x:number; y:number; z:number; top:number; index:number; count:number };

/** One moving mesh, one existing label texture. Each top samples the precise
 * patch of enamel on the shared machine face. Bevels are shaded locally.
 * A letter stays down while the rider looks for its matching number. */
export class Panel {
  readonly levers:Levers;
  readonly wheel:CueWheel;
  readonly caps: Cap[]=[];
  readonly mesh: T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  readonly sleeves: {x:number; y:number; top:number; half:number; index:number; face:number}[]=[];
  private bank = '';
  private turn = 1;
  private readonly hits=new T.Raycaster();
  private readonly pointer=new T.Vector2();
  private readonly local=new T.Vector3();
  private readonly edge:number[]=[];
  private readonly positions:T.BufferAttribute;
  private pressTime=0;
  private pressed='';

  constructor(map:T.CanvasTexture, width:number){
    const unit=width/faceWidth;
    const positions:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[];
    const rectangle=(x:number,y:number,w:number,h:number,z:number,k:number)=>{
      for(const corner of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        const tx=x+corner[0]*w/2,ty=y+corner[1]*h/2;
        positions.push((tx-faceWidth/2)*unit,(faceHeight-ty)*unit,z);
        uv.push(tx/faceWidth,1-ty/faceHeight);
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
    for(let i=0;i<keys.length;i++)raised(124+23.5*i,655.5,20,35,.031,keys[i]);
    for(const [x,key] of [[86,'<'],[586,'>']] as const)raised(x,651,30,44,.041,key);
    // The strip trays and the convex lighting tubes have real parallax too.
    for (const {x,y} of titleSlots) {
      const top=.013, half=23*unit;
      this.sleeves.push({
        x:(x+72-faceWidth/2)*unit, y:(faceHeight-y-22)*unit, top, half,
        index:positions.length/3+9, face:indices.length/3,
      });
      raised(x+72,y+22,148,46,top);
    }
    for(const s of [-1,1]) {
      raised(336+s*294,676,17,565,.012);
      for(const x of [155,179,203])raised(336+s*x,841,13,249,.009);
    }
    const geometry=new T.BufferGeometry();
    this.positions=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',this.positions);
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    this.mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,fog:false}));
    this.mesh.name='Ivory plungers and selection levers';
    this.levers=new Levers(this.mesh);
    this.wheel=new CueWheel(this.mesh,map);
  }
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
    return this.levers.grip(camera,event,stop,turn)??(change&&this.wheel.grip(camera,event,stop,change));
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
    const card=this.sleeves.findIndex(s=>face>=s.face+16&&face<s.face+18);
    if(card>=0)return String(card+1);
  }
  push(key:string){
    if(key==='play')this.wheel.push();
    this.levers.push(key);
    this.pressed=key;
    this.pressTime=.16;
  }
  // The top edges stay pinned. The cam releases the three rows a beat
  // apart, then gravity drops them back against their brass stops.
  private changePage(bank:string,dt:number,still:boolean) {
    if(bank!==this.bank){
      if(this.bank && bank)this.turn=0;
      this.bank=bank;
    }
    if(this.turn>=.46)return;
    this.turn=still?.46:Math.min(.46,this.turn+dt);
    for(const [i,s] of this.sleeves.entries()){
      const t=(this.turn-Math.floor(i/3)*.047)/.36;
      const angle=t>0 && t<1 ? Math.pow(Math.sin(t*Math.PI),2)*.43 : 0;
      for(const offset of [-4,0]){
        const h=s.half*(offset?1:43.5/46);
        const y=s.y+h-2*h*Math.cos(angle);
        const z=s.top-(offset?.003:0)+2*h*Math.sin(angle);
        for(const j of [s.index+offset,s.index+offset+1]){
          this.positions.setY(j,y);
          this.positions.setZ(j,z);
        }
      }
    }
    this.positions.needsUpdate=true;
  }
  step(display:string,dt:number,still:boolean) {
    this.levers.step(dt,still);
    this.changePage(display[0]||'',dt,still);
    this.pressTime=Math.max(0,this.pressTime-dt);
    for(const c of this.caps) {
      const down=c.key===this.pressed&&this.pressTime>0;
      const to=c.top-(down?.021:display.includes(c.key)?.009:0);
      if(c.z===to)continue;
      const z=still?to:damp(c.z,to,down?40:18,dt);
      c.z=Math.abs(z-to)<.00008?to:z;
      for(let i=0;i<c.count;i++)this.positions.setZ(c.index+i,c.z-(i<4?.003:0));
      this.positions.needsUpdate=true;
    }
  }
}
