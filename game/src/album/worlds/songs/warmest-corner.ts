import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,conifers,forestEdge} from '../flora'
import {boulder,hoop,loft,ring,rod,stem,Strokes,wire} from '../forms'
import {bench} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const fir=0x253f42,ash=0x425369,pearl=0xe9f5ff,silver=0xa5c6d6,berry=0xbd293f,denim=0x264977
const amber=0xffac49,wool=0xeec99a,oak=0x795347
const hold=(w:World)=>w.cue(14.417,22.671)*(1-w.cue(69.17,83.41))+w.cue(91.17,103.71)
const morning=(w:World)=>w.cue(53.371,62.131)*(1-w.cue(90.13,108.171))+w.cue(128.061,138.73)
const cover=(w:World)=>w.cue(103.97,111.737)
const warmth=(w:World)=>.173+.731*hold(w)+.547*morning(w)

function mittens(w:World,pins:Pin[],s:number){
  const c=s<0?berry:denim
  w.piece('Woollen mitten '+s,w.offset(pins,s*4.371,16.117,.171),(b,l)=>{
    rod(b,[0,0,0],[0,-3.417,0],.079,silver)
    hoop(b,silver,0,-3.73,0,.317,.417,.079)
    hoop(b,wool,0,-4.17,0,.397,.411,.139)
    loft(b,c,[[-4.23,1.471,.931],[-5.671,1.519,.961],[-6.371,1.91,1.061],
      [-8.141,2.11,1.211],[-10.37,1.97,1.091],[-11.31,1.41,.771],[-11.791,.741,.57],[-12.037,.13,.11]],19)
    b.cyl(1.641,1.63,1.731,c,[0,-4.83,0],undefined,17)
    for(let i=0;i<23;i++){
      const a=i*tau/23,x=Math.sin(a)*1.61,z=Math.cos(a)*1.61
      rod(b,[x,-5.67,z],[x,-4.039,z],.091,i%2?c:wool,5)
    }
    for(const y of [-4.17,-5.417])ring(b,wool,0,y,0,1.673,1.673,.137)
    b.ball(.931,c,[-2.043*s,-7.09,.37],[1.371,1.53,.937],11)
    b.ball(.741,c,[-2.617*s,-7.91,.41],[1.23,1.641,1.073],11)
    const stitches=new Strokes()
    for(let i=0;i<8;i++){
      const a=i*tau/8,x=Math.sin(a),y=Math.cos(a)
      const tip=1.471
      stitches.line([0,-8.49,1.211],[tip*x,-8.49+y*tip,1.031],.117)
      for(const d of [-1,1])stitches.line([.741*x,-8.49+.741*y,1.193],
        [1.11*x+.371*d*y,-8.49+1.11*y-.371*d*x,1.113],.073)
    }
    stitches.merge(l,pearl,1.47)
    for(const y of [-6.311,-10.713])stem(b,wool,t=>[1.77*Math.sin(t*tau),y+.177*Math.cos(t*tau*7),1.07*Math.cos(t*tau)],.103,41,5)
  },{far:171,pigment:pigment(w,'cloth'),emission:w.lens(warmth),margin:14,motion:(w,o,f)=>{
    const k=hold(w)
    o.rotation.set(.13*s*k,-.39*s*k,s*(.141-.39*k)+.049*Math.sin(.73*w.t+f))
  }})
}

