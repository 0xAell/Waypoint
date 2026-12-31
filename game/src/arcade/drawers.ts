import * as T from 'three';
import { Grip, gripOn } from '../core/grip';
import type { Sound } from '../core/audio';
import { Rng, clamp } from '../core/math';
import { moulding } from '../core/sweep';
import { Paint, brass, type XYZ } from '../inside/art';
import { drawers } from '../inside/cabinet';
import { Catalogue } from '../inside/catalogue';
import { aisleX } from '../inside/layout';
import { Panels, planks } from '../inside/panels';
import { arcadeX, depth } from './entrance';

type Runner = {
  begin: number[];
  end: number[];
  side: number;
  x: number;
  y: number;
  z: number;
  travel: number;
  speed: number;
};

// Tea tins, cups, stationery and index files. The drawer slides along
// its runners in X. The face and the bottom have the same scribed edge.
function contents({b}: Paint, side: number, bay: number, row: number, y: number, z: number) {
  const rng=new Rng((bay+11*side)*417+row);
  const maple='#ba7d47', lip='#7e4526', inlay='#552c26';
  const at=(u:number,h:number,v:number):XYZ=>[aisleX(z+v)+side*u,y+h,z+v];
  const strip=(u:number,h:number,w:number,t:number,tone:string) =>
    moulding(b,z-.364,z+.364,8,q=>[aisleX(q)+side*u,y+h,w,t],tone);
  strip(.824,0,.049,.198,maple);
  strip(.985,-.082,.356,.026,inlay);
  strip(.831,.093,.045,.013,lip);
  strip(.808,.086,.019,.01,brass);
  for(const edge of [-.358,.358]){
    b.box(.36,.142,.018,maple,at(.985,-.023,edge));
    b.box(.35,.009,.018,lip,at(.985,.045,edge));
  }
  const colour = ['#22605e','#8a3425','#9f7b36','#184050','#58354f'];
  for(let j=-2;j<=2;j++) {
    const v=j*.131;
    if(side>0){
      const binding=rng.pick(colour);
      const h=rng.range(.026,.079);
      const a=at(.958,h-.065,v);
      b.box(.162,.137,.115,binding,a);
      b.box(.139,.008,.106,'#f4dbab',[a[0],a[1]+.071,a[2]]);
      b.box(.035,.003,.067,'#a4754b',[a[0]+.025,a[1]+.076,a[2]]);
      b.box(.009,.013,.115,brass,[a[0]-.081,a[1]+.039,a[2]]);
    }else if(bay===5||bay===4&&row===2){
      const ivory=bay===5?'#fff2d1':'#c3cace';
      b.cyl(.049,.035,.072,ivory,at(.962,-.028,v),undefined,16);
      b.cyl(.043,.043,.004,'#966a4c',at(.962,.008,v),undefined,16);
      b.torus(.046,.004,brass,at(.962,.009,v),[Math.PI/2,0,0]);
      b.torus(.019,.005,ivory,at(.912,-.013,v));
    }else{
      const h=rng.range(.071,.124);
      b.cyl(.053,.053,h,rng.pick(colour),at(.96,h*.5-.068,v),undefined,12);
      b.cyl(.055,.055,.014,brass,at(.96,h-.066,v),undefined,12);
      b.cyl(.044,.045,.01,lip,at(.96,h-.057,v),undefined,12);
      b.cyl(.029,.03,.006,'#edca8b',at(.96,h-.051,v),undefined,12);
    }
  }
}

/** All thirty pulls share three draw calls. Only the active ranges in
 * each vertex buffer move. The immutable X column prevents accumulated
 * position error after opening the same drawer many times. */
