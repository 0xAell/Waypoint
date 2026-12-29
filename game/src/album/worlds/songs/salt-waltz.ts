import type {Builder} from '../../../core/builder'
import {halos} from '../air'
import {banks,belt,conifers} from '../flora'
import {hoop,loft,ring,rod,stem,surface} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {breaker} from '../surf'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const ivory=0xffebc9,iron=0x453649,red=0xb72246,scarlet=0xff3f45,ice=0xa1f4ff,silver=0xc6dcf9
const embrace=(w:World)=>w.cue(35.29,43.17)*(1-w.cue(69.13,83.31))+w.cue(119.71,127.83)*(1-w.cue(158.7,171.17))
const sea=(w:World)=>w.cue(86.61,97.41)*(1-w.cue(107.31,125.91))
const heart=(w:World)=>.217+.931*embrace(w)+.291*sea(w)+.273*w.strength

function boot(b:Builder,coat:number,lining:number){
  // Local +X runs from the back of the heel to the toe pick.
  loft(b,coat,[[.931,2.79,.97,.127],[1.373,2.847,1.019,.137],[1.73,2.673,.931,.013],
    [1.941,1.961,.917,-.49],[2.379,1.391,.89,-1.279],[3.719,1.173,.89,-1.381],[4.17,1.189,.847,-1.367],
    [4.34,1.071,.831,-1.491],[3.61,.981,.71,-1.39]],23)
  ring(b,lining,-1.37,4.17,0,1.171,.847,.131)
  loft(b,iron,[[.53,1.091,.973,-1.631],[.949,1.13,.977,-1.613],[.939,2.839,.973,.129],[1.051,2.861,.981,.131]],23)
  b.box(4.97,.217,.197,silver,[-.363,.179,0])
  stem(b,silver,t=>[2.07+1.19*t,.143+.719*t*t,0],.117,13,7)
  for(const s of [-1,1])rod(b,[s*1.87,.19,0],[s*1.691,s>0?1:.71,0],.171,silver,7)
  for(let i=0;i<4;i++)b.box(.251,.097,.19,silver,[2.931+.109*i,.351+.117*i,0],tilt(-.211))
  const point=(s:number,i:number):V=>[.631-.89*Math.sin(i*.173),1.969+i*.29,s*.437]
  for(let i=0;i<7;i++){
    for(const s of [-1,1]){
      b.ball(.103,lining,point(s,i),1,7)
      rod(b,point(s,i),point(-s,i+1),.059,lining,6)
    }
  }
  for(const s of [-1,1]){
    stem(b,lining,t=>[.137+.49*Math.sin(t*Math.PI),3.831+.231*Math.sin(t*tau),s*(.17+.891*Math.sin(t*Math.PI))],.061,15,6)
    stem(b,lining,t=>[.47-.781*t,3.917-1.113*t,s*(.39+.691*Math.sin(1.77*t))],.059,11,6)
    hoop(b,lining,-.97,2.291,s*.853,.53,.51,.053)
  }
}
const travel=(w:World)=>.343*w.t+1.637*embrace(w)+.731*sea(w)
const rx=9.43,rz=5.71
function rink(w:World,pins:Pin[]){
  w.piece('Salt pan',pins,(b,l)=>{
    b.cyl(13.393,14.391,1.471,0x89b8ca,[0,-.421,0],undefined,49)
    b.cyl(13.411,13.481,.131,silver,[0,.337,0],undefined,49)
    for(let j=0;j<4;j++)ring(l,j%2?ice:ivory,0,.407,0,rx+.057*j,rz+.057*j,.017,1.43,91)
    for(let j=0;j<67;j++){
      const a=tau*j/67,x=Math.cos(a),z=Math.sin(a)
      l.box(.279,.071,.279,j%3?ice:scarlet,[12.77*x,.409,12.77*z])
    }
  },{far:147,pigment:pigment(w,'foil')})
  for(const s of [-1,1]){
    w.piece(s>0?'Scarlet skate':'Ivory skate',pins,b=>boot(b,s>0?red:ivory,s>0?ivory:red),
      {far:167,margin:13,pigment:pigment(w,'foil'),motion:(w,o)=>{
        const a=travel(w)+(s<0?Math.PI:0)
        const c=Math.cos(a),q=Math.sin(a)
        o.position.set(rx*c,.39,rz*q)
        const speed2=rx*rx*q*q+rz*rz*c*c
        const inward=Math.atan(.343*.343*rx*rz/(Math.sqrt(speed2)*9.807))
        o.rotation.set(inward,Math.atan2(-rz*c,-rx*q),0,'YXZ')
      }})
    const chips=Array.from({length:14},(_,j)=>j)
    w.piece('Fine ice '+s,pins.flatMap(p=>chips.map(()=>p)),(_,l)=>{
      l.box(.057,.211,.071,ice,[0,0,0])
    },{far:99,cast:false,margin:13,motion:(w,o,_f,i)=>{
      const j=i%chips.length,q=(w.t*.77+j/14)%1
      const a=travel(w)+(s<0?Math.PI:0)-.437-q*.37
      o.position.set((rx+.63*q)*Math.cos(a),.431+q*(1-q)*1.971,(rz+q*1.31)*Math.sin(a))
      o.rotation.x=j*.19+q*1.81
    }})
  }
}
function pulse(w:World,pins:Pin[]){
  function tracing(t:number):V{
    const a=tau*t,c=Math.cos(a)
    return [4.811*Math.sin(a)**3,.319*(13*c-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),0]
  }
  w.piece('Cut ruby',w.offset(pins,0,11.713,0),(b,l)=>{
    for(const s of [-1,1])surface(b,red,63,7,(u,v)=>{
      const p=tracing(u)
      return [p[0]*v,p[1]*v,1.617*s*(1-v*v)]
    },1.731)
    stem(l,scarlet,tracing,.179,77,7,1.89)
    for(let j=0;j<17;j++)l.ball(.137,ivory,tracing(j/17),1,7)
  },{far:191,pigment:pigment(w,'foil'),emission:w.lens(heart),motion:(w,o)=>{
    const pressure=Math.max(0,Math.cos(4.79*w.t))**3
    o.scale.setScalar(.913+.069*pressure+.149*embrace(w)+.049*w.strength)
    o.rotation.y=.469*Math.sin(.39*w.t)
    o.position.y=-3.271*sea(w)
  }})
  halos(w,w.offset(pins,0,11.39,0),scarlet,15,15,.413,heart)
  w.glow(w.offset(pins,0,8.131,3.91),scarlet,13.41,w=>2.491*heart(w))
}

