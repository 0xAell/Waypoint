import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { plate } from '../core/joinery';
import { Rng } from '../core/math';
import { Paint, PI, half, beam, brass, curve, gold, pool, type XYZ } from '../inside/art';
import { aisleX } from '../inside/layout';

const blue='#123438', warm='#935631', honey='#d39655', dark='#321d20';
const flat:XYZ=[half,0,0];

// When the bus leaves a wet street somebody always forgets an umbrella.
// Sew six gores around each spine. The colour breaks lie on the folds.
function umbrella(p:Paint,foot:XYZ,top:XYZ,col:string,accent:string,angle:number) {
  const {b}=p;
  const v=new T.Vector3(...top).sub(new T.Vector3(...foot)).normalize();
  const start=new T.Vector3(...foot);
  const along=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
  const normal=along.clone().cross(v).normalize();
  const x=v.clone().cross(normal);
  const length=start.distanceTo(new T.Vector3(...top));
  const at=(h:number,u=0,w=0)=>start.clone().addScaledVector(v,h*length).addScaledVector(x,u).addScaledVector(normal,w).toArray() as XYZ;
  beam(b,foot,top,.007,'#432328');
  beam(b,at(.014),at(.127),.009,brass);
  const weave=(i:number,t:number,r:number)=>{
    const a=PI*i/6+t*.806;
    return at(t,r*Math.cos(a),r*Math.sin(a));
  };
  const rings=[[.12,.016],[.29,.037],[.57,.043],[.68,.038],[.712,.046],[.86,.057]];
  for(let j=1;j<rings.length;j++){
    const [y,r]=rings[j],[y0,r0]=rings[j-1];
    for(let i=0;i<12;i++){
      const out=(k:number,h:number,r:number)=>weave(k,h-(h>.8&&k%2===0?.036:0),r*(k%2?.637:1));
      const A=out(i,y0,r0), B=out(i+1,y0,r0), C=out(i+1,y,r), D=out(i,y,r);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([...A,...D,...C,...A,...C,...B],3));
      g.computeVertexNormals();
      b.add(g,i%2?col:accent);
      if(j===rings.length-1){
        beam(b,C,D,.0022,honey,1,5);
        beam(b,at(.802),D,.0021,dark,1,4);
      }
    }
  }
  beam(b,at(.651),at(.708),.042,dark,1,14);
  beam(b,at(.65),at(.655),.043,honey,1,14);
  b.ball(.011,brass,at(.68,.039));
  beam(b,at(.826),at(.86),.017,dark);
  beam(b,at(.867),at(.908),.012,brass);
  curve(b,[at(.908),at(.985),at(1,.045),at(.98,.082),at(.945,.081)],.013,warm,16);
  b.ball(.014,honey,at(.945,.081));
}

export function stand(p:Paint) {
  const x=aisleX(14.805)+1.033,z=14.805,b=p.b;
  const pos=(u:number,y:number,v:number):XYZ=>[x+u,y,z+v];
  for(const [y,w,d,h,c] of [[.037,.339,.34,.06,dark],[.078,.349,.35,.026,warm],[.089,.341,.341,.009,honey],
    [.099,.303,.306,.014,blue],[.474,.324,.321,.033,blue],[.5,.321,.32,.021,brass]] as const){
    if(y<.17)plate(b,w,d,h,.028,c,pos(0,y,0),flat);
    else for(const s of [-1,1]){
      b.box(w,h,.024,c,pos(0,y,s*(d-.024)/2));
      b.box(.024,h,d,c,pos(s*(w-.024)/2,y,0));
    }
  }
  for(const u of [-.145,.145]) for(const v of [-.144,.144]){
    b.cyl(.014,.02,.406,brass,pos(u,.296,v),undefined,10);
    b.cyl(.012,.012,.185,blue,pos(u-.008,.29,v),undefined,9);
    b.ball(.025,gold,pos(u,.524,v),[1,1.26,1],10);
  }
  b.box(.271,.023,.018,warm,pos(0,.482,0));
  b.box(.018,.023,.273,warm,pos(0,.482,0));
  umbrella(p,pos(.082,.11,.08),pos(-.021,1.016,-.012),'#622129','#a53c2c',.4);
  umbrella(p,pos(-.08,.11,-.066),pos(-.129,.934,-.113),'#14353d','#186767',1.745);
  umbrella(p,pos(.076,.11,-.079),pos(.13,1.074,-.071),'#482921','#89583a',2.52);
  pool(p.group,x-.059,z,.653,.563,'#170e13',.88,.008);
}

