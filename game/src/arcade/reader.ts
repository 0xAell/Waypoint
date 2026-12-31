import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Grip } from '../core/grip';
import { approach, smooth } from '../core/math';
import type { Sound } from '../core/audio';
import { half } from '../inside/art';
import { volumeTriangles } from './bindings';
import type { Volume } from './posters';
import { BookHands } from './hands';
import { Stationery } from './stationery';

const width=.263;
const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-half);

// A slight curl at the binding and a softer roll at the cut edge. Both
// page surfaces are real geometry. No DOM image follows the pointer.
function sheet(map:T.CanvasTexture,back=false) {
  const g=new T.PlaneGeometry(.239,.959,24,4);
  const p=g.getAttribute('position');
  const colours:number[]=[];
  for(let i=0;i<p.count;i++){
    const x=.5+(back?-1:1)*p.getX(i)/.239,y=2*p.getY(i);
    p.setZ(i,(back?-1:1)*(.005*Math.sin(x*Math.PI*1.28)+.0014*y*y*x-.004*Math.pow(1-x,7)));
    const lumen=.96+.061*Math.sin(x*Math.PI)-.19*Math.pow(1-x,8);
    colours.push(lumen,lumen,lumen);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false}));
}

function cloth(map:T.CanvasTexture,b:Volume['book']){
  const g=map.image.getContext('2d')!;
  const w=384,h=516;
  g.fillStyle=b.accent;g.fillRect(0,0,w,h);
  const sweep=g.createLinearGradient(0,0,w,0);
  sweep.addColorStop(0,'#160d13a1');sweep.addColorStop(.067,'#f8c87032');
  sweep.addColorStop(.077,'#1b1514b0');sweep.addColorStop(.089,'#ffd49423');
  sweep.addColorStop(1,'#07060a14');
  g.fillStyle=sweep;g.fillRect(0,0,w,h);
  g.strokeStyle=g.fillStyle='#ebc180';g.lineWidth=2.45;
  g.strokeRect(54,24,305,468);g.lineWidth=1;g.strokeRect(61,32,291,452);
  g.textAlign='center';g.font='bold 34px Georgia,serif';
  g.fillText('WAYPOINT',206,133,264);
  g.beginPath();g.ellipse(206,262,83,99,0,0,Math.PI*2);g.stroke();
  g.font='bold 71px Georgia,serif';g.fillText(b.code,206,284);
  g.font='23px Georgia,serif';g.fillText('Night Post',206,430);
  map.needsUpdate=true;
}

function cutEdges(){
  const map=canvasTexture(256,128,c=>{
    c.fillStyle='#e0c296';c.fillRect(0,0,256,128);
    for(let i=0;i<128;i+=3){
      c.fillStyle=i%5?'#99724788':'#6d3d27b3';c.fillRect(0,i,256,1);
    }
  });
  return new T.MeshLambertMaterial({map});
}

