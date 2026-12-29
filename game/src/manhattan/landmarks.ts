import {exposed} from '../borough/winter'
import * as T from 'three'
import {Builder,canvasTexture,glow} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,latitude} from './line'
import {halls,lots} from '../borough/addresses'
import {openHall} from '../borough/aperture'
import {directions,forecourt,type Marker} from '../borough/forecourts'
import {shopfronts} from './madison'

// The survey provides the lots. These are original architectural studies,
// in metres, facing +Z until placed. No photos, map tiles or embedded logos.
const studies=lots.filter(l=>l.entry.landmark)
export const landmarkLot=(x:number,z:number)=>studies.some(m=>m.x===x&&m.z===z)
type Point=[number,number,number]
export function plaque(parent:T.Object3D,caption:string,w:number,h:number,point:Point,yaw:number,ink='#f8eed3',bg='#19483d',sub=''){
 const t=canvasTexture(768,192,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H)
   g.fillStyle=ink;g.textAlign='center'
   g.font='700 '+(sub?102:143)+'px "Barlow Condensed"'
   g.fillText(caption,W*.5,sub?101:145,W-42)
   if(sub){g.font='600 59px "Barlow Condensed"';g.fillText(sub,W*.5,170,W-50)}
 })
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:t}))
 m.position.set(...point);m.rotation.y=yaw;parent.add(m)
 return m
}
const stone='#d1ba98', limestone='#d8c6ac',sand='#ad987e',dark='#534538',copper='#517869',marble='#e6d4bd',pane='#2b424e'
const sides=[-1,1]
function fenestration(b:Builder,x:number,y:number,z:number,w:number,h:number){
 b.box(w+.34,h+.37,.23,sand,[x,y,z])
 b.box(w,h,.28,pane,[x,y,z+.02])
 b.box(.091,h,.125,'#928369',[x,y,z+.166])
 b.box(w,.097,.12,'#928369',[x,y+h*.13,z+.166])
 b.box(w+.56,.2,.48,marble,[x,y-h*.5-.1,z+.078])
}
function capital(b:Builder,x:number,y:number,z:number,h:number,r:number){
 b.cyl(r*.84,r,h,stone,[x,y+h*.5,z],undefined,14)
 for(const [offset,a,size] of [[0,1.42,.48],[.48,1.12,.21],[h-.93,1.11,.23],[h-.36,1.23,.39]]){
  b.cyl(r*a,r*(a-.023),size,marble,[x,y+offset,z],undefined,14)
 }
 b.box(r*2.81,.47,r*2.81,limestone,[x,y+h,z])
}
function gate(b:Builder,x:number,y:number,z:number,size:number){
 b.box(2*size,size*2.16,.55,dark,[x,y+size*1.08,z])
 b.cyl(size,size,.55,dark,[x,y+size*2.16,z],[Math.PI/2,0,0],36)
 b.torus(size+.27,.37,marble,[x,y+size*2.16,z+.21],undefined,Math.PI)
 b.torus(size-.31,.095,'#ac8966',[x,y+size*2.16,z+.341],undefined,Math.PI)
 for(let i=0;i<13;i++){
   const a=i*Math.PI/12
   b.box(size*.93,.076,.072,'#a58761',[x+Math.cos(a)*size*.48,y+size*2.16+Math.sin(a)*size*.48,z+.324],[0,0,a])
 }
 for(const d of sides){
   b.box(.66,size*2.24,.77,limestone,[x+d*(size+.31),y+size*1.08,z+.24])
   b.box(1.29,.52,1.06,marble,[x+d*(size+.35),y+size*2.15,z+.36])
 }
 for(let i=-2;i<=2;i++){
  b.box(size*.373,size*1.135,.44,pane,[x+size*.39*i,y+size*1.497,z+.12])
  b.box(.076,size*1.15,.135,'#ad9f7c',[x+size*.39*i,y+size*1.497,z+.32])
 }
 b.box(size*2,.38,.88,sand,[x,y+size*.909,z+.24])
 for(let i=-1;i<=1;i++){
  b.box(size*.578,size*.805,.39,'#977650',[x+size*.64*i,y+size*.4,z+.18])
  for(const d of sides)b.box(size*.225,size*.706,.242,'#1a2829',[x+size*(.64*i+.128*d),y+size*.409,z+.294])
 }
}
function metropolitan(g:T.Group,b:Builder){
 b.box(304,21.9,154,sand,[0,9.95,-90])
 b.box(281,6.1,27,copper,[0,19.9,-34])
 b.box(297,18,40,limestone,[0,8,-26])
 b.box(92,27.2,44,stone,[0,12.62,-22])
 b.box(52,25,24,limestone,[0,12.25,-12])
 for(let i=0;i<21;i++){
  const tread=13.6-i*.568
  b.box(46.2,.178*(i+1)+.31,tread,marble,[0,.09*(i+1)+.105,tread/2])
 }
 for(const d of sides){
  for(let i=0;i<6;i++){
   b.box(4.1,1.74+i*.52,2.32,stone,[d*25, .79+i*.26,12.64-i*2.24])
  }
  b.box(17,23.5,8,stone,[d*41,11.18,1.4])
  b.box(18,1.19,9,limestone,[d*41,22.19,1.4])
  b.box(14,18.7,1,'#c9b294',[d*41,11.11,5.59])
  for(let i=0;i<7;i++)b.box(13.99,.085,1.16,sand,[d*41,2+i*2.4,5.612])
  b.box(10,10,.24,'#a9382d',[d*41,14.04,6.522])
  plaque(g,'THE  MET',9.999,5.5,[d*41,14.04,6.65],0,'#fff9ef','#a9382d')
  for(let i=0;i<14;i++){
   const x=d*(54+i*6.85)
   b.box(6.96,12.08,.35,sand,[x,10.14,-5.966])
   fenestration(b,x,9.55,-5.732,4.74,8.19)
   capital(b,x-3,3.76,-5.67,12.18,.454)
   for(let k=0;k<3;k++)b.box(1.34,1.75,.53,dark,[x+(k-1)*1.68,1.57,-5.92])
  }
  b.box(102,.92,1.48,limestone,[d*98,16.65,-5.83])
  b.box(104,1.07,2.11,marble,[d*98,17.68,-5.72])
  b.box(31,.92,10.15,marble,[d*65,1.12,8.62])
  b.box(30,.76,9.3,'#549796',[d*65,1.37,8.62])
  for(let j=-5;j<=5;j++)b.cyl(.053,.113,1.4+.75*Math.cos(.96*j),'#ccede9',[d*65+j*2.5,2.23,8.62],undefined,5)
 }
 for(const dx of [-15,0,15])gate(b,dx,3.96,.14,4.81)
 for(const x of [-25,-22,-9,-6,6,9,22,25]){
  capital(b,x,4.42,2.56,15.64,.86)
  b.box(2.79,.99,2.65,sand,[x,4.21,2.59])
 }
 for(const [w,y,h,l,c] of [[59,20.91,1.66,4.8,limestone],[60,21.93,.36,5.3,sand],[62,22.63,1.12,6.2,marble],[58.3,24,1.52,4.48,stone],[61,25.08,.72,5.96,limestone]] as const)b.box(w,h,l,c,[0,y,l/2-.18])
 for(let i=-27;i<=27;i++)b.box(.39,.5,.96,stone,[i,21.922,5.18])
 for(const x of [-23.5,-7.5,7.5,23.5]){
   b.box(4.42,2.62,4.86,stone,[x,26.7,2])
   b.box(3.44,1.51,4.18,limestone,[x+.23,28.54,1.95])
 }
 plaque(g,'THE METROPOLITAN MUSEUM OF ART',24.5,1.24,[0,20.923,4.66],0,dark,limestone)
}
function guggenheim(g:T.Group,b:Builder){
 const white='#f4efe5', glass='#475860'
 // The annular bands climb continuously, with a thin shaded reveal.
 b.box(31,43,16,'#cbc7bb',[-7,20.72,-30])
 for(let k=0;k<11;k++){
  b.box(29,2.31,16.06,glass,[-7,2.72+k*3.68,-30])
  for(let j=-4;j<=4;j++)b.box(.26,3.74,16.7,white,[-6.99+j*3.46,2.72+k*3.68,-30])
 }
 b.cyl(13.62,10.52,21,glass,[13.4,12,-15.33],undefined,50)
 b.cyl(14,14,1.04,white,[13.4,3.95,-15.33],undefined,56)
 for(let k=0;k<6*74;k++){
  const u=k/74,a=(u+.5/74)*Math.PI*2,r=11.46+u*.664
  const y=5.97+u*3.02
  const x=13.4+Math.sin(a)*r,z=-15.33+Math.cos(a)*r
  b.box(r*.088,2.698,.74,white,[x,y,z],[0,a,0])
  b.box(r*.087,.28,.88,'#d6d2c8',[x,y+1.323,z],[0,a,0])
 }
 b.cyl(15.76,15.49,1.23,white,[13.4,24.64,-15.33],undefined,66)
 b.cyl(7.2,10.5,1.78,'#b7c2be',[13.4,25.97,-15.33],undefined,40)
 b.box(57,4.54,18,white,[0,1.27,-12])
 b.box(27,3.12,7,'#38484f',[5.3,1.48,-6.453])
 for(let i=0;i<11;i++)b.box(.185,3.87,1.04,'#b6b4ae',[-8.1+2.63*i,1.82,-3.43])
 b.cyl(11.15,10.96,7.04,white,[-15.83,6.23,-12.35],undefined,48)
 b.cyl(10.35,10.35,1.88,glass,[-15.83,10.11,-12.35],undefined,36)
 b.cyl(10.84,10.91,1.13,white,[-15.83,11.39,-12.35],undefined,44)
 b.box(58,1.05,7.1,white,[.9,4.24,-3])
 b.box(26,.45,4.4,white,[3,3.48,-1.23])
 for(let j=-1;j<=1;j++){
  b.box(6.66,.69,4.21,limestone,[j*14.22,.47,.96])
  b.box(6.12,.68,3.21,'#535d37',[j*14.22,.78,.96])
 }
 plaque(g,'SOLOMON R. GUGGENHEIM MUSEUM',17.8,.94,[-11.16,4.24,.564],0,dark,white)
}
function house(g:T.Group,b:Builder,red:boolean){
 const wall=red?'#934c33':'#ccb9a0'
 const w=red?38:53
 b.box(w,17.52,49,wall,[0,7.36,-24.6])
 for(const y of [1,6.94,13.12,15.97])b.box(w+1.35,.45,50.55,marble,[0,y,-24.16])
 b.box(w+.6,.55,50,stone,[0,15.48,-24.15])
 for(let i=-5;i<=5;i++){
   const x=i*w/11.6
   fenestration(b,x,4,0,2.03,4.56)
   fenestration(b,x,10.1,0,1.88,3.08)
   if(red){
    b.box(2.24,2.4,1.17,stone,[x,18.4,-1.28])
    fenestration(b,x,18.31,-.65,1.39,1.67)
   }else{
    capital(b,x+2,1.09,.67,11.9,.39)
   }
 }
 for(const i of sides){
  b.box(8,19,49,wall,[i*(w/2-3),7.3,-22.54])
  b.box(8.81,.92,49,limestone,[i*(w/2-3),16.8,-22.24])
  b.box(2,6,2,wall,[i*(w/2-3),20.1,-8])
  for(let k=0;k<2;k++)fenestration(b,i*(w/2-3),4+k*5.75,2,3.05,4)
 }
 b.box(w-2,3.5,48,copper,[0,17.43,-24.6])
 for(let i=0;i<8;i++){
  const x=(i-3.5)*7.43
  b.box(.29,1.79,.29,'#454339',[x,1.26,13.47])
  if(i<7)for(let n=1;n<20;n++){
    const u=x+n*.3715
    if(Math.abs(u)>1.58)b.box(.071,1.62,.064,'#33352f',[u,1.16,13.47])
  }
 }
 for(const side of sides){
   b.box(24.91,.76,.65,stone,[side*14.045,.45,13.47])
   b.box(24.91,.11,.125,'#36312d',[side*14.045,1.84,13.47])
   b.box(.35,1.93,.44,stone,[side*1.61,1.17,13.47])
 }
 plaque(g,red?'COOPER HEWITT':'FRICK COLLECTION',2.81,.773,[-3.419,1.691,13.68],0,'#f1e3c3','#243139',red?'DESIGN MUSEUM':'FIFTH AVENUE')
}
function plaza(_g:T.Group,b:Builder){
 b.box(57,68,76,limestone,[0,32,-38])
 for(let i=-7;i<=7;i++){
  for(let j=0;j<16;j++)fenestration(b,i*3.6,4+j*3.84,.14,1.87,2.83)
  for(const d of sides)for(let k=0;k<16;k++){
    b.box(.25,2.51,2.47,pane,[d*28.57,4+i*3.8+29,-k*4.65-3])
  }
 }
 for(let i=0;i<13;i++)b.box(58-i*2.2,1.07,79-i*1.7,copper,[0,66.38+i*.97,-38])
 for(const side of sides){
  for(let j=0;j<3;j++){
   const x=side*(j===1?9:23)
   const z=j===2?-66:-2
   b.cyl(6.6,6.6,68,limestone,[x,33,z],undefined,10)
   for(let k=0;k<12;k++){
    const a=k*Math.PI/6
    b.box(.81,66,.3,stone,[x+6.455*Math.sin(a),33,z+6.455*Math.cos(a)],[0,a,0])
   }
   b.cyl(7.25,7.25,1.24,marble,[x,66.52,z],undefined,12)
   b.cyl(4.2,7.25,14.8,copper,[x,74.24,z],undefined,12)
   b.cyl(.33,2.15,3.5,'#b48e52',[x,83.36,z],undefined,10)
  }
 }
 for(const i of [2,8,15,45,60,64])b.box(58.4,.57,77,marble,[0,i,-37.82])
}
function square(g:T.Group){
 const b=new Builder('indexed')
 b.box(32,1,55,'#bba791',[0,-.28,0])
 b.box(5.4,.71,7,stone,[0,.44,0])
 b.box(4.44,2.34,6.27,sand,[0,1.68,0])
 b.box(5.15,.43,6.56,marble,[0,2.97,0])
 const bronze='#c29242'
 b.ball(1,bronze,[0,5.24,0],[.77,.92,1.91],12)
 b.ball(1,bronze,[0,6.11,1.49],[.51,1.31,.69],10)
 b.ball(1,bronze,[0,7.16,2.08],[.43,.45,.89],10)
 for(const a of sides)for(const z of sides)b.cyl(.256,.11,2.07,bronze,[a*.49,4.22,1.216*z],[z*.097,0,0],8)
 b.cyl(.3,.66,2.1,bronze,[0,6.79,0],undefined,10)
 b.ball(.342,bronze,[0,8,0])
 b.cyl(.1,.1,3.85,bronze,[-.51,7.13,0],[.26,0,0],8)
 g.add(exposed(b.mesh()))
}
export function monuments(parent:T.Object3D){
 const places:{g:T.Group;z:number;reach:number}[]=[]
 const distant=shopfronts().block()
 const labels:Marker[]=[],glints=new Builder('indexed')
 const built:(readonly [number,(g:T.Group,b:Builder)=>void,number])[]=[
   [728,breuer,380],[660,carlyle,690],[165,warburg,376],[421,metropolitan,630],[283,guggenheim,450],
   [879,(g,b)=>house(g,b,false),375],[248,(g,b)=>house(g,b,true),375],[1308,plaza,710],
 ]
 for(const [id,model,reach] of built){
    const hall=halls[id],e=lots[id].entry,g=new T.Group()
    g.name='Landmark '+hall.name
    g.position.set(hall.x,elevation(hall.z),hall.z)
    g.rotation.y=e.yaw
    const b=new Builder('indexed'),light=new Builder('indexed')
    model(g,b);forecourt(id,b,light,labels)
    g.add(exposed(b.mesh()))
    openHall(g,hall)
    glints.merge(light,[hall.x,elevation(hall.z),hall.z],e.yaw)
    parent.add(g);places.push({g,z:hall.z,reach})
    distant.front(e)
 }
 const windows=new T.Group()
 windows.add(directions(labels,shopfronts().mat),glints.mesh(glow,false))
 parent.add(windows);distant.add(windows)
 const g=new T.Group(),z=latitude(60)/2
 g.position.set(-29,elevation(z),z)
 square(g);parent.add(g);places.push({g,z,reach:313})
 return (at:number)=>{for(const {g,z,reach} of places)g.visible=Math.abs(z-at)<reach}
}

