import {whiteFlight} from '../../heron'
import {Rng,smooth} from '../../../core/math'
import type {Builder} from '../../../core/builder'
import {elevation} from '../../../manhattan/line'
import {halos} from '../air'
import {banks,reeds,willow} from '../flora'
import {drop} from '../ground'
import {mist} from '../mist'
import {leaf,rod,ring,stem,Strokes,wire,loft,boulder} from '../forms'
import {tau,type Pin,type Place,type V,type World} from '../world'

const white=0xfff5c9,straw=0xfad362,saffron=0xffac27,bronze=0x81542f,iron=0x334751

/** Radially stratified seeds. Each is a shaft and a spreading pappus,
 * with a small dark socket ring visible through the down. */
function seedHead(l:Builder,number:number,fine:boolean){
  const rng=new Rng(11638)
  const veils=[new Strokes(),new Strokes(),new Strokes()]
  const stalk=new Strokes()
  const points=new Strokes()
  for(let i=0;i<number;i++){
    const y=1-2*(i+.5)/number
    if(y<-.84)continue
    const a=2.399963*i
    const radius=Math.sqrt(1-y*y)
    const x=radius*Math.cos(a),z=radius*Math.sin(a)
    const r=rng.range(1.83,2.061)
    const anchor:V=[x*.39,y*.39,z*.39]
    const cap:V=[x*r,y*r,z*r]
    const middle:V=[x*(r-.231),y*(r-.231),z*(r-.231)]
    if(!fine)stalk.line(anchor,middle,.009,.53)
    const n=fine?5:7
    for(let j=0;j<n;j++){
      const turn=j*tau/n+i
      const dx=Math.sin(turn)*.219,dz=Math.cos(turn)*.219
      const edge:V=[cap[0]-Math.sin(a)*dx+Math.cos(a)*y*dz,cap[1]-radius*dz,cap[2]+Math.cos(a)*dx+Math.sin(a)*y*dz]
      veils[(i+j)%3].band(middle,edge,[.013*Math.cos(a),.007,.013*Math.sin(a)],.56)
    }
    points.band(cap,[cap[0]+.019,cap[1]+.039,cap[2]+.011],[.026,0,.019],.51)
  }
  stalk.merge(l,0xf2be68,.96)
  veils[0].merge(l,0xfff5d9,1.8)
  veils[1].merge(l,0xffebb3,1.42)
  veils[2].merge(l,0xf9ffff,2.41)
  points.merge(l,white,3.42)
}

function kindle(w:World){
  const early=w.cue(14,22)
  const first=w.cue(32,38)
  const vow=w.cue(58,62)
  const after=w.cue(72,75)
  const close=w.cue(216,241)
  return .58+.17*early+.21*first+.16*vow+.24*after-.28*close+.12*w.strength
}

function flowers(w:World,stems:Pin[]){
  w.piece('Dandelion stems',stems,(b,l)=>{
    stem(b,0x799954,u=>[.67*u*u+.211*Math.sin(u*Math.PI),5.84*u-.42,.09*Math.sin(u*tau)],u=>.123-.051*u,13,7)
    for(let i=0;i<9;i++){
      const a=i*2.3999
      const y=(i%3)*.21
      const h=1.36+.39*Math.cos(a*2)
      leaf(b,i%2?0x537942:0x91aa52,[.018,.01,0],[h*Math.cos(a),y,h*Math.sin(a)],.273,.411,.24*Math.sin(a))
      const x=.67+.41*Math.cos(a),z=.41*Math.sin(a)
      leaf(b,0x647734,[.67,5.21,0],[x,5.039,z],.07,.068)
    }
    b.ball(.279,0x684c23,[.67,5.42,0],1,12)
    l.ball(.309,0xffc13b,[.67,5.49,0],[1,1.17,1],12,2.33)
  },{far:241})
  const heads=w.offset(stems,.67,5.42,0)
  const emission=w.lens(kindle)
  w.piece('Dandelion down',heads,(_,l)=>seedHead(l,178,false),{
    reflect:false,emission,far:208,cast:false,
    motion:(w,o,f)=>{
      o.rotation.y=.037*w.t+.083*Math.sin(.53*w.t+f)
      o.rotation.x=.056*Math.cos(f+w.t*.42)
    },
  })
  const gold=(w:World)=>w.cue(19.66,21.37)*(1-w.cue(231,241))
  w.piece('The flower the water remembers',heads,(_,l)=>{
    for(let i=0;i<47;i++){
      const a=i*2.39996,r=1.84-i*.021
      const root:V=[0,0,0],tip:V=[Math.cos(a)*r,Math.sin(a)*r,.27]
      const base:V=[-.137*Math.sin(a),.137*Math.cos(a),-.016]
      const s=new Strokes()
      s.band(root,tip,base,.34)
      s.merge(l,i%2?saffron:straw,1.39)
    }
    l.ball(.623,0xff882b,[0,0,.11],[1,1,.74],12,1.47)
  },{far:199,reflect:'only',motion:(w,o)=>o.scale.setScalar(gold(w)),emission:w.lens(kindle)})
  w.piece('Silver reflection',heads,(_,l)=>seedHead(l,79,true),{
    far:184,reflect:'only',motion:(w,o)=>o.scale.setScalar(1-gold(w)),emission,
  })
  halos(w,heads,0xffdc74,7.6,7.6,.41,kindle)
  halos(w,heads,0xffc049,1.75,1.75,.64,kindle)
  return heads
}

