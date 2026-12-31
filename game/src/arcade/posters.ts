import * as T from 'three';
import { benchX, benchZ, hasSeat } from './rest';
import { labelFor } from '../album/stereo/codes';
import { arcadeX } from './entrance';
import { gallery, origin, onCurve, sweep } from './course';
import { halo, pool, gold } from '../inside/art';
import { byNumber } from '../waypoint/radio';
import { printAt } from '../waypoint/plates';
import { fittings, frame, paving, tilt, vitrines } from './architecture';
import { instrument } from './optics';
import { seating, hasTerrace, finderM, finderX, regularAt } from './floorplan';
import { Regular } from './regulars';
import { ArcadeLine, span, wrap } from './itinerary';
import { bindings, volumeTriangles, type Binding } from './bindings';
import { Rng } from '../core/math';

export type Volume={mesh:T.Mesh; book:Binding};
type Pick={bay:number;side:number;pad:number;volume?:Volume;glass?:T.Group;person?:Regular};

const paper=new T.PlaneGeometry(2.153,1.555);
const w=768,h=554;

/** One reusable canvas per nearby case. A late photo should never replace
 * the print inside a case which now belongs to another record. */
class Print {
  readonly surface=document.createElement('canvas');
  private ink=this.surface.getContext('2d',{alpha:false})!;
  private texture=new T.CanvasTexture(this.surface);
  readonly board=new T.Mesh(paper,new T.MeshBasicMaterial({map:this.texture}));
  private number=0;
  private pending?:HTMLImageElement;

  constructor(){
    this.surface.width=w;
    this.surface.height=h;
    this.texture.anisotropy=4;
    this.texture.colorSpace=T.SRGBColorSpace;
  }
  mount(k:number) {
    const centre=onCurve(k,vitrines[0],vitrines[2]);
    this.board.position.set(centre.x,vitrines[1],centre.z);
    this.board.rotation.y=tilt+centre.yaw;
    this.board.translateZ(.024);
  }
  set(n:number){
    if(n===this.number)return;
    const t=byNumber.get(n)!;
    const g=this.ink;
    this.number=n;
    this.finished=0;
    const letter=labelFor(n);
    this.board.userData.letter=letter;
    this.board.name='Lantern Arcade · '+letter+' · '+t.place;
    g.fillStyle='#ffedc8';g.fillRect(0,0,w,h);
    g.strokeStyle='#87432c';g.lineWidth=2;
    g.strokeRect(8,8,w-16,h-16);
    const sky=g.createLinearGradient(0,20,0,h-100);
    sky.addColorStop(0,'#203441');
    sky.addColorStop(1,t.accent);
    g.fillStyle=sky;
    g.fillRect(18,18,w-36,h-160);
    const rng=new Rng(n);
    for(let i=0;i<76;i++){
      g.fillStyle=i%2?'#ffeab9':'#a3ccdb';
      const r=rng.range(1,3);
      g.fillRect(rng.range(22,w-26),rng.range(23,340),r,r);
    }
    g.fillStyle='#fcf0ce';
    g.textAlign='center';g.font='600 44px Georgia,serif';
    g.fillText(t.titleEn,w/2,224,w-94);
    g.fillStyle='#46282a';
    g.font='700 57px Georgia,serif';
    g.fillText(t.place,w/2,h-78,w-58);
    g.fillStyle='#754137';
    g.font='600 26px "Overpass Mono",monospace';
    // The same rack code as the physical selector. Prints describe the
    // song without ever changing the record playing back on the bus.
    g.fillText(letter+'  ·  '+t.artist.toUpperCase(),w/2,h-33,w-64);
    this.texture.needsUpdate=true;
    if(this.pending)this.pending.onload=null;
    this.pending=undefined;
  }
  private finished=0;
  load(n:number) {
    if(this.pending||this.finished===n||this.number!==n)return;
    const photo=new Image();
    this.pending=photo;
    photo.decoding='async';
    photo.onload=()=>{
      if(photo!==this.pending||this.number!==n)return;
      const s=Math.max((w-36)/photo.naturalWidth,(h-160)/photo.naturalHeight);
      const sw=(w-36)/s,sh=(h-160)/s;
      this.ink.drawImage(photo,(photo.naturalWidth-sw)/2,(photo.naturalHeight-sh)/2,sw,sh,18,18,w-36,h-160);
      this.texture.needsUpdate=true;
      this.finished=n;
      this.pending=undefined;
    };
    photo.onerror=()=>{ if(this.pending===photo){ this.pending=undefined;this.finished=n; } };
    photo.src=printAt(n);
  }
}

