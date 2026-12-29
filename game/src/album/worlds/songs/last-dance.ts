import type {Object3D} from 'three'
import {halos} from '../air'
import {banks} from '../flora'
import {ring,rod,stem,surface,twig} from '../forms'
import {interludes} from '../interludes'
import {pigment} from '../pigment'
import {buoys,cleats,skiffs} from '../shore'
import {breaker} from '../surf'
import {rampDistance,tau,turn,up,type Pin,type Place,type V,type World} from '../world'

const paint=0x301f2e,walnut=0x8d4235,black=0x191124,pearl=0xffe9c1,rose=0xda3062,brass=0xf2a34c
const dance=(w:World)=>w.cue(28.9,40.7)*(1-w.cue(154.91,162.31))+.67*w.cue(166.61,174.9)
const surf=(w:World)=>w.cue(78.71,84.17)*(1-w.cue(92.71,102.47))+w.cue(129.71,135.89)*(1-w.cue(144,159.61))
const light=(w:World)=>.381+.81*dance(w)+.49*surf(w)+.171*w.strength

// Integral of smoothstep. The platter decelerates over four seconds,
// stops from 57 to 66 seconds and eases back in from that exact groove.
function time(w:World){
  if(w.reduced)return 1.947
  return w.t-rampDistance(w.t-53.11)+rampDistance(w.t-65.93)
}

/** The pair paddle around a common centre. They slow, turn inwards
 * and just miss touching on the long pause in the record. */
function swans(w:World){
  const pins=w.grade(interludes(w,p=>[17.13+.46*Math.cos(p.phase),p.sign*3.41,.13*Math.sin(p.phase)]))
  const veil=0xffcdba,feather=0xffedcf,blush=0xe68884
  function glide(w:World,o:Object3D,phase:number,side:number){
    const beat=(time(w)-55.11)*.297
    const turn=beat-.93*Math.sin(beat)+.19*Math.cos(phase)
    const close=(.5+.5*Math.cos(beat))**3
    const r=2.56-.653*close
    o.position.set(side*r*Math.cos(turn),0,-side*r*Math.sin(turn))
    o.rotation.y=turn+(side<0?Math.PI:0)+Math.PI*.5*(1+close)
  }
  for(const s of [-1,1]){
    const tone=s<0?feather:blush,shade=s<0?veil:rose
    w.piece(s<0?'Ivory swan':'Rose swan',pins,b=>{
      surface(b,tone,13,10,(u,v)=>{
        const r=.017+Math.max(0,Math.sin(u*Math.PI))**.67
        return [-1.65+u*2.671,.23+.59*(1-u)**3+.56*r*Math.cos(v*tau),.59*r*Math.sin(v*tau)]
      },1.77)
      for(const side of [-1,1]){
        // Four overlapping primaries lift at the stern.
        for(let j=0;j<4;j++)surface(b,j===0?shade:tone,6,2,(u,v)=>{
          const arch=Math.sin(Math.PI*u),edge=(v-.5)*(.13+.31*arch)
          return [.32-(1.51+.144*j)*u,.24+.087*j+.69*u+.31*arch+edge,
            side*(.321-.049*j+.389*arch-.163*u*u-.31*edge)]
        },1.63+.131*j)
      }
      stem(b,tone,t=>[.79+.41*Math.sin(1.61*Math.PI*t)+.89*t**3,.23+2.11*t,0],
        t=>.16+.141*(1-t)**3,19,7,1.91)
      b.ball(.237,tone,[1.271,2.32,0],[1.21,1,.907],9,1.91)
      twig(b,black,[1.41,2.29,0],[1.53,2.237,0],.143,.113,7)
      twig(b,brass,[1.49,2.269,0],[1.799,2.105,0],.119,.044,7,2.17)
      for(const z of [-.164,.164])b.ball(.047,black,[1.397,2.361,z],1,6)
    },{cast:false,motion:(w,o,f)=>{
      glide(w,o,f,s)
      o.rotation.z=.029*Math.sin(time(w)*1.113+f+s)
    }})
  }
  const pairs=pins.flatMap(p=>[p,p])
  w.piece('Paired wakes',pairs,(_,l)=>{
    for(const side of [-1,1])surface(l,veil,11,1,(t,v)=>{
      const width=.079*Math.sin(t*Math.PI)
      return [.317-2.791*t,.031,side*(.547+.47*t*t+.14*Math.sin(t*Math.PI)+v*width)]
    })
  },{cast:false,emission:w.lens(w=>.073+.197*light(w)),motion:(w,o,f,i)=>glide(w,o,f,i%2?1:-1)})
}

