import * as T from 'three';
import { Builder, canvasTexture, matte } from '../core/builder';
import { Rng } from '../core/math';
import { grain, rail, type Point } from './craft';

function bicycle(){
  const b=new Builder();
  const rim = '#b1ac94', tyre = '#21262a', frame='#548376', leather='#8e5334', steel='#484347';
  for(const x of [-.54,.54]){
    b.add(new T.TorusGeometry(.316,.027,4,22),tyre,[x,.344,0]);
    b.add(new T.TorusGeometry(.294,.009,3,22),rim,[x,.344,0]);
    b.cyl(.048,.048,.11,steel,[x,.344,0],[Math.PI/2,0,0],8);
    for(let i=0;i<6;i++)b.box(.009,.585,.009,rim,[x,.344,0],[0,0,i*Math.PI/6]);
  }
  const pedal: Point=[-.102,.29,.036], seat: Point=[-.22,.862,.026], fork: Point=[.39,.818,0];
  for(const point of [seat,[-.54,.34,.03] as Point,fork]) rail(b,pedal,point,.037,frame,true);
  rail(b,seat,fork,.043,frame,true);
  rail(b,[.54,.344,.028],[.34,.99,.028],.043,frame,true);
  rail(b,[.34,.99,.028],[.32,1.06,.106],.024,rim,true);
  rail(b,[.34,.99,.028],[.32,1.06,-.106],.024,rim,true);
  for(const s of [-1,1])b.box(.132,.035,.034,leather,[.276,1.06,s*.106]);
  rail(b,seat,[-.54,.344,.028],.026,steel,true);
  b.box(.245,.057,.125,leather,[-.25,.895,0]);
  b.cyl(.098,.098,.034,steel,[-.102,.29,.061],[Math.PI/2,0,0],10);
  b.box(.48,.039,.22,steel,[-.574,.736,0]);
  rail(b,[-.54,.33,.052],[-.77,.74,.052],.026,rim,true);
  b.box(.293,.224,.17,leather,[-.61,.635,.098]);
  b.box(.322,.027,.176,'#b57c43',[-.61,.728,.098]);
  for(const x of [-.71,-.52])b.box(.024,.225,.189,'#513129',[x,.635,.101]);
  b.box(.044,.07,.049,'#b03b2a',[-.805,.694,.052]);
  return b.geometry();
}

function jardin(){
  const b=new Builder(),rng=new Rng(1108);
  b.add(new T.CylinderGeometry(.257,.202,.45,8,1,true),'#975738',[0,.225,0]);
  b.cyl(.286,.286,.07,'#c58359',[0,.469,0],undefined,8);

  for(let i=0;i<10;i++) {
    const leaf=new T.OctahedronGeometry(1);
    const len=rng.range(.23,.82);
    leaf.scale(rng.range(.08,.14),len/2,.034);
    leaf.translate(0,len/2,0);
    b.add(leaf,rng.pick(['#6c7f47','#40684d','#637642','#91a45b']),[rng.range(-.07,.07),.49,rng.range(-.07,.07)],[0,i*2.39,rng.range(.16,1.21)]);
  }
  for(let i=0;i<7;i++) {
    const a=i*2.62;
    b.add(new T.OctahedronGeometry(.072),rng.pick(['#ce653d','#f4af67','#893539']),[.185*Math.cos(a),rng.range(.67,.87),.184*Math.sin(a)]);
  }
  return b.geometry();
}

function delivery(){
  const b=new Builder();
  for(const side of [-1,1]) {
    for(const i of [-1,1]){
      b.box(.047,.628,.093,'#6e4531',[side*.4,.331,i*.197]);
    }
    for(let k=0;k<4;k++) {
      b.box(.88,.123,.048,'#b67f4e',[0,k*.153+.086,side*.212]);
      b.box(.061,.123,.38,'#ac7144',[side*.411,k*.153+.086,0]);
    }
  }
  b.box(.816,.038,.394,'#60462a',[0,.55,0]);
  b.box(.184,.089,.022,'#efd39c',[-.132,.38,.234]);
  const rng=new Rng(711);
  for(let i=0;i<18;i++){
    b.add(new T.OctahedronGeometry(.083),rng.pick(['#7d8d4b','#d48532','#bd4731']),[rng.range(-.286,.286),rng.range(.57,.662),rng.range(-.127,.127)]);
  }
  return b.geometry();
}

const signs = [
  'BOOKS','GOLD','FISH','OATS','LENSES','POTS','SUN','HAIR',
  'WEB','MUSIC','BANK','CIDER','WALKS','PAINT','TRAVEL','24 H',
  'PAPER','TEA','BREAD','BLOOMS',
];

function signAtlas(){
  return canvasTexture(768,720,g=>{
    const colors=['#1c4747','#6e3b2f','#28414d','#65402a','#724136'];
    signs.forEach((text,j)=>{
      g.save();
      g.translate((j%4)*192,Math.floor(j/4)*144);
      g.fillStyle='#122428';g.fillRect(0,0,192,144);
      g.fillStyle=colors[j%5];g.fillRect(6,6,180,132);
      g.strokeStyle='#d39e54';g.lineWidth=2;g.strokeRect(9,9,174,126);
      g.fillStyle='#ffdd96';g.textAlign='center';
      g.font='700 51px "Barlow Condensed"';
      g.fillText(text,96,87,148);
      for(const y of [30,112]) {
        g.fillRect(56,y,80,2);
        g.translate(96,y);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.rotate(-Math.PI/4);g.translate(-96,-y);
      }
      g.restore();
    });
    grain(g,9,433);
  });
}

interface Fixture {
  mesh: T.InstancedMesh;
  poses: T.Matrix4[];
}

/** Low objects hug a shop wall behind the full clear width of the pavement.
 * The blade signs need to read going either way and share one 2-sided atlas. */
export class HighStreet {
  private sites: T.Matrix4[][] = [[],[],[]];
  private fixtures: Fixture[] = [];
  private signs: number[] = [];
  private uv: number[] = [];
  private near = new T.Vector3(Infinity,0,Infinity);

  fixture(kind:number, local:T.Matrix4, x:number, z:number, scale=1){
    this.sites[kind].push(new T.Matrix4().makeScale(scale,scale,scale).setPosition(x,.023,z).premultiply(local));
  }

  board(local:T.Matrix4, x:number,y:number,z:number,id:number){
    const p = new T.Vector3();
    for(const face of [-1,1]) {
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]) {
        p.set(x+.038*face,y+(v-.5)*.63,z+(u-.5)*.84*-face).applyMatrix4(local);
        this.signs.push(p.x,p.y,p.z);
        this.uv.push((id%4+.005+u*.99)/4, 1-(Math.floor(id/4)+.995-v*.99)/5);
      }
    }
  }

  addTo(group:T.Group){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.signs,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:signAtlas(),color:'#ded9bf'})));
    this.signs.length=this.uv.length=0;
    this.sites.forEach((poses,kind)=>{
      if(!poses.length)return;
      const mesh=new T.InstancedMesh([bicycle,jardin,delivery][kind](),matte,poses.length);
      mesh.frustumCulled=false;
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);this.fixtures.push({mesh,poses});
    });
  }
  update(x:number,z:number){
    if ((x-this.near.x)**2+(z-this.near.z)**2 < 25)return;
    this.near.set(x,0,z);
    for(const {mesh,poses} of this.fixtures){
      mesh.count=0;
      for (const matrix of poses){
        const e=matrix.elements;
        if((e[12]-x)**2+(e[14]-z)**2 < 64*64) mesh.setMatrixAt(mesh.count++,matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.visible=mesh.count>0;
    }
  }
}
