import {halos} from '../air'
import {banks,reeds,willow} from '../flora'
import {moths} from '../flight'
import {hoop,leaf,ring,rod,stem,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const pearl=0xe4eeee,steel=0x76909e,navy=0x28345a,blue=0x98e0ec,rose=0xfe9ea1,ink=0x162039
const vanish=(w:World)=>w.cue(139.11,149.71)*(1-w.cue(173.87,181.13))
const comb=(w:World)=>w.cue(87.21,99.71)*(1-w.cue(109,126.81))+w.cue(178,192.17)*(1-w.cue(203.71,216.39))
const setting=(w:World)=>w.cue(49.39,64.61)*(1-w.cue(81.319,111.17))+.751*w.cue(219.17,249.61)
const rim=(w:World)=>.337+.737*comb(w)+.937*vanish(w)

function hairpin(w:World,posts:Pin[]){
  w.piece('Moon comb',posts,(b,l)=>{
    const curve=(u:number,v:number):V=>{
      const a=(u-.5)*Math.PI
      return [8.17*Math.sin(a),Math.cos(a)*(3.41+v*2.931)-.61,.57*Math.cos(a)]
    }
    surface(b,pearl,39,7,curve)
    for(const v of [0,.17,1])stem(b,v?ink:steel,t=>curve(t,v),v?.091:.237,31,7)
    for(let i=0;i<23;i++){
      const x=i*.667-7.337
      const a=Math.asin(x/8.17),y=3.417*Math.cos(a)-.61
      twig(b,i%2?steel:pearl,[x,y,.571*Math.cos(a)],[x+.391,-3.731-2.91*Math.cos(a),.431-.147*Math.sin(i)],.217,.031,7)
      if(i%3===0){
        const q=curve(a/Math.PI+.5,.539)
        for(const d of [-1,1])leaf(b,navy,[q[0],q[1],q[2]+.13],[q[0]+.491*d,q[1]+.391,q[2]+.073],.19,.117,d*.411)
        l.ball(.137,i%2?rose:blue,[q[0],q[1],q[2]+.17],1,7,2.31)
      }
    }
    hoop(l,blue,0,4.69,.81,.719,.719,.087,0,tau,2.17,21)
    for(let i=0;i<4;i++){
      const x=7.71+.19*Math.sin(i)
      rod(b,[x,-.59,.041],[x+i*.379,-2.17-.81*i,.27],.041,steel,5)
      l.ball(.231,i%2?blue:rose,[x+i*.379,-2.17-.81*i,.27],[1,1.47,1],8,1.871)
    }
  },{far:177,margin:10,pigment:pigment(w,'foil'),emission:w.lens(rim),motion:(w,o,f)=>{
    const pass=comb(w)
    o.position.set(2.31*pass,2.631-4.37*pass,0)
    o.rotation.set(-.191,.113*Math.sin(.217*w.t+f),-.331+.67*pass-.317*vanish(w))
    o.scale.setScalar(1-vanish(w))
  }})
  moths(w,w.offset(posts,0,-.71,.631),pearl,blue,vanish,14)
}

function risingHair(w:World,pins:Pin[]){
  w.piece('Locks on the river',pins,(b,l)=>{
    for(let i=0;i<23;i++){
      const f=tau*i/23
      const path=(t:number):V=>[-8.61+16.71*t+1.27*Math.cos(7.1*t+f),
        .11+3.41*Math.sin(t*Math.PI)+.87*Math.sin(3.11*t+f)+.467*Math.cos(t*11.1),
        2.71+2.17*Math.sin(f+4.7*t)+.81*Math.cos(t*9.7)]
      stem(b,i%2?navy:ink,path,t=>(.013+.137*Math.sin(Math.PI*t)),21,4)
      if(i%4===0)stem(l,steel,t=>{
        const q=path(t);q[2]+=.13;return q
      },.023,17,4,.89)
    }
  },{far:153,emission:w.lens(rim),motion:(w,o,f)=>{
    o.scale.y=(.819+.613*comb(w)+.137*Math.sin(w.t*.43+f))*(1-vanish(w))
    o.position.y=-.59
  }})
  w.piece('Pale lunar stone',w.offset(pins,1.37,15.97,-11.93),(_b,l)=>{
    l.ball(7.371,pearl,[0,0,0],[1,1,.719],23,.793)
    for(let i=0;i<11;i++){
      const a=2.39991*i,r=5.731*Math.sqrt((i+1)/11)
      const x=r*Math.sin(a),y=r*Math.cos(a),z=.717*Math.sqrt(7.371**2-r*r)
      l.ball(.371+.53*(i%4)/3,steel,[x,y,z],[1,.787,.43],7,.71)
    }
  },{far:179,margin:29,cast:false,emission:w.lens(w=>.591+.29*vanish(w)),motion:(w,o)=>{
    o.position.set(-2.231*setting(w),-9.631*setting(w),0)
    o.rotation.z=-.713*w.p
  }})
}

export const silverReach:Place={
  number:26,id:'prizrak',name:'Silver Reach',accent:'#bbdbea',duration:255.094,
  description:'A crescent comb passes through the river’s dark hair, vanishes into paper moths and returns at dawn.',
  setting:{
    light:[[0x3a4e7c,0xffafb8,0xa48eae,0xffdbc7,.51,.137],[0x080f2d,0x293068,0x2c4263,0x93caff,.971,.391],
      [0x435888,0xff9d97,0x917690,0xffbead,.473,.117]],ground:['river',0x10203d,0x2c516e],horizon:['sound',0x213561,0x676d9d],
    air:'mist',lamps:'frost',sky:'nebula',overcast:.41,haze:3.47,wet:.873,bearing:-.893,changes:[.117,.271,.734,.933],
  },
  *build(w){
    const lots=w.row(p=>p.feature()&&p.at(25.71,p.sign*14.071,1,-.19,p.outer?.213:-.213))
    hairpin(w,w.offset(lots,0,9.731,.81))
    risingHair(w,lots)
    yield
    willow(w,w.row((p,r)=>p.at(p.feature()?47:24,-p.sign*11.73,r.range(1.17,1.59),-.717)),ink,[navy,steel,0x2c4761],blue)
    reeds(w,banks(w,2),[ink,steel,navy],pearl,true)
    const drops=w.row((p,r)=>p.at(14.27,-p.sign*13.7,r.range(.67,1.171),-.51))
    w.piece('A strand of pearls',drops,(b,l)=>{
      for(let i=0;i<9;i++){
        const x=(i-4)*1.17,z=1.333*Math.cos(i*.891)
        l.ball(.217,pearl,[x,.19,z],1,7,1.173)
        ring(b,steel,x,.01,z,.531,.477,.053,1,11)
      }
    },{far:113,cast:false,emission:w.lens(rim)})
    halos(w,w.offset(drops,0,.37,0),blue,12.477,2.89,.26,rim)
    mist(w,0x96c6db,.263,rim)
  }
}