class Spread {
  readonly root=new T.Group();
  readonly hinge=new T.Group();
  readonly book=new T.Group();
  readonly paper=new Stationery();
  readonly hands=new BookHands();
  readonly top=sheet(this.paper.leaves[0],true);
  readonly right=sheet(this.paper.leaves[1]);
  readonly binding=new T.MeshLambertMaterial();
  readonly foil=canvasTexture(384,516,()=>{});
  readonly spine=new T.Mesh(new T.BufferGeometry(),this.binding);
  readonly ribbon=new T.Group();
  readonly thread=new T.Group();
  // Both boards and both banks of pages move together around the hinge.
  readonly halves:{cover:T.Mesh;pages:T.Mesh;sign:number}[]=[];
  constructor(){
    const volume=this.book;
    volume.rotation.y=half;
    this.root.add(volume,this.spine);
    volume.add(this.hinge);
    const block=cutEdges();
    // Cloth and sewing under the meeting edges keep the binding closed
    // throughout the turn. Its ends show at the head and tail of the book.
    volume.add(this.thread);
    const band=new T.Mesh(new T.CylinderGeometry(.018,.018,1,18),this.binding);
    band.position.z=-.018;
    this.thread.add(band);
    const silk=new T.MeshLambertMaterial({color:'#d39652'});
    for(const y of [-.47,-.337,-.21,.21,.337,.47]){
      const cord=new T.Mesh(new T.TorusGeometry(.018,.0015,5,14),silk);
      cord.position.set(0,y,-.018);
      cord.rotation.x=half;
      this.thread.add(cord);
    }
    const fold=new T.Mesh(new T.BoxGeometry(.036,.982,.009),this.binding);
    fold.position.set(0,0,-.008);
    this.thread.add(fold);
    for(const sign of [-1,1]){
      const board=sign<0?volume:this.hinge;
      const cover=new T.Mesh(new T.BoxGeometry(width,1,.008),this.binding);
      const g=new T.BoxGeometry(width-.021,.938,1);
      const p=g.getAttribute('position'),uv=g.getAttribute('uv');
      for(let i=0;i<p.count;i++)uv.setY(i,p.getZ(i)+.5);
      const pages=new T.Mesh(g,block);
      board.add(cover,pages);
      this.halves.push({cover,pages,sign});
      const leaf=sign>0?this.top:this.right;
      leaf.position.set(.131,0,-sign*.001);
      if(sign>0)leaf.scale.set(-1,1,-1);
      board.add(leaf);
    }
    // Under the moving cover, the left print faces the spine. Mirror the
    // normal and lettering on the underside of the cover.
    const face=new T.Mesh(new T.PlaneGeometry(width-.005,.98),
      new T.MeshLambertMaterial({map:this.foil}));
    face.name='Rolled leather';
    this.hinge.add(face);
    const ink=new T.MeshLambertMaterial({color:'#9d3525',side:T.DoubleSide});
    const tail=new T.Mesh(new T.PlaneGeometry(.016,.133),ink);
    this.ribbon.add(tail);
    tail.position.set(0,-.062,0);
    this.ribbon.position.set(.211,-.48,-.011);
    this.ribbon.rotation.set(.2,0,.076);
    volume.add(this.ribbon);
    this.root.visible=false;
    this.root.name='A letter in hand';
    this.spine.frustumCulled=false;
  }
  set({mesh,book:b}:Volume) {
    this.paper.set(b);
    cloth(this.foil,b);
    copyStock(this.spine.geometry,mesh.geometry);
    this.spine.geometry.setIndex(mesh.geometry.index);
    this.spine.geometry.setDrawRange(b.i*volumeTriangles*3,42);
    this.spine.material=mesh.material as T.MeshLambertMaterial;
    this.spine.position.set(-b.x,-b.y,-b.z);
    this.binding.color.set(b.accent);
    this.book.scale.y=b.h;
    for(const {cover,pages,sign} of this.halves){
      cover.position.set(width*.5,0,sign*(.5*b.w-.004));
      pages.position.set(width*.5,0,sign*.25*b.w);
      pages.scale.z=.5*b.w-.019;
    }
    this.ribbon.position.z=-b.w*.31;
    this.hinge.getObjectByName('Rolled leather')!.position.set(width*.5,0,b.w*.5+.0004);
    this.root.visible=true;
  }
}

function copyStock(to:T.BufferGeometry,from:T.BufferGeometry) {
  if(to.getAttribute('position')===from.getAttribute('position'))return;
  for(const key of ['position','normal','color','uv'])to.setAttribute(key,from.getAttribute(key));
  to.boundingSphere=from.boundingSphere;
}

/** Withdraw one actual volume. Only the index of the checked-out shelf is
 * different. All other bays still show their complete, immutable catalogue. */
export class ReadingRoom {
  private volume?:Volume;
  private readonly vacancy=new T.BufferGeometry();
  private stock?:T.BufferGeometry;
  private pages?:Spread;
  private progress=0;
  private held=false;
  private closing=false;
  private photo=false;
  private focus=0;
  private swiping=false;
  private readonly here=new T.Vector3();
  private readonly goal=new T.Vector3();
  private readonly start=new T.Quaternion();
  private readonly end=new T.Quaternion();

