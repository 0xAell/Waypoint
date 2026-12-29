import type {Builder} from '../../core/builder'
import {Horse,circumference,mountScale,type Bone} from './canter'
import {silk} from './fabric'
import {hoop,stem,surface,triangle,twig} from './forms'
import {saddle} from './tack'
import {tau,tilt,type Motion,type Pin,type V,type World} from './world'

const ink=0x201929,blue=0x37354d,dusk=0x695371,soot=0x141018,red=0x9f2135,gilt=0xd89448,
  bronze=0x976048,ivory=0xf2ca87,leather=0x4d2c2d
const sides=[-1,1]

type Section=[x:number,y:number,height:number,width:number]
function carve(b:Builder,sections:Section[],tones:number[]){
  const sides=tones.length
  for(let j=0;j<sides;j++){
    surface(b,tones[j],2,sections.length-1,(u,v)=>{
      const a=(j+u)*tau/sides
      const [x,y,h,d]=sections[Math.round(v*(sections.length-1))]
      return [x,y+h*Math.cos(a),d*Math.sin(a)]
    })
  }
}
function barrel(b:Builder){
  carve(b,[
    [-1.127,1.279,.119,.097],[-1.073,1.271,.213,.233],[-.937,1.291,.319,.341],
    [-.747,1.293,.391,.393],[-.531,1.217,.373,.353],[-.311,1.227,.317,.359],
    [-.137,1.219,.371,.397],[.113,1.187,.421,.391],[.381,1.211,.463,.419],
    [.611,1.279,.431,.391],[.827,1.241,.397,.367],[.973,1.237,.231,.237],[1.027,1.283,.071,.079]
  ],[blue,blue,ink,ink,ink,soot,soot,soot,soot,ink,ink,ink,blue,blue])
  for(const s of sides){
    b.ball(.21,ink,[-.861,1.261,s*.219],[1.09,1.353,.839],9)
    b.ball(.193,blue,[.741,1.211,s*.213],[1.17,1.347,.837],9)
    stem(b,bronze,t=>[.421+.647*t,1.417-.317*t,s*.431*Math.cos(1.31*t)],.047,13,6)
    stem(b,red,t=>[.39+.649*t,1.391-.317*t,s*.427*Math.cos(1.29*t)],.033,13,6)
    b.ball(.057,gilt,[.619,1.317,s*.411],1,7)
    for(let j=0;j<4;j++){
      const x=.533+j*.09
      triangle(b,red,[x,1.31,s*.41],[x+.079,1.271,s*.407],[x-.037,1.071,s*.419])
    }
  }
  b.ball(.103,bronze,[1.013,1.121,0],[.571,1.119,1.11],9)
}
function neck(b:Builder){
  carve(b,[
    [-.219,.027,.171,.159],[0,.043,.317,.31],[.179,.131,.349,.271],[.381,.311,.391,.227],
    [.491,.457,.343,.197],[.611,.547,.29,.181],[.739,.571,.221,.141],[.817,.599,.137,.093]
  ],[dusk,blue,blue,ink,ink,soot,soot,ink,ink,ink,blue,dusk])
  for(let j=0;j<13;j++){
    const t=j/12,x=.673*t,y=.381+.51*t
    for(const s of sides){
      const z=s*.091
      const end:V=[x-.391+.191*Math.sin(j),y-.091+.093*Math.sin(j*3.91),s*(.131+.057*Math.cos(j))]
      triangle(b,j%3?soot:blue,[x,y-.07,z],[x+.117,y+.043,z],end)
      twig(b,j%3?ink:dusk,[x,y,z*.69],end,.039,.004,5)
    }
  }
}
function mask(b:Builder,l:Builder){
  carve(b,[
    [-.157,-.039,.139,.081],[-.079,-.031,.209,.171],[.071,.017,.221,.187],
    [.19,-.061,.213,.179],[.319,-.189,.161,.137],[.441,-.291,.127,.151],[.531,-.349,.117,.129],[.581,-.339,.069,.079]
  ],[blue,blue,ink,ink,ink,soot,soot,ink,ink,ink,blue,blue])
  for(const s of sides){
    twig(b,ink,[.09,.161,s*.091],[-.007,.453,s*.177],.089,.017,7)
    twig(b,bronze,[.117,.157,s*.139],[.031,.411,s*.179],.039,.011,6)
    b.ball(.049,soot,[.497,-.313,s*.131],[.93,.713,.731],7)
    b.ball(.057,soot,[.219,.039,s*.159],[1.23,1,.691],9)
    l.ball(.031,ivory,[.231,.041,s*.191],[1.41,.673,.631],7,1.87)
    b.box(.031,.427,.033,bronze,[.293,-.091,s*.17],tilt(.713))
    b.box(.057,.281,.037,red,[.123,.083,s*.173],tilt(.39))
    hoop(b,gilt,.447,-.313,s*.181,.067,.057,.011,0,tau,1,11)
    stem(b,gilt,t=>[.131+.391*t,.211-.459*t,s*(.119-.071*t)],.017,9,5)
    stem(b,red,t=>[.21+.113*Math.cos(t*2.371),.143-.151*t,s*.19],.021,9,5)
  }
  b.ball(.073,red,[.441,-.181,0],[.617,.617,2.179],9)
  b.ball(.029,ivory,[.469,-.149,0],1,7)
}
function tail(b:Builder){
  for(let j=0;j<13;j++){
    const a=tau*j/13
    stem(b,j%3?soot:blue,t=>[-t*(1.27+.179*Math.cos(a)),
      .193*Math.sin(t*3.93)+.113*Math.sin(a)*t,.171*Math.cos(a)*t+.113*Math.sin(t*5.17)],
    t=>.073-.067*t,13,5)
  }
}
function pilgrim(b:Builder,l:Builder){
  b.ball(.239,ink,[0,.317,0],[.779,1.711,1.137],13)
  b.ball(.193,red,[0,.571,0],[1.317,.591,1.531],11)
  b.ball(.181,ink,[0,.809,0],[1.041,1.27,1.081],13)
  b.ball(.139,soot,[.117,.779,0],[.713,1.141,1.11],11)
  b.box(.071,.091,.317,bronze,[.183,.851,0],tilt(-.117))
  twig(b,bronze,[0,.941,0],[-.117,1.141,0],.117,.033,9)
  for(const s of sides){
    const z=s*.239
    b.ball(.149,blue,[0,.519,z],[1.119,.91,.873],9)
    l.box(.073,.023,.097,ivory,[.219,.791,s*.067],tilt(.017),2.71)
    twig(b,ink,[0,.521,z],[.131,.239,z*1.073],.111,.081,7)
    twig(b,blue,[.131,.239,z*1.073],[.413,.239,s*.181],.093,.061,7)
    b.ball(.077,leather,[.413,.239,s*.181],1,7)
    b.ball(.067,gilt,[.113,.577,z],1,7)
  }
}
function boots(b:Builder){
  for(const s of sides){
    twig(b,ink,[0,.173,s*.171],[.359,-.137,s*.611],.219,.139,9)
    twig(b,leather,[.359,-.137,s*.611],[.139,-.657,s*.711],.147,.113,9)
    b.ball(.133,soot,[.231,-.651,s*.719],[1.771,.711,.79],9)
    hoop(b,bronze,.207,-.593,s*.783,.183,.191,.029,0,tau,1,13)
    twig(b,bronze,[0,.177,s*.673],[.191,-.441,s*.781],.039,.031,6)
  }
}
function cloth(b:Builder){
  const cut=(u:number,v:number):V=>[-1.471*u,.119*Math.sin(4.137*u+v*.917)+.073*Math.sin(v*19.179),
    (v-.5)*(.59+.49*u)]
  surface(b,red,17,13,cut,1.47)
  for(const v of [.091,.177,.823,.909])stem(b,gilt,t=>cut(t,v),.019,17,4)
  for(let j=0;j<11;j++){
    const a=cut(1,j/10)
    twig(b,j%3?red:gilt,a,[a[0]-.13-.071*Math.cos(j),a[1]-.11,a[2]+.041],.041,.011,5)
  }
}
function hoof(b:Builder){
  b.cyl(.103,.127,.133,soot,[.017,.079,0],undefined,9)
  b.cyl(.131,.131,.029,bronze,[.017,.017,0],undefined,9)
}

