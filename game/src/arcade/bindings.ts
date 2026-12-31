import * as T from 'three';
import { runningOrder } from '../album/sequence';
import { labelFor } from '../album/stereo/codes';
import { byNumber } from '../waypoint/radio';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';

export const shelfAt=(row:number)=>.438+(4-row)*.468;
const leathers=['#773528','#334748','#272f39','#7a5033','#432831','#2b493c','#4b3b3b','#293743','#853931','#6b392d','#504437'];
export type Binding={
  n:number; i:number; code:string; x:number; y:number; z:number;
  w:number; h:number; accent:string;
};

// Each bank is in keypad order. Trim a single deckle edge by a few
// millimetres, never the gap between two pickable spines.
function bind() {
  const wood=new Rng(2092), books:Binding[]=[];
  for(let bank=0;bank<10;bank++){
    const low=shelfAt(bank>>1);
    const dye=wood.int(0,leathers.length-1);
    const sizes=Array.from({length:9},()=>wood.range(.076,.121));
    const scale=.996/sizes.reduce((a,b)=>a+b);
    let x=bank%2?.069:-1.101;
    for(const raw of sizes) {
      const i=books.length,n=runningOrder[i];
      if(!n)break;
      const w=raw*scale, h=wood.range(.315,.397);
      const accent=leathers[(dye+wood.int(0,5))%leathers.length];
      books.push({n,i,code:labelFor(n),x:x+w*.5,y:low+h*.5,z:wood.range(.12,.16),w,h,accent});
      x+=w+.004;
    }
  }
  return books;
}

export const bindings=bind();
const strip=80, height=310, across=10;
const sw=strip*across, sh=height*9;

// Tipped-in labels and a curved leather spine. Only the focused copy
// can leave its shelf. The other reading rooms all share this atlas.
function bookcloth(){
  return canvasTexture(sw,sh,g=>{
    const wear=new Rng(808);
    g.textAlign='center';
    g.textBaseline='middle';
    for(const b of bindings) {
      const left=strip*(b.i%across), top=height*Math.floor(b.i/across);
      const gold=b.i%3?'#edc081':'#ffe6b1';
      g.save();
      g.translate(left+strip/2,top);
      g.fillStyle=b.accent;g.fillRect(-40,0,80,310);
      const polish=g.createLinearGradient(-40,0,40,0);
      for(const [f,c] of [[0,'#110e1677'],[.09,'#100c1030'],[.26,'#ffda9b2d'],[.46,'#00020c11'],[.92,'#0a0b1980'],[1,'#17090fdd']] as const)
        polish.addColorStop(f,c);
      g.fillStyle=polish;g.fillRect(-40,0,80,310);
      for(let i=0;i<410;i++){
        g.fillStyle=wear.chance(.5)?'#0503062e':'#ffe0af18';
        g.fillRect(wear.range(-40,40),wear.range(0,310),wear.range(1,3.5),.92);
      }
      for(const x of [-28,28]){g.fillStyle=gold+'8d';g.fillRect(x,18,1,271)}
      for(const y of [14,73,241,290]){
        g.fillStyle='#12060786';g.fillRect(-37,y,74,8);
        g.fillStyle=gold;g.fillRect(-37,y,74,2.2);
        g.fillRect(-37,y+4.4,74,1.15);
      }
      g.fillStyle=b.i%4?'#2814199e':'#702016b0';
      g.fillRect(-27,26,54,42);
      g.strokeStyle=gold;g.lineWidth=1.25;g.strokeRect(-26,26,52,42);
      g.fillStyle=gold;g.font='bold 29px Georgia,serif';g.fillText(b.code,0,49,45);
      g.font='bold 25px Georgia,serif';g.fillText('W',0,269);
      g.translate(0,159);g.rotate(Math.PI/2);
      const title=byNumber.get(b.n)!.place;
      g.font=`bold ${title.length>18?18:21}px Georgia,serif`;
      g.fillText(title,0,1,145);
      g.restore();
    }
    // Unprinted endpaper and a strip of gilded fore-edge.
    g.fillStyle='#eee2c9';
    g.fillRect(sw-strip,sh-height,strip,height);
    for(let x=0;x<strip;x+=3){
      g.fillStyle=wear.chance(.75)?'#6b402647':'#3526344c';
      g.fillRect(sw-strip+x,sh-height,1,height);
    }
  });
}

export const volumeTriangles=24;

// One indexed draw for every book on a shelf. The first vertex ring
// follows a shallow arc so the highlight rolls across each volume.
export function bookcase() {
  const positions:number[]=[],tints:number[]=[],uv:number[]=[],faces:number[]=[];
  function vert(x:number,y:number,z:number,u:number,v:number,shade:number){
    positions.push(x,y,z);
    tints.push(shade,shade,shade);
    uv.push(u/sw,1-v/sh);
  }
  const cut=(a:number,b:number,c:number,d:number)=>faces.push(a,b,c,a,c,d);
  for(const book of bindings) {
    const {x,y,z,w,h,i}=book;
    const u=(i%across)*strip,v=Math.floor(i/across)*height;
    const a=x-w/2,b=x+w/2, toe=y-h/2, top=y+h/2;
    const prior=positions.length/3;
    for(let j=0;j<=7;j++){
      const t=j/7, r=2*t-1, rise=z-.015*r*r;
      const value=.97-.34*r**4;
      for(const up of [0,1]){
        vert(a+w*t,up?top:toe,rise,u+4+(strip-8)*t,v+(up?4:height-4),value*(up?1.26:.68));
      }
      if(j){
        const q=prior+2*j;
        cut(q-2,q,q+1,q-1);
      }
    }
    const spine=z-.015, board=z-.263;
    for(const x of [a,b]){
      const q=positions.length/3;
      vert(x,toe,spine,u+16,v+132,.58);
      vert(x,top,spine,u+16,v+92,.77);
      vert(x,top,board,u+20,v+92,.31);
      vert(x,toe,board,u+20,v+132,.22);
      if(x===b)cut(q,q+3,q+2,q+1);else cut(q,q+1,q+2,q+3);
    }
    for(const level of [toe,top]){
      const q=positions.length/3;
      vert(a,level,spine,sw-6,sh-20,.64);
      vert(b,level,spine,sw-70,sh-20,.66);
      vert(b,level,board,sw-70,sh-264,.235);
      vert(a,level,board,sw-6,sh-264,.246);
      if(level===top)cut(q,q+1,q+2,q+3);else cut(q,q+3,q+2,q+1);
    }
    // Narrow bonded joint between the curved spine and the endpaper.
    const q=positions.length/3;
    vert(a,top,spine+.015,u+18,v+88,.72);
    vert(b,top,spine+.015,u+18,v+88,.72);
    vert(b,top,spine,u+18,v+88,.6);
    vert(a,top,spine,u+18,v+88,.6);
    cut(q,q+1,q+2,q+3);
  }
  const geometry=new T.BufferGeometry();
  for(const [key,a,d] of [['position',positions,3],['color',tints,3],['uv',uv,2]] as const)
    geometry.setAttribute(key,new T.Float32BufferAttribute(a,d));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,
    new T.MeshLambertMaterial({map:bookcloth(),vertexColors:true}));
  mesh.userData.spines=bindings;
  mesh.name='Letters from the line';
  return mesh;
}