// One batch per simultaneous instance. Cloning an instanced seat mesh
// also makes fresh GPU attributes, even when its geometry is shared.
// Detach first, then let the next bay with the same fit reuse it intact.
class Store {
  private racks=new Map<number,T.Group[]>();
  take(key:number, make:()=>T.Group) {
    const batch=this.racks.get(key);
    if(!batch) {
      const item=make();
      this.racks.set(key,[item]);
      return item;
    }
    const idle=batch.find(item=>item.parent===null);
    if(idle)return idle;
    const item=batch[0].clone();
    batch.push(item);
    return item;
  }
}

/** Both directions live in one continuous, rebased row. A single copy of
 * the metalwork supplies every arch and each group uses one of six shops. */
export class Bays {
  private readonly tile=paving();
  readonly guests:Regular[]=[];
  observe(dt:number,cam:T.PerspectiveCamera,reduced:boolean) {
    for(const actor of this.guests)actor?.step(dt,cam,reduced);
  }
  private readonly vaults=new Store();
  private readonly stock=new Store();
  private vault(k:number,lookout:boolean) {
    const root=frame(k,this.tile,lookout);
    const lamp=(x:number,y:number,z:number,r:number,ink:string,light:number)=>{
      const at=onCurve(k,x,z);
      halo(root,[at.x,y,at.z],r,ink,light).material.fog=true;
    };
    lamp(0,4.46,0,1.857,gold,.211);
    lamp(0,4.46,-6,1.857,gold,.211);
    for(const x of [-2.3,2.3]){
      lamp(x,2.904,.22,1.273,'#ffb854',.29);
      lamp(x,2.904,-5.78,1.273,'#ffb854',.29);
      pool(root,x,-.02,2.26,3.64,'#ffb15e',.203,.014,true);
    }
    return root;
  }
  private readonly slots=Array.from({length:9},()=>{
    const root=new T.Group(),print=new Print();
    root.add(print.board);
    return {root,print,bay:NaN,variant:-1,stock:new T.Group(),shelf:undefined as T.Mesh|undefined,arch:new T.Group(),glass:undefined as T.Group|undefined,bench:new T.Matrix4()};
  });
  private centre=NaN;
  private view?:ArcadeLine;
  private readonly ray=new T.Raycaster();
  private readonly cursor=new T.Vector2();
  private readonly cases=this.slots.map(q=>q.print.board);
  private readonly bounds=new T.Box3();
  private readonly hit=new T.Vector3();
  private readonly local=new T.Ray();
  private readonly bench=new T.Matrix4();
  constructor(scene:T.Scene){
    scene.add(...this.slots.map(q=>q.root));
    this.ray.far=16;
  }
  arrange(line:ArcadeLine,centre:number){
    if(centre===this.centre && this.view===line)return;
    this.centre=centre;
    this.view=line;
    const shift=origin(centre);
    for(const actor of this.guests)if(actor){actor.home.visible=false;actor.home.removeFromParent()}
    for(let i=-4;i<=4;++i){
      const id=centre+i;
      const slot=this.slots[wrap(id,this.slots.length)];
      // The carriage occupies the run-up to the first print. A recycled
      // west bay under that floor would show through on the return walk.
      slot.root.visible=id>=0;
      if(id<0) continue;
      const n=line.at(id);
      const point=gallery(id*span);
      slot.root.rotation.y=point.yaw;
      slot.root.position.set(arcadeX+point.x,0,shift+point.z);
      if(slot.bay!==id||slot.print.board.userData.song!==n){
        const variation=seating(id,n);
        const lookout=hasTerrace(id);
        const k=sweep(id);
        // The lookout fits a west alignment on a straight section only.
        const key=variation*4+(lookout?2:Math.sign(k));
        const bench=onCurve(k,0,benchZ);
        slot.bench.makeRotationY(bench.yaw).setPosition(bench.x,0,bench.z);
        slot.arch.removeFromParent();
        slot.arch=this.vaults.take(lookout?2:k,()=>this.vault(k,lookout));
        slot.root.add(slot.arch);
        slot.glass=lookout ? slot.arch.getObjectByName(instrument) as T.Group : undefined;
        slot.print.mount(k);
        slot.bay=id;
        slot.variant=variation;
        slot.stock.removeFromParent();
        slot.stock=this.stock.take(key,()=>fittings(variation,k,lookout));
        slot.root.add(slot.stock);
        slot.shelf=slot.stock.getObjectByName('Letters from the line') as T.Mesh|undefined;
        slot.print.board.userData.song=n;
        slot.print.set(n);
      }
      const visitor=regularAt(id,slot.variant);
      if(visitor){
        const bench=slot.stock.children.find(c=>c.userData.seat===visitor.side);
        if(bench){
          const person=this.guests[visitor.index]??=new Regular(visitor.index);
          person.place(slot.root,bench,id,visitor.side,visitor.pad);
        }
      }
      if(i>=-1&&i<=2)slot.print.load(n);
    }
  }
  tap(cam:T.PerspectiveCamera,x:number,y:number){
    this.cursor.set(x/innerWidth*2-1,1-y/innerHeight*2);
    this.ray.setFromCamera(this.cursor,cam);
    const hit=this.ray.intersectObjects(this.cases,false).find(h=>h.object.parent?.visible);
    const item=hit && this.slots.find(slot=>slot.print.board===hit.object);
    let target:Pick|undefined=item ? {bay:item.bay,side:0,pad:0} : undefined;
    let range=Math.min(hit?.distance ?? Infinity,7.21);
    for(const slot of this.slots) {
      if(!slot.root.visible)continue;
      if(Math.abs(slot.root.position.z-cam.position.z)>range+5)continue;
      if(slot.glass){
        this.local.copy(this.ray.ray).applyMatrix4(this.bench.copy(slot.root.matrixWorld).invert());
        // Treat the hollow eyepiece as a contact. A ray down the centre
        // of that opening deliberately does not hit any metal triangles.
        this.bounds.min.set(finderX-.286,.081,-finderM-.318);
        this.bounds.max.set(finderX+.219,1.758,-finderM+.318);
        if(this.local.intersectBox(this.bounds,this.hit)){
          const ray=this.local, d=this.hit.distanceTo(ray.origin);
          const jamb=ray.origin.z+ray.direction.z*(2.687-ray.origin.x)/ray.direction.x;
          const clear=ray.origin.x>2.68||(jamb<-.35&&jamb>-5.65);
          if(d<Math.min(7.21,range)&&clear){
            target={bay:slot.bay,side:0,pad:0,glass:slot.glass};
            range=d;
          }
        }
      }
      if(slot.shelf&&Math.abs(slot.root.position.z-cam.position.z)<9){
        const page=this.ray.intersectObject(slot.shelf,false)[0];
        if(page&&page.distance<Math.min(range,3.68)&&page.faceIndex!=null){
          const book=bindings[Math.floor(page.faceIndex/volumeTriangles)];
          if(book){
            target={bay:slot.bay,side:0,pad:0,volume:{mesh:slot.shelf,book}};
            range=page.distance;
          }
        }
      }
      this.bench.multiplyMatrices(slot.root.matrixWorld,slot.bench).invert();
      this.local.copy(this.ray.ray).applyMatrix4(this.bench);
      for(const side of [-1,1]){
        if(!hasSeat(slot.variant,side))continue;
        if(range>6.2)range=6.2;
        const x=side*(benchX-.075);
        const guest=regularAt(slot.bay,slot.variant);
        const person=guest?.side===side?this.guests[guest.index]:undefined;
        if(person&&guest){
          const z=.63*guest.pad;
          this.bounds.min.set(x-(side>0?.59:.26),.064,z-.243);
          this.bounds.max.set(x+(side>0?.26:.59),1.632,z+.243);
          if(this.local.intersectBox(this.bounds,this.hit)){
            const depth=this.hit.distanceTo(this.local.origin);
            if(depth<range){
              target={bay:slot.bay,side,pad:guest.pad,person};
              range=depth;
            }
          }
        }
        this.bounds.min.set(x-.378,.021,-1.05);
        this.bounds.max.set(x+.378,1.221,1.05);
        if(!this.local.intersectBox(this.bounds,this.hit))continue;
        const bench=slot.stock.children.find(c=>c.userData.seat===side);
        if(!bench)continue;
        // Diagonal rays enter the broad-phase volume well before the
        // cushion. Measure the actual first contact, including the arms.
        const contact=this.ray.intersectObject(bench,true).find(h=>h.point.y>.02);
        if(!contact||contact.distance>=range)continue;
        const at=this.hit.copy(contact.point).applyMatrix4(this.bench);
        const pad=Math.min(1,Math.max(-1,Math.round(at.z/.63)));
        target={bay:slot.bay,side,pad,person:guest?.pad===pad?person:undefined};
        range=contact.distance;
      }
    }
    return target;
  }
}
