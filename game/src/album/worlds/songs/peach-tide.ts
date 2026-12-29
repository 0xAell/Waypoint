import {halos} from '../air'
import {banks} from '../flora'
import {boulder,ring,stem,surface,twig} from '../forms'
import {brilliant,enamel} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,skiffs} from '../shore'
import {tau,type Pin,type Place,type V,type World} from '../world'

const plum=0x6b214f,peach=0xffaf79,coral=0xea475c,magenta=0xd93283,ivory=0xfff1cd,turquoise=0x4eabb5
const part=(w:World)=>.137+.863*w.cue(16.731,52.791)-.283*w.cue(97.93,109.137)-.717*w.cue(122.13,133.517)+
  .917*w.cue(163.79,178.97)-.713*w.cue(237.131,264.917)
const sink=(w:World)=>w.cue(104.93,118.917)-w.cue(146.71,163.71)
const crown=(w:World)=>1-w.cue(105.17,119.317)
const flame=(w:World)=>.419+.57*part(w)+.31*w.strength

/** Eleven ribs opening from the same hinge. The offset across the
 * flutes follows the fan radius so neither valve shears as it opens. */
function shell(w:World,pins:Pin[]){
  const material=pigment(w,'foil')
  material.emissive.set(0x320f1c)
  for(const s of [-1,1])w.piece('Shell valve '+s,pins,(b,l)=>{
    const fan=(u:number,t:number):V=>{
      const a=(u-.5)*2.431,rib=.5-.5*Math.cos(11*tau*u)
      const r=t*(15.937+1.131*rib+1.71*Math.cos(a))
      const bulge=Math.sin(t*Math.PI)*(2.917+1.417*rib)*(1-.871*(u*2-1)**2)
      return [r*Math.sin(a),s*bulge,r*Math.cos(a)]
    }
    for(let j=0;j<11;j++){
      const at=(u:number,t:number)=>fan((u+j)/11,t)
      surface(b,j%2?coral:magenta,13,19,at,1.91)
      stem(l,peach,t=>at(.5,t),t=>.073+.091*t,19)
      for(const v of [.173,.813])stem(b,peach,t=>at(v,t),.079,19)
      for(const t of [.319,.651,.871,.97])l.ball(.091+.111*t,ivory,at(.5,t),1,7,1.173)
    }
    stem(l,peach,t=>fan(t,1),.179,133,7)
    if(s<0)for(let j=0;j<11;j++){
      const at=(t:number):V=>{
        const q=fan((j+t)/11,1)
        q[1]-=2.131*Math.sin(t*Math.PI)
        return q
      }
      stem(b,peach,at,.093,21)
      const pearl=.571+.317*(.5+.5*Math.cos(j*.87)),q=at(.5)
      b.ball(pearl,ivory,q,1,13,1.619)
      if(j%3===0)brilliant(l,turquoise,[q[0],q[1],q[2]+.637],[.431,.471,.37],11)
    }
    for(const u of [0,1])stem(b,peach,t=>fan(u,t),.217,19)
    b.box(6.73,.931,1.371,plum,[0,0,.319])
  },{far:187,pigment:material,emission:w.lens(flame),motion:(w,o)=>{
    const a=s>0?.13+1.491*part(w):.13-.079*part(w)
    o.position.set(0,4.131-29.31*sink(w),-7.13)
    o.rotation.x=-a
  }})
  w.piece('Nacre at the hinge',pins,(b,l)=>{
    l.ball(3.379,ivory,[0,.371,.371],1,29)
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const pearl=1.317-.131*j
      l.ball(pearl,ivory,[s*(4.417+1.917*j),-.171,1.37-1.137*j],1,11)
    }
    for(let j=0;j<5;j++){
      const y=-.71-.531*j
      ring(b,plum,0,y,0,3.619-.291*j,3.619-.291*j,.157)
    }
  },{far:187,pigment:material,emission:enamel(w,flame),motion:(w,o)=>{
    o.position.set(0,4.13-29.31*sink(w),1.117)
    o.scale.setScalar(Math.max(.119,part(w)))
  }})
}

/** A little sword pin grows into an illuminated mast. It separates
 * from the shell on the way down. Only the pearls rise again. */
