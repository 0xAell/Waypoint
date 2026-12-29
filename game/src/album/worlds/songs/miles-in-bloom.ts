import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,orchard} from '../flora'
import {hoop,rod,stem,Strokes} from '../forms'
import {clusters,rose} from '../garden'
import {pigment} from '../pigment'
import {festoon,guitar,microphone} from '../stage'
import {tau,type Pin,type Place,type V,type World} from '../world'

const rosewood=0x813935,leaf=0x288365,coral=0xff3849,plum=0x431d3a,caramel=0xf1a243,cream=0xffd78c
const apart=(w:World)=>w.cue(174.37,186.51)*(1-w.cue(201.17,212.93))+.97*w.cue(249.81,258.13)*(1-w.cue(273.41,288.1))
const golden=(w:World)=>w.cue(99.49,108.31)*(1-w.cue(151.91,172.67))+w.cue(224.17,242.33)
const pulse=(w:World)=>.87+.541*golden(w)+.419*w.strength

function cords(w:World,pins:Pin[]){
  for(const side of [-1,1]){
    w.piece('A heart drawn in three strands',pins,(b,l)=>{
      for(let j=0;j<3;j++){
        const c=j===0?coral:j===1?cream:0xe178ae
        const weave=(t:number):V=>{
          const a=t*Math.PI
          const braid=2.411*j+36.31*t
          const x=7.61*Math.sin(a)**3
          const y=6.47*Math.cos(a)-2.513*Math.cos(2*a)-1.131*Math.cos(3*a)-.47*Math.cos(4*a)
          return [side*(x+.21*Math.sin(braid)),y+.34*Math.cos(braid),.341*Math.sin(braid)]
        }
        stem(l,c,weave,.106,77,5,1.81)
      }
      const buds=new Strokes()
      for(let i=0;i<14;i++){
        const a=i*Math.PI/14
        const x=side*7.61*Math.sin(a)**3
        const y=6.47*Math.cos(a)-2.513*Math.cos(2*a)-1.131*Math.cos(3*a)-.47*Math.cos(4*a)
        buds.face([x,y,.13],[x+side*1.23,y+.531,.71],[x+side*.83,y+.047,.47])
        if(i%3===1)rose(b,[x,y,.153],.689,0xe53257,.631*a)
      }
      buds.merge(b,leaf,1.37)
    },{far:206,emission:w.lens(pulse),motion:(w,o)=>{
      const a=apart(w)
      o.position.set(3.881*a*side,10.789+.319*Math.sin(.93*w.t),-4.91)
      o.rotation.z=-.27*a*side
      o.rotation.y=side*(.19+.217*Math.sin(.37*w.t))
    }})
  }
  halos(w,w.offset(pins,0,10.39,-3.81),0xff7244,31,19,.44,w=>.39+.681*golden(w))
}

function trio(w:World,pins:Pin[]){
  w.piece('Garden stage',pins,(b,l)=>{
    b.cyl(8.949,9.113,1.27,rosewood,[0,.27,0],undefined,32)
    b.cyl(8.917,8.98,.17,0xef9462,[0,.981,0],undefined,32)
    for(let i=0;i<26;i++){
      const a=tau*i/26
      l.ball(.141,cream,[9.061*Math.sin(a),.59,9.061*Math.cos(a)],1,6,2.39)
    }
    for(const x of [-5.371,0,5.371]){
      microphone(b,x-.511,1.053,4.071,4.611,.211)
      b.cyl(.831,.813,.291,caramel,[x,2.13,0],undefined,14)
      for(let i=0;i<3;i++){
        const a=tau*i/3
        rod(b,[x+.79*Math.sin(a),.871,.79*Math.cos(a)],[x+.49*Math.sin(a),2.16,.49*Math.cos(a)],.081,plum)
      }
      hoop(b,caramel,x,4.91,-.73,1.73,2.81,.091)
    }
  },{far:184,pigment:pigment(w,'wood'),emission:w.lens(pulse)})
  const guitars=pins.flatMap(p=>[-1,0,1].map(k=>w.offset([p],5.37*k,2.19,.11,k?2.973:3.39)[0]))
  w.piece('Three garden guitars',guitars,(b,l)=>guitar(b,l,0xf8a14e,plum,true),
    {pigment:pigment(w,'wood'),far:156,motion:(w,o,f,i)=>{
      const side=i%3-1
      o.rotation.z=side*(-.219-.091*apart(w))+.063*Math.cos(f+w.t*.79)
      o.position.y=.063+.16*golden(w)
    }})
  w.glow(w.offset(pins,0,4.791,2.91),cream,12.47,w=>1.51*pulse(w))
}

export const milesInBloom:Place={
  number:13,id:'pero-es-locura',name:'Miles in Bloom',accent:'#ff7960',duration:294.104,
  description:'Three braided lights come apart and find each other over a garden stage in bloom.',
  setting:{
    light:[[0x383e75,0xf27d69,0x8f595f,0xffb46a,.661,.219],[0x1d5766,0xffba64,0x9e6051,0xffd75d,.33,.371],
      [0x2b1337,0xdf4155,0x66284e,0xef8b9b,.91,.147]],
    sky:'binary',air:'petals',ground:['garden',0x21463c,0x889249],horizon:['folds',0x342640,0x7e4451],
    lamps:'lantern',wet:.391,haze:3.489,overcast:.27,bearing:-.23,changes:[.274,.39,.57,.733],
  },
  *build(w){
    const gardens=w.row(p=>p.feature()&&p.at(25.691,p.sign*13.61,1,-.23,p.outer?.301:-.301))
    w.assembly(gardens,187)
    cords(w,gardens)
    trio(w,gardens)
    yield
    festoon(w,w.row(p=>p.at(11.891,-p.sign*12.39)),26.71,6.74,[coral,cream,0xff7183,0x79ffdf],pulse)
    clusters(w,banks(w,4),[0xb11846,0xfd9259,0xffbd56,0xf72b6c])
    orchard(w,w.row((p,r)=>p.at(29.411,-p.sign*r.range(12,19),r.range(1.41,2.07),-.21)),rosewood,[0x797335,0x538759,0x385534],0xff7d27)
    yield
    cottages(w,w.row((p,r)=>p.at(r.range(43.13,59.21),r.range(-14,16),r.range(1.44,1.97),-.37)),{
      face:0xe99c62,roof:0xb43627,trim:0x79422b,light:cream,loft:true,power:pulse,
    })
    w.play(w=>{w.brush.sparks.value=.57+apart(w)})
  },
}
