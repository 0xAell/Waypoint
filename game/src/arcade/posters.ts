import * as T from 'three';
import { halo, pool, gold } from '../inside/art';
import { byNumber } from '../waypoint/radio';
import { printAt } from '../waypoint/plates';
import { fittings, frame, tilt, vitrines } from './architecture';
import { ArcadeLine, span, wrap } from './itinerary';
import { Rng } from '../core/math';

const paper=new T.PlaneGeometry(2.153,1.555);
const front=new T.Vector3(...vitrines);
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
    this.board.position.copy(front);
    this.board.rotation.y=tilt;
    this.board.translateZ(.024);
  }
  set(n:number){
    if(n===this.number)return;
    const t=byNumber.get(n)!;
    const g=this.ink;
    this.number=n;
    this.finished=0;
    this.board.name='Lantern Arcade · '+t.place;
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
    g.fillText(String(n).padStart(3,'0')+'  ·  '+t.artist.toUpperCase(),w/2,h-33,w-64);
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

/** Both directions live in one continuous, rebased row. A single copy of
 * the metalwork supplies every arch and each group uses one of six shops. */
export class Bays {
  private readonly shape=frame();
  private readonly stock=Array.from({length:6},(_,i)=>fittings(i));
  private readonly slots=Array.from({length:9},()=>{
    const root=new T.Group(),print=new Print();
    const arch=this.shape.clone();
    const glow=halo(root,[0,4.46,0],1.857,gold,.211);
    glow.material.fog=true;
    halo(root,[0,4.46,-6],1.857,gold,.211);
    for(const x of [-2.3,2.3]){
      halo(root,[x,2.904,.22],1.273,'#ffb854',.29);
      halo(root,[x,2.904,-5.78],1.273,'#ffb854',.29);
      pool(root,x,-.02,2.26,3.64,'#ffb15e',.203,.014,true);
    }
    root.add(print.board,arch);
    return {root,print,bay:NaN,stock:new T.Group()};
  });
  private centre=NaN;
  private view?:ArcadeLine;
  private readonly ray=new T.Raycaster();
  private readonly cursor=new T.Vector2();
  private readonly cases=this.slots.map(q=>q.print.board);
  constructor(scene:T.Scene){
    scene.add(...this.slots.map(q=>q.root));
    this.ray.far=16;
  }
  arrange(line:ArcadeLine,centre:number){
    if(centre===this.centre && this.view===line)return;
    this.centre=centre;
    this.view=line;
    for(let i=-4;i<=4;++i){
      const id=centre+i;
      const slot=this.slots[wrap(id,this.slots.length)];
      const n=line.at(id);
      if(slot.bay!==id||slot.print.board.userData.song!==n){
        const variation=wrap(id+n*7,this.stock.length);
        slot.bay=id;
        slot.stock.removeFromParent();
        slot.stock=this.stock[variation].clone();
        slot.root.add(slot.stock);
        slot.print.board.userData.song=n;
        slot.print.set(n);
      }
      if(i>=-1&&i<=2)slot.print.load(n);
      slot.root.position.z=-i*span;
    }
  }
  tap(cam:T.PerspectiveCamera,x:number,y:number){
    this.cursor.set(x/innerWidth*2-1,1-y/innerHeight*2);
    this.ray.setFromCamera(this.cursor,cam);
    const hit=this.ray.intersectObjects(this.cases,false)[0];
    if(hit)return this.slots.find(slot=>slot.print.board===hit.object)?.bay;
  }
}
