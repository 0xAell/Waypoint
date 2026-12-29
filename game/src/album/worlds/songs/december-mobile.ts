import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,belt,conifers,forestEdge} from '../flora'
import {hoop,ring,rod,stem,surface,twig} from '../forms'
import {flame} from '../hearth'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const silver=0xe1f4ff,frost=0x77adcc,star=0xffdd87,gilt=0xc78744,blue=0x3365ab,crimson=0x982b4f
const whirl=(w:World)=>w.cue(20.61,27.13)*(1-w.cue(58.13,68.39))+w.cue(87.39,97.13)*(1-w.cue(108.41,118.71))
const warmth=(w:World)=>.47+.43*whirl(w)+.177*w.strength+.49*w.cue(118.81,137.17)*(1-w.cue(148.17,167.71))
const spin=(w:World)=>.113*w.t+tau*(w.cue(22.19,54.73)+w.cue(90.13,109.39)+.5*w.cue(127.39,155.71))
function axle(w:World,pins:Pin[]){
  w.piece('December candlestand',pins,(b,l)=>{
    b.cyl(7.41,8.319,1.73,blue,[0,.191,0],undefined,41)
    b.cyl(6.73,7.43,.31,gilt,[0,1.217,0],undefined,41)
    b.cyl(.171,.417,15.41,gilt,[0,9.031,0],undefined,13)
    ring(l,star,0,.917,0,7.561,7.561,.113,1,47)
    for(let i=0;i<9;i++){
      const a=tau*i/9,x=3.79*Math.cos(a),z=3.79*Math.sin(a)
      b.cyl(.93,1.171,.419,gilt,[x,1.411,z],undefined,13)
      b.cyl(.731,.81,2.731,silver,[x,2.931,z],undefined,13)
      ring(b,crimson,x,2.117,z,.817,.817,.093,1,15)
      twig(b,0x412d38,[x,4.131,z],[x,4.93,z],.079,.051,7)
    }
    for(let j=0;j<41;j++){
      const a=tau*j/41
      brilliant(l,star,[7.93*Math.cos(a),.419,7.93*Math.sin(a)],[.17,.31,.173],6)
    }
  },{far:179,pigment:pigment(w,'foil'),emission:w.lens(warmth)})
  const tips=Array.from({length:9},(_,i)=>w.offset(pins,3.79*Math.cos(tau*i/9),4.39,3.79*Math.sin(tau*i/9),1.191)).flat()
  flame(w,tips,warmth)
  halos(w,w.offset(pins,0,4.91,0),star,17,13,.371,warmth)
  w.glow(w.offset(pins,0,5.271,0),0xffb047,17.713,w=>4.79*warmth(w))
}
function sails(w:World,pins:Pin[]){
  w.piece('Twelve tilted fan blades',pins,(b,l)=>{
    ring(b,gilt,0,16.479,0,9.391,9.391,.151,1,63)
    ring(l,star,0,16.73,0,9.373,9.373,.071,1,63)
    b.cyl(.131,.131,2.917,gilt,[0,17.79,0],undefined,11)
    for(let j=0;j<12;j++){
      const a=tau*j/12,x=Math.cos(a),z=Math.sin(a)
      rod(b,[0,16.479,0],[9.39*x,16.479,9.39*z],.117,gilt,7)
      surface(b,j%2?silver:frost,5,9,(u,v)=>{
        const r=.913+8.17*v,d=u*(.17+3.13*v)
        return [r*x-d*z,16.57+.49*d+.31*Math.sin(v*Math.PI),r*z+d*x]
      },1.47)
      l.ball(.217,star,[9.39*x,16.479,9.39*z],1,7)
      const height=j%2?8.49:11.433
      rod(b,[9.391*x,16.47,9.391*z],[9.391*x,height,9.391*z],.043,gilt)
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8,x=Math.cos(a),y=Math.sin(a)
      const p:V=[x*2.13,19.73+y*2.13,0]
      twig(l,star,[0,19.73,0],p,.379,.031,7)
    }
    hoop(b,gilt,0,19.73,0,2.391,2.391,.081)
  },{far:186,pigment:pigment(w,'foil'),emission:w.lens(warmth),motion:(w,o)=>{o.rotation.y=-spin(w)}})
}
function figures(w:World,pins:Pin[]){
  const leaves=pins.flatMap(p=>Array(12).fill(p))
  for(const s of [-1,1])w.piece('Painted silver wings '+s,leaves,(b,l)=>{
    for(const d of [-1,1]){
      const panel=(u:number,v:number):V=>{
        const r=(.067+Math.sin(Math.PI*v)**.63)*(d>0?1.831:1.313)
        return [s*(.071+r*(.13+.871*u)),d*(.117+1.411*v-.671*u+.757*u*v),u*u*.29+.17*Math.sin(v*5.91)]
      }
      surface(b,d>0?blue:crimson,7,13,panel,1.319)
      stem(l,silver,t=>panel(1,t),.071,19,5)
      for(let j=1;j<5;j++)stem(b,gilt,t=>panel(t,j*.193),.041,7,5)
      brilliant(l,star,panel(.67,.531),[.239,.193,.151],7)
    }
    twig(b,gilt,[0,-.917,0],[0,.881,0],.097,.161,7)
    twig(b,gilt,[0,.819,0],[s*.341,1.331,0],.039,.053,5)
  },{far:169,pigment:pigment(w,'foil'),emission:w.lens(warmth),margin:13,motion:(w,o,f,i)=>{
    const j=i%12
    const a=tau*j/12+spin(w)
    o.position.set(9.391*Math.cos(a),j%2?8.49:11.433,9.391*Math.sin(a))
    o.rotation.y=.571*Math.sin(.47*w.t+j+f)+s*(.33+.573*whirl(w)*Math.sin(w.t*2.171+j))
    o.rotation.z=.131*Math.cos(w.t*.67+j)
  }})
}
export const decemberMobile:Place={
  number:52,id:'once-upon-a-december',name:'December Mobile',accent:'#bceaff',duration:168.484,
  description:'Warm air from nine candles turns a silver fan and its twelve painted butterflies over a frozen pond.',
  setting:{
    light:[[0x182450,0x607cca,0x455987,0xffd780,.923,.137],[0x49265e,0xc76188,0x876188,0xffb073,.813,.197],
      [0x13224a,0x32629d,0x3f4f92,0x8fe4ff,.951,.251]],ground:['ice',0x1b304d,0x698cc3],horizon:['forest',0x14203d,0x344072],
    sky:'aurora',air:'snow',lamps:'frost',wet:.817,haze:3.311,bearing:1.219,changes:[.121,.311,.631,.839],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(27.831,p.sign*13.417,1,-.173,p.outer?.137:-.137))
    w.assembly(pins,173)
    axle(w,pins)
    sails(w,pins)
    figures(w,pins)
    yield
    const canopy=[0x152847,0x283d67,0x386176]
    conifers(w,belt(w,2,43.19,5.37,.937,1.431),canopy,silver,14.17)
    forestEdge(w,canopy,23.79,silver)
    cottages(w,w.row((p,r)=>p.at(24.61,-p.sign*17.19,r.range(.913,1.271),-.341)),{
      face:0x723651,roof:0x25283b,trim:0xffecd3,light:0xffac57,snow:true,
    })
    w.piece('Snowballs',banks(w,1),b=>{
      for(let j=0;j<5;j++)b.ball(.317+.171*Math.cos(j*3.91),silver,[j*.491,.137,j%2?.317:0],1,9)
    },{far:81,pigment:pigment(w,'snow')})
    w.play(w=>{w.brush.sparks.value=.57+.87*whirl(w)})
    mist(w,0x9ca7df,.273,w=>1.31-warmth(w))
  },
}
