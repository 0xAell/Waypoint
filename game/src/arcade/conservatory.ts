import * as T from 'three';
import type { Rng } from '../core/math';
import { beam, brass, type Paint, type XYZ } from '../inside/art';

const greens=['#356149','#507349','#2b5c49','#3a7761','#648550'];
const bronze='#8e5838', black='#211920';

// Fold each leaf along its rib and turn down just the pointed tip. The
// underside is a different pigment, visible from a seat or under a frond.
// Bake the two faces into the same carriage mesh, with no alpha cards.
function leaf(p:Paint, at:XYZ, angle:number, high:number, reach:number, wide:number,
              turn:number, arch:number, ink:string, reverse:string, rib:boolean){
  const points:number[]=[];
  const triangles:number[]=[];
  const vein:number[]=[];
  const line:number[]=[];
  const n=6;
  for(let j=0;j<=n;j++){
    const t=j/n;
    const s=Math.sin(angle+turn*t), c=Math.cos(angle+turn*t);
    const y=t*high+Math.sin(Math.PI*t)*arch;
    const r=reach*t*(.53+.47*t);
    const width=wide*(.006+Math.pow(Math.sin(Math.PI*t),.72)*(1.24-.44*t));
    const lift=width*.29;
    for(const f of [-1,0,1])points.push(r*s+f*c*width,y+(1-Math.abs(f))*lift,r*c-f*s*width);
    if(rib){
      for(const f of [-1,1]){
        const v=f*(.0002+.004*(1-t));
        vein.push(r*s+v*c-.0009*s, y+lift+.001, r*c-v*s-.0009*c);
      }
    }
    if(!j)continue;
    for(const i of [(j-1)*3,(j-1)*3+1])
      triangles.push(i,i+3,i+1,i+1,i+3,i+4);
    const v=(j-1)*2;
    if(rib)line.push(v,v+2,v+1,v+1,v+2,v+3);
  }
  const add=(vertices:number[],indices:number[],colour:string)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    p.b.add(g.setIndex(indices),colour,at);
  };
  add(points,triangles,ink);
  add(points,triangles.reverse(),reverse);
  if(rib)add(vein,line,'#a7ad68');
}

function spike(p:Paint, base:XYZ, a:number, h:number, colour:string){
  const [x,y,z]=base;
  const bud:XYZ=[x+.168*Math.sin(a),y+h,z+.168*Math.cos(a)];
  beam(p.b,base,bud,.008,'#587445');
  for(let k=0;k<6;k++){
    const f=k*1.047+a;
    leaf(p,bud,f,.101+.051*Math.sin(2*f),.071,.029,.29,.009,colour,'#a64933',false);
  }
  p.b.ball(.028,'#e7a34b',[bud[0],bud[1]+.062,bud[2]],[1,1.55,1],6);
}

export function garden(p:Paint,x:number,z:number,rng:Rng){
  const b=p.b;
  const variety=rng.int(0,3);
  const reed=variety===1, striped=variety===2;
  const glaze=['#214341','#622f32','#264340','#334053'][variety];
  const ring=(y:number,h:number,r:number,r0:number,c:string)=>b.cyl(r,r0,h,c,[x,y,z],undefined,16);
  ring(.013,.012,.184,.202,black);
  ring(.033,.03,.177,.187,bronze);
  ring(.055,.018,.164,.18,brass);
  ring(.081,.034,.144,.166,glaze);
  ring(.251,.318,.249,.143,glaze);
  // Reeded base, rolled shoulder and stepped lip like the desk lamps.
  for(let j=0;j<16;j++){
    const angle=(j+.5)*Math.PI/8;
    const at=(r:number,y:number):XYZ=>[x+r*Math.sin(angle),y,z+r*Math.cos(angle)];
    beam(b,at(.147,.104),at(.246,.408),.0065,j%4===0?brass:bronze,1,4);
  }
  ring(.411,.022,.254,.251,bronze);
  ring(.432,.026,.26,.255,glaze);
  ring(.454,.021,.272,.263,brass);
  ring(.473,.022,.263,.263,glaze);
  ring(.479,.013,.239,.239,'#301e1c');
  const count=reed?19:15;
  const phase=rng.range(0,Math.PI);
  for(let i=0;i<count;i++){
    const layer=i/count, a=i*2.39996+phase;
    const r=(1-layer)*.117+.023;
    const base:XYZ=[x+Math.sin(a)*r,.478,z+Math.cos(a)*r];
    const h=(reed?1.03:.78)*Math.pow(layer,1.38)+rng.range(.056,.22);
    leaf(p,base,a,h,rng.range(.243,.334)-.105*layer,rng.range(.071,.119)*(reed?.46:1),
      rng.range(-.39,.39),.09+.216*(1-layer),rng.pick(greens),striped?'#713537':'#264534',striped||i%2===0);
  }
  if(variety===0||variety===3){
    const colour=variety===0?'#dc5a31':'#f4d797';
    for(let k=0;k<3;k++)spike(p,[x,.478,z],phase+k*2.09,rng.range(.675,.928),colour);
  }
}
