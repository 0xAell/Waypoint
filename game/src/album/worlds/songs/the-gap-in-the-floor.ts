import * as T from 'three'
import {halos} from '../air'
import {banks,belt,orchard} from '../flora'
import {hoop,rod,stem,Strokes,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {tilt,type Motion,type Pin,type Place,type V,type World} from '../world'

const midnight=0x14152f,plum=0x37263e,oak=0x814638,copper=0xcd7651,gold=0xffb53f
const straw=0xe2a456,cream=0xffefce,teal=0x368f9e
const warm=(w:World)=>.891*w.cue(35.873,44.403)+.109*w.cue(71.273,82.467)-w.cue(104.683,115.737)
  +.73*(w.cue(124.601,133.931)-w.cue(142.177,160.076))
const updraft=(w:World)=>w.cue(36.513,44.391)-w.cue(111.031,118.13)+.53*(w.cue(124.601,132.31)-w.cue(142.177,152.13))
const lamp=(w:World)=>.137+warm(w)*(1.031+.317*w.strength)
const barbs=56
const float:Motion=(w,o)=>{
  const d=updraft(w),b=.617*updraft(w)+.113
  o.position.set(-3.131+3.417*d+b*Math.sin(.713*w.t),6.91+6.371*d+b*Math.sin(.871*w.t),3.713)
  o.rotation.set(-.11+.53*d*Math.sin(.713*w.t),.131+.271*d*Math.sin(.37*w.t),
    .037+.49*d+.131*b*Math.sin(.913*w.t),'ZYX')
}

function plumage(w:World,pins:Pin[]){
  const shaft=(t:number):V=>[-11.913+23.917*t,1.31*Math.cos(5.319*t)+.471*t,.93*Math.sin(3.731*t)]
  const material=pigment(w,'cloth')
  material.emissive.set(0x263659)
  const blue=new T.Color(0x5375a9),white=new T.Color(0xffefc9)
  w.play(w=>material.color.copy(blue).lerp(white,warm(w)))
  w.piece('A single feather',pins,(b,l)=>{
    stem(b,cream,shaft,t=>.319-.291*t,43,9)
    stem(l,gold,t=>{
      const [x,y,z]=shaft(t)
      return [x,y,z+.339-.291*t]
    },t=>.081-.071*t,49)
    const lines=new Strokes()
    for(const s of [-1,1]){
      // Slits start near the tip. The outer vane has three long
      // separations and the quill end carries a curl of soft down.
      const edge=(u:number,v:number):V=>{
        const t=.137+.863*u
        const d=Math.sin(Math.PI*u)**.691
        const f=Math.sin(u*171.93+s)*.061
        const dx=(2.131+1.371*t)*d
        const [x,y,z]=shaft(t)
        const wide=(s<0?3.319:4.291)*(1-.29*t)
        return [x+dx*v+v*v*f,y+s*d*(wide+f)*v+.31*d*Math.sin(Math.PI*v),z-.917*v*v+.317*d*v]
      }
      for(let j=0;j<barbs;j++){
        const slit=j===11||j===39||j===51
        const strip=(u:number,v:number):V=>{
          const sweep=v*(slit?.91:.27)
          const q=(j+u*(1-sweep)+sweep*.17)/barbs
          return edge(q,v)
        }
        surface(b,j%4?cream:straw,1,7,strip,.91+.47*(.5+.5*Math.cos(j*.731)))
        for(let k=0;k<4;k++)lines.line(strip(.23,k/4),strip(.23,(k+1)/4),.023-.0041*k)
      }
      for(let j=0;j<23;j++){
        const [x,y,z]=shaft(.103+.107*j/23)
        const d=1.137+.471*Math.cos(j*1.731+s)
        stem(b,cream,t=>[x+t*d-.917*t*t,y+s*t*d+.13*Math.sin(t*6.17),z+.271*Math.sin(t*4.371+j)],
          t=>.047-.041*t,7,4)
      }
    }
    lines.merge(l,cream,.419)
  },{far:167,pigment:material,emission:w.lens(lamp),motion:float})
  halos(w,pins,gold,31.371,17.739,.317,lamp,167,undefined,float)
}

function boards(w:World,pins:Pin[]){
  w.piece('The gap behind the skirting',pins,(b,l)=>{
    b.box(34.719,23.317,2.117,plum,[0,11.31,-6.913])
    for(let j=0;j<17;j++){
      const x=(j-8)*2.031
      b.box(1.931,23.719,.237,j%3?midnight:plum,[x,11.371,-5.717])
      b.box(.081,23.971,.371,oak,[x-.91,11.317,-5.617])
      b.box(1.971,1.319,19.317,j%3?oak:copper,[x,.173,1.091])
      for(const z of [-3.719,8.731])b.cyl(.113,.131,.139,midnight,[x,.839,z],undefined,9)
      for(let k=0;k<5;k++){
        const y=2.171+k*4.39
        const narrow=.317+.217*Math.sin(j*13+k)
        for(const s of [-1,1])stem(b,teal,t=>[x+s*narrow*Math.sin(t*Math.PI),y+3.73*t,-5.531],.051,9,4)
      }
    }
    b.box(34.617,3.917,1.319,oak,[0,2.319,-1.917])
    for(const y of [.931,3.917,4.317]){
      b.box(34.791,.319,1.713,copper,[0,y,-1.83])
      b.box(34.917,.117,1.917,midnight,[0,y+.131,-1.83])
    }
    for(let k=0;k<3;k++)l.box(32.971,.079,.27,gold,[0,2.319+k*.29,-1.131])
    for(const x of [-14.17,14.17]){
      b.box(1.19,17.717,1.731,oak,[x,13.631,-4.817])
      hoop(b,copper,x,20.13,-3.931,.79,.79,.131)
      rod(b,[x,18.131,-3.731],[x,21.937,-3.731],.137,midnight)
    }
    for(let j=0;j<7;j++){
      const x=(j-3)*4.713
      twig(b,oak,[x,.331,10.917],[x,.33,12.391],.391,.13)
    }
  },{far:177,pigment:pigment(w,'wood'),emission:w.lens(lamp)})
  w.piece('Fifty-six little pins',pins.flatMap(p=>Array(barbs).fill(p)),(b,l)=>{
    b.cyl(.117,.179,.991,copper,[0,.5,0],undefined,7)
    l.ball(.141,gold,[0,1,0],1,7)
  },{far:177,pigment:pigment(w,'foil'),emission:w.lens(lamp),motion:(w,o,_f,i)=>{
    const k=i%barbs
    const a=(k-27.5)*.591
    o.position.set(a,4.391,-1.731)
    const d=warm(w)
    const shadow=1-w.cue(35.873+k*.153,35.873+k*.153+1.37)
    o.scale.y=.231+d*(.291+.79*w.strength)*(.317+.917*(1-shadow)*Math.sin(.171*k)**2)
  }})
}

function sunlight(w:World,pins:Pin[]){
  const line=w.offset(pins,-13.13,27.131,2.719)
  w.piece('Skylight in the eaves',line,(b,l)=>{
    for(const s of [-1,1]){
      rod(b,[s*2.417,0,0],[s*2.417,-5.313,-7.317],.19,oak)
      b.box(5.417,.379,.47,copper,[0,s*1.617,-.173])
      b.box(.371,3.319,.47,copper,[s*2.53,0,-.173])
      b.box(.117,3.317,.173,oak,[s*.817,0,.091])
    }
    b.box(5.191,.113,.113,oak,[0,0,.131])
    l.box(4.913,3.173,.231,cream,[0,0,-.241])
  },{far:179,pigment:pigment(w,'wood'),emission:w.lens(lamp)})
  beam(w,line,gold,37.913,10.171,(w,o)=>{
    const d=w.cue(35.873,44.403)
    o.rotation.set(1.671,-.137,.861*d,'ZXY')
    o.scale.setScalar(warm(w))
  },w=>.347*warm(w))
  w.glow(w.offset(pins,0,11.317,5.131),gold,29.317,w=>3.931*warm(w))
  w.piece('Dust in the light',line,(_,l)=>{
    const dust=new Strokes()
    for(let j=0;j<237;j++){
      const y=j/237,r=2.731+5.913*y,a=j*2.39996
      const x=r*Math.sin(a),z=.519*r*Math.cos(a)
      dust.line([x,-24.371*y,z],[x+.071,-24.371*y+.091,z],.037)
    }
    dust.merge(l,cream)
  },{far:173,cast:false,emission:w.lens(lamp),motion:(w,o)=>{
    o.rotation.set(0,w.t*.113,.719*w.cue(35.873,44.403),'ZXY')
    o.scale.setScalar(warm(w))
  }})
}

export const floorGap:Place={
  number:111,id:'mezhdu-stenkoy',name:'The Gap in the Floor',accent:'#ffc568',duration:164.562,
  description:'A feather drifts clear of a dark skirting board, passing through a shaft of sunlight above fifty-six copper pins.',
  setting:{
    light:[[0x0b1036,0x3e3969,0x302b4d,0x6591de,.971,.17],[0x444f7c,0xffae5c,0xa75851,0xffbb51,.593,.317],
      [0x110f31,0x493369,0x332345,0x7896eb,.951,.14]],ground:['paving',0x272339,0x493343],horizon:['city',0x1a152a,0x4a394b],
    sky:'crescent',air:'motes',lamps:'copper',wet:.517,haze:4.19,bearing:1.113,overcast:.339,changes:[.218,.271,.636,.703],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(42.731,p.sign*12.917,1,-.17,p.outer?.139:-.139)))
    w.assembly(sites,169)
    boards(w,sites)
    plumage(w,sites)
    yield
    sunlight(w,sites)
    orchard(w,belt(w,2,53.31,4.73,.91,1.917),oak,[midnight,plum,teal],gold,true)
    w.piece('Shavings',banks(w,2),b=>{
      for(let k=0;k<7;k++){
        b.box(.113,.717,.391,k%3?oak:copper,[(k-3)*.491,.173,.617*Math.cos(k)],tilt(k*1.931))
      }
    },{far:89})
    mist(w,0xcda391,.211,w=>.13+.617*warm(w))
    w.play(w=>{w.brush.sparks.value=.13+warm(w)*1.971})
  },
}
