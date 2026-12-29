import {halos} from '../air'
import {banks,belt,orchard} from '../flora'
import {hoop,leaf,ring,rod,stem,surface,twig} from '../forms'
import {clusters} from '../garden'
import {fireGlass} from '../glaze'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const umber=0x5c3229,bronze=0xbc753e,foil=0xebc066,ochre=0xffa831,white=0xffedaf
const early=[36.19,40.81,45.31,49.81,54.39,58.91,63.39,67.91]
const late=[115.49,120.01,124.61,129.11,133.61,138.11,142.71,147.19]
const feather=(w:World,j:number)=>w.cue(early[j]-.617,early[j]+1.71)*(1-w.cue(85.39+j*.31,94.17+j*.317))+
  w.cue(late[j]-.617,late[j]+1.71)
const born=(w:World)=>w.cue(.13,9.19)*(1-w.cue(88.61,99.31))+w.cue(101.71,115.53)
const high=(w:World)=>w.cue(36.19,74.49)*(1-w.cue(83.19,97.49))+w.cue(115.49,154.01)
const light=(w:World)=>.391+.613*born(w)+.347*high(w)+.179*w.strength
const level=(w:World)=>6.39+4.17*born(w)+3.61*high(w)

function cradle(w:World,pins:Pin[]){
  w.piece('Cradle of ashes',pins,(b,l)=>{
    b.cyl(7.479,8.731,1.317,umber,[0,.191,0],undefined,19)
    for(const r of [6.97,8.117])ring(b,bronze,0,.813,0,r,r,.139,1,37)
    for(let i=0;i<19;i++){
      const a=tau*i/19,x=Math.cos(a),z=Math.sin(a)
      const tall=2.917+.531*Math.sin(i*2.39)
      twig(b,umber,[7.11*x,.79,7.11*z],[4.931*x,tall,4.931*z],.731,.271,9)
      for(let k=0;k<3;k++){
        const u=a+.069*(k-1)
        leaf(b,k===1?foil:bronze,[4.893*x,tall,4.893*z],
          [7.93*Math.cos(u),tall+1.37,7.93*Math.sin(u)],.317,.371,.317,6)
      }
      l.ball(.131,ochre,[4.931*x,tall+.171,4.931*z],1,7,2.317)
    }
    for(const s of [-1,1]){
      stem(b,bronze,t=>[s*(4.93+4.339*t),1.13+4.637*t,1.29*Math.sin(t*Math.PI)],t=>.731-.49*t,17)
      stem(l,ochre,t=>[s*(5.03+4.39*t),1.13+4.637*t,1.39*Math.sin(t*Math.PI)+.591],.053,17)
      l.ball(.371,white,[9.39*s,5.71,0],1,9)
    }
  },{far:177,pigment:pigment(w,'wood'),emission:w.lens(light)})
}

function wings(w:World,pins:Pin[]){
  const rows=pins.flatMap(p=>early.map(()=>p))
  const tint=pigment(w,'foil')
  for(const s of [-1,1])w.piece('Eight flight feathers '+s,rows,(b,l)=>{
    const vane=(t:number,u:number):V=>{
      const edge=2*u-1
      const width=Math.sin(t*Math.PI)**.593*(1.731-.619*t)
      const cut=Math.sin(16*t*Math.PI)*Math.sin(t*Math.PI)*Math.abs(edge)**5
      return [s*(15.79*t+.19*cut),1.17*Math.sin(5.171*t)+edge*width+.19*cut,-1.231*t*t+.27*edge*edge]
    }
    surface(b,foil,33,7,vane)
    stem(l,white,t=>vane(t,.49),t=>.13-.091*t,23,5,.87)
    stem(b,bronze,t=>vane(t,.981),t=>.127-.091*t,27,5)
    for(let j=0;j<13;j++)for(const edge of [0,1]){
      const begin=.031+j*.064
      stem(l,ochre,t=>vane(begin+.131*t,.489+(edge-.489)*t),.031,7,4,.71)
    }
    l.ball(.147,white,vane(1,.5),1,6,1.931)
  },{far:183,pigment:tint,emission:w.lens(light),motion:(w,o,f,i)=>{
    const j=i%8,k=feather(w,j),flow=.033*Math.sin(w.t*1.39+f*.71+j*.271)
    o.position.set(3.391*s,level(w)+.179*j-.431,-j*.393)
    o.rotation.set(.071,s*.193,s*(-.437+.973*j/7+.219*k+flow),'ZXY')
    const span=.17+.19*born(w)+k*(.431+.171*Math.sin(j*Math.PI/7))
    o.scale.set(span,.43+.67*k,.71)
  }})
}

function sun(w:World,pins:Pin[]){
  w.piece('A summer of gold',pins,(_,l)=>l.ball(5.041,0xffffff,[0,0,0],1,33),
    {far:173,margin:19,emission:fireGlass(w,0xfa5824,white,light),cast:false,motion:(w,o)=>{
      o.position.set(0,level(w),1.11)
      o.scale.setScalar(.57+.41*born(w))
    }})
  w.piece('Gold leaf and radial pins',pins,(b,l)=>{
    for(const r of [5.491,5.977])hoop(b,bronze,0,0,.39,r,r,.109,0,tau,1,61)
    for(let j=0;j<37;j++){
      const a=tau*j/37,x=Math.cos(a),y=Math.sin(a),r=6.73+(j%2?.413:1.379)
      rod(b,[5.417*x,5.417*y,.391],[r*x,r*y,.391],.091,foil)
      l.ball(j%2?.113:.219,white,[r*x,r*y,.39],1,7,1.73)
    }
  },{far:173,margin:19,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.position.set(0,level(w),1.11)
    o.rotation.z=.069*w.t
    o.scale.setScalar(.69+.29*born(w))
  }})
  halos(w,w.offset(pins,0,11.317,4.71),ochre,31.37,27.311,.47,light)
  w.glow(w.offset(pins,0,9.173,6.731),ochre,23.191,w=>3.71*light(w))
}

export const gildedFan:Place={
  number:70,id:'roditsya-solntse',name:'The Gilded Fan',accent:'#ffbe4d',duration:176.82,
  description:'A young sun lifts out of the ashes and spreads its wings, one pair of gold feathers at a time.',
  setting:{
    light:[[0x38223e,0xd46545,0x975451,0xff9b51,.719,.117],[0x694150,0xf17838,0xc6704d,0xffaa41,.519,.191],
      [0x3b76a7,0xffda89,0xf2b176,0xffde96,.173,.471]],ground:['garden',0x6a4831,0xbc7e37],horizon:['dunes',0x73483a,0xc07d4a],
    sky:'corona',air:'embers',lamps:'bough',haze:3.11,overcast:.147,bearing:.73,wet:.391,changes:[.123,.37,.64,.889],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(34.17,p.sign*9.93,1,-.193,p.outer?.071:-.071))
    w.assembly(pins,177)
    cradle(w,pins)
    wings(w,pins)
    sun(w,pins)
    yield
    orchard(w,belt(w,2,46.91,6.71,1.93,3.271),umber,[0x674229,0xa64a19,0x9a5f33],ochre)
    orchard(w,w.row((p,r)=>!p.feature()&&p.at(19.31,r.range(-19.91,17.73),r.range(1.17,2.139),-.39)),
      umber,[0x75572f,0xb9611f,0xd58633],white)
    clusters(w,banks(w,3),[ochre,white,0xdd5129],0x866238)
    mist(w,0xf5ba63,.17)
    w.play(w=>{w.brush.sparks.value=.21+.931*high(w)})
  },
}
