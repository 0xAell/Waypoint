import {halos} from '../air'
import {banks,belt,reeds,willow} from '../flora'
import {hoop,rod,stem,surface,triangle,twig} from '../forms'
import {fireGlass} from '../glaze'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const wood=0x7d493e,reed=0xa49068,rope=0xb8865c,iron=0x24283f,bronze=0xb66b41,red=0xff4233,cream=0xffbd6b
const drown=(w:World)=>w.cue(36.71,39.31)*(1-w.cue(45.19,55.77))+w.cue(79.93,81.31)*(1-w.cue(85.77,97.13))+
  w.cue(105.73,107.91)*(1-w.cue(113.19,123.73))
const hope=(w:World)=>w.cue(40.91,42.67)*(1-w.cue(47.13,53.39))+w.cue(83.79,85.27)*(1-w.cue(92.71,97.41))+
  w.cue(109.51,111.39)
const light=(w:World)=>.331+.719*hope(w)+.417*w.strength
const redLight=(w:World)=>w.cue(10.31,12.91)*(1-w.cue(14.71,21.73))+w.cue(65.31,71.11)*(1-w.cue(79.41,83.17))
const steps=(w:World)=>100*(w.cue(23.69,39.37)*(1-w.cue(48.71,59.61))+w.cue(64.39,81.19)*(1-w.cue(89.97,97.13))+
  w.cue(98.13,108.17))