function crossing(w:World,flowers:Pin[]){
  // At 21 seconds the drifting seed meets the water. The growing rings
  // and the amber water image are independent of the coach's position.
  const start=w.offset(flowers,1.21,5.96,.721)
  const dx=1.71,dz=1.859
  // The drift scales with the flower. The water follows the grade
  // at the landing point, with 11 mm of raised foam at the crest.
  const eyes=w.grade(w.offset(start,dx,0,dz))
  const level=.17-drop(w.setting.ground[0])+.011
  const fall=eyes.map((p,i)=>{
    const hit=p.matrix.elements,origin=start[i].matrix.elements
    hit[13]=elevation(hit[14])+level
    return (hit[13]-origin[13])/origin[5]
  })
  function elapsed(w:World){
    const first=w.seconds-21.17
    if(first<9.1)return first
    return ((first+10.19)%19.29)-10.19
  }
  w.piece('A seed on the wind',start,(b,l)=>{
    const hair=new Strokes()
    for(let i=0;i<21;i++){
      const a=tau*i/21
      hair.line([0,.51,0],[.36*Math.sin(a),.61,.36*Math.cos(a)],.012,.36)
    }
    hair.merge(l,white,2.16)
    rod(b,[0,.01,0],[0,.534,0],.017,0xe0b86b,5)
    l.ball(.061,straw,[0,.061,0],[1,1.72,1],7,1.93)
  },{
    far:105,cast:false,margin:6,
    motion:(w,o,phase,i)=>{
      const t=elapsed(w)
      if(w.reduced||t< -7.5||t>.71){o.scale.setScalar(0);return}
      const f=smooth(-7.5,0,t),sway=Math.sin(Math.PI*f)
      o.position.set(dx*f+Math.sin(phase+8*f)*sway,fall[i]*f,dz*f)
      o.rotation.z=.39*Math.sin(t+phase)
      o.scale.setScalar(.94*smooth(-7.5,-6.3,t)*(1-smooth(.0,.71,t)))
    },
  })
  for(let i=0;i<3;i++){
    const dt=i*.57
    const foam=w.site.material(w.paint.clone())
    foam.transparent=true
    foam.depthWrite=false
    foam.forceSinglePass=true
    w.play(w=>{foam.opacity=.67*(1-smooth(1.29,4.22,elapsed(w)-dt))})
    w.piece('Ripple '+i,eyes,(_,l)=>ring(l,white,0,0,0,1,1,.012,.79,39),{
      far:96,reflect:false,cast:false,emission:foam,
      motion:(w,o)=>{
        const s=elapsed(w)-dt,r=s*.721
        if(w.reduced||s<0||s>4.22)o.scale.setScalar(0)
        else o.scale.set(r,1,r)
      },
    })
  }
}

function landing(w:World){
  const pins=w.row(p=>p.group%3===1&&p.at(11.92,p.sign*8,1))
  w.piece('Lamp keeper’s landing',pins,(b,l)=>{
    for(let i=0;i<23;i++){
      const z=5.5-i*.501
      b.box(3.13,.16,.479,i%3?0x997247:0x815536,[0,.028,z])
      for(const x of [-1.13,1.13])b.cyl(.031,.031,.021,iron,[x,.116,z],undefined,5)
    }
    for(const x of [-1.29,1.29]){
      b.box(.16,.24,11.47,bronze,[x,-.14,0])
      for(const z of [-5.16,-1.81,1.74,5.21]){
        b.cyl(.119,.176,1.97,bronze,[x,.169,z],undefined,8)
        b.cyl(.14,.14,.139,iron,[x,1.04,z],undefined,7)
        if(z<5)wire(b,[x,.97,z],[x,.97,z+3.47],.021,0xb38a51,.291,6)
      }
      b.cyl(.078,.189,.153,iron,[x,1.237,-5.16])
      l.ball(.159,straw,[x,1.43,-5.16],[1,1.63,1],9,1.91)
      b.cone(.25,.229,bronze,[x,1.781,-5.16])
    }
    // One folded oar and a line coiled around the first bollard.
    rod(b,[-.89,.19,-4.28],[.59,.19,-1.34],.047,0xe0b981)
    b.box(.237,.071,.78,0xbb7844,[-.991,.187,-4.58],[0,.462,0])
    for(let i=0;i<3;i++)ring(b,0xf3d6a6,1.29,.154+i*.06,1.74,.31,.33,.031,1,14)
  },{far:142})
}

