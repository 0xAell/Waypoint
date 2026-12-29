import * as T from 'three';
import { Builder } from '../core/builder';
import type { Point, Sample, Sculpt } from '../passengers/sculpt';

const { PI, sin, cos } = Math;
const tau=PI*2;

/** Unfurl a flower from the base to an outer lip, down between two ranks
 * of petals and back up to the heart. The stalls and posies share a cut. */
const flower = [
  [0,-.764,0,.471],[.589,-.694,.058,.719],[.893,-.306,.093,.857],
  [1,.415,.097,1.116],[.831,.568,.126,1.161],[.542,.226,.113,.603],
  [.457,.665,.086,1.193],[.243,.734,.098,1.113],[0,.396,0,.649],
];
function petals(u: number,j: number): Sample {
  const [r,y,l,k]=flower[j], a=tau*u+.074*j;
  const wave=cos(a*3-.853*j);
  const w=r*(1+l*.626*wave);
  return [w*sin(a),y+l*wave,-w*cos(a),k+.081*wave];
}

export function rose(b:Sculpt, colour:string, base: Point, turn:number) {
  const [x,,z]=base;
  b.place(base,[3.46*z-.173,turn,-3.46*x],()=>{
    b.grid(colour,16,flower.length-1,(u,_v,_i,j)=>petals(u,j),true);
  },[.052,.056,.052]);
}