export class Drawers {
  readonly units: Runner[]=[];
  readonly root = new T.Group();
  private readonly meshes: T.Mesh[];
  private readonly batches: {attribute:T.BufferAttribute, rest:Float32Array}[];
  private readonly ray = new T.Raycaster();
  private readonly pointer = new T.Vector2();
  private readonly closed = new T.Vector3();
  private readonly extended = new T.Vector3();
  private current?: Runner;
  private held?: { drawer:Runner; travel:number };
  private moving=false;
  constructor(){
    const p=new Paint(),wood=new Panels(),cat=new Catalogue(p);
    const end=()=>[p.b.vertexCount,wood.vertexCount,cat.labels.vertexCount];
    for(const side of [-1,1]) for(let i=side<0?2:0;i<6;i++){
      drawers(p,wood,cat,side,i,(row,y,z)=>{
        const begin=this.units.at(-1)?.end ?? [0,0,0];
        contents(p,side,i,row,y,z);
        this.units.push({begin,end:end(),side,x:aisleX(z)+.79*side,y,z,speed:0,travel:0});
      });
    }
    this.meshes=[p.b.mesh(undefined,false),wood.hang(p.group,planks()),cat.finish()];
    this.batches=this.meshes.map(mesh=>{
      const attribute=mesh.geometry.getAttribute('position') as T.BufferAttribute;
      attribute.setUsage(T.DynamicDrawUsage);
      const rest=Float32Array.from({length:attribute.count},(_,i)=>attribute.getX(i));
      // The ray's broad phase and the frustum must include open pulls.
      mesh.geometry.computeBoundingSphere();
      mesh.geometry.boundingSphere!.radius+=.34;
      return {attribute,rest};
    });
    this.root.add(...this.meshes);
    this.root.name='Night teas & lending desk · thirty sliding drawers';
    this.root.position.set(arcadeX,0,-depth);
    this.ray.far=2.16;
  }
  find(cam:T.PerspectiveCamera,u:number,v:number) {
    this.ray.setFromCamera(this.pointer.set(u,v),cam);
    if(this.ray.ray.direction.y>-.24)return;
    // The pull moves towards you. A second tap at the original handle
    // should push the drawer in even if the next slip has come into view.
    const open=this.current;
    const ray=this.ray.ray;
    if(open){
      this.closed.set(open.x,open.y,open.z).applyMatrix4(this.root.matrixWorld);
      this.extended.copy(this.closed);
      this.extended.x-=open.side*open.travel;
      if(ray.origin.distanceToSquared(this.extended)<5 &&
         ray.distanceSqToSegment(this.closed,this.extended)<.0115)return open;
    }
    const hit=this.ray.intersectObjects(this.meshes,false)[0];
    if(!hit?.face)return;
    const layer=this.meshes.indexOf(hit.object as T.Mesh);
    const unit=this.units.find(a=>hit.face!.a<a.end[layer]);
    if(!unit)return;
    // A hand cannot reach through the overhanging counter from above.
    const t=(.876-ray.origin.y)/ray.direction.y;
    const grip=ray.origin.x+ray.direction.x*t-arcadeX;
    if(unit.side*(grip-aisleX(ray.origin.z+ray.direction.z*t+depth))>.722)return;
    return unit;
  }
  grip(cam:T.PerspectiveCamera,u:number,v:number,pointer:PointerEvent,sound:Sound,stop:()=>void){
    const unit=this.find(cam,u,v);
    if(!unit)return;
    const wasOpen=this.current===unit, distance=unit.travel;
    const theta=Math.atan2(aisleX(unit.z+.017)-aisleX(unit.z-.017),.034)-unit.side*Math.PI/2;
    const at=(t:number)=>new T.Vector3(
      unit.x-unit.side*(t+.004)+.04*Math.sin(theta),unit.y-.048,unit.z+.04*Math.cos(theta),
    );
    const start=at(distance),end=at(wasOpen?0:.308);
    if(!gripOn(cam,this.root,pointer,start,end,Math.min(42,Math.max(16,innerHeight*.037))))return;
    return new Grip(start,end,f=>{
      if(this.held?.drawer!==unit){
        stop();
        this.held={drawer:unit,travel:distance};
        this.current=unit;
        sound.fx('wood',.8+unit.y*.34);
      }
      this.held.travel=distance+((wasOpen?0:.308)-distance)*f;
      this.moving=true;
    },(f,cancel)=>{
      const open=cancel||f<.44?wasOpen:!wasOpen;
      this.current=open?unit:undefined;
      this.held=undefined;
      this.moving=true;
      if(!cancel)sound.fx('wood',open?1.24:.79);
    });
  }
  pull(unit:Runner) {
    if(this.held)return;
    this.current=this.current===unit?undefined:unit;
    this.moving=true;
  }
  putAway() {
    this.held=undefined;
    this.current=undefined;
    this.units.forEach(r=>{
      if(r.travel)this.write(r,0);
      r.travel=r.speed=0;
    });
    this.moving=false;
  }
  private write(unit:Runner, travel:number){
    this.batches.forEach(({attribute,rest},i)=>{
      const a=unit.begin[i],b=unit.end[i];
      for(let v=a;v<b;v++)attribute.setX(v,rest[v]-unit.side*travel);
      if(attribute.updateRanges.length>16) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,attribute.array.length);
      } else attribute.addUpdateRange(a*3,(b-a)*3);
      attribute.needsUpdate=true;
    });
  }
  step(dt:number,x:number,z:number,reduced:boolean) {
    if(!this.moving&&!this.current)return;
    this.moving=false;
    const point=z+depth;
    for(const unit of this.units){
      if(this.current===unit&&Math.abs(point-unit.z)>1.27)this.current=undefined;
      if(!unit.travel&&!unit.speed&&this.current!==unit)continue;
      const clearance=clamp(.52-unit.side*(x-arcadeX-aisleX(point)),0,.308);
      const manual=this.held?.drawer===unit?this.held.travel:.308;
      const target=this.current===unit?Math.min(manual,clearance):0;
      const was=unit.travel;
      if(reduced){unit.travel=target;unit.speed=0}
      else{
        // Damped spring and a padded stop at each end of the runner.
        let left=Math.min(dt,.2);
        while(left>0){
          const h=Math.min(left,1/120);
          unit.speed+=(this.held?.drawer===unit?
            1056*(target-unit.travel)-56*unit.speed:196*(target-unit.travel)-23*unit.speed)*h;
          unit.travel+=unit.speed*h;
          if(unit.travel<0||unit.travel>clearance){
            unit.travel=clamp(unit.travel,0,clearance);
            unit.speed*=-.071;
          }
          left-=h;
        }
        if(Math.abs(target-unit.travel)<.0004&&Math.abs(unit.speed)<.011){
          unit.travel=target;unit.speed=0;
        }else this.moving=true;
      }
      if(was!==unit.travel)this.write(unit,unit.travel);
    }
  }
}