function breuer(g:T.Group,b:Builder){
 const rng=new Rng(945)
 const granite='#635e5a', charcoal='#25292c',concrete='#afa391'
 // Local +Z points out onto Madison. The stepped galleries hang above
 // a narrow moat with a single suspended approach to the recessed door.
 b.box(29.44,1.34,35.8,'#524c46',[0,-.538,-18.15])
 for(const x of [-14.35,14.35])b.box(.71,31.82,36,concrete,[x,15.8,-18.1])
 b.box(28.14,7.83,24.95,'#1c2a2f',[0,3.96,-23.9])
 for(let i=0;i<14;i++){
   const x=(i-6.5)*2
   b.box(1.92,6.9,.19,i%4===1?'#746149':'#405360',[x,3.91,-11.37])
   b.box(.096,7.32,.19,charcoal,[x+1,3.79,-11.23])
 }
 for(const x of [-9.23,6.1]){
   b.box(1.17,8.11,7.3,concrete,[x,4.14,-10.38])
   for(let j=0;j<8;j++)b.box(.046,7.86,.17,'#9b9181',[x-.49+j*.138,4.15,-6.68])
 }
 b.box(8.58,1.17,1.18,concrete,[-9.71,.616,-.53])
 b.box(14.58,1.17,1.18,concrete,[6.71,.616,-.53])
 b.box(4.81,.57,12.18,'#b9b4a8',[-3,.363,-6.31])
 b.box(4.81,.134,2.29,'#b9b4a8',[-3,.341,.875],[.212,0,0])
 for(const side of [-1,1]){
    b.box(.163,.58,13.11,concrete,[-3+side*2.42,.841,-5.68])
    b.box(.135,.115,13.11,charcoal,[-3+side*2.42,1.21,-5.68])
    b.box(1.96,3.74,.31,charcoal,[-3+side*1.01,2.53,-10.29])
    b.box(1.73,3.24,.06,'#bd945b',[-3+side*1.01,2.53,-10.09])
 }
 b.box(5.36,.27,9.52,concrete,[-3,4.36,-6.03])
 for(let i=0;i<3;i++){
    const face=-6.58+i*3.203,h=7.935,y=7.62+(i+.5)*h
    b.box(28.39,h-.063,36.5+face,granite,[0,y,(face-36.5)/2])
    b.box(28.45,.33,36.5+face,charcoal,[0,y-h*.5+.18,(face-36.5)/2])
    for(let j=0;j<12;j++)for(let k=0;k<5;k++){
       b.box(2.34,1.486,.09,rng.pick(['#716b64','#81796f','#77716b','#786f66']),[(j-5.5)*2.365,y+(k-2)*1.516+.161,face+.035])
    }
 }
 b.box(19.1,5.12,25,granite,[3,33.81,-22])
 b.box(11,2,10,concrete,[6,37.3,-26])
 const window=(px:number,py:number,pz:number,yaw:number,size:number)=>{
   const cell=new Builder()
   cell.box(4.41,2.43,.43,'#26272a',[0,0,.09])
   cell.box(4.16,2.19,.73,'#2d4756',[.04,0,.12])
   for(const side of sides){
     cell.box(4.94,.188,1.49,concrete,[0,side*1.312,.657],[side*-.16,0,0])
     cell.box(.194,2.89,1.53,concrete,[side*2.274,0,.65],[0,side*.23,0])
   }
   cell.box(.071,2.31,.128,'#141d25',[.14,0,.592])
   b.merge(cell,[px,py,pz],yaw,size)
 }
 window(4.57,27.4,-.067,0,1.64)
 for(const [y,z] of [[9.9,-27],[12.76,-26],[16,-13.5],[19.8,-21.2],[25.6,-18.5],[27,-8.4]])
   window(-14.702,y,z,-Math.PI/2,.764)
 plaque(g,'THE BREUER',4.81,1.21,[6.83,1.414,.17],0,'#efe6d2',charcoal)
}