export const saltWaltz:Place={
  number:44,id:'serdtse',name:'Salt Ice',accent:'#ff6373',duration:171.193,
  description:'A scarlet skate and an ivory skate carve the same oval under a pulsing ruby.',
  setting:{
    light:[[0x182232,0xb83d52,0x534655,0xff7e61,.89,.17],[0x3e4673,0xd88989,0xa57175,0xffad61,.637,.211],
      [0x19293e,0x4289a1,0x426f83,0x76e9ff,.811,.213]],ground:['ice',0x203c52,0x5d9bb3],horizon:['shelf',0x242e4d,0x929dc6],
    sky:'aurora',air:'spray',lamps:'frost',wet:.847,haze:3.19,bearing:1.193,changes:[.131,.316,.449,.609],
  },
  *build(w){
    const pins=w.grade(w.row(p=>p.feature()&&p.at(25.437,p.sign*12.91,1,-.179,p.outer?.131:-.131)))
    w.assembly(pins,163)
    rink(w,pins)
    pulse(w,pins)
    yield
    breaker(w,w.row((p,r)=>p.at(p.feature()?43:27,-p.sign*12.13,r.range(.843,1.319),-.31)),sea,[0x1f3363,0x2494b1,0x75c7e7,ice])
    conifers(w,belt(w,2,51.43,6.91),[0x133446,0x274563,0x356375],ivory)
    w.piece('Snow stakes',banks(w,1),b=>{
      for(let i=0;i<7;i++)b.cyl(.079,.079,.313,i%2?ivory:red,[0,.313*i,0],undefined,8)
    },{far:93})
    mist(w,0x7bd3eb,.391,sea)
  },
}
