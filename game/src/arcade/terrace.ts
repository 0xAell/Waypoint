import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { Paint, beam, curve, half, PI, pool, sign, type XYZ } from '../inside/art';
import { longGlass } from './optics';
import { bevel, finderM, finderX, outerRail } from './floorplan';

const walnut='#652c27',bronze='#85502f',edge='#eab771',brass='#c0884e';
const pine='#123b3a',ink='#201922',silk='#ffdc9b';
const lip=outerRail+.103, shoulder=.13;
const abutment=2.82, quarter=3, knee=outerRail-bevel;
const perimeter=[
  [2.699,shoulder],[knee,shoulder],[outerRail,bevel+shoulder],
  [outerRail,6-bevel-shoulder],[knee,6-shoulder],[2.699,6-shoulder],
];
const corners=[
  [abutment,0],[knee+.053,0],[lip,bevel+.04],
  [lip,6-bevel-.04],[knee+.053,6],[abutment,6],
];

// Longitudinal coordinate is north. West is the way back to the runner.
// The brass inlay doubles as a wind rose under the viewing instrument.
function stone() {
  const tile=canvasTexture(768,1280,(g,w,h)=>{
    const rng=new Rng(2104);
    const W=w/12,H=h/20;
    g.fillStyle='#190d13';
    g.fillRect(0,0,w,h);
    for(let y=0;y<20;y++)for(let x=0;x<12;x++) {
      const i=x*W,j=y*H;
      const c=rng.pick(['#403337','#392d31','#4a3536','#422b2c','#382f35']);
      g.fillStyle=c;g.fillRect(i+.6,j+.6,W-1.2,H-1.2);
      g.fillStyle='#f7cd892e';g.fillRect(i+1,j+1,W-2,1);
      g.fillStyle='#fac99224';g.fillRect(i+1,j+1,1,H-2);
      for(const s of [-1,1]){
        g.fillStyle='#d89556';
        g.beginPath();g.moveTo(i,j+s*6.3);
        g.lineTo(i+6,j);g.lineTo(i-6,j);g.fill();
      }
    }
    const path=(inset:number)=>{
      g.beginPath();
      for(const [x,y] of perimeter){
        const u=(x-abutment)/(lip-abutment);
        g.lineTo(inset+w*u*(1-2*inset/w),inset+(h-2*inset)*y/6);
      }
    };
    g.lineJoin='round';
    for(const [inset,thickness,tone] of [[28,59,'#1e2d30'],[66,27,'#753b2e'],[39,4,'#e9b46b'],[55,2,'#b3784a'],[73,3,'#c6935a']] as const){
      path(inset);g.strokeStyle=tone;g.lineWidth=thickness;g.stroke();
    }
    g.save();
    const radius=262;
    g.translate(344,h/2);
    g.rotate(.07);
    const sun=g.createRadialGradient(0,0,10,0,0,radius);
    sun.addColorStop(0,'#933e2dec');sun.addColorStop(.35,'#501f22ef');
    sun.addColorStop(.77,'#233234e7');sun.addColorStop(1,'#0b171fee');
    g.beginPath();g.arc(0,0,radius,0,PI*2);g.fillStyle=sun;g.fill();
    function ring(r:number,t:number,c:string) {
      g.beginPath();g.arc(0,0,r,0,PI*2);g.lineWidth=t;g.strokeStyle=c;g.stroke();
    }
    ring(260,6,'#ce915b');ring(252,1.65,'#ffd298');
    ring(219,4,'#a4663e');ring(214,2,'#efbc73');
    ring(151,2,'#af7754');ring(147,1,'#d0985d');
    for(let i=0;i<144;i++){
      g.fillStyle=i%9?'#b88053':'#f8ce75';
      g.fillRect(-.98,-245,1.96,i%9?7:15);
      g.rotate(2*PI/144);
    }
    for(let i=0;i<16;i++){
      const len=i%2?126:i%4?166:207;
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(0,-len);g.lineTo(s*31,-42);g.lineTo(0,-32);
        g.fillStyle=s===-1?'#cb9154':'#855338';g.fill();
        g.strokeStyle='#f2c786';g.lineWidth=1.5;g.stroke();
      }
      if(i%2){
        g.strokeStyle='#b38054';g.beginPath();g.moveTo(0,-131);g.lineTo(0,-187);g.stroke();
        ringTip(g,194,5);
      }
      g.rotate(PI/8);
    }
    g.font='bold 22px Georgia,serif';g.textAlign='center';g.fillStyle='#ffe49d';
    for(const direction of ['N','E','S','W']){
      g.fillText(direction,0,-220);g.rotate(half);
    }
    ring(44,11,'#6d362a');ring(49,2,'#ffc878');ring(38,2,'#d9975e');ring(27,2,'#c2814e');
    g.restore();
    for(let y=1;y<20;y++){
      g.fillStyle='#100b1229';g.fillRect(0,H*y-1,w,2);
    }
    for(let i=0;i<35054;i++){
      g.fillStyle=i%2?'#ffce8920':'#11080f4b';
      g.fillRect(rng.next()*w,rng.next()*h,rng.range(.45,2.8),rng.range(.46,2.1));
    }
    for(const [x,y] of perimeter){
      const u=(x-abutment)*w/(lip-abutment), v=y*h/6;
      const contact=g.createRadialGradient(u,v,12,u,v,194);
      contact.addColorStop(0,'#0c0711c9');contact.addColorStop(1,'#190b1300');
      g.fillStyle=contact;g.fillRect(u-201,v-201,402,402);
    }
  });
  return new T.MeshStandardMaterial({map:tile,roughness:.558,metalness:.214});
}

