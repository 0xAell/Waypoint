import * as T from 'three';
import { Builder, enamel } from '../../core/builder';
import { Grip } from '../../core/grip';
import { windowBays } from '../../bus/saloon';
import { clamp, smooth } from '../../core/math';

const rest=1.992, stroke=.165, radius=.109;
const gold='#d4a567', bronze='#7b5430', wine='#8e271a', ink='#2d231c', cream='#ffdf9b';
const end=[Math.PI/2,0,0] as const;

export class Cord {
  readonly cord=true;
  readonly z:number;
  readonly x:number;
  readonly from:number;
  readonly to:number;
  depth=0;
  target?:number;
  tap=0;
  age=0;
  fall=0;
  constructor(b:Builder,x:number,readonly a:number,readonly c:number) {
    this.x=x;
    this.z=(a+c)/2-.047;
    const side=Math.sign(x);
    for(const p of [a,c]){
      // Each window is self-contained. A cable never crosses a door.
      b.cyl(.017,.017,.068,bronze,[side*1.166,2.03,p],[0,0,Math.PI/2],12);
      b.cyl(.022,.022,.011,gold,[side*1.141,2.03,p],[0,0,Math.PI/2],12);
      b.torus(.014,.005,gold,[x,2.03,p]);
      b.cyl(.009,.009,.022,ink,[x,2.03,p],[...end],10);
    }
    this.from=b.vertexCount;
    const line=new T.CylinderGeometry(.0046,.0046,c-a,8,44,true);
    b.add(line,'#e2b550',[x,rest,(a+c)/2],[...end]);
    b.cyl(.015,.015,radius*2,wine,[x,rest,this.z],[...end],16);
    for(const sign of [-1,1]){
      const along=(r:number)=>this.z+sign*r;
      b.cyl(.012,.012,.024,bronze,[x,rest,along(.114)],[...end],12);
      b.cyl(.0175,.0175,.011,gold,[x,rest,along(.105)],[...end],16);
      for(const r of [.088,.08,.035]){
        b.cyl(.0157,.0157,.0028,cream,[x,rest,along(r)],[...end],16);
      }
      // Two ivory chevrons inlaid into the red pull.
      for(const y of [-.003,.006])
        b.box(.0017,.0027,.014,cream,[x-side*.015,rest+y,along(.0056)],[-sign*.59,0,0]);
    }
    this.to=b.vertexCount;
  }
  recoil(depth:number){
    this.fall=depth;
    this.age=0;
    this.target=undefined;
  }
}

/** The centre of each span is a stiff leather sleeve. The cord free of
 * the sleeve draws towards it, with a little sag and a single rebound.
 * All the stanchions, cords and handles share one material and one draw. */
export class StopCords {
  readonly spans:Cord[]=[];
  private readonly rack:T.Mesh<T.BufferGeometry>;
  private readonly base:Float32Array;
  private readonly flex:Float32Array;
  constructor(private readonly parent:T.Group){
    const b=new Builder('indexed');
    for(const side of [-1,1])for(const [a,c] of windowBays(side))
      this.spans.push(new Cord(b,side*1.127,a+.021,c-.021));
    const frame=b.geometry();
    const pos=frame.getAttribute('position');
    this.base=new Float32Array(pos.count);
    this.flex=new Float32Array(pos.count);
    for(const s of this.spans){
      for(let i=s.from;i<s.to;i++){
        const z=pos.getZ(i);
        const t=clamp(Math.abs(z-s.z)-.126,0,1.5)/(z<s.z?s.z-s.a-.126:s.c-s.z-.126);
        this.flex[i]=1-t;
        this.base[i]=pos.getY(i)+.038*t*(.58+.42*t);
        pos.setY(i,this.base[i]);
      }
    }
    frame.computeBoundingBox();
    frame.boundingBox!.min.y-=stroke;
    frame.boundingBox!.getBoundingSphere(frame.boundingSphere=new T.Sphere());
    this.rack=new T.Mesh(frame,enamel);
    this.rack.name='Brass stop cords';
    parent.add(this.rack);
  }

  hit(ray:T.Ray){
    for(const s of this.spans){
      if(s.x*ray.direction.x<.12)continue;
      const t=(s.x-ray.origin.x)/ray.direction.x;
      if(t<0||t>1.74)continue;
      const z=ray.origin.z+ray.direction.z*t;
      if(Math.abs(z-s.z)>.147)continue;
      const y=ray.origin.y+ray.direction.y*t;
      if(Math.abs(y-rest+s.depth*stroke)<.024+Math.min(.024,t*.018))return s;
    }
  }

  grip(s:Cord,cam:T.Camera,pull:()=>void){
    const at=(amount:number)=>new T.Vector3(s.x,rest-amount*stroke,s.z)
      .applyMatrix4(this.parent.matrixWorld).project(cam);
    return new Grip(at(0),at(1),value=>{
      s.tap=0;
      s.target=value;
    },(value,cancel)=>{
      s.recoil(value);
      if(!cancel&&value>=.61)pull();
    });
  }
  tap(s:Cord){
    s.tap=.23;
    s.target=undefined;
  }
  update(dt:number,reduced:boolean) {
    const pos=this.rack.geometry.getAttribute('position');
    for(const s of this.spans){
      let k=s.target;
      if(k===undefined&&s.tap>0){
        s.tap=Math.max(0,s.tap-dt);
        k=smooth(.23,.053,s.tap);
        if(!s.tap)s.recoil(1);
      }
      if(k===undefined){
        if(!s.fall&&s.depth===0)continue;
        s.age+=dt;
        k=s.age>.52||reduced?0:s.fall*Math.exp(-12*s.age)*(Math.cos(18*s.age)+2/3*Math.sin(18*s.age));
        if(k===0)s.fall=0;
      }
      if(s.depth===k)continue;
      s.depth=k;
      for(let i=s.from;i<s.to;i++)pos.setY(i,this.base[i]-this.flex[i]*stroke*k);
      pos.needsUpdate=true;
    }
  }
  dispose(){
    this.rack.removeFromParent();
    this.rack.geometry.dispose();
  }
}