function shelter(w:World,pins:Pin[]){
  w.piece('Silver shelter and curved runners',pins,(b,l)=>{
    b.box(20.81,.79,8.391,oak,[0,1.019,0])
    b.box(21.417,.491,8.737,pearl,[0,1.437,0])
    for(const s of [-1,1]){
      const x=s*9.311
      b.box(.793,15.941,.873,ash,[x,8.13,0])
      b.box(.171,15.479,1.037,silver,[x+.23*s,8.391,0])
      rod(b,[x,11.417,0],[x*.631,16.13,0],.21,ash)
      rod(b,[-10.79,.19,s*3.17],[10.79,.19,s*3.17],.217,oak)
      for(const d of [-1,1])hoop(b,oak,x*s*d,.91,s*3.17,1.79,.791,.207,d<0?Math.PI/2:-Math.PI/2,Math.PI,1,11)
      wire(b,[0,17.731,.731],[x,16.173,.73],.091,fir,.93)
      for(let i=0;i<7;i++){
        const u=(i+.5)/7,h=17.73-1.557*u-3.72*u*(1-u)
        l.ball(.197,i%3?amber:pearl,[x*u,h,.73],1,7,1.69)
      }
    }
    b.box(22.39,.793,1.419,ash,[0,16.11,0])
    b.box(22.89,.581,1.711,pearl,[0,16.531,0])
    b.box(.371,1.73,.477,ash,[0,16.917,.331],tilt(.113))
    bench(b,0,1.72,2.47,11.93,oak,fir)
  },{far:187,pigment:pigment(w,'wood'),emission:w.lens(warmth)})
  halos(w,w.offset(pins,0,8.341,.71),amber,17.371,17.139,.31,warmth)
  w.glow(w.offset(pins,0,6.711,4.39),amber,14.771,w=>1.37*warmth(w))
  for(const s of [-1,1])mittens(w,pins,s)
}

export const warmCorner:Place={
  number:36,id:'nichego-net',name:'The Warmest Corner',accent:'#f3d5c4',duration:195.013,
  description:'Two woollen mittens swing together over a giant sled as new snow covers the only tracks.',
  setting:{
    light:[[0x102444,0x385379,0x36405b,0x85b8ee,.917,.131],[0x294b81,0xffc3a7,0xb992a6,0xffca8e,.371,.167],
      [0x516288,0xffd6a4,0xe9b692,0xffe396,.23,.293]],ground:['snow',0xa3bdd1,0xebf7ff],horizon:['ridge',0x2e4764,0x9eacc6],
    sky:'sun',lamps:'frost',air:'snow',wet:.397,bearing:-.419,haze:4.691,overcast:.157,changes:[.231,.33,.657,.843],
  },
  *build(w){
    w.clouds(w=>.207+.691*w.arc(.459,.542,.573,.677))
    w.play(w=>{w.brush.sparks.value=.291+1.27*w.arc(.439,.539,.599,.71)})
    const plots=w.row(p=>p.feature()&&p.at(21.71,p.sign*13.71,1,-.19,p.outer?.171:-.171))
    w.assembly(plots,173)
    shelter(w,plots)
    yield
    const trail=w.row(p=>p.at(12.719,-p.sign*11.931,1,0))
    w.piece('The last tracks',trail,b=>{
      for(let j=0;j<21;j++)b.ball(.241,ash,[j*.971-9.711,-.071,.653*Math.sin(j*.49)+(j%2?.229:-.229)],[1.931,.19,.831],8)
    },{far:109,margin:2,cast:false,motion:(w,o)=>{o.position.y=-.151*cover(w)}})
    w.piece('Snow packed beside the road',banks(w,3),b=>{
      for(let j=0;j<3;j++)boulder(b,pearl,[j-1,-.11,.671*Math.sin(j*3.7)],[1.93,.831,1.31],7511+j,7)
    },{far:113,pigment:pigment(w,'snow'),margin:2,motion:(w,o)=>{o.scale.y=.43+.63*cover(w)}})
    cottages(w,w.row((p,r)=>!p.feature()&&p.at(26.73,r.range(-13.17,15.71),r.range(1.413,1.841),-.79)),
      {face:oak,roof:denim,trim:wool,light:amber,power:warmth,snow:true,smoke:true})
    conifers(w,w.row((p,r)=>p.at(38.41,r.range(-13.17,15.71),r.range(.791,1.371),-.71)),[fir,0x1c323c,0x39535c],pearl,17)
    forestEdge(w,[fir,0x304359,0x296055],21,pearl)
    mist(w,silver,.17,w=>.57+cover(w))
  }
}