  constructor(private scene:T.Scene) {}
  get number(){return this.volume?.book.n}
  get right(){return this.pages?.right}
  get active(){return !!this.volume}
  get summary(){return this.volume&&!this.closing&&this.progress>.63?this.pages!.paper.summary:''}
  private borrow(volume:Volume,sound:Sound){
    if(this.volume)return;
    if(!this.pages){
      this.pages=new Spread();
      this.scene.add(this.pages.root,this.pages.hands.root);
    }
    this.volume=volume;
    this.pages.set(volume);
    this.swiping=this.photo=this.closing=this.held=false;
    this.progress=this.focus=0;
    const shelf=this.stock=volume.mesh.geometry;
    const vacancy=this.vacancy;
    copyStock(vacancy,shelf);
    if(!vacancy.index)vacancy.setIndex(shelf.index!.clone());
    const from=volume.book.i*volumeTriangles*3;
    vacancy.index!.array.set(shelf.index!.array);
    vacancy.index!.array.fill(0,from,from+volumeTriangles*3);
    vacancy.index!.needsUpdate=true;
    volume.mesh.geometry=vacancy;
    sound.fx('paper',.82);
  }
  open(volume:Volume,sound:Sound){this.borrow(volume,sound)}
  grip(volume:Volume,sound:Sound,stop:()=>void) {
    const out=new T.Vector3(0,-122/innerHeight,0);
    return new Grip(new T.Vector3(),out,(amount)=>{
      if(!this.volume){
        stop();
        this.borrow(volume,sound);
      }
      this.held=true;
      this.progress=.37*amount;
    },(amount,cancel)=>{
      this.held=false;
      this.closing=cancel||amount<.36;
    });
  }
  close(){
    if(!this.active)return false;
    this.swiping=this.held=false;
    this.closing=true;
    return true;
  }
  clear(){
    if(!this.volume)return;
    this.volume.mesh.geometry=this.stock!;
    this.pages!.root.visible=this.pages!.hands.root.visible=false;
    this.pages!.paper.cancel();
    this.volume=this.stock=undefined;
    this.progress=0;
  }
  swipe(camera:T.PerspectiveCamera) {
    if(!this.active||this.closing||this.progress<.95||camera.aspect>=1.24)return;
    const from=this.photo?1:-1;
    // The facing photograph is one page away. A short swipe falls back
    // onto the letter, and dropping the book always releases the gesture.
    return new Grip(new T.Vector3(),new T.Vector3(-from*.96,0,0),fraction=>{
      this.swiping=true;
      this.focus=from*(1-2*fraction);
    },(fraction,cancel)=>{
      this.swiping=false;
      if(!cancel&&fraction>.36)this.photo=from<0;
    });
  }
  tap(x:number,camera:T.PerspectiveCamera){
    if(camera.aspect<1.24&&this.progress>.96&&
       (this.photo?x>innerWidth*.83:x<innerWidth*.17))this.photo=!this.photo;
    else this.close();
  }
  step(dt:number,camera:T.PerspectiveCamera,reduced:boolean,clock:number){
    const s=this.pages,v=this.volume;
    if(!s||!v)return;
    if(!this.held){
      this.progress=approach(this.progress,this.closing?0:1,reduced?1:dt/(this.closing?.65:.94));
      if(this.progress<=0&&this.closing){this.clear();return}
    }
    const u=this.progress,b=v.book;
    const read=smooth(.40,.99,u), lift=smooth(.173,.786,u);
    const rack=v.mesh;
    // Lift clear of the neighbours before opening the cover. The book
    // stays in this scene, with the same first person camera and depth.
    this.here.set(b.x,b.y,b.z+smooth(0,.36,u)*.318);
    rack.localToWorld(this.here);
    rack.getWorldQuaternion(this.start);
    const portrait=camera.aspect<1.24;
    if(!this.swiping)this.focus=approach(this.focus,portrait?(this.photo?1:-1):0,reduced?2:dt*6);
    const projection=Math.tan(camera.fov*Math.PI/360);
    const z=.029+Math.max(b.h*.592/projection,(portrait?.144:.296)/(projection*camera.aspect));
    const yaw=(-Math.PI+.128)*read;
    this.goal.set(.121*this.focus,-.006,-z+.229*Math.sin(yaw));
    this.goal.applyQuaternion(camera.quaternion).add(camera.position);
    const face=this.end.copy(camera.quaternion).multiply(turn);
    // Lift quickly out of the small projected shape but ease through
    // arm's length. A linear world-space pull rushes at the eye at the end.
    const depth=this.goal.distanceTo(camera.position);
    const ratio=this.here.distanceTo(camera.position)/Math.max(depth,.03);
    const t=lift*(1+.58*ratio)/(1+.58*ratio*lift);
    s.root.position.lerpVectors(this.here,this.goal,t);
    s.root.quaternion.slerpQuaternions(this.start,face,lift);
    s.book.rotation.y=half-.061*read;
    s.book.rotation.x=.016*read;
    s.book.rotation.z=-.009*read;
    s.thread.visible=read>.25;
    s.hinge.rotation.y=yaw;
    s.spine.visible=read<.33;
    s.ribbon.rotation.x=.16+.29*Math.sin(u*Math.PI);
    s.hands.root.visible=true;
    s.hands.set(u,b.h,b.w,this.focus,z-.229*Math.sin(yaw),camera);
    s.hands.watch.set(clock);
    s.root.updateMatrixWorld(true);
  }
}
