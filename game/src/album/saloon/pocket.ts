import * as T from 'three';
import { CABIN_LAYER, type BusModel } from '../../bus/model';
import { unfolded } from '../../bus/waypointCard';
import { canvasTexture } from '../../core/builder';
import { Grip } from '../../core/grip';
import { approach, smooth } from '../../core/math';
import { BookHands } from '../../arcade/hands';
import { bottom, left, pitch, top, transfers, transferSide } from './transfers';
import type { SeatRide } from './ride';

type Pocket=NonNullable<BusModel['guides']>['pockets'][number];
export type Transfer=typeof transfers[number]['id'];
export type Paper='take-guide'|'flip-guide'|'stow-guide'|Transfer;
const towards=new T.Vector3(0,0,-1);
const bearing=new T.Euler(0,0,0,'YXZ');
const half=.137, tall=.10275;

class Copy {
  readonly reach=new T.Group();
  readonly leaf=new T.Group();
  readonly hands=new BookHands();
  readonly recto:T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>;
  readonly verso:T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>;
  constructor(){
    this.leaf.name='Pocket guide in hand';
    this.leaf.visible=this.reach.visible=false;
    const plane=new T.PlaneGeometry(2*half,2*tall,16,6);
    // Keep the slight crown at the fold even when the corners are pulled taut.
    const v=plane.attributes.position;
    for(let i=0;i<v.count;i++){
      const x=Math.abs(v.getX(i))/half,y=v.getY(i)/tall;
      v.setZ(i,.0028*(1-x)-.0011*y*y);
    }
    plane.computeVertexNormals();
    const face=(draw:(g:CanvasRenderingContext2D)=>void)=>{
      const map=canvasTexture(1792,1344,(g)=>draw(g));
      return new T.Mesh(plane,new T.MeshLambertMaterial({map}));
    };
    this.recto=face(g=>{g.scale(2,2);unfolded(g)});
    this.verso=face(transferSide);
    this.verso.material.alphaTest=.4;
    this.verso.rotation.y=Math.PI;
    this.verso.position.z=-.0012;
    this.leaf.add(this.recto,this.verso);
    this.reach.add(this.leaf,this.hands.root);
    this.reach.traverse(o=>{
      o.layers.enable(CABIN_LAYER);
      o.castShadow=false;
    });
  }
  mark(index:number){
    const texture=this.verso.material.map!,g=(texture.image as HTMLCanvasElement).getContext('2d')!;
    if(index<0)transferSide(g);
    else {
      const x=2*(left+(index+.5)*pitch),y=2*(top+75);
      g.save();
      g.beginPath();g.arc(x,y,25,0,Math.PI*2);
      g.lineWidth=9;g.strokeStyle='#c19968';g.stroke();
      g.globalCompositeOperation='destination-out';
      g.fill();
      g.restore();
    }
    texture.needsUpdate=true;
  }
  dispose(){
    this.reach.removeFromParent();
    for(const mesh of [this.recto,this.verso]){
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    this.recto.geometry.dispose();
    this.hands.root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      o.geometry.dispose();
      // Glove and wool materials are shared by the operator's wardrobe.
      if(o.name==='Service watch')o.material.dispose();
    });
  }
}

/** Borrow the actual guide in front of this rider. While it is in hand,
 * remove exactly that one sheet from the batched chair geometry. */