function lilies(w:World){
  const roots=w.row((p,r)=>Array.from({length:4},(_,j)=>p.at(r.range(9,31),r.range(-23,23),r.range(.57,1.23),-.236,p.phase+j)))
  w.piece('Lilies under the moon',roots,(b,l)=>{
    const rng=new Rng(34437)
    for(let i=0;i<6;i++){
      const x=Math.cos(i*2.399)*rng.range(.4,1.81),z=Math.sin(i*2.399)*rng.range(.4,1.76)
      b.cyl(.43,.382,.036,i%2?0x658550:0x54744b,[x,.021,z],undefined,9)
      if(i%2)continue
      for(let k=0;k<7;k++){
        const a=tau*k/7
        leaf(b,k%2?0xffd4ab:0xefceb1,[x,.045,z],[x+.231*Math.cos(a),.187,z+.231*Math.sin(a)],.091,-.031,.12,3)
      }
      l.ball(.061,0xffce68,[x,.187,z],1,6,1.91)
    }
  },{far:89,cast:false})
  const shore=w.row((p,r)=>p.outer&&p.at(r.range(43,78),r.range(-7,7),r.range(.94,1.27),-.26,p.phase))
  w.piece('Pools below the fen',shore,(b,l)=>{
    boulder(b,0x25392f,[0,-1.2,0],[16.74,2.04,8.6],991,12)
    for(let i=0;i<17;i++){
      const x=Math.sin(i*2.4)*i*.71,z=Math.cos(i*2.4)*i*.41
      const h=1.16+.53*Math.sin(i*4.91)
      loft(b,0x714834,[[-.41,.049,.049,x,z],[h,.041,.041,x,z]],5)
      l.ball(.109,0xffca47,[x,h,z],[1,1.61,1],6,2.28)
    }
  },{far:319,cast:false})
}

export const lanternMarsh:Place={
  number:119,id:'ne-pogasnu',name:'Lantern Marsh',accent:'#ffe190',duration:255.15,
  description:'White dandelions scatter gold on the water as morning climbs the reed beds.',
  setting:{
    light:[
      [0x02051c,0x105755,0x12344e,0xa6c8dd,.94,.173],
      [0x09183a,0x7e5063,0x392c4b,0xffb65d,.91,.207],
      [0x528db5,0xffd195,0x9ebca6,0xffda86,.08,.281],
    ],
    ground:['reed',0x0e3941,0x478269],horizon:['islands',0x153f41,0x4d8864],
    sky:'crescent',lamps:'lantern',air:'seeds',bearing:-.42,haze:3.91,wet:.51,overcast:.143,scale:.67,
    changes:[.087,.431,.756,.946],
  },
  *build(w){
    w.play(w=>{
      w.brush.sparks.value=(.39+.54*w.cue(18,22)+w.arc(.19,.31,.67,.87)*.493)*(1-.51*w.rise(.89,.98))
      w.brush.shine.value=kindle(w)
    })
    const tall=w.row((p,r)=>{
      const phase=p.group%4
      return p.at(r.range(14.93,22.74),p.sign*(phase===1?-15:phase===0?3:19.63),r.range(.91,1.67),0,r.range(-.41,.39))
    })
    const small=w.row((p,r)=>[p.at(r.range(9.86,16.1),r.range(-18,-9),r.range(.29,.61),0,r.range(-1,1)),
      p.at(r.range(18,33),r.range(-5,6),r.range(.29,.73),0,r.range(-1,1))])
    flowers(w,[...tall,...small])
    yield
    crossing(w,tall)
    landing(w)
    yield
    reeds(w,banks(w,5),[0x244d40,0x74884a,0xcba15d],0xb97233)
    reeds(w,banks(w,2,5,18),[0x193e36,0x4e854e,0xaf9e47],0xffd374,true)
    yield
    const trees=w.row((p,r)=>p.group%3!==2?[p.at(r.range(29,39),r.range(-16,12),r.range(.83,1.67),-.21,p.phase),
      p.at(p.outer?56:46,r.range(10.66,19.74),r.range(1.21,2.19),-.23,-p.phase)]:
      p.at(p.outer?72:49,-9.81,r.range(.96,1.21),-.23,-p.phase))
    willow(w,trees,0x4b3024,[0x205040,0x4b7545,0x79984c],0xffc95c)
    yield
    lilies(w)
    yield
    whiteFlight(w)
    mist(w,0x9be8d5,.21)
  }
}