// Two enamel travel advertisements on the blank returns. The moon,
// lamp-lit bus and distant roofs show up again above the real railing.
function travelCard(g:CanvasRenderingContext2D,w:number,h:number,night:boolean){
  const rng=new Rng(night?412:681);
  const parchment='#f8dda7',gold='#dba756',ink='#102e36',shadow='#102431',brick='#9e3329';
  const draw=(x:number,y:number,r:number,c:string)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();
  };
  const pane=(x:number,y:number,w:number,h:number,c:string)=>{
    g.fillStyle=c;g.fillRect(x,y,w,h);
  };
  pane(0,0,w,h,ink);
  for(const x of [3,13,21]){
    g.strokeStyle=x===13?ink:gold;g.lineWidth=x===3?12:3;g.strokeRect(x,x,w-x*2,h-x*2);
  }
  g.save();g.beginPath();g.rect(29,29,w-58,h-58);g.clip();
  const gradient=g.createLinearGradient(0,0,0,530);
  gradient.addColorStop(0,night?'#15283e':'#9c4730');
  gradient.addColorStop(1,night?'#54838b':'#efd497');
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
  const mx=night?153:397, my=night?227:308;
  if(!night){
    for(let i=0;i<31;i+=2){
      const a=i*PI/16;
      g.fillStyle='#f3c17660';g.beginPath();g.moveTo(mx,my);
      g.lineTo(mx+Math.cos(a)*750,my+Math.sin(a)*750);
      g.lineTo(mx+Math.cos(a+.083)*750,my+Math.sin(a+.083)*750);g.fill();
    }
  }else{
    for(let i=0;i<104;i++){
      const x=rng.range(32,w-32),y=rng.range(32,428),r=rng.range(.46,3);
      draw(x,y,r,parchment);
      if(r>2.77){pane(x-.75,y-11,1.5,22,parchment);pane(x-6,y-.6,12,1.2,parchment)}
    }
  }
  draw(mx,my,night?88:104,parchment);
  if(night)draw(mx+32,my-25,77,'#30495c');
  for(let n=0;n<4;n++){
    const tone=['#839a87','#5b8782','#34606c','#1d444c'][n];
    g.beginPath();g.moveTo(0,650);
    for(let x=0;x<=w;x+=7)g.lineTo(x,376+n*59+58*Math.sin(x*.009-.98*n)+22*Math.sin(x*.029+n*2.3));
    g.lineTo(w,890);g.lineTo(0,890);g.fillStyle=tone;g.fill();
  }
  // The same bridge is seen from two sides of the river.
  if(!night){g.translate(w,0);g.scale(-1,1)}
  for(let i=0;i<11;i++){
    const x=i*58-14, y=585+rng.range(-77,38)-(i===7?158:0);
    pane(x,y,58,754-y,shadow);pane(x+52,y,6,726-y,ink);
    pane(x-5,y-4,64,8,ink);
    if(i===7){
      g.fillStyle=ink;g.beginPath();g.moveTo(x-4,y-4);g.lineTo(x+29,y-91);g.lineTo(x+61,y-4);g.fill();
      pane(x+26,y-111,4,49,ink);
      draw(x+27,y+23,18,parchment);pane(x+26,y+9,3,16,shadow);pane(x+26,y+22,11,3,shadow);
    }
    for(let yy=y+(i===7?60:14);yy<685;yy+=19)
      for(let j=0;j<3;j++)if(rng.chance(.6))pane(x+8+j*14,yy,8,11,rng.chance(.73)?gold:parchment);
  }
  pane(0,677,w,282,'#20454e');
  for(let i=0;i<112;i++)pane(rng.range(0,w),rng.range(678,907),rng.range(8,51),rng.range(1,5),rng.pick([ink,'#5c817d','#edb666']));
  for(let x=-52;x<=w;x+=161){
    g.fillStyle=ink;g.beginPath();g.moveTo(x,724);g.lineTo(x+167,724);g.lineTo(x+167,951);g.lineTo(x+143,951);
    g.lineTo(x+143,851);g.bezierCurveTo(x+144,722,x+18,722,x+19,851);g.lineTo(x+19,951);g.lineTo(x,951);g.fill();
  }
  pane(0,716,w,18,shadow);pane(0,718,w,3,parchment);
  for(let x=0;x<w;x+=47)pane(x,681,4,35,ink);
  pane(0,686,w,6,ink);
  g.translate(night?172:232,618);
  g.beginPath();g.roundRect(0,0,224,84,15);g.fillStyle='#6c221e';g.fill();
  g.beginPath();g.roundRect(1,0,223,69,11);g.fillStyle=night?brick:'#f1c477';g.fill();
  pane(2,6,218,8,ink);
  for(let i=0;i<8;i++)pane(9+i*27,18,18,25,night?parchment:ink);
  pane(2,49,220,5,night?gold:brick);
  pane(24,10,2,16,ink);
  for(const x of [32,190]){
    draw(x,82,17,shadow);draw(x,82,7,gold);
  }
  g.restore();
  // Halftone and fine tooth rather than a flat emissive rectangle.
  for(let y=26;y<h-26;y+=5)for(let x=28;x<w-26;x+=5)draw(x+((y%2)*2),y,.73,'#51231458');
  for(let i=0;i<17000;i++)pane(rng.next()*w,rng.next()*h,1.3,1.4,rng.chance(.5)?'#fff3e121':'#1e0e0c27');
}

