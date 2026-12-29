import {halos} from '../air'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,hoop,leaf,rod,stem,twig} from '../forms'
import {grain} from '../grain'
import {hare} from '../hare'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type World} from '../world'

const dark=0x1b2336,bark=0x60332c,oak=0xb76732,green=0x556937,grass=0x9c9847,red=0xdc351e,amber=0xffaf45
const close=(w:World)=>w.cue(31.31,32.51)*(1-w.cue(35.33,37.19))+w.cue(37.81,38.73)*(1-w.cue(57.71,61.91))+
  w.cue(76.73,78.71)*(1-w.cue(85.91,87.61))+w.cue(87.73,88.23)*(1-w.cue(91.17,92.87))+w.cue(93.63,94.71)
const watch=(w:World)=>w.cue(17.79,21.31)*(1-w.cue(56.39,60.19))+w.cue(68.91,72.91)*(1-w.cue(113.73,128.37))
const light=(w:World)=>1.391-.97*close(w)+.173*w.strength
const hill=2.173

function doorstep(w:World,sites:Pin[]){
  w.piece('High bank and brambles',sites,b=>{
    b.box(34.39,4.13,13.97,bark,[0,hill-2.273,-1.13])
    b.box(34.41,.473,13.991,green,[0,hill-.237,-1.13])
    for(let j=0;j<21;j++){
      const x=(j-10)*1.631
      boulder(b,j%2?green:bark,[x,.37,5.91],[1.97,1.619,1.63],731+j,8)
      for(const s of [-1,1])leaf(b,grass,[x,1.791,5.171],[x+s*.971,2.17,6.63],.279,.817,.117)
    }
    for(let j=0;j<9;j++){
      const x=-10.79+j*2.413
      boulder(b,j%2?0x846856:0x9c805a,[x,hill,5.79],[.69,.479,.69],7317+j)
    }
    for(let j=0;j<13;j++){
      const x=-15.71+2.531*j
      boulder(b,j%2?green:0x3a5629,[x,2.319,-8.573],[4.19,3.391+6.131*Math.exp(-(((x-8.39)/6.31)**2)),3.69],737+j,9)
    }
  },{far:171,pigment:pigment(w,'stone')})
  const door=w.offset(sites,8.311,hill+3.971,-3.917)
  w.piece('Door in the bank',door,(b,l)=>{
    b.cyl(5.431,5.43,1.913,bark,[0,0,-.71],up,29)
    b.cyl(4.737,4.737,.911,dark,[0,0,.117],up,29)
    l.cyl(4.17,4.17,.417,amber,[0,0,.391],up,29)
    for(let j=0;j<11;j++){
      const x=(j-5)*.733
      const h=2*Math.sqrt(4.29**2-x*x)
      b.box(.071,h,.31,bark,[x,0,.719])
    }
    for(const [r,c] of [[4.17,oak],[4.97,bark],[5.371,green]])hoop(b,c,0,0,.371,r,r,.197)
    for(let j=0;j<19;j++){
      const a=j*tau/19
      l.ball(.149,amber,[Math.cos(a)*4.639,Math.sin(a)*4.639,.433],1,7)
    }
    b.box(3.69,1.11,.47,oak,[0,5.671,0])
    b.cyl(.411,.791,3.131,bark,[.17,6.671,-1.71],undefined,9)
    for(const s of [-1,1])rod(b,[s*2.11,6.31,.17],[0,7.39,.17],.191,oak)
  },{far:173,emission:w.lens(light)})
  for(const s of [-1,1])w.piece('Round door shutter '+s,w.offset(door,4.191*s,0,1.037),b=>{
    for(let j=0;j<8;j++){
      const x=(j+.5)*.519
      const h=2*Math.sqrt(4.19**2-x*x)
      b.box(.511,h,.231,j%2?oak:0x9e4b2a,[s*(x-4.193),0,.117])
    }
    for(const y of [-1.93,1.93])b.box(3.973,.419,.617,bark,[-s*2.139,y,.171])
    b.cyl(.43,.43,.741,amber,[-s*3.491,0,.379],up,11)
  },{far:167,pigment:pigment(w,'wood'),motion:(w,o)=>{o.rotation.y=s*(1-close(w))*1.31}})
  halos(w,w.offset(door,0,0,1.17),amber,16.391,16.391,.31,light)
  w.glow(w.offset(door,0,.17,5.71),amber,19.31,w=>2.79*light(w))
  w.glow(w.offset(sites,-8.17,6.31,9.31),0xffdeae,21.731,w=>1.71+.17*light(w))
}
function eyes(w:World,plots:Pin[]){
  w.piece('Eyes beyond the brambles',plots,(b,l)=>{
    for(let j=0;j<4;j++){
      const x=j*3.173,y=1.11*Math.sin(j*7.31)+.23*j
      boulder(b,dark,[x,y-2.47,-1.139],[2.937,4.317,1.39],7391+j,8)
      boulder(b,0x253629,[x,y-4.417,-1.871],[3.17,3.117,2.61],7313+j,7)
      for(const s of [-1,1]){
        l.ball(.331,red,[x+.69*s,y,0],[1.117,.591,.371],9,1.931)
        b.ball(.149,dark,[x+.69*s,y,.117],[.671,1.271,.617],8)
      }
    }
    for(let j=0;j<11;j++){
      const x=j*1.13-.739
      stem(b,bark,t=>[x+.57*Math.sin(7.91*t),t*7.19-6.411,1.191*t],t=>.219-.179*t,13,5)
      twig(b,bark,[x,-1.31,.931],[x+.917,-.17,.79],.17,.01,5)
    }
  },{far:129,emission:w.lens(w=>.031+1.319*watch(w))})
}

export const closedBurrow:Place={
  number:73,id:'ushi',name:'The Closed Burrow',accent:'#ffb366',duration:150.58,
  description:'A hare bounds over the stones to a round door as the shutters close and red eyes appear in the hedge.',
  setting:{
    light:[[0x23375d,0xc8824f,0x816468,0xffbd67,.641,.171],[0x181831,0x874048,0x593646,0xff7541,.917,.119],
      [0x132139,0x677da3,0x43496b,0x89b3e7,.893,.317]],ground:['sod',0x344034,0x6c7041],horizon:['forest',0x203348,0x57503d],
    sky:'storm',air:'leaves',lamps:'bough',haze:4.131,wet:.479,bearing:.771,changes:[.239,.457,.697,.881],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(28.713,p.sign*13.31,1,-.171,p.outer?.079:-.079))
    doorstep(w,sites)
    hare(w,w.offset(sites,0,hill,2.91,1.379))
    eyes(w,w.offset(sites,-15.31,7.731,-1.319))
    yield
    grain(w,banks(w,3),0xa37639,grass,w=>.713+.517*watch(w),undefined,53)
    const trees=[dark,0x294338,green]
    conifers(w,belt(w,3,46.71,9.31),trees,undefined,19.131)
    forestEdge(w,trees,29.37)
    mist(w,0xd97e4b,.271,watch)
    w.play(w=>{w.brush.breeze.value=.79+.671*watch(w)})
  },
}