function strings(w:World,sites:Pin[]){
  for(const s of [-1,1]){
    const colour=s>0?rose:brass
    w.piece(s>0?'Rose satin':'Sunlight satin',sites,(b,l)=>{
      function point(t:number,u:number):V{
        const a=t*tau*1.059-.579
        const r=1.13+Math.sin(t*Math.PI)*4.71+u*.817*Math.sin(t*8.71)
        const rise=14.31*t+u*(.419+Math.sin(t*3.1415)**.81*1.27)
        return [r*Math.cos(a),.71+rise,r*Math.sin(a)]
      }
      surface(b,colour,81,7,(x,y)=>point(x,y*2-1),1.17)
      for(const r of [-1,1])stem(l,r<0?pearl:colour,t=>point(t,r),.089,79,6,r>0?2.31:.97)
      for(let i=1;i<26;i++)l.ball(.131,pearl,point(i/26,.69),1,5,1.731)
      const p=point(1,0)
      l.ball(.439,pearl,p,1,9,1.39)
    },{pigment:pigment(w,'cloth'),emission:w.lens(light),far:171,margin:13,motion:(w,o)=>{
      const reach=dance(w),t=time(w)
      o.rotation.y=t*.491+(s===1?Math.PI:0)+s*(1-reach)*.831
      o.position.set(s*(1-reach)*3.671,3.13,0)
      o.scale.set(.47+.53*reach,.381+.619*reach,.47+.53*reach)
    }})
  }
  const glint=w.offset(sites,0,11.61,0)
  halos(w,glint,rose,18,17,.239,light)
  w.glow(glint,rose,16.131,w=>3.79*light(w))
}
function deck(w:World,sites:Pin[]){
  w.piece('Walnut record deck',sites,(b,l)=>{
    b.box(23.16,3.393,16.251,paint,[0,.747,0])
    for(let i=0;i<5;i++)b.box(23.31,.379,16.411,i===4?brass:walnut,[0,.64+i*.431,0])
    b.cyl(8.061,8.143,.451,black,[0,2.657,0],undefined,53)
    for(const s of [-1,1]){
      b.box(6.91,1.611,.37,black,[s*6.53,1.49,8.33])
      for(let i=0;i<19;i++)b.box(.151,1.59,.41,brass,[s*6.53-3.181+i*.353,1.49,8.43])
      b.cyl(.831,.811,.591,brass,[s*1.681,1.391,8.291],up,17)
      b.cyl(.677,.673,.413,paint,[s*1.681,1.391,8.661],up,19)
      l.box(.071,.49,.131,pearl,[s*1.681,1.63,8.861])
    }
    l.box(23.39,.091,16.46,brass,[0,2.331,0],undefined,1.371)
    b.cyl(.716,.921,1.276,brass,[9.491,3.061,-5.27],undefined,14)
  },{far:211,pigment:pigment(w,'wood'),emission:w.lens(light)})
  w.piece('Platter and grooves',sites,(b,l)=>{
    b.cyl(7.831,7.831,.213,black,[0,2.941,0],undefined,61)
    b.cyl(2.313,2.313,.039,rose,[0,3.057,0],undefined,27)
    b.cyl(.39,.41,.351,brass,[0,3.171,0],undefined,11)
    for(let i=0;i<11;i++)ring(b,0x563347,0,3.051,0,2.73+i*.483,2.73+i*.483,.034,1,43)
    for(let i=0;i<41;i++){
      const a=i*tau/41
      l.box(.127,.111,.39,pearl,[7.831*Math.sin(a),2.959,7.831*Math.cos(a)],turn(a))
    }
  },{far:157,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.y=time(w)*.491}})
  w.piece('Returning pickup',w.offset(sites,9.491,3.791,-5.27),(b,l)=>{
    rod(b,[0,0,-1.671],[0,0,6.691],.193,pearl,9)
    b.cyl(.51,.51,1.083,paint,[0,0,-1.311],up,13)
    b.box(1.071,.573,1.49,brass,[0,-.149,6.87])
    b.cyl(.19,.041,.33,paint,[0,-.583,7.13])
    l.box(.883,.139,.311,rose,[0,-.237,7.59])
  },{far:157,motion:(w,o)=>{
    o.rotation.y=-.347-.471*w.cue(5,159.61)+.471*w.cue(162.31,166.91)
    o.rotation.x=-.171*w.cue(159.74,162.31)*(1-w.cue(167,170.31))
  }})
}

export const lastDance:Place={
  number:39,id:'tolko-lyubov',name:'The Last Dance',accent:'#ffb893',duration:184.777,
  description:'Two lengths of satin waltz over a record deck at sea, pausing in a single groove.',
  setting:{
    light:[[0x1a1229,0x93505a,0x673957,0xffb397,.837,.113],[0x152555,0x4571ae,0x465d87,0xffc57a,.877,.26],
      [0x16142d,0xe74360,0x743852,0xffaf74,.849,.113]],
    ground:['sea',0x191b4c,0xa96291],horizon:['sound',0x172841,0x665470],air:'spray',lamps:'dock',sky:'moon',
    wet:.941,haze:3.519,bearing:1.207,changes:[.151,.403,.729,.91],
  },
  *build(w){
    const stage=w.row(p=>p.feature()&&p.at(24.73,p.sign*13.791,1,-.181,p.outer?.147:-.147))
    w.assembly(stage,173)
    deck(w,stage)
    strings(w,stage)
    yield
    const crests=w.row((p,r)=>p.at(p.feature()?42.71:r.range(23.391,31.84),-p.sign*13.71,r.range(.829,1.341),-.13,p.phase*.079))
    breaker(w,crests,surf,[0x233750,0x33789b,0x67bccc,0xf0d2cd])
    buoys(w,banks(w,1),rose,brass)
    cleats(w,banks(w,1,1.29,-2.17),paint)
    skiffs(w,w.row((p,r)=>!p.feature()&&p.at(18.417,p.sign*14.41,r.range(.89,1.37),-.391,p.phase*.341)),paint,rose,true)
    swans(w)
  }
}