/** The same poses drive rider, fabric, tack and horse. The culling
 * distance is shared so a horse leaves with all of its pieces. */
export function riders(w:World,sites:Pin[],light:(w:World)=>number){
  const pack=[new Horse(),new Horse(circumference/3),new Horse(circumference*2/3)]
  w.play(w=>{for(const h of pack)h.update(w.t)})
  const anchors=w.offset(sites,0,0,0,mountScale)
  const bodies=anchors.flatMap(p=>pack.map(()=>p))
  const legs=bodies.flatMap(p=>[p,p,p,p])
  const mount=(part:(h:Horse)=>Bone):Motion=>(_w,o,_f,i)=>part(pack[i%3]).apply(o)
  const limb=(key:'upper'|'forearm'|'cannon'|'pastern'|'hoof'):Motion=>(_w,o,_f,i)=>{
    pack[(i>>2)%3].legs[i%4][key].apply(o)
  }
  const far=174
  const common={far}
  w.piece('Horse · barrel',bodies,barrel,{...common,motion:mount(h=>h.body)})
  w.piece('Horse · crest',bodies,neck,{...common,motion:mount(h=>h.neck)})
  w.piece('Horse · brow',bodies,mask,{...common,emission:w.lens(light),motion:mount(h=>h.face)})
  w.piece('Horse · tail',bodies,tail,{...common,motion:mount(h=>h.tail)})
  w.piece('Hunt · saddle',bodies,b=>{
    saddle(b,leather,bronze,red)
    boots(b)
  },{...common,motion:mount(h=>h.tack)})
  w.piece('Hunt · rider',bodies,pilgrim,{...common,emission:w.lens(light),motion:mount(h=>h.rider)})
  w.piece('Hunt · cloak',bodies,cloth,{...common,pigment:silk(w,1.47,()=>.149),motion:mount(h=>h.cloak)})
  for(const s of sides)w.piece('Bridle '+s,bodies,b=>{
    stem(b,bronze,t=>[0,-t,.039*s*Math.sin(Math.PI*t)],.013,9,5)
  },{...common,motion:mount(h=>s<0?h.leftRein:h.rightRein)})
  w.piece('Horse · upper limbs',legs,b=>{
    twig(b,ink,[0,.071,0],[0,-1,0],.191,.129,9)
    b.ball(.131,ink,[0,-.873,0],[1,1.379,1],9)
  },{...common,motion:limb('upper')})
  w.piece('Horse · forearms',legs,b=>{
    twig(b,blue,[0,0,0],[0,-.99,0],.133,.063,9)
    b.ball(.073,ink,[0,-.971,0],[1,2.119,1],7)
  },{...common,motion:limb('forearm')})
  w.piece('Horse · cannons',legs,b=>{
    twig(b,ink,[0,0,0],[0,-1,0],.069,.051,7)
    b.cyl(.059,.059,.137,red,[0,-.679,0],undefined,7)
    b.ball(.067,blue,[0,-.991,0],[1,1.711,1],7)
  },{...common,motion:limb('cannon')})
  w.piece('Horse · pasterns',legs,b=>{
    twig(b,ink,[0,.11,0],[0,-1.113,0],.053,.059,7)
  },{...common,motion:limb('pastern')})
  w.piece('Horse · hooves',legs,hoof,{...common,motion:limb('hoof')})
  w.piece('Sparks struck from basalt',legs,(_,l)=>{
    for(let j=0;j<5;j++){
      const a=j*2.41
      twig(l,j%2?gilt:ivory,[.091*Math.sin(a),0,.073*Math.cos(a)],
        [.091*Math.sin(a)-.073,.071+.043*Math.sin(a),.173*Math.cos(a)],.017,.003,4)
    }
  },{far:137,cast:false,emission:w.lens(light),motion:(w,o,_f,i)=>{
    const leg=pack[(i>>2)%3].legs[i%4]
    const t=leg.age/.53
    if(t>=1||w.reduced){o.scale.setScalar(0);return}
    leg.print.apply(o)
    o.translateX(-t*.43).translateY(.013+.591*t*(1-t))
    o.scale.setScalar(.79*(1-t*t))
  }})
}
