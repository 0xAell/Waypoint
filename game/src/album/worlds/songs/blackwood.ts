import {corvid} from '../corvid'
import {flock} from '../flight'
import {banks,belt,conifers,forestEdge,orchard} from '../flora'
import {boulder,hoop,leaf,rod,stem} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tilt,up,type Pin,type Place,type World} from '../world'

const iron=0x251b28,copper=0x9f5f39,wood=0x7b4933,amber=0xff9129,oak=0x412f39,coal=0x151422
const spread=(w:World)=>w.cue(24.71,32.19)*(1-w.cue(57.71,65.71))+
  w.cue(83.37,92.61)*(1-w.cue(102.53,110.61))+w.cue(121.71,134.39)*(1-w.cue(149.17,161.31))
const bow=(w:World)=>w.cue(39.37,41.61)*(1-w.cue(43.11,47.61))+w.cue(143.13,147.31)*(1-w.cue(149.91,155.39))
const call=(w:World)=>w.cue(48.71,51.13)*(1-w.cue(52.71,56.61))+w.cue(90.1,92.61)*(1-w.cue(95.11,98.31))+
  w.cue(132.31,134.41)*(1-w.cue(139.71,144.17))
const light=(w:World)=>.47+1.119*spread(w)+.917*call(w)
const closed=(w:World)=>w.cue(105.91,115.31)*(1-w.cue(146.53,158.81))

