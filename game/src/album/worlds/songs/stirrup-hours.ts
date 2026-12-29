import {firepit} from '../camp'
import {banks,belt,conifers,forestEdge,scree} from '../flora'
import {hoop,rod,stem,twig} from '../forms'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {saddle,stirrup} from '../tack'
import {thread} from '../thread'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const bronze=0xb77547,rust=0xa52d32,coal=0x2d2239,ash=0x9699b9,silver=0xe4edff,amber=0xff9d39
const time=[71.97,77.91,83.97,90.03],anger=[159.07,164.97,171.01,176.91]
const fire=(w:World)=>.971-.29*w.cue(69.31,90.17)+.43*w.cue(135.97,150.71)-.219*w.cue(158.11,176.91)-.777*w.cue(185.11,212.47)
const gale=(w:World)=>w.cue(11.71,17.29)*(1-w.cue(44.17,56.39))+w.cue(168.61,184.79)
const stir=(w:World)=>.31+.41*w.cue(42.71,55.73)*(1-w.cue(73.13,89.13))+
  .69*w.cue(109.371,118.41)*(1-w.cue(141.37,158.91))-.27*w.cue(175.91,212.19)
const swing=(w:World,s:number)=>s*(.397*stir(w)*Math.sin(1.713*w.t)-.19)

function saddles(w:World,pins:Pin[],s:number){
  const anchors=w.offset(pins,s*6.931,10.791,0,5.17)
  const metal=s<0?bronze:silver,hide=s<0?rust:coal
  w.piece(s<0?'Rust saddle':'Twilight saddle',anchors,b=>saddle(b,hide,metal,s<0?0x551f30:0x293762),
    {far:161,pigment:pigment(w,'cloth')})
  w.piece('Birch rack '+s,anchors,b=>{
    for(const d of [-1,1]){
      rod(b,[d*.59,.041,0],[d*.83,-2.31,-.137],.097,0x814933,9)
      twig(b,metal,[d*.57,-2.131,0],[d*.51,-1.73,.291],.091,.061)
      b.box(.17,1.047,.131,0x744133,[d*.59,-.413,-.319],[.59*d,0,0])
      for(let j=0;j<4;j++)b.cyl(.101,.101,.057,metal,[d*(.617+j*.051),-.291-.471*j,-.031*j],tilt(d*.119),9)
    }
    rod(b,[-.819,-1.731,-.139],[.819,-1.731,-.139],.117,0x733e31)
    rod(b,[-.81,0,0],[.81,0,0],.117,0x733e31)
    for(let i=0;i<3;i++){
      const shadow=i*tau/3
      stem(b,silver,t=>[.619+.117*t+.031*Math.sin(t*27+shadow),.51-1.71*t,.731+.071*Math.sin(7.17*t)+.057*Math.cos(t*27+shadow)],.039,33,5)
    }
    b.cyl(.093,.093,.131,metal,[.757,-1.179,.763],undefined,7)
    hoop(b,metal,.019,-.193,.617,.117,.103,.043)
  },{far:161,pigment:pigment(w,'wood')})
  w.piece('Stirrup '+s,w.offset(anchors,0,-.119,.681),b=>stirrup(b,metal,0x75412b),{
    far:149,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.z=swing(w,s)},
  })
  w.piece('Four fading studs '+s,anchors.flatMap(p=>time.map(()=>p)),(_,l)=>{
    brilliant(l,s<0?amber:silver,[0,0,0],[.073,.089,.069],7)
  },{far:157,motion:(w,o,_f,i)=>{
    const j=i%4,t=(s<0?time:anger)[j]
    o.position.set(-.429+.281*j,-.391,.669)
    o.scale.setScalar(1-w.cue(t-.97,t+.51))
  }})
  w.glow(w.offset(anchors,0,.29,1.47),s<0?0xffb775:0x91cfff,2.791,w=>.79+1.319*fire(w))
}

function tie(w:World,pins:Pin[]){
  thread(w,'The fine bond',pins,(w,t,p)=>{
    const u=Math.sin(Math.PI*t)
    const a=swing(w,1)
    const x=6.931+(5.17*1.311)*Math.sin(a),y=10.791-5.17*.119-(5.17*1.311)*Math.cos(a)
    const sag=1.39+.713*Math.sin(w.t*.717)
    p.set(x*(2*t-1),y-sag*u,.681*5.17+.391*u*Math.cos(t*8.71+w.t))
  },silver,.057,w=>1.417*w.cue(54.71,60.49)*(1-w.cue(195.61,208.41)),27)
  firepit(w,w.offset(pins,0,.119,6.117,1.417),fire)
}
export const stirrupHours:Place={
  number:57,id:'na-iskhode',name:'Stirrup Hours',accent:'#ff975e',duration:222.188,
  description:'A fine silver thread joins two swinging stirrups while two rows of studs wink out in the snow.',
  setting:{
    light:[[0x21253b,0x626a97,0x47526c,0xadcdff,.853,.21],[0x341627,0xc24347,0x863639,0xff7847,.843,.139],
      [0x10203b,0x355c83,0x394568,0x6bbef7,.973,.139]],ground:['snow',0x7685a1,0xafbcd3],horizon:['forest',0x1d283b,0x37456f],
    sky:'moon',air:'snow',lamps:'bough',wet:.693,haze:4.19,bearing:1.173,changes:[.157,.543,.671,.931],
  },
  *build(w){
    const racks=w.row(p=>p.feature()&&p.at(24.713,p.sign*13.131,1,-.231,p.outer?.131:-.131))
    for(const s of [-1,1])saddles(w,racks,s)
    tie(w,racks)
    yield
    const pine=[0x1d2234,0x293848,0x354357]
    forestEdge(w,pine,24.171,silver)
    conifers(w,belt(w,3,42.71,6.131),pine,silver,17)
    scree(w,banks(w,2),[coal,ash,0x654352],true)
    mist(w,0x739bc9,.431,w=>.41+.61*gale(w))
    w.play(w=>{w.brush.sparks.value=.31+.91*gale(w)})
  },
}