function opal(w:World,pins:Pin[]){
  w.piece('Sword brooch',pins,(b,l)=>{
    for(const s of [-1,1]){
      surface(l,s===1?peach:coral,1,27,(u,t)=>{
        const x=u*s*1.437*Math.min(1,.031+t*3.13)*(1.31-.39*t)
        return [x,13.719*t,(1-u)*.673]
      })
      stem(l,ivory,t=>[1.437*s*Math.min(1,.031+t*3.13)*(1.31-.39*t),13.719*t,0],.079,33,6)
      stem(b,plum,t=>[s*5.719*t,13.719+.791*Math.sin(t*4.31),0],t=>.731-.437*t,19,8)
      stem(l,peach,t=>[s*5.719*t,13.719+.791*Math.sin(t*4.31),.319],.137,19,6)
      brilliant(l,magenta,[s*5.719,12.917,.131],[.73,1.073,.617],7)
    }
    brilliant(l,turquoise,[0,13.717,.437],[1.937,1.937,.917],8)
    b.cyl(.791,.717,4.531,plum,[0,16.139,0],undefined,21)
    for(let j=0;j<7;j++)ring(b,peach,0,14.917+j*.477,0,.779,.779,.083)
    brilliant(l,peach,[0,18.73,0],[1.391,1.531,.91],9)
  },{far:187,pigment:pigment(w,'foil'),emission:enamel(w,w=>1.713+flame(w)),motion:(w,o)=>{
    o.position.set(0,5.19+1.137*part(w)-30.73*(1-crown(w)),2.319)
    o.rotation.z=-.37+.071*Math.sin(w.t*.931)
    o.rotation.y=.27*Math.sin(w.t*.47)
    o.scale.setScalar(Math.min(1,1.591*part(w))*crown(w))
  }})
  halos(w,w.offset(pins,0,19.71,5.713),coral,23.93,21.73,.571,w=>crown(w)*part(w))
  w.glow(w.offset(pins,0,10.931,7.91),peach,29.17,w=>(1-sink(w))*(.91+.371*crown(w)))
}

function shoal(w:World,pins:Pin[]){
  const n=139
  w.piece('Air escaping',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.ball(.19,ivory,[0,0,0],1,7)
  },{far:137,emission:enamel(w,flame),motion:(w,o,_f,i)=>{
    const j=i%n,t=w.t-107.13-(j/n)*12.137
    if(t<0||t>2.137){o.scale.setScalar(0);return}
    const a=t/2.137,b=j*2.39996
    const r=4.71+6.317*(.5+.5*Math.cos(j))+.917*t
    o.position.set(r*Math.sin(b),-1.417+7.319*a,r*Math.cos(b))
    o.scale.setScalar((.61+.53*Math.sin(j*13.19))*Math.sin(Math.PI*a))
  }})
  w.piece('Rings on the tide',pins.flatMap(p=>Array(9).fill(p)),(_,l)=>{
    ring(l,peach,0,0,0,1,.719,.007,1,73)
  },{far:171,cast:false,emission:w.lens(flame),motion:(w,o,_f,i)=>{
    const j=i%9
    const t=(w.t*.127+j/9)%1
    o.position.set(0,.131,0)
    o.scale.set(7+17*t,Math.sin(Math.PI*t)*17*(.19+.81*sink(w)),7+17*t)
  }})
  w.piece('Coral shelves',banks(w,2),b=>{
    for(let j=0;j<5;j++){
      const x=j*.817-1.671
      boulder(b,plum,[x,-.711,.391*Math.cos(j)],[.937,1.317,.93],137+j)
      for(const s of [-1,1])twig(b,s>0?coral:magenta,[x,-.27,.071],[x+s*.317,.737+.317*Math.cos(j+s),.191],.137,.073)
    }
  },{far:93,pigment:pigment(w,'stone')})
}

export const peachTide:Place={
  number:97,id:'el-tesoro',name:'Peach Tide',accent:'#ffa671',duration:271.534,
  description:'A fluted shell dives with its peach sword brooch and comes back carrying only pearls.',
  setting:{
    light:[[0x6d275b,0xff9b7b,0xb05972,0xff9363,.57,.231],[0x361c48,0xad4370,0x62304a,0xff5b6b,.779,.179],
      [0x2d3157,0xf2a175,0x995b63,0xffbb87,.61,.157]],ground:['sea',0x351633,0x77295b],horizon:['islands',0x321c39,0x78334e],
    sky:'sun',disc:.113,air:'spray',lamps:'dock',wet:.897,haze:3.731,bearing:.917,overcast:.291,changes:[.173,.437,.579,.801],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(38.17,p.sign*9.719,1,-.17,p.outer?.113:-.113)))
    shell(w,sites)
    opal(w,sites)
    yield
    shoal(w,sites)
    skiffs(w,w.row((p,r)=>!p.feature()&&p.at(25.131,p.sign*9.11,r.range(1.331,2.731),-.113)),ivory,coral,true)
    buoys(w,w.row((p,r)=>p.at(17.319,-p.sign*17.31,r.range(1.331,2.391),-.13)),plum,peach)
    mist(w,0xdc6981,.317,w=>.43+.53*sink(w))
    w.play(w=>{w.brush.sparks.value=.391+1.331*sink(w)})
  },
}