export class PocketGuide {
  private ray=new T.Raycaster();
  private pointer=new T.Vector2();
  private target=new T.Vector3();
  private copy?:Copy;
  private slot?:Pocket;
  private stored?:number[];
  private player?:SeatRide;
  private draw=0;
  private spin=0;
  private grasp=false;
  private closing=false;
  private pick?:Pocket;
  private issued?:typeof transfers[number];
  private age=0;
  private punched=false;
  get chosen(){return !!this.issued}
  key(action:string){
    if(this.grasp||this.chosen)return;
    if(this.reverse){
      const ticket=transfers.find(t=>t.action===action);
      if(ticket&&this.punch(ticket.id))return 'stamp';
    }
    if(action==='doors'||action==='enter'){
      this.reverse=!this.reverse;
      return 'paper';
    }
  }
  punch(ticket:Transfer){
    if(this.issued||!this.active||!this.copy||!this.reverse)return;
    const i=transfers.findIndex(t=>t.id===ticket);
    if(i<0)return;
    this.copy.mark(i);
    this.punched=true;
    this.issued=transfers[i];
    this.age=0;
    return true;
  }
  reverse=false;
  constructor(private readonly model:BusModel){}
  get active(){return !!this.slot && !this.closing}
  hit(view:SeatRide|undefined,cam:T.PerspectiveCamera,x:number,y:number):Paper|undefined{
    const stock=this.model.guides;
    if(!view?.inPlace||!stock)return;
    this.pointer.set(2*x/innerWidth-1,1-2*y/innerHeight);
    this.ray.setFromCamera(this.pointer,cam);
    this.ray.far=.81;
    if(this.chosen)return 'stow-guide';
    if(this.active&&this.copy){
      const p=this.ray.intersectObject(this.copy.leaf,true)[0]?.uv;
      if(!p)return 'stow-guide';
      if(this.reverse&&this.spin>.999&&this.draw>.98){
        const u=896*p.x-left,v=(1-p.y)*672;
        if(u>=0&&u<pitch*3&&v>=top&&v<=bottom)return transfers[Math.floor(u/pitch)].id;
      }
      return 'flip-guide';
    }
    const at=this.ray.intersectObject(stock.guides,false)[0]?.faceIndex;
    if(at==null)return;
    const slot=stock.pockets.find(p=>3*at>=p.begin&&3*at<p.end);
    // The card must be directly in reach. Don't pull one through an
    // occupied neighbour, the armrest or the other side of a stepwell.
    if(slot&&Math.abs(slot.center.x-view.eye.x)<.276&&view.eye.z-slot.center.z>.244){
      this.pick=slot;
      return 'take-guide';
    }
  }
  take(view:SeatRide,slot=this.pick){
    const stock=this.model.guides;
    if(!slot||!stock||!view.inPlace)return;
    if(this.slot===slot&&this.player===view){this.closing=false;return}
    this.clear();
    this.slot=slot;
    this.player=view;
    const indices=stock.guides.geometry.index!;
    this.stored=Array.from(indices.array.slice(slot.begin,slot.end));
    indices.array.fill(0,slot.begin,slot.end);
    indices.needsUpdate=true;
    if(!this.copy){
      this.copy=new Copy();
      this.model.body.add(this.copy.reach);
    }
    this.copy.reach.visible=this.copy.leaf.visible=true;
  }
  drop(){
    if(this.player?.looking==='guide')this.player.look('free');
    this.issued=undefined;
    this.grasp=false;
    this.closing=true;
  }
  private clear(){
    if(this.slot&&this.stored){
      const indices=this.model.guides!.guides.geometry.index!;
      indices.array.set(this.stored,this.slot.begin);
      indices.needsUpdate=true;
    }
    if(this.copy)this.copy.reach.visible=this.copy.leaf.visible=false;
    if(this.punched)this.copy?.mark(-1);
    this.punched=false;
    this.issued=undefined;
    this.player=this.slot=this.stored=undefined;
    this.draw=this.spin=0;
    this.grasp=this.reverse=this.closing=false;
  }
  grip(view:SeatRide,flip:boolean,commit:()=>void){
    const slot=this.pick;
    if(!slot||!view.inPlace)return;
    const back=this.reverse;
    const delta=flip?new T.Vector3((back?1:-1)*Math.min(.92,560/innerWidth),0,0):
      new T.Vector3(0,Math.min(.72,284/innerHeight),0);
    return new Grip(new T.Vector3(),delta,f=>{
      if(!view.inPlace||flip&&!this.active)return;
      if(!flip&&!this.grasp)this.take(view,slot);
      this.grasp=true;
      if(flip)this.spin=back?1-f:f;
      else this.draw=f*.88;
    },(fraction,cancel)=>{
      if(!this.grasp)return;
      this.grasp=false;
      if(!cancel&&fraction>.33)commit();
      else if(!flip)this.drop();
    });
  }
  step(view:SeatRide|undefined,dt:number,reduced:boolean,clock:number){
    const {copy,slot,player}=this;
    if(!slot||!copy||!player)return;
    if(view!==player||!view.inPlace)this.drop();
    if(!this.grasp){
      if(view?.looking!=='guide')this.drop();
      if(this.issued){
        // Let the punch land, put the guide back and only then stand.
        // Walking or looking away cancels an unclaimed transfer.
        this.age+=dt;
        if(reduced||this.age>.265)this.closing=true;
      }
      if(this.closing)this.reverse=false;
      this.spin=approach(this.spin,this.reverse?1:0,reduced?1:dt/(this.closing?.32:.77));
      this.draw=approach(this.draw,this.closing?0:1,reduced?1:dt/(this.closing?.59:1.12));
      if(this.draw===0){const to=this.issued?.to;this.clear();return to;}
    }
    // Slip over the leather lip first, then raise the sheet just clear
    // of the handle. Bring the crease closer while turning it over.
    const out=smooth(.24,.63,this.draw),raise=smooth(.326,.97,this.draw);
    const spin=smooth(0,1,this.spin);
    const turn=Math.sin(Math.PI*spin);
    const dir=Math.sign(player.seat.x);
    bearing.set(-.31,.074*dir,.012*dir,'YXZ');
    this.target.copy(towards).multiplyScalar(.307-.067*turn).applyEuler(bearing).add(player.eye);
    this.target.y+=.046*turn;
    const root=copy.reach;
    root.position.copy(slot.center);
    root.position.x+=(this.target.x-slot.center.x)*raise;
    root.position.y+=(this.target.y-slot.center.y)*raise;
    root.position.z+=(this.target.z-slot.center.z)*out;
    if(this.issued&&!reduced)root.position.y-=.006*Math.sin(Math.PI*Math.min(1,this.age/.16));
    root.rotation.set(bearing.x*raise,bearing.y*raise,bearing.z*raise,'YXZ');
    copy.leaf.rotation.y=Math.PI*spin;
    copy.hands.card(this.draw,spin);
    copy.hands.watch.set(clock);
    root.updateMatrixWorld(true);
  }
  dispose(){
    this.clear();
    this.copy?.dispose();
  }
}
