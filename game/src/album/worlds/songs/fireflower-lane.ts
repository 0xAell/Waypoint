import {halos} from '../air'
import {banks,orchard} from '../flora'
import {hoop,leaf,stem,Strokes,surface,twig} from '../forms'
import {clusters} from '../garden'
import {flame} from '../hearth'
import {archivolt} from '../observatory'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const coral=0xfa3627,marigold=0xffad1d,bark=0x134c3d,leafGreen=0x4c873a,cream=0xf9e5b9,brick=0xbf6449
const flare=(w:World)=>w.cue(27.03,31.41)*(1-w.cue(41.21,54.39))+w.cue(92.41,100.17)*(1-w.cue(108.39,121.61))+
  w.cue(129.71,134.71)*(1-w.cue(143.21,151.17))+w.cue(151.21,156.91)*(1-w.cue(165.71,184.97))
const fly=(w:World)=>w.arc(.209,.233,.293,.361)+w.arc(.569,.617,.683,.723)+w.arc(.841,.879,.943,.993)

function peony(w:World,flowers:Pin[]){
  const mouths=w.offset(flowers,0,9.37,1.33)
  w.piece('Copper stamens on a thorned stem',flowers,(b,l)=>{
    stem(b,bark,t=>[-1.13*Math.sin(t*6.28),10.21*t-.73,1.37*t],t=>.419-.197*t,17,7)
    for(let i=0;i<7;i++){
      const s=i%2?1:-1,y=1.31+i*.91,x=-1.13*Math.sin((y+.73)*.619)
      twig(b,bark,[x,y,.17],[x+s*2.11,y+.719,1.27],.139,.049,6)
      leaf(b,i%3?leafGreen:bark,[x+.739*s,y+.39,.86],[x+5.73*s,y+1.961,2.671],1.34,.841,.571,9)
      twig(b,cream,[x,y+.41,.59],[x-.597*s,y+1.119,.941],.071,0,5)
    }
    b.ball(1.841,marigold,[0,9.371,1.671],[1,1,.616],13)
    const seed=new Strokes()
    for(let k=0;k<151;k++){
      const a=k*2.399963,r=1.741*Math.sqrt(k/151)
      const x=r*Math.cos(a),y=r*Math.sin(a)+9.371
      seed.line([x,y,1.67],[x*1.113,y,2.371+.693*(1-r/1.74)],.071,.71)
    }
    seed.merge(l,marigold,1.71)
  },{far:182,emission:w.lens(w=>.193+1.67*flare(w))})
  for(const layer of [0,1]){
    const n=layer?13:19
    const petals=mouths.flatMap(p=>Array.from({length:n},()=>p))
    w.piece(layer?'Inner petals':'Outer petals',petals,(b,l)=>{
      const petal=(t:number,u:number):[number,number,number]=>{
        const edge=2*u-1
        const span=Math.sin(t*2.971)**.71
        return [edge*span*1.571,t*5.919+.717-.47*edge**2*t,edge*edge*.71+.861*Math.sin(t*4.17)]
      }
      surface(b,layer?0xf85629:coral,8,9,(u,v)=>petal(v,u),1.71)
      for(const j of [.093,.497,.913])stem(l,marigold,t=>petal(t,j),.043,9,4)
    },{far:167,cast:false,emission:w.lens(w=>.141+1.973*flare(w)),motion:(w,o,f,i)=>{
      const q=i%n
      const angle=tau*(q+.49*layer)/n
      o.rotation.set(.831-.791*flare(w)+.21*layer+.079*Math.sin(w.t*1.31+angle+f),0,angle+.073*Math.cos(w.t*.639),'ZXY')
      o.scale.setScalar((layer?.71:1)*(.873+.17*flare(w)))
      o.position.z=layer*.691
    }})
  }
  const heart=w.offset(mouths,0,0,2.11,1.73)
  flame(w,heart,w=>.059+.927*flare(w))
  halos(w,heart,0xff6d17,21,20,.82,flare)
  w.glow(heart,0xff7926,11.31,w=>3.31*flare(w))
}

function wall(w:World,pins:Pin[]){
  w.piece('Old courtyard and lime mortar',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=8.41*s
      b.box(10.171,6.19,.871,brick,[x,2.417,0])
      b.box(10.49,.24,1.119,cream,[x,5.471,0])
      for(let j=0;j<7;j++){
        b.box(.613,5.61,1.017,0xc67452,[x+(j-3)*1.441,2.61,0])
        l.box(.097,4.41,1.077,marigold,[x+(j-3)*1.441,2.61,.11],undefined,.211)
      }
      b.box(.946,7.361,1.36,cream,[s*3.51,3.112,0])
      b.ball(.531,leafGreen,[s*3.51,7.137,0],1,9)
      stem(b,leafGreen,t=>[x+4.31*Math.cos(t*3.14159),5.431-1.319*Math.sin(t*3.14159),.71],.089,18)
    }
    archivolt(b,0,4.691,0,3.19,1.17,cream)
    hoop(b,marigold,0,4.69,.711,3.39,3.39,.093,0,Math.PI)
  },{pigment:pigment(w,'stone'),far:192})
}

export const fireflowerLane:Place={
  number:16,id:'lyubi-menya-lyubi',name:'Fireflower Lane',accent:'#ff613c',duration:187.402,
  description:'A peony opens in four waves of fire above a garden wall as its petals drift down the lane.',
  setting:{
    light:[[0x145577,0xf4be86,0x9e8068,0xffdda4,.197,.477],[0x533456,0xd9693e,0x8a4a3e,0xff9343,.68,.191],
      [0x102947,0xf58c68,0xa05444,0xffaf59,.751,.149]],
    sky:'sun',air:'petals',ground:['garden',0x2f6334,0x86a64e],horizon:['folds',0x395b40,0x889068],
    lamps:'copper',wet:.24,haze:3.57,bearing:.589,overcast:.257,changes:[.13,.439,.617,.934],
  },
  *build(w){
    const petals=w.row(p=>p.feature()&&p.at(21.71,p.sign*14.831,1,-.31,p.outer?.213:-.213))
    w.assembly(petals,171)
    peony(w,petals)
    yield
    wall(w,w.row(p=>p.at(32.57,p.sign*12.03,1,-.27)))
    clusters(w,banks(w,4,.67),[coral,cream,marigold,0xdc3767])
    yield
    orchard(w,w.row((p,r)=>p.at(23.591,-p.sign*r.range(11.73,19.41),r.range(1.47,2.391),-.347)),bark,
      [0x77943c,0x99a649,0x407743],coral)
    w.play(w=>{w.brush.sparks.value=.197+1.77*fly(w)})
  },
}