function carlyle(g:T.Group,b:Builder){
 const rng=new Rng(1930)
 const ivory='#dcc9a6',iron='#584a42',quiet='#36454a',trim='#e7d8c0'
 const floor=(x:number,z:number,w:number,d:number,y:number,floors:number,pitch:number)=>{
   const h=floors*pitch
   b.box(w,h,d,ivory,[x,y+h/2,z])
   const bays=Math.max(4,Math.round(w/3.01))
   for(const s of sides)for(let j=0;j<2;j++){
     const other=j?d:w
     const count=j?Math.floor(d/3.35):bays
     const side=new Builder('indexed')
     for(let k=0;k<count;k++){
        const dx=other*(k+.5)/count-other*.5
        side.box(1.69,h-.51,.09,'#97806a',[dx,h*.5,0])
        side.box(.159,h,.33,trim,[dx-1.08,h*.5,0])
        for(let a=0;a<floors;a++){
          const dy=(a+.51)*pitch
          side.box(1.487,pitch*.65,.123,rng.next()<.19?'#b4874d':quiet,[dx,dy,.05])
          side.box(.073,pitch*.632,.091,iron,[dx,dy,.165])
          side.box(1.79,.125,.39,trim,[dx,dy-.343*pitch,.1])
        }
     }
     side.box(other+.35,.541,.47,trim,[0,h-.27,0])
     side.box(other+.32,.162,.45,iron,[0,h-.794,0])
     if(j)b.merge(side,[x+s*w/2,y,z],s*Math.PI/2)
     else b.merge(side,[x,y,z+s*d/2],s>0?0:Math.PI)
   }
 }
 floor(0,-28,30.96,55.95,4,13,3.12)
 floor(-.16,-26.5,27.22,39,44.56,4,3.31)
 floor(-.16,-28,23.46,24,57.8,16,3.35)
 floor(-.16,-28,21,20,111.4,2,3.91)
 b.cyl(1.22,15.75,10.36,'#558472',[-.16,124.34,-28],[0,Math.PI/4,0],4)
 b.cyl(.36,1.18,3.84,'#c29d4f',[-.16,130.77,-28],undefined,8)
 b.box(30.85,4.2,55.7,'#877767',[0,1.99,-28])
 for(let i=-4;i<=4;i++){
   b.box(2.67,3.68,.22,iron,[3.21*i,1.94,-.071])
   b.box(2.38,2.74,.294,'#9e7754',[3.21*i,2.154,.02])
   b.box(3.22,.14,.62,trim,[3.21*i,3.63,.18])
 }
 const awning='#102e34'
 b.box(8.55,.51,3.32,awning,[2,3.338,1.65])
 b.box(8.58,.062,3.345,'#bb9663',[2,3.149,1.657])
 for(const x of [-1.94,5.94])b.cyl(.078,.078,3.24,'#af8b50',[x,1.59,3.15],undefined,8)
 plaque(g,'THE CARLYLE',5.24,.39,[2,3.36,3.33],0,'#f5d494',awning)
}