export function panelling(p:Paint){
  const {b}=p;
  for(const d of [-1,1]){
    const mid=8.874,y=1.542,x=d*1.245;
    // Framed behind a brass picture rail, well above the floor pot.
    b.box(.108,1.459,.967,dark,[x+d*.057,y,mid]);
    b.box(.023,1.386,.902,honey,[x,y,mid]);
    b.box(.015,1.338,.854,blue,[x-d*.012,y,mid]);
    const print=canvasTexture(576,932,(g,w,h)=>travelCard(g,w,h,d>0));
    const art=new T.Mesh(new T.PlaneGeometry(.794,1.284),
        new T.MeshBasicMaterial({map:print,color:'#f6ddc0'}));
    art.name=d>0?'The last coach home':'The first run';
    art.position.set(x-d*.022,y,mid);art.rotation.y=-d*half;p.group.add(art);
    for(const a of [-1,1]){
      const z=mid+a*.61;
      b.box(.159,2.549,.067,dark,[x+.037,y-.255,z]);
      b.box(.162,2.508,.011,brass,[x+.037,y-.255,z+d*.016]);
      for(const q of [.221,.668,2.266,2.466])b.box(.174,.024,.082,warm,[x+.037,q,z]);
      for(const h of [-1,1])b.ball(.012,gold,[x-.025*d,y+.65*h,mid+a*.404],undefined,8);
    }
    const sx=1.159*d;
    b.box(.226,.048,1.421,warm,[x+.03,.782,mid]);
    b.box(.245,.013,1.434,honey,[x+.03,.798,mid]);
    b.box(.136,.142,.477,blue,[sx+d*.056,2.322,mid]);
    b.box(.159,.017,.526,brass,[sx+d*.048,2.271,mid]);
    p.l.box(.122,.014,.465,'#ffe5b1',[sx+d*.034,2.256,mid]);
    pool(p.group,d*1.088,9.081,.62,.524,'#130d11',.91,.009);
    pool(p.group,d*.823,8.884,1.25,1.96,'#ffb753',.136,.011,true);
  }
}
