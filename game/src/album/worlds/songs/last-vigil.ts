import {halos} from '../air'
import {chair,firepit,grassShoulder} from '../camp'
import {scarf,silk} from '../fabric'
import {banks,belt,conifers,forestEdge} from '../flora'
import {hoop,ring,rod,stem,surface,twig} from '../forms'
import {brilliant} from '../jewels'
import {pack} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const steel=0x748198,edge=0xbccada,copper=0xb1754b,leather=0x6d3928,coal=0x15131c,rust=0xaa2532,gold=0xffb845
const prayers=[43.27,53.11,101.17,110.61,120.11,129.91,139.51]
function whisper(w:World){
  let light=0
  for(const t of prayers)light+=w.cue(t-2.71,t)*(1-w.cue(t+.71,t+3.71))
  return light
}
const open=(w:World)=>w.cue(17.97,29.31)*(1-w.cue(49.71,56.13))+
  w.cue(73.61,86.17)*(1-w.cue(92.41,101.73))+.73*w.cue(141.97,161.31)
const fire=(w:World)=>.73+.319*whisper(w)+.179*w.strength-.51*w.cue(149.71,169.13)

function helm(w:World,pins:Pin[]){
  const high=w.offset(pins,0,5.031,0)
  w.piece('Old steel helm',high,(b,l)=>{
    const dent=(a:number,v:number)=>1-.161*Math.exp(-11*(a-1.13)**2-89*(v-.731)**2)
    surface(b,steel,53,29,(u,v)=>{
      const a=(u-.5)*tau,r=(1+.109*Math.sin(v*2.31))*Math.cos(v**3*1.571)*dent(a,v)
      return [4.917*r*Math.sin(a),v*10.19-4.79,5.071*r*Math.cos(a)]
    })
    for(const h of [-4.71,-4.39])ring(b,copper,0,h,0,4.971,5.173,.189,1,49)
    stem(b,copper,t=>[0,5.611*Math.sin(t*Math.PI)-.11,5.31*Math.cos(t*Math.PI)],.211,29)
    b.ball(1.021,coal,[0,-.59,4.119],[4.93,2.271,1.63],23)
    for(const s of [-1,1]){
      b.cyl(.91,.91,.717,copper,[s*5.09,1.31,0],tilt(1.571),19)
      b.cyl(.591,.591,.971,coal,[s*5.09,1.31,0],tilt(1.571),13)
    }
    for(let i=0;i<11;i++){
      const a=(i-5)*.217
      b.ball(.14,copper,[5.131*Math.sin(a),-3.771,5.37*Math.cos(a)],1,7)
      l.ball(.046,gold,[5.173*Math.sin(a),-3.771,5.47*Math.cos(a)],1,5)
    }
  },{far:186,pigment:pigment(w,'foil'),emission:w.lens(fire)})
  w.piece('Visor',w.offset(high,0,1.31,0),b=>{
    for(const s of [-1,1]){
      surface(b,steel,27,9,(u,v)=>{
        const a=u*1.571,r=5.613+.87*Math.cos(a)*v
        return [s*r*Math.sin(a),-1.171-3.13*v+.391*Math.sin(3.17*a),r*Math.cos(a)]
      })
      stem(b,copper,t=>[5.617*s*Math.sin(t*1.571),.119+.391*Math.sin(t*3.17),5.83*Math.cos(t*1.571)],.149,19)
      b.box(1.09,1.719,1.013,steel,[s*5.211,-.41,.71])
      for(let i=1;i<8;i++){
        const a=i*.141
        b.box(.17,1.61,.443,coal,[s*6.273*Math.sin(a),-2.331,6.273*Math.cos(a)],[.263,a*s,0])
      }
    }
    twig(b,copper,[0,.137,5.811],[0,-4.39,6.573],.179,.371,7)
  },{far:167,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.x=-.873*open(w)}})
}
function vow(w:World,pins:Pin[]){
  w.piece('The notched blade',pins,(b,l)=>{
    for(const s of [-1,1]){
      surface(b,s>0?edge:steel,3,71,(u,v)=>{
        const seam=1-.073*Math.max(0,Math.cos(79*v+.39*s))**37
        return [s*u*(.11+1.041*Math.min(1,v*3.11))*seam,v*15.73-.913,.393*(1-u)]
      })
      stem(b,copper,t=>[s*4.81*t,14.947+1.073*Math.sin(t*4.73),0],t=>.431-.211*t,17,7)
      b.ball(.391,copper,[s*4.79,13.853,0],1,11)
    }
    b.cyl(.51,.617,4.317,leather,[0,16.83,0],undefined,11)
    stem(b,coal,t=>[.579*Math.sin(t*tau*7),15.31+3.71*t,.579*Math.cos(t*tau*7)],.117,79,5)
    b.cyl(1.11,1.11,1.071,copper,[0,19.411,0],up,11)
    hoop(l,gold,0,19.411,.611,.791,.791,.091)
    brilliant(l,gold,[0,14.713,.531],[.619,.991,.467],7)
  },{far:181,pigment:pigment(w,'foil'),emission:w.lens(fire)})
  w.piece('Seven lights',pins.flatMap(p=>prayers.map(()=>p)),(_,l)=>{
    brilliant(l,gold,[0,0,0],[.43,.741,.317],6)
  },{far:161,cast:false,emission:w.lens(w=>.91+fire(w)),motion:(w,o,_f,i)=>{
    const j=i%prayers.length,t=prayers[j]
    o.position.set(0,2.39+1.673*j,.41)
    o.scale.setScalar(w.cue(t-.61,t+.33)*(1-w.cue(153.91+j,160.31+j)))
  }})
  halos(w,w.offset(pins,0,14.61,.711),gold,9.71,11.713,.491,whisper)
}
function camp(w:World,sites:Pin[]){
  w.piece('Shelter tents',sites,b=>{
    for(const s of [-1,1]){
      b.box(6.19,.231,9.17,rust,[s*2.237,1.983,0],tilt(-.79*s))
      rod(b,[0,4.731,s*4.317],[0,-.631,s*4.317],.111,leather)
      for(const j of [-1,1])rod(b,[0,4.131,s*4.317],[j*5.41,-.311,s*5.371],.057,leather)
    }
    pack(b,1.713,.053,4.391,1.93,0x615038)
  },{far:161,pigment:pigment(w,'cloth')})
}
export const lastVigil:Place={
  number:49,id:'poslednyaya-bitva',name:'The Last Vigil',accent:'#ffb959',duration:173.814,
  description:'A dented visor opens to an empty camp as seven gold lights climb a worn blade.',
  setting:{
    light:[[0x2b1525,0xc7332d,0x74303a,0xff9044,.867,.119],[0x0e182d,0x526380,0x394360,0x9ec6ff,.973,.219],
      [0x25101e,0x9e304f,0x672248,0xff883e,.911,.171]],ground:['basalt',0x2a2331,0x70393b],horizon:['ridge',0x1f2136,0x563044],
    air:'embers',lamps:'copper',sky:'eclipse',wet:.73,haze:4.21,bearing:1.213,changes:[.267,.441,.523,.71],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(26.319,p.sign*13.171,1,-.211,p.outer?.191:-.191))
    w.assembly(plots,173)
    helm(w,w.offset(plots,4.117,0,0))
    vow(w,w.offset(plots,-6.891,0,1.871))
    firepit(w,w.offset(plots,-1.319,.129,7.417,1.427),fire)
    w.piece('The empty chair',w.offset(plots,-6.71,0,7.13,1.419,.831),b=>chair(b,rust,leather))
    w.piece('Guard scarf',w.offset(plots,-6.891,15.617,1.871),b=>scarf(b,1,11.931,1.731,rust,gold),
      {far:171,pigment:silk(w,11.931,w=>.73+whisper(w))})
    yield
    camp(w,w.row((p,r)=>p.at(21.713,-p.sign*12.791,r.range(.871,1.29),-.071,p.outer?.317:-.317)))
    const canopy=[0x172a37,0x36273a,0x474048]
    conifers(w,belt(w,1,47.1,6.71),canopy)
    forestEdge(w,canopy,17.91)
    grassShoulder(w,banks(w,2),[0x694834,0x633c39,0x8d5541])
    mist(w,0xca6457,.371,w=>.39+.63*fire(w))
  },
}