function ringTip(g:CanvasRenderingContext2D,r:number,size:number){
  g.beginPath();g.arc(0,-r,size,0,PI*2);g.stroke();
}

function balcony(p:Paint){
  const shape=new T.Shape();
  shape.moveTo(corners[0][0],corners[0][1]);
  for(const [x,y] of corners.slice(1))shape.lineTo(x,y);
  shape.closePath();
  const slab=new T.ExtrudeGeometry(shape,{depth:.233,bevelEnabled:false}).rotateX(-half);
  p.b.add(slab,'#302630',[0,-.243,0]);
  const g=new T.ShapeGeometry(shape);
  const v=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<v.count;i++)uv.setXY(i,(v.getX(i)-abutment)/(lip-abutment),v.getY(i)/6);
  const floor=new T.Mesh(g.rotateX(-half),stone());
  floor.name='Meridian · wind rose floor';
  p.group.add(floor);
  p.b.box(.071,.007,5.62,bronze,[abutment,.001,-quarter]);
  p.b.box(.024,.008,5.59,edge,[abutment,.002,-quarter]);
  for(let i=0;i<5;i++) {
    const [x,m]=perimeter[i], [a,b]=perimeter[i+1];
    const w=Math.hypot(x-a,b-m),angle=Math.atan2(b-m,a-x);
    for(const [h,H,D,c] of [[-.153,.166,.26,pine],[-.099,.021,.279,brass],[-.224,.048,.29,ink],
      [.067,.179,.171,pine],[.164,.045,.186,brass],[.216,.062,.089,ink],[.668,.044,.073,brass],
      [.883,.096,.111,pine],[.926,.036,.134,brass],[.969,.059,.137,walnut],[.986,.018,.139,edge]] as const) {
      p.b.box(w+.019,H,D,c,[(x+a)/2,h,-(m+b)/2],[0,angle,0]);
    }
    const count=Math.round(w/.275);
    const place=(j:number,h:number):XYZ=>[x+(a-x)*j/count,h,-m-(b-m)*j/count];
    for(let j=0;j<count;j++) {
      if(j)p.b.box(.034,.648,.048,pine,place(j,.532),[0,angle,0]);
      p.b.box(.069,.069,.065,brass,place(j,.661),[0,angle,PI/4]);
      const center=place(j+.5,.484);
      p.b.add(new T.BoxGeometry(.096,.096,.034),bronze,center,[0,angle,PI/4]);
      p.b.add(new T.BoxGeometry(.071,.071,.055),edge,center,[0,angle,PI/4]);
      const diamond=[place(j,.503),place(j+.5,.294),place(j+1,.503),place(j+.5,.67)];
      for(let q=0;q<4;q++)beam(p.b,diamond[q],diamond[(q+1)%4],.016,pine);
      beam(p.b,place(j+.5,.672),place(j+.5,.836),.012,brass);
    }
  }
  for(const [x,m] of perimeter.slice(1,-1)){
    for(const [h,r,l,c] of [[.161,.165,.326,pine],[.25,.176,.034,brass],[.335,.128,.054,bronze],
      [.653,.094,.771,pine],[.89,.153,.035,brass],[1.031,.158,.094,ink],[1.092,.169,.059,brass]] as const)
      p.b.cyl(r,r,l,c,[x,h,-m],undefined,8);
    if(x>knee){
      p.b.cyl(.065,.093,.058,pine,[x,1.147,-m],undefined,12);
      p.b.ball(.103,edge,[x,1.239,-m],[1,.925,1],16);
      p.b.cyl(.107,.108,.019,brass,[x,1.226,-m],undefined,20);
      p.b.cyl(.028,.072,.038,bronze,[x,1.331,-m],undefined,12);
      p.b.ball(.027,edge,[x,1.352,-m],[1,1.07,1],12);
      continue;
    }
    p.b.cyl(.042,.069,1.58,pine,[x,1.861,-m],undefined,10);
    for(const y of [1.412,2.412,2.463])p.b.cyl(.074,.086,.046,brass,[x,y,-m],undefined,10);
    p.b.cyl(.215,.091,.193,ink,[x,2.594,-m],undefined,6);
    p.l.cyl(.184,.138,.428,silk,[x,2.841,-m],undefined,6,2.41);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      const pt=(r:number,y:number):XYZ=>[x+Math.sin(a)*r,y,-m+Math.cos(a)*r];
      beam(p.b,pt(.164,2.633),pt(.209,3.051),.012,ink);
    }
    p.b.cyl(.112,.277,.173,pine,[x,3.095,-m],undefined,6);
    p.b.cyl(.247,.238,.041,brass,[x,3.041,-m],undefined,6);
    p.b.ball(.065,edge,[x,3.216,-m],[1,1.439,1],8);
    pool(p.group,x-.49,-m+(m<3?1:-1)*.43,2.13,2.91,'#ffb365',.213,.011,true);
    curve(p.b,[[x,2.171,-m],[x-.436,2.549,-m],[x-.927,2.66,-m],[3.126,2.876,-m],[2.72,3.27,-m]],.031,pine,19);
    beam(p.b,[x,2.49,-m],[2.714,3.454,-m],.018,brass);
  }
  // A small destination plate lives on the outside of the entrance post.
  const at:XYZ=[2.682,2.967,-1.342];
  p.b.box(.106,.331,1.425,bronze,at);
  p.b.box(.114,.292,1.383,ink,at);
  for(const m of [.743,1.942])p.b.cyl(.017,.018,.77,brass,[2.682,3.36,-m]);
  const label={text:'LOOKOUT',w:1.358,h:.266,fg:'#ffdfa1',bg:'#162b30'};
  for(const d of [-1,1])sign(p.group,{...label,pos:[at[0]+d*.061,at[1],at[2]],rot:[0,d*half,0]});
  pool(p.group,finderX,-finderM,1.6,1.54,'#120a12',.82,.012);
}

export function terrace(){
  const p=new Paint();
  balcony(p);
  p.group.add(longGlass());
  const root=p.finish();
  root.name='East lookout';
  return root;
}