export function stemHead() {
  const n=12, vertices=[], indices=[];
  for(let j=0;j<flower.length;j++) for(let i=0;i<n;i++) {
    const [x,y,z]=petals(i/n,j);
    vertices.push(x,y,z);
    if (j===0) continue;
    const a=(j-1)*n+i, b=(j-1)*n+(i+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** The display and the paper parcel use the same crust. Each score lies
 * on its exact radial sectors. A small ridge catches the light on the
 * upper edge where the dough lifted in the oven. */
const loaf: [number,number][] = [
  [0,-.328],[.036,-.305],[.069,-.259],[.076,-.214],[.081,.213],[.07,.26],[.041,.318],[0,.336],
];
const cuts=[-.142,-.002,.14], sectors=12;
const ridge=[0,.0017,.0047,0], tint=[.739,1.013,1.165,.844];
function score(centre:number, u:number, j:number): Point {
  const a=(4*u-2)*tau/sectors;
  const w=sin(PI*u);
  const y=centre+.054*a+(.043*j/3-.021)*w;
  const radius=.076+.005*(y+.214)/.427;
  const r=radius+.00066+w*ridge[j];
  return [r*sin(a),y,r*cos(a)];
}

export function scoring() {
  const geom=new T.BufferGeometry(), points=[], indices=[];
  for(const centre of cuts) {
    const start=points.length/3;
    for(let j=0;j<=3;j++) for(let i=0;i<=4;i++) {
      points.push(...score(centre,i/4,j));
      if(i && j) {
        const q=start+j*5+i;
        indices.push(q-6,q-5,q-1,q-1,q-5,q);
      }
    }
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function leanLoaf(b:Builder, crust:T.BufferGeometry, x:number, base:number, z:number, angle:number, turn:number, pale:boolean) {
  const s=sin(angle), c=cos(angle);
  const h=Math.max(...loaf.map(([radius,y])=>-c*y-s*radius));
  // Rest on both the floor of the tray and the rail behind it.
  const at:Point=[x,base+h,z+(.104-s*(.343-h))/c-.213];
  const angles:Point=[angle,turn,0];
  b.lathe(loaf,pale?'#e3a053':'#ce7f38',at,angles,sectors);
  b.add(crust.clone(),pale?'#ffe8ae':'#f4c97b',at,angles);
}

export function wrappedLoaf(b:Sculpt, detailed:boolean) {
  b.place([0,-.029,0],[-PI/2,0,-PI/2],()=>{
    b.grid('#cf7e38',detailed?sectors:6,loaf.length-1,(u,_v,_i,j)=>{
      const [r,y]=loaf[j], a=u*tau;
      const wash=.84+.131*cos(a)+.116*cos(3*a+.667*j);
      return [r*sin(a),y,r*cos(a),wash,cos(a)>.4?'#eead56':'#c87833'];
    },true,true);
    if(detailed) for(const centre of cuts) {
      b.grid('#f9ce7e',4,3,(u,_v,_i,j)=>[...score(centre,u,j),tint[j]],false,true);
    }
  },[.856,.819,.823]);
}

const string='#e8c590', ochre='#d69955', iron='#325653';
const dyes=['#8f3b42','#dd994e','#447668','#426985','#904961','#bc653a'];

/** Folded blankets, turned selvedges and bolts of dyed cloth at the back. */
export function textiles(b:Builder, x:number,y:number,z:number, tray:number,index:number) {
  const stock=new Builder();
  if(tray===1) {
    for (let j=0;j<5;j++) {
      const dx=j<3?(j-1)*.314:(j-3.5)*.314, h=j<3?.153:.417;
      const dye=dyes[(index+2*j+Number(j>2))%6];
      stock.cyl(.152,.152,.679,dye,[dx,h,0],[PI/2,0,0],9);
      stock.cyl(.066,.066,.709,string,[dx,h,0],[PI/2,0,0],7);
      stock.cyl(.047,.047,.713,'#503522',[dx,h,0],[PI/2,0,0],7);
      stock.cyl(.156,.156,.053,string,[dx,h,.157],[PI/2,0,0],9);
    }
  } else for(let j=0;j<3;j++) {
    const h=.053+j*.106;
    const dye=dyes[(index+j+tray)%6];
    const bundle=new Builder();
    bundle.box(1.053,.104,.54,dye);
    bundle.cyl(.053,.053,1.053,dye,[0,0,.268],[0,0,PI/2],7);
    bundle.box(1.051,.018,.029,'#382b32',[0,-.036,.303]);
    for(const k of [0,1])bundle.box(.025+.018*k,.112,.64,k?string:ochre,[.314*k+.126,0,.044]);
    stock.merge(bundle,[0,h,0],.042*sin(index+tray+j*3.95));
  }
  b.merge(stock,[x,y,z],.083*cos(index*3.113+tray*4.15));
}

/** Enamel scales. A shallow rolled pan sits above a glazed brass dial. */
export function scales(b:Builder,x:number,y:number,z:number,turn:number) {
  const scale=new Builder();
  scale.lathe([[.19,0],[.19,.042],[.083,.081],[.052,.251],[.064,.286]],iron,[0,0,0],undefined,10);
  scale.cyl(.136,.136,.106,iron,[0,.156,.067],[PI/2,0,0],14);
  scale.cyl(.122,.122,.013,ochre,[0,.156,.124],[PI/2,0,0],14);
  scale.cyl(.109,.109,.009,'#f1dfaf',[0,.156,.134],[PI/2,0,0],14);
  for (let i=-3;i<=3;i++) {
    const q=i*.749;
    scale.box(.011,.021,.004,'#49312b',[-.086*sin(q),.156+.086*cos(q),.141],[0,0,q]);
  }
  scale.box(.011,.087,.004,'#b24533',[.017,.183,.147],[0,0,-.547]);
  scale.cyl(.012,.012,.013,iron,[0,.156,.152],[PI/2,0,0],6);
  scale.lathe([[.035,.265],[.123,.289],[.219,.351],[.227,.366],[.216,.371],[.124,.303],[0,.286]],
    '#d5a460',[0,0,0],undefined,12);
  for(const side of [-1,1]) {
    const px=.084*side;
    scale.lathe([[0,-.062],[.059,-.061],[.084,.011],[.068,.067],[.022,.069],[0,.048]],
      side>0?'#e6a83f':'#c94830',[px,.371,-.026*side],[0,0,.079*side],8);
    scale.box(.01,.042,.012,'#615032',[px,.442,-.026*side],[0,0,-.299*side]);
  }
  b.merge(scale,[x,y,z],turn);
}