function door(w:World,sites:Pin[]){
  w.piece('Crow lodge',sites,(b,l)=>{
    b.box(22.73,8.391,.711,oak,[0,4.01,-9.43])
    b.box(23.31,.719,11.71,wood,[0,.11,-4.319])
    for(let i=0;i<11;i++){
      const z=-i*.971
      b.box(24.391,.519,1.279,i%2?iron:0x4e3545,[0,9.53+z*.131,z],[-.131,0,0])
    }
    for(const s of [-1,1]){
      b.box(.631,8.373,9.813,wood,[s*11.061,4.13,-4.361])
      b.box(5.731,8.973,.913,oak,[s*8.541,4.461,-.137])
      for(let i=0;i<13;i++)b.cyl(.381,.381,6.117,wood,[s*8.741,.371+i*.699,.117],tilt(1.571),9)
      for(let j=0;j<12;j++)b.cyl(.389,.389,.391,0xae7451,[s*11.161,.243+j*.691,.641],up,9)
      b.box(3.937,4.571,.57,iron,[s*8.613,4.817,.63])
      for(const d of [-1,1])for(const y of [-1,1]){
        const x=s*8.613+d*.811
        l.box(1.411,1.691,.191,0xffbc6b,[x,4.831+y*.991,.919],undefined,.741)
        b.box(1.461,.131,.199,wood,[x,4.831+y*.991,1.041])
      }
      b.box(4.117,.27,1.17,copper,[s*8.613,2.453,.711])
    }
    l.box(3.117,2.619,.41,0xef8c53,[-1.91,4.31,-8.831],undefined,.719)
    b.box(3.19,.203,.271,wood,[-1.91,4.31,-8.47])
    b.box(.149,2.71,.29,wood,[-1.91,4.31,-8.47])
    for(const j of [0,1,2,3])b.box(2.91,.213,.619,wood,[3.319,1.9+j*1.319,-8.71])
  },{far:199,pigment:pigment(w,'wood')})
  w.piece('Forest doorposts',sites,(b,l)=>{
    b.box(14.83,.89,2.139,oak,[0,9.541,0])
    b.box(15.413,.29,2.31,copper,[0,9.931,0])
    b.box(15.671,.891,5.71,oak,[0,.09,0])
    for(const s of [-1,1]){
      const x=5.391*s
      b.box(1.419,9.631,1.839,oak,[x,4.531,0])
      for(let j=0;j<5;j++){
        b.box(1.571,.417,2.13,copper,[x,1.71+j*1.719,0])
        b.box(.689,.389,.193,iron,[x,1.71+j*1.719,1.11])
        l.ball(.127,amber,[x,1.71+j*1.719,1.231],1,7)
      }
      for(let j=0;j<5;j++){
        boulder(b,j%2?oak:iron,[x+s*j*.83,.231,-.117*j],[1.931,1.391,1.691],391+j,7)
      }
    }
  },{far:189,pigment:pigment(w,'wood')})
  for(const s of [-1,1])w.piece('Iron door '+s,w.offset(sites,s*4.713,.59,0),(b,l)=>{
    for(let j=0;j<6;j++)b.box(.741,8.51,.419,wood,[-s*(j+.5)*.779,4.247,0])
    for(const h of [1.119,6.971]){
      b.box(4.651,.39,.591,iron,[-s*2.371,h,0])
      for(let j=0;j<5;j++)b.ball(.1,copper,[-s*(j+.71)*.921,h,.311],1,7)
    }
    rod(b,[-s*.53,1.29,.217],[-s*4.19,6.81,.217],.163,iron)
    hoop(b,copper,-s*3.791,4.19,.573,.431,.531,.113)
    l.ball(.19,amber,[-s*3.791,4.641,.519],1,7)
  },{far:149,pigment:pigment(w,'wood'),motion:(w,o)=>{o.rotation.y=s*1.157*(1-closed(w))}})
}
export const blackwood:Place={
  number:48,id:'korol-voronya',name:'Blackwood Lodge',accent:'#ffad5c',duration:165.918,
  description:'An amber-eyed crow opens its long blue quills above a pair of ironbound forest doors.',
  setting:{
    light:[[0x191529,0x713249,0x4a2f4d,0xff7e44,.917,.121],[0x29172c,0xf76a29,0x884140,0xff8b37,.743,.171],
      [0x73304e,0xffad67,0xb76154,0xffbb68,.57,.247]],ground:['moor',0x241b23,0x614135],horizon:['forest',0x171022,0x3c2b43],
    sky:'corona',air:'rain',lamps:'bough',bearing:1.17,wet:.881,haze:4.19,changes:[.193,.379,.649,.883],
  },
  *build(w){
    const grove=w.row(p=>p.feature()&&p.at(29.71,p.sign*12.431,1,-.189,p.outer?.147:-.147))
    w.assembly(grove,181)
    door(w,grove)
    corvid(w,w.offset(grove,0,10.073,.091),{spread,bow,call,light})
    w.glow(w.offset(grove,4.91,15.631,4.971),0xff9f73,12.31,w=>1.79*light(w))
    yield
    const canopy=[0x1d2431,0x3c2f42,0x233239]
    forestEdge(w,canopy,24.41)
    conifers(w,belt(w,2,46.71,4.731,.73,1.191),canopy,undefined,14.71)
    orchard(w,w.row((p,r)=>p.at(17.71,-p.sign*14.17,r.range(.913,1.441),-.47)),oak,canopy,undefined,true)
    flock(w,w.row(p=>p.feature()&&p.at(33.71,-p.sign*13.71,1,15.71)),
      {body:coal,wing:iron,tip:coal,count:7,size:1.417,rise:w=>9*spread(w)})
    w.piece('Lost feathers',banks(w,2),b=>{
      for(let j=0;j<7;j++){
        const x=1.731*Math.cos(j*1.371)
        leaf(b,coal,[x,.061,.171*j],[x+.813,.713,.17*j+.331],.239,.139,.31,9)
        stem(b,0x7b7891,t=>[x+.813*t,.061+.652*t+.139*Math.sin(t*Math.PI),.171*j+.331*t],.031,9,4)
      }
    },{far:73})
    mist(w,0xb24856,.391,w=>.39+closed(w))
    w.play(w=>{w.brush.sparks.value=.71*(1-w.cue(104.1,125.71))})
  },
}
