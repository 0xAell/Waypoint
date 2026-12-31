import * as T from 'three';
import { Builder } from '../../core/builder';
import { clamp01, lerp, smooth, wrapAngle } from '../../core/math';
import type { DragControl } from '../../core/grip';
import { spindle } from './deck';
import { faceHeight,faceWidth } from './face';
import type { Change } from './mechanism';

const button={x:0,y:.306,z:.044}, radius=.104;
const gold='#e1a84f', ivory='#ffefc6', black='#281814', teal='#163435';
const pi=Math.PI, across:[number,number,number]=[.5*pi,0,0];

/** Undo the perspective of the two circular controls. A quarter turn
 * looks different from standing height and from the other end of the aisle.
 * Freeze the view while the finger is down so breathing or sway won't cue. */
function surface(camera:T.Camera,root:T.Object3D,pole:typeof button) {
  const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  m.multiply(root.matrixWorld);
  m.multiply(new T.Matrix4().makeTranslation(pole.x,pole.y,pole.z));
  const e=m.elements;
  // Restricted to z=0, clip x,y,w form an invertible plane map.
  const inverse=new T.Matrix3().set(e[0],e[4],e[12],e[1],e[5],e[13],e[3],e[7],e[15]).invert();
  const p=new T.Vector3();
  const w=innerWidth,h=innerHeight;
  return (x:number,y:number)=>{
    p.set(2*x/w-1,1-2*y/h,1).applyMatrix3(inverse);
    if(p.z<1e-5)return p.set(Infinity,Infinity,0);
    return p.divideScalar(p.z);
  };
}

type Plane=ReturnType<typeof surface>;
class Turn implements DragControl {
  held=false;
  private offset=0;
  private last:number;
  private circular:boolean;
  constructor(private x:number, private y:number, private radius:number, private plane:Plane,
    private stop:()=>void, private change:Change){
    const p=plane(x,y);
    this.last=Math.atan2(-p.y,p.x);
    // A drag from the spindle is a straight back-cue. At small screen
    // sizes let any part act as a jog slider rather than demand precision.
    const dist=Math.hypot(p.x,p.y), xx=p.x;
    const tiny=Math.abs(plane(x+14,y).x-xx)>radius*.61;
    this.circular=dist>radius*.41 && !tiny;
  }
  move(dx:number,dy:number) {
    if(!this.held){
      if(Math.hypot(dx,dy)<7)return true;
      this.held=true;
      this.stop();
      this.change('take',0);
    }
    if(this.circular){
      const p=this.plane(this.x+dx,this.y+dy);
      const angle=Math.atan2(-p.y,p.x);
      // Keep the turn continuous through 12 o'clock. Passing through the
      // spindle briefly loses the tangent, so pick it up without jumping.
      if(p.z===0||Math.hypot(p.x,p.y)<this.radius*.24)this.last=NaN;
      else{
        if(Number.isFinite(this.last))this.offset+=wrapAngle(angle-this.last)/(2*pi);
        this.last=angle;
      }
    }else this.offset=(dx-dy)/Math.max(164,Math.min(340,innerWidth*.24));
    this.change('drag',this.offset);
    return true;
  }
  release(cancel:boolean) {
    if(this.held)this.change(cancel?'cancel':'drop',this.offset);
    this.held=false;
  }
}

function bezel(){
  const base=new Builder('indexed');
  const ring=(inner:number,outer:number,z:number,ink:string)=>
    base.add(new T.RingGeometry(inner,outer,56),ink,[0,0,z]);
  base.cyl(.108,.108,.01,black,[0,0,.006],across,56);
  ring(.098,.106,.012,gold);
  ring(.102,.104,.013,ivory);
  ring(.072,.098,.012,teal);
  for(let i=0;i<=40;i++) {
    const a=lerp(2.36,-2.36,i/40);
    base.box(i%5?.0012:.002,i%5?.004:.009,.0015,i%5?'#b0bcb0':ivory,
      [-.0925*Math.sin(a),.0925*Math.cos(a),.013],[0,0,a]);
  }
  base.cyl(.073,.073,.015,'#412018',[0,0,.018],across,48);
  // Small permanent transport symbols in an inset enamel lozenge.
  base.box(.062,.022,.007,black,[0,-.087,.016]);
  base.box(.058,.018,.008,'#80302a',[0,-.087,.017]);
  base.cyl(.0075,.0075,.001,ivory,[-.011,-.087,.0216],across,3);
  for(const x of [.006,.013])base.box(.003,.012,.002,ivory,[x,-.087,.022]);
  return base;
}
function knurl(){
  const ring=new Builder('indexed');
  ring.cyl(.079,.079,.012,'#673421',[0,0,.025],across,48);
  ring.cyl(.077,.077,.012,gold,[0,0,.028],across,48);
  ring.cyl(.07,.07,.012,black,[0,0,.029],across,48);
  for(let i=0;i<48;i++){
    const a=pi*i/24;
    ring.box(.003,.005,.013,ivory,[-.075*Math.sin(a),.075*Math.cos(a),.028],[0,0,a]);
  }
  ring.box(.009,.023,.006,'#8c2619',[0,.081,.032]);
  ring.box(.004,.018,.005,ivory,[0,.082,.034]);
  return ring;
}

/** The cast W below the grille doubles as a pushbutton and a cue dial.
 * Its brass pointer and the pickup use the same place in the recording. */
export class CueWheel {
  readonly hand:T.Mesh;
  private button:T.Mesh;
  private press=0;
  constructor(private root:T.Mesh, map:T.CanvasTexture){
    const metal=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
    const base=bezel().mesh(metal,false);
    base.position.y=button.y;
    this.hand=knurl().mesh(metal,false);
    this.hand.name='Groove position';
    const top=new T.CircleGeometry(.068,52);
    const uv=top.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(336+(uv.getX(i)-.5)*100)/faceWidth,1-(840-(uv.getY(i)-.5)*100)/faceHeight);
    this.button=new T.Mesh(top,new T.MeshBasicMaterial({map,toneMapped:false,fog:false}));
    this.button.name='Push to pause · turn to cue';
    this.button.position.z=button.z;
    base.add(this.hand,this.button);
    root.add(base);
  }
  push(){this.press=.24}
  step(dt:number,t:number,still:boolean){
    this.hand.rotation.z=lerp(2.36,-2.36,clamp01(t));
    this.press=Math.max(0,this.press-dt);
    this.button.position.z=button.z-(still?0:.007*smooth(0,.16,this.press)*smooth(.24,.19,this.press));
  }
  hit(ray:T.Raycaster){
    return ray.intersectObject(this.button,false).length>0 || ray.intersectObject(this.hand,false).length>0;
  }
  grip(camera:T.Camera,e:PointerEvent,stop:()=>void,change:Change) {
    const {clientX:x,clientY:y}=e;
    const plane=surface(camera,this.root,button);
    const p=plane(x,y);
    if(Math.hypot(p.x,p.y)<radius)return new Turn(x,y,radius,plane,stop,change);
    const top=surface(camera,this.root,spindle);
    const q=top(x,y);
    if(Math.hypot(q.x,q.y)>.148)return;
    const pane=surface(camera,this.root,{x:0,y:1.009,z:.005})(x,y);
    if(pane.y<-.084||Math.hypot(pane.x,pane.y)>.247)return;
    return new Turn(x,y,.148,top,stop,change);
  }
}
