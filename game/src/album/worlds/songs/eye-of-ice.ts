import {halos} from '../air'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,hoop,ring,stem,surface,twig} from '../forms'
import {flame} from '../hearth'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {thread} from '../thread'
import {tau,type Pin,type Place,type V,type World} from '../world'

const snow=0xe1f5ff,blue=0x50e5ff,slate=0x444964,ash=0x2a2739,copper=0xb86234,red=0xe73516,gold=0xffad43
const split=(w:World)=>w.cue(238.71,243.31)
const burn=(w:World)=>.17+.31*w.cue(40.31,47.31)+.237*w.cue(60.17,66.73)+.317*w.cue(175.39,184.31)+.317*split(w)
const warm=(w:World)=>.271+.71*burn(w)+.19*w.strength
const sweep=(w:World)=>w.cue(194.61,210.61)-w.cue(216.91,231.71)
const pull=(w:World)=>w.cue(84.71,90.31)*(1-w.cue(93.31,103.17))+w.cue(173.41,180.31)*(1-w.cue(187.31,194.61))+
  w.cue(218.31,222.31)*(1-w.cue(223.93,235.71))
const x=(w:World)=>-7.17+14.617*sweep(w)+.717*Math.sin(w.t*.319)
const y=(w:World)=>18.71-4.37*pull(w)+.491*Math.cos(w.t*.73)
function needle(w:World,pins:Pin[]){
  w.piece('Silver needle',pins,(b,l)=>{
    hoop(b,snow,0,0,0,.817,1.817,.273)
    hoop(l,blue,0,0,.271,.817,1.817,.051)
    twig(b,snow,[0,-1.71,0],[0,-14.39,0],.391,.017,11)
    twig(l,blue,[.117,-1.991,.37],[.031,-12.91,.039],.071,.009,5)
    b.cyl(.291,.37,1.119,snow,[0,-2.131,0],undefined,9)
  },{far:181,margin:24,pigment:pigment(w,'foil'),motion:(w,o)=>{
    o.position.set(x(w),y(w),5.17)
    o.rotation.z=.19-.317*sweep(w)+.063*Math.sin(w.t*.43)
  }})
  for(const s of [-1,1]){
    const tone=s<0?red:blue
    w.piece('Bobbins '+s,w.offset(pins,s*10.719,0,0),(b,l)=>{
      for(const h of [.331,5.913]){
        b.cyl(2.391,2.391,.671,copper,[0,h,0],undefined,19)
        ring(b,ash,0,h,0,2.391,2.391,.071)
      }
      b.cyl(1.93,1.93,5.11,tone,[0,3.11,0],undefined,21)
      stem(l,tone,t=>[1.937*Math.sin(12*tau*t),.71+t*4.731,1.937*Math.cos(12*tau*t)],.171,219,5,.731)
      b.cyl(.67,.67,1.021,ash,[0,6.39,0],undefined,17)
    },{far:167,pigment:pigment(w,'cloth'),emission:w.lens(warm),motion:(w,o)=>{o.rotation.y=s*tau*(sweep(w)+.59*pull(w))}})
    thread(w,'Thread '+s,pins,(w,t,p)=>{
      const arc=Math.sin(t*Math.PI),u=1-t
      const a=1.471*pull(w)+.117*w.t
      p.set(10.719*s*u+x(w)*t+s*4.917*arc*Math.cos(a+3.79*t),
        6.57*u+y(w)*t+arc*(4.31+3.17*Math.sin(6.79*t+a)),
        .317*u+5.17*t+arc*(5.19+1.271*Math.cos(a+8.73*t+s)))
    },s>0?blue:gold,.131,warm,41)
  }
}
function stone(w:World,pins:Pin[]){
  for(const s of [-1,1])w.piece('Splitting stone '+s,pins,(b,l)=>{
    function point(u:number,v:number):V{
      const a=u*Math.PI,h=2*v-1
      const r=Math.sqrt(1-h*h)*(.971+.071*Math.cos(5*a+3.1*v)+.171*h)
      const cut=.139*Math.sin(27*v)+.19*Math.cos(19*v)
      return [cut+s*.173+s*6.131*r*Math.sin(a),7.931+6.11*h,4.13*r*Math.cos(a)]
    }
    surface(b,slate,23,23,point)
    surface(b,copper,9,23,(u,v)=>{
      const a=point(0,v),c=point(1,v)
      return [a[0],a[1],a[2]*(1-u)+c[2]*u]
    })
    stem(l,gold,t=>point(0,t),.077,37)
    for(let j=0;j<11;j++){
      const v=.13+.061*j
      const tip=point(.039,v)
      brilliant(b,j%2?ash:slate,tip,[.49,.573,.471],6,j*.71)
    }
  },{far:181,pigment:pigment(w,'stone'),emission:w.lens(warm),margin:11,motion:(w,o)=>{
    const gap=split(w)
    o.position.set(s*2.11*gap,-2.731*gap,0)
    o.rotation.z=-s*.191*gap
  }})
  w.piece('Cinder bed',pins,b=>{
    for(let j=0;j<17;j++){
      const a=tau*j/17
      boulder(b,j%2?ash:slate,[6.19*Math.cos(a),.317,3.77*Math.sin(a)],[1.793,1.493,1.71],551+j,9)
    }
  },{far:159,pigment:pigment(w,'snow')})
  const spark=w.offset(pins,0,2.131,.31,3.217)
  flame(w,spark,burn)
  halos(w,w.offset(pins,0,9.31,4.531),gold,17.391,19.317,.39,w=>.071+.19*burn(w)+.73*split(w))
  w.glow(w.offset(pins,0,7.731,4.371),0xff932a,13.91,w=>.917*burn(w)+2.731*split(w))
}
export const needleEye:Place={
  number:55,id:'igla',name:'Eye of Ice',accent:'#73edff',duration:264,
  description:'A silver needle draws two bright threads together until a frozen stone opens around fire.',
  setting:{
    light:[[0x17274a,0x68a8c1,0x47698c,0xb2edfb,.753,.217],[0x17162a,0x6f2c4f,0x492e4e,0xff7547,.947,.171],
      [0x411f30,0xe34f2f,0x963c39,0xff9931,.767,.121]],
    sky:'aurora',air:'snow',lamps:'frost',ground:['snow',0x809ec1,0xd1e0e9],horizon:['spires',0x27314a,0x798691],
    wet:.79,haze:3.41,bearing:1.239,changes:[.219,.411,.697,.913],
  },
  *build(w){
    const rocks=w.row(p=>p.feature()&&p.at(28.39,p.sign*12.71,1,-.21,p.outer?.13:-.13))
    stone(w,rocks)
    needle(w,rocks)
    yield
    const greens=[0x213249,0x1e344b,0x365468]
    forestEdge(w,greens,24.73,snow)
    conifers(w,belt(w,2,41.37,6.47),greens,snow,17.31)
    w.piece('Buttons under snow',banks(w,2),b=>{
      b.cyl(.671,.671,.291,copper,[0,.061,0],undefined,11)
      ring(b,snow,0,.231,0,.577,.577,.049)
      for(const x of [-.137,.137])for(const z of [-.137,.137])b.cyl(.093,.093,.059,ash,[x,.231,z],undefined,7)
    },{far:81})
    mist(w,0x9bb8e1,.31,w=>1.39-.43*burn(w))
  },
}
