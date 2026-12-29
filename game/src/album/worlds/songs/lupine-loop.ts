import {Rng} from '../../../core/math'
import {halos} from '../air'
import {banks,conifers,forestEdge,leaves,scree} from '../flora'
import {boulder,loft,rod,stem} from '../forms'
import {mist,vapour} from '../mist'
import {globe,orbitalLight} from '../orbit'
import {pigment} from '../pigment'
import {cog} from '../works'
import {callAt,sleepersX,sleepersZ,wolf,wolfSize} from '../wolf'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const pine=0x142e2f,bark=0x69402a,rust=0xa45331,slate=0x455365,amber=0xff973d,cream=0xe8f4ef
const frost=(w:World)=>.41+.59*w.cue(221.67,235.91)
const wheel=(w:World)=>w.cue(148.83,161.11)*(1-w.cue(170.147,184.11))

function track(w:World,sites:Pin[]){
  const a=sleepersX,c=sleepersZ
  w.piece('The old turning loop',sites,(b,l)=>{
    loft(b,slate,[[-1.71,a+5.41,c+5.71],[.31,a+4.97,c+4.43],[1.713,a+3.71,c+3.71],
      [2.11,a+2.71,c+2.71],[2.11,.01,.01]],43)
    const r=new Rng(7581)
    for(let j=0;j<71;j++){
      const u=tau*j/71
      const x=a*Math.sin(u),z=c*Math.cos(u)
      const direction=Math.atan2(c*Math.sin(u),a*Math.cos(u))
      b.box(.793,.241,4.671,j%3?bark:rust,[x,2.17,z],[0,direction,0])
      for(const s of [-1,1]){
        const d=1.79*s
        b.box(.197,.23,.197,slate,[x+Math.sin(direction)*d,2.31,z+Math.cos(direction)*d],[0,direction,0])
      }
      const q=a+r.range(1.37,4.39),k=c+r.range(1.37,4.39),size=r.range(.41,1.31)
      boulder(b,j%3?slate:0x283245,[q*Math.sin(u),r.range(1.14,1.69),k*Math.cos(u)],[size,.83*size,size],j*1741+89,6)
    }
    for(const s of [-1,1]){
      const rail=(t:number,y:number):V=>{
        const u=tau*t,angle=Math.atan2(c*Math.sin(u),a*Math.cos(u))
        return [a*Math.sin(u)+s*1.519*Math.sin(angle),y,c*Math.cos(u)+s*1.519*Math.cos(angle)]
      }
      stem(b,rust,t=>rail(t,2.37),.163,73,6)
      stem(b,slate,t=>rail(t,2.51),.094,73,6)
      stem(l,amber,t=>rail(t,2.57),.061,73,4)
    }
  },{far:192,pigment:pigment(w,'wood'),emission:w.lens(w=>.117+.39*callAt(w.seconds)+.59*wheel(w))})
  w.piece('Thawing drifts',sites,b=>{
    const r=new Rng(16874)
    for(let i=0;i<41;i++){
      const angle=i*2.39991
      const size=r.range(.79,1.71)
      boulder(b,cream,[(a+2.93)*Math.sin(angle),0,(c+2.93)*Math.cos(angle)],[1.61*size,.61*size,1.07*size],573+i,6)
    }
  },{far:141,pigment:pigment(w,'snow'),margin:2,motion:(w,o)=>{
    o.position.y=1.279+.673*frost(w)
    o.scale.y=.23+.77*frost(w)
  }})
}

function yardClock(w:World,sites:Pin[]){
  w.piece('The watchmaker’s wheel',sites,(b,l)=>{
    cog(b,6.171,31,7,slate,rust)
    l.torus(5.731,.093,amber)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      l.box(.131,.71,.13,cream,[5.171*Math.sin(a),5.171*Math.cos(a),-.11],tilt(-a))
    }
  },{far:183,margin:9,pigment:pigment(w,'foil'),emission:w.lens(w=>.079+1.47*wheel(w)),motion:(w,o,_f,_i,p)=>{
    o.rotation.z=-.11*w.t
    o.scale.setScalar(wheel(w)*orbitalLight(w,p))
  }})
  for(const s of [-1,1])w.piece('Turning indicators '+s,w.offset(sites,0,0,.33),b=>{
    rod(b,[0,-.71,0],[0,s<0?3.19:4.71,0],.11,cream)
    b.ball(.217,amber,[0,0,.17],1,7)
  },{far:179,margin:9,motion:(w,o,_f,_i,p)=>{
    o.rotation.z=-w.t*(s<0?.071:.417)
    o.scale.setScalar(wheel(w)*orbitalLight(w,p))
  }})
}

export const lupine:Place={
  number:32,id:'volchya-pesnya',name:'Lupine Loop',accent:'#f39f59',duration:259.592,
  description:'A grey wolf lifts its muzzle to the moon and trots the rusting forest rails as the first snow settles.',
  setting:{
    light:[[0x261c37,0x9b5849,0x75514c,0xffb161,.639,.171],[0x0c1a33,0x244454,0x1f3642,0x83c9e9,.927,.371],
      [0x1d4057,0xbcdffa,0x7286a1,0xabdcff,.493,.218]],ground:['reed',0x152626,0x42524a],
    horizon:['ridge',0x1b2a39,0x626b7a],lamps:'frost',air:'snow',sky:'nebula',bearing:-.69,haze:3.79,
    wet:.717,overcast:.19,changes:[.13,.473,.773,.973],
  },
  *build(w){
    w.play(w=>{w.brush.sparks.value=.093+.817*frost(w)})
    const loop=w.grade(w.row(p=>p.feature()&&p.at(29.639,p.sign*6.43,1,-.279,p.outer?.033:-.033)))
    track(w,loop)
    wolf(w,w.offset(loop,0,2.291,0,wolfSize))
    yield
    const orb=w.offset(loop,4.91,14.93,-11.61)
    w.assembly(orb,193)
    globe(w,w.offset(orb,0,0,0,8.721),0x687b93,0xdce4da,0xb0dbfc,0xffedbe,.0071)
    halos(w,orb,0xb7dcff,27.331,27.331,.29,w=>.53+callAt(w.seconds),193,undefined,
      (w,o,_f,_i,p)=>o.scale.setScalar(orbitalLight(w,p)))
    yardClock(w,w.offset(orb,0,0,9.91))
    const cliffs=w.row((p,r)=>p.at(p.feature()?51:31,-p.sign*13.031,r.range(.791,1.491),-.817))
    conifers(w,cliffs,[0x163a38,0x2b4841,0x3b5653],cream,19,3.491)
    forestEdge(w,[0x14282e,pine,0x254c45],21,cream)
    yield
    const near=banks(w,3)
    leaves(w,near,[0x913f28,0xb76727,0xcb4d1f])
    scree(w,near,[slate,0x913e2b,pine],true)
    vapour(w,'The wolf’s breath',w.offset(loop,5.71,9.731,9.39),cream,2.93,4.561,.53,w=>callAt(w.seconds))
    mist(w,0xadc8cf,.27,frost)
  }
}