function warburg(g:T.Group,b:Builder){
 b.box(29,24.1,30.96,limestone,[0,11.79,-15.47])
 b.box(29.7,2.6,31.5,sand,[0,1.17,-15.4])
 for(const h of [3.23,8.8,19.35,23.9])b.box(29.9,.48,31.95,marble,[0,h,-15.2])
 for(let i=-3;i<=3;i++){
    const x=i*3.981
    if(i===2)gate(b,x,0,.4,.63)
    else fenestration(b,x,4.2,.37,2.37,4.03)
    for(const [y,h] of [[11.34,3.37],[16.08,3.68],[21.55,2.45]])fenestration(b,x,y,.26,2.54,h)
    b.box(.33,22.11,.96,marble,[x-1.83,12.37,.37])
    for(const d of sides){
      b.box(.19,3.81,.8,stone,[x+d*1.448,25.33,.242])
      b.cone(.294,1.78,marble,[x+d*1.448,28,.242],undefined,8)
      b.box(2.31,.243,.93,marble,[x+d*.719,26.32,.37],[0,0,-d*.846])
    }
    fenestration(b,x,25.29,.22,1.51,2.17)
 }
 for(let i=0;i<11;i++)b.box(30.21-i*.26,.58,30.45-i*1.04,'#4a555a',[0,24.01+i*.571,-15.95])
 for(const x of [-14,13.81]){
   b.cyl(.76,1,24.51,stone,[x,12.42,.12],undefined,8)
   b.cone(1.19,6.41,'#645e53',[x,27.81,.12],undefined,8)
   b.cyl(.139,.16,2.28,limestone,[x,31.83,.12],undefined,7)
 }
 for(const side of sides)for(let i=-3;i<=3;i++){
  const f=new Builder()
  for(const y of [5,11.34,16.1,21.47])fenestration(f,i*4,y,.13,2.18,2.72)
  b.merge(f,[14.51*side,0,-15.43],side*Math.PI/2)
 }
 for(const x of [-9.39,-5.34]){
    b.box(3.07,6.32,.121,'#295a67',[x,6.51,1.78])
    const sign=plaque(g,'JEWISH MUSEUM',5.88,1.39,[x,6.54,1.86],0,'#ffffff','#295a67')
    sign.rotation.z=Math.PI*.5
 }
}
