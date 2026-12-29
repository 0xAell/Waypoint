import type {Object3D} from 'three'
import {halos} from '../air'
import {quill} from '../corvid'
import {flock} from '../flight'
import {banks,belt,conifers,forestEdge,orchard} from '../flora'
import {boulder,rod,stem,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const chalk=0xfff1cf,snow=0xeaf6ff,blue=0x90c0e3,clay=0x824034,twigBrown=0xb0693c,night=0x161328,red=0xd52f40,amber=0xfabc53
const crack=(w:World)=>w.cue(22.67,32.73)
const hatch=(w:World)=>w.cue(44.41,52.93)
const fly=(w:World)=>w.cue(99.73,108.81)*(1-.571*w.cue(141.61,159.71))
const accept=(w:World)=>w.cue(109.11,114.61)
const shade=(w:World)=>w.cue(104.39,108.91)*(1-w.cue(120.47,123.71))
const song=(w:World)=>w.cue(64.61,70.91)*(1-w.cue(91.61,99.13))+w.cue(124.71,129.17)*(1-w.cue(150.51,161.71))
function woven(w:World,pins:Pin[]){
  w.piece('Woven nest',pins,b=>{
    for(const s of [-1,1]){
      boulder(b,clay,[s*3.713,-.417,.19],[4.931,1.31,4.171],147+s,9)
      twig(b,chalk,[s*3.39,-.47,0],[s*5.131,5.71,.19],1.119,.841,9)
      twig(b,chalk,[s*4.13,1.891,.11],[s*7.79,6.31,1.17],.651,.317,7)
      for(let j=0;j<7;j++){
        const x=s*(3.61+.191*j),y=.39+.639*j
        rod(b,[x-.417,y,.981],[x+.37,y+.113,1.09],.093,night)
      }
    }
    b.ball(1,clay,[0,4.39,-.13],[7.91,1.731,6.13],17)
    for(let j=0;j<11;j++)stem(b,j%2?twigBrown:0xa0653d,t=>{
      const a=tau*t,r=5.417+j*.319+.271*Math.sin(21*a+j)
      return [r*Math.sin(a),3.47+.349*j+.317*Math.cos(7*a+j),r*.817*Math.cos(a)]
    },.193,91,5)
    for(let i=0;i<31;i++){
      const a=i*tau/31,x=Math.sin(a),z=Math.cos(a)
      twig(b,i%3?clay:twigBrown,[x*4.731,3.191,z*4.19],[x*9.417,7.719,z*7.391],.217,.091,6)
    }
  },{far:187,pigment:pigment(w,'wood')})
  for(const s of [-1,1])w.piece('Chalk shell '+s,w.offset(pins,0,10.13,0),(b,l)=>{
    function shell(u:number,v:number):V{
      const a=Math.PI*(s<0?1+u:u)+.317*Math.sin(13*Math.PI*v)
      const r=(4.73-.971*v)*Math.sin(v*Math.PI)
      return [r*Math.sin(a),-5.071*Math.cos(v*Math.PI),r*Math.cos(a)]
    }
    surface(b,chalk,23,39,shell)
    for(const u of [0,1])stem(l,amber,t=>shell(u,t),.079,53,5)
    for(let j=0;j<15;j++){
      const p=shell(.231+.37*(1+Math.sin(j*7.131)),.193+.031*j)
      b.ball(.067+.079*Math.abs(Math.sin(j*1.91)),0xb69077,p,1,6)
    }
  },{far:163,pigment:pigment(w,'foil'),emission:w.lens(w=>.49+1.391*crack(w)),margin:9,motion:(w,o)=>{
    const u=hatch(w)
    o.position.set(s*(.131*crack(w)+5.917*u),-2.171*u,-.731*u)
    o.rotation.z=-s*.971*u
  }})
  halos(w,w.offset(pins,0,9.79,0),amber,17,17,.31,w=>crack(w)*(1-hatch(w)))
}
function chick(w:World,pins:Pin[]){
  const body=(w:World,o:Object3D,f:number)=>{
    const u=fly(w)
    o.position.set(3.71*u*Math.sin(.271*w.t+f),8.413+7.913*u+.431*u*Math.sin(.67*w.t+f),1.171*u)
    o.rotation.set(.093*u,.739+.391*Math.sin(.43*w.t+f),u*.163*Math.cos(.191*w.t+f),'YXZ')
    o.scale.setScalar(.873*hatch(w))
  }
  const head=(w:World,o:Object3D,f:number)=>{
    body(w,o,f)
    o.translateY(1.931).translateZ(1.17).rotateX(-.277*song(w)+.113*Math.sin(.79*w.t+f))
  }
  w.piece('White down',pins,b=>{
    b.ball(2.131,chalk,[0,0,0],[.93,1.127,1.217],17)
    for(let j=-4;j<5;j++)quill(b,[j*.17,.539,-1.171],[j*.491,-.63,-5.17],.619,.137,snow,blue)
    for(let j=-4;j<5;j++)twig(b,chalk,[j*.371,.17,1.717],[j*.419,-1.913,1.391],.411,.047,7)
  },{far:173,margin:17,motion:body})
  w.piece('White chick',pins,(b,l)=>{
    b.ball(1.717,snow,[0,.791,.47],[1.069,1.041,1.119],19)
    for(const s of [-1,1]){
      b.ball(.479,night,[s*1.119,1.131,1.793],1,13)
      l.ball(.113,chalk,[s*1.191,1.317,2.193],1,7)
      for(let j=0;j<4;j++)twig(b,snow,[s*.73,2.271,0],[s*(.871-.271*j),2.71+.17*j,-.731],.27,.047)
    }
    twig(b,night,[0,.61,1.317],[0,.39,4.071],.717,.071,11)
  },{far:171,margin:17,motion:head})
  w.piece('Little beak',pins,b=>{
    twig(b,amber,[0,0,0],[0,-.11,2.261],.419,.031,11)
  },{far:143,margin:17,motion:(w,o,f)=>{
    head(w,o,f)
    o.translateY(.137).translateZ(1.637)
    o.rotateX(.319*song(w)*(.631+.369*Math.cos(w.t*2.317)))
  }})
  const feathers=pigment(w,'foil')
  w.play(w=>{feathers.color.setHex(chalk).lerp(w.accent,shade(w))})
  for(const s of [-1,1])w.piece('Fledgling wing '+s,pins,b=>{
    b.ball(1.131,snow,[s*1.217,0,-.17],[1.671,.581,1.217],11)
    for(let j=0;j<11;j++){
      const a=j/10
      quill(b,[s*(.331+1.619*a),0,1.17-1.731*a],[s*(7.717-3.719*a*a),.39-.717*a,1.319-5.731*a],.913,.491,snow,blue)
    }
  },{far:167,margin:17,pigment:feathers,motion:(w,o,f)=>{
    body(w,o,f)
    const u=fly(w)
    o.translateX(s*1.39).translateY(.419)
    o.rotateY(s*(1.39-1.19*u)).rotateZ(s*(-.37+u*(.71+.431*Math.sin(w.t*2.61+f))))
  }})
  w.glow(w.offset(pins,0,13.13,6.313),0xffe7ac,14.71,w=>1.937*hatch(w))
}
export const chalkNest:Place={
  number:53,id:'white-crows',name:'The Chalk Nest',accent:'#ef5066',duration:169.693,
  description:'A white chick breaks a speckled egg in a woven birch nest and rises to meet a pale flock.',
  setting:{
    light:[[0x251530,0xc24c48,0x844657,0xff9b49,.839,.123],[0x2f244c,0xca5976,0x874868,0xff9167,.79,.231],
      [0x3f638b,0xe6bcc6,0x917880,0xffda99,.38,.311]],
    sky:'moon',air:'seeds',lamps:'bough',ground:['garden',0x293847,0x7a563e],horizon:['forest',0x20263b,0x49435c],
    wet:.689,haze:3.913,bearing:1.217,changes:[.221,.363,.613,.749],
  },
  *build(w){
    const nests=w.row(p=>p.feature()&&p.at(26.337,p.sign*12.77,1,-.217,p.outer?.113:-.113))
    w.assembly(nests,173)
    woven(w,nests)
    chick(w,nests)
    yield
    const woods=[0x232635,0x683539,0x96574b]
    forestEdge(w,woods,21.71)
    conifers(w,belt(w,2,43.13,5.31,.913,1.47),woods)
    orchard(w,banks(w,1,1.37,3.71),chalk,woods,red,true)
    const high=w.row(p=>p.feature()&&p.at(39.17,-p.sign*13.13,1,19.93))
    flock(w,high,{body:night,wing:night,tip:night,size:2.17,count:9,show:w=>1-accept(w)})
    flock(w,high,{body:chalk,wing:snow,tip:blue,size:2.79,count:11,show:accept,rise:w=>-.719*accept(w)})
    mist(w,0xf39181,.273,w=>1-accept(w))
  },
}
