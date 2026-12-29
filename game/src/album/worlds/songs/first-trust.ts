import {halos} from '../air'
import {banks,belt,conifers,forestEdge,reeds} from '../flora'
import {leaf,loft,ring,stem,twig} from '../forms'
import {fireGlass} from '../glaze'
import {birchHands,wristGap} from '../hand'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const cork=0x67412e,lime=0x96f6c2,spruce=0x326147,night=0x192638,gold=0xffbf62,ash=0xdba657
const opening=(w:World)=>.573*w.arc(.131,.311,.357,.471)+w.rise(.531,.757)-.311*w.rise(.893,.991)
const light=(w:World)=>.31+.91*opening(w)+.239*w.strength
const release=(w:World)=>w.rise(.543,.871)

function roots(w:World,plots:Pin[]){
  const bases=[-1,1].flatMap(s=>w.offset(plots,s*wristGap,0,0))
  w.piece('Birch roots',bases,(b,l)=>{
    loft(b,cork,[[-.71,5.391,4.931],[.19,4.391,3.93],[2.39,2.39,1.97],[3.41,2.19,1.419]],19)
    for(let j=0;j<17;j++){
      const a=j*tau/17,x=Math.cos(a),z=Math.sin(a),tip=5.913+.791*Math.sin(13.91*j)
      stem(b,j%3?cork:ash,t=>[(2.131+tip*t*t)*x+.317*t*Math.cos(7*t+j),2.739-3.13*t,(1.319+tip*t*t)*z],
        t=>.071+.49*Math.sin(t*Math.PI),13,6)
      if(j%2){
        leaf(b,spruce,[x*4.731,.13,3.91*z],[x*7.091,.87,5.73*z],.971,.731,.21)
        l.ball(.113,lime,[4.13*x,1.171,2.89*z],1,7,1.719)
      }
    }
    ring(b,night,0,2.091,0,2.571,2.017,.197)
    ring(l,gold,0,2.331,0,2.371,1.839,.071)
  },{far:177,pigment:pigment(w,'wood'),emission:w.lens(light)})
  w.glow(w.offset(bases,0,10.731,6.971),gold,16.311,w=>1.417*light(w))
}

function swarm(w:World,plots:Pin[]){
  const insects=plots.flatMap(p=>Array.from({length:41},()=>p))
  const lamp=fireGlass(w,lime,gold,w=>1.71*light(w))
  w.piece('A palmful of fireflies',insects,(b,l)=>{
    l.ball(.271,lime,[0,0,0],[1,1.13,1],7,2.439)
    twig(b,night,[0,-.079,0],[0,.631,0],.211,.151,7)
    for(const s of [-1,1])l.ball(.31,ash,[s*.291,.49,0],[.779,1.07,.261],7,.617)
  },{far:171,cast:false,emission:lamp,motion:(w,o,f,i)=>{
    const j=i%41,s=j%2?1:-1,a=j*2.39996+f
    const k=release(w),u=opening(w),t=w.t
    const angle=a+t*(.39+.11*Math.sin(a))
    const r=.673+u*.731+k*(1.31+7.11*Math.abs(Math.cos(a*.71)))
    const lift=j/41*(1.931+12.91*k)
    const x=(3.61+.731*u)*s*(1-k)+r*Math.cos(angle)
    o.position.set(x,2.31+5.191*u+lift+.731*Math.sin(t+a),5.71+(.913+.331*k)*r*Math.sin(angle))
    o.rotation.z=.47*Math.sin(angle)
    o.scale.setScalar((.61+.19*Math.cos(1.93*t+a))*(1+.31*k))
  }})
  halos(w,w.offset(plots,0,10.391,1.911),lime,17.73,19.13,.31,opening)
  w.glow(w.offset(plots,0,7.193,5.91),lime,13.91,w=>1.317*light(w))
}

export const firstTrust:Place={
  number:67,id:'strakh',name:'First Trust',accent:'#94ecb9',
  description:'Two articulated birch hands open in the dark forest and set forty-one fireflies free.',
  setting:{
    light:[[0x091220,0x214454,0x243444,0x81a8c1,.931,.217],[0x19152d,0x63393d,0x363141,0xc37351,.953,.147],
      [0x16535a,0x8fcfa4,0x427463,0xffd479,.59,.231]],ground:['moor',0x223329,0x3b5041],horizon:['forest',0x132037,0x315447],
    sky:'crescent',air:'fireflies',lamps:'bough',haze:3.93,bearing:1.29,overcast:.431,wet:.571,changes:[.291,.451,.574,.771],
  },
  *build(w){
    const hands=w.row(p=>p.feature()&&p.at(29.31,p.sign*11.73,1,-.29,p.outer?.13:-.13))
    roots(w,hands)
    birchHands(w,hands,opening,light)
    swarm(w,hands)
    yield
    const forest=[night,0x193f41,0x214739]
    conifers(w,belt(w,3,49.19,5.91,.691,1.739),forest,undefined,23.91)
    conifers(w,w.row((p,r)=>!p.feature()&&Array.from({length:5},(_,j)=>
      p.at(r.range(14.79,33.11),(j-2)*11.79,r.range(.617,1.419),-.43))),forest,undefined,18.71)
    forestEdge(w,forest,31.91)
    reeds(w,banks(w,3),[0x345542,0x4a7544,0x777452],gold)
    mist(w,0x71c8b1,.347,w=>.471+.37*(1-opening(w)))
    w.play(w=>{w.brush.sparks.value=.071+.917*release(w)})
  },
}