const h=(a:number)=>2.131-1.217*Math.cos(a)
const position=(a:number,r:number):V=>[r*Math.sin(a),h(a),r*Math.cos(a)]
function walk(w:World,plots:Pin[]){
  w.piece('Boardwalk over the bog',plots,(b,l)=>{
    for(let j=0;j<100;j++){
      const a=tau*j/100,[x,y,z]=position(a,10.371)
      b.box(.761,.337,2.61,j%3?wood:0x91573c,[x,y,z],[0,a,0])
      if(j%4===1){
        twig(b,wood,[x,-.937,z],[x,y+.17,z],.317,.271,7)
        l.box(.311,.131,.17,cream,[x*1.131,y,z*1.131],[0,a,0],.917)
      }
    }
    for(const r of [9.31,11.43])stem(b,rope,t=>position(t*tau,r),.181,91,5)
    for(const s of [-1,1]){
      twig(b,wood,[s*10.71,-.91,.09],[s*10.71,8.19,.091],.317,.271,9)
      b.box(2.791,1.131,1.391,wood,[10.71*s,8.11,0])
      b.box(1.61,2.931,1.61,iron,[10.71*s,5.731,0])
      hoop(b,bronze,10.71*s,5.731,.831,.611,.611,.091)
    }
  },{far:163,pigment:pigment(w,'wood'),emission:w.lens(light)})
  const lamps=[-1,1].flatMap(s=>w.offset(plots,10.71*s,5.731,.831))
  w.piece('The red beacons',lamps,(_,l)=>{
    l.ball(.51,red,[0,0,0],[1,1,.33],13,2.311)
  },{far:147,emission:w.lens(w=>.17+1.31*redLight(w))})
  halos(w,lamps,red,8.731,8.731,.61,redLight)
  const path=plots.flatMap(p=>Array.from({length:100},()=>p))
  w.piece('A hundred footsteps',path,(_b,l)=>{
    l.box(.223,.093,.39,cream,[0,.21,0])
    l.box(.091,.091,.271,cream,[-.217,.21,0])
    l.box(.619,.097,.113,cream,[0,.09,0])
  },{far:127,cast:false,emission:w.lens(w=>1.419+.391*hope(w)),motion:(w,o,_f,i)=>{
    const j=i%100
    if(j>=Math.floor(steps(w)+.00001)){o.scale.setScalar(0);return}
    const a=tau*j/100,r=10.37+(j%2?.241:-.241)
    o.position.set(r*Math.sin(a),h(a)+.029,r*Math.cos(a))
    o.rotation.y=a+(j%2?-.073:.073)
  }})
}
function anchor(w:World,plots:Pin[]){
  w.piece('Sunken anchor',plots,(b,l)=>{
    b.cyl(.73,.973,12.39,iron,[0,8.791,0],undefined,13)
    b.cyl(.931,1.031,.73,bronze,[0,13.971,0],undefined,13)
    b.cyl(.827,1.071,.737,bronze,[0,4.11,0],undefined,13)
    hoop(b,iron,0,16.819,0,2.139,2.139,.593)
    hoop(l,cream,0,16.819,.537,2.139,2.139,.061)
    rod(b,[-4.931,12.317,0],[4.931,12.317,0],.49,iron,9)
    for(const s of [-1,1]){
      b.ball(.791,bronze,[s*4.891,12.317,0],1,11)
      stem(b,iron,t=>[6.371*s*t,2.43+4.19*t*t,.073],t=>1.079-.613*t,23,9)
      stem(l,red,t=>[6.371*s*t,2.43+4.19*t*t,1.091-.597*t],.081,23)
      for(const z of [-.171,.171]){
        triangle(b,bronze,[s*4.391,6.391,z],[s*8.391,5.217,z],[s*7.091,9.073,z])
        triangle(b,iron,[s*4.73,6.519,z*1.71],[s*7.311,5.819,z*1.71],[s*6.89,8.317,z*1.71])
      }
      for(let j=0;j<6;j++){
        // Thread alternating links through the eye and the stock.
        const r=j===0?.821:.613
        stem(b,bronze,t=>{
          const u=r*Math.cos(t*tau),v=r*Math.sin(t*tau)
          const d=j*.849+u,h=j%2?v:0
          return [s*(1.517+.707*(d+h)),15.311+.707*(h-d),j%2?0:v]
        },.151,17,6)
      }
    }
  },{far:177,margin:19,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    const t=drown(w)
    o.position.set(t*2.19,1.73-10.19*t,-1.31)
    o.rotation.set(.071*t,.171*Math.sin(.17*w.t),-.17+.633*t)
  }})
  w.piece('A heart unburied',plots,(b,l)=>{
    surface(l,0xffffff,41,13,(u,v)=>{
      const a=tau*u,k=Math.sin(v*Math.PI)
      const y=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)
      return [3.917*Math.sin(a)**3*k,.231*y*k,1.33*Math.cos(v*Math.PI)]
    },1.073)
    b.ball(.391,cream,[1.971,1.391,.971],[.97,1.17,.37],7)
  },{far:159,margin:17,cast:false,emission:fireGlass(w,0x91122f,0xff6641,light),motion:(w,o)=>{
    const t=hope(w)
    o.position.set(-.919*t,12.311*t,1.91)
    o.rotation.y=.417*Math.sin(.59*w.t)
    o.scale.setScalar(t*(.917+.171*w.strength))
  }})
  halos(w,w.offset(plots,-.917,12.311,2.731),red,17.97,17.93,.591,hope)
  w.glow(w.offset(plots,0,11.311,5.19),red,21.37,w=>3.71*hope(w))
}
export const hundredSteps:Place={
  number:69,id:'lyubov-moya',name:'One Hundred Steps',accent:'#ff6e60',duration:131.889,
  description:'A hundred footprints circle an anchor in the marsh, where a small red heart keeps surfacing.',
  setting:{
    light:[[0x182c3e,0x755168,0x47475f,0xffa371,.817,.131],[0x162031,0x47626a,0x3b555a,0xa1d7bb,.891,.219],
      [0x422d55,0xfb9771,0x975952,0xffcd91,.637,.139]],ground:['reed',0x2b3841,0x69574e],horizon:['folds',0x26384a,0x475853],
    sky:'storm',air:'mist',lamps:'dock',haze:4.391,overcast:.713,wet:.87,bearing:1.143,changes:[.241,.463,.79,.941],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(27.913,p.sign*10.91,1,-.191,p.outer?.071:-.071))
    walk(w,plots)
    anchor(w,plots)
    yield
    willow(w,belt(w,2,44.31,5.87,1.19,2.73),wood,[0x203638,0x405040,0x506251])
    reeds(w,banks(w,4),[reed,0x6d6b41,0x556d41],0x985c39)
    mist(w,0x98b7a4,.39,w=>.471+.791*drown(w))
    w.play(w=>{w.brush.sparks.value=.071+.371*drown(w)})
  },
}
