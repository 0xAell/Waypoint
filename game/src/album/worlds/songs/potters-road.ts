import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,belt,forestEdge,orchard,scree} from '../flora'
import {boulder,leaf,rod,stem,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const clay=0xd16b33,red=0x9e4232,lime=0x8ea75a,earth=0x694239,chalk=0xf6e2b7,gold=0xffb84b,blue=0x266d87
const broken=(w:World)=>w.cue(102.51,104.93)
const home=(w:World)=>w.cue(52.73,62.01)*(1-w.cue(87.71,98.31))+w.cue(121.391,131.411)
const leafing=(w:World)=>.41*w.cue(123.19,139.51)+.59*w.cue(169.13,185.31)
const light=(w:World)=>.27+.831*home(w)+.337*w.strength
const count=13
const lip=2.919
const outline=(v:number)=>lip+2.91*Math.sin(3.611*v)+1.131*Math.cos(6.29*v)*v

function vessel(w:World,pins:Pin[]){
  w.piece('Stony path',pins,(b,l)=>{
    b.cyl(4.13,4.61,1.171,earth,[0,-.17,0],undefined,21)
    for(let j=0;j<13;j++){
      const z=4.17+1.171*j,x=5.171*Math.sin(.237*j)
      boulder(b,j%3?0x795646:earth,[x,.13,z],[1.67,.51,1.071],721+j,7)
      if(j%3===1)l.ball(.147,gold,[x-1.23,.619,z],1,7,1.39)
    }
  },{far:141,pigment:pigment(w,'stone'),emission:w.lens(light)})
  const clayPot=Array.from({length:count},(_,j)=>{
    const a=tau*j/count
    return w.offset(pins,lip*Math.sin(a),.471,lip*Math.cos(a),1,a)
  }).flat()
  const crack=(v:number)=>.041*Math.sin(v*21.73)+.017*Math.sin(v*39.91)
  const rim=(u:number,v:number,delta=0):V=>{
    const a=(u-.5)*tau/count+crack(v),r=outline(v)+delta
    return [r*Math.sin(a),v*9.31,r*Math.cos(a)-lip]
  }
  // All thirteen fractured edges meet exactly on the same irregular
  // curve before the break. Each panel rotates around its own foot.
  w.piece('Thirteen clay shards',clayPot,(b,l)=>{
    surface(b,clay,7,33,rim)
    surface(b,red,7,33,(u,v)=>rim(u,v,-.231))
    for(const u of [0,1])surface(b,chalk,1,33,(t,v)=>rim(u,v,-.231*t))
    for(const v of [.03,.31,.413,.721,.919,.997])stem(b,v===.721?blue:chalk,t=>rim(t,v,.023),v>.99?.179:.079,11,5)
    stem(l,gold,t=>rim(.991,t,.03),.039,33,4)
    stem(b,blue,t=>rim(t,.361+.041*Math.cos(4*t*Math.PI),.07),.067,17,6)
    stem(l,chalk,t=>rim(t,.571+.093*Math.sin(2*t*Math.PI),.033),.059,17,6)
  },{far:169,pigment:pigment(w,'stone'),emission:w.lens(light),motion:(w,o,_f,i)=>{
    const j=Math.floor(i/pins.length)
    const t=broken(w),k=.913+.321*Math.sin(2.413*j)
    const wave=Math.sin(Math.PI*t)
    o.rotation.x=k*t+.071*wave
    o.position.set(0,1.393*wave+Math.max(0,k-.77)*t,1.817*t)
  }})
}

function roots(w:World,pins:Pin[]){
  w.piece('The land inside',pins,(b,l)=>{
    b.cyl(1.791,2.491,4.931,earth,[0,6.93,0],undefined,17)
    for(let j=0;j<13;j++){
      const a=j*tau/13,turn=a+.33
      const root=(t:number):V=>{
        const h=t*8.79,x=1.113+2.291*Math.sin(t*Math.PI)+.617*Math.cos(t*7.319+j)
        return [x*Math.sin(a+.47*t),9.317-h,x*Math.cos(a+.47*t)]
      }
      stem(b,earth,root,t=>.171+.419*(1-t),21)
      stem(l,gold,t=>{const [x,y,z]=root(t);return [x+.49*Math.sin(turn),y,z+.49*Math.cos(turn)]},.071,21,5)
      stem(b,earth,t=>[(1.71+3.13*t)*Math.sin(a),9.17+6.61*t,(1.71+3.13*t)*Math.cos(a)],
        t=>.239-.161*t,13)
    }
    twig(b,earth,[0,9.11,0],[0,19.11,0],1.173,.39,11)
    for(const s of [-1,1]){
      twig(b,earth,[0,13.71,0],[s*5.719,18.73,.17],.71,.259,9)
      rod(b,[s*2.19,15.73,0],[s*.91,20.73,.23],.193,earth)
    }
  },{far:197,pigment:pigment(w,'wood'),emission:w.lens(light)})
  const buds=Array.from({length:13},(_,j)=>{
    const a=tau*j/13
    return w.offset(pins,4.839*Math.sin(a),15.73,4.839*Math.cos(a),1,a)
  }).flat()
  w.piece('Thirteen green branches',buds,(b,l)=>{
    for(let j=0;j<9;j++){
      const a=j*2.39997,x=Math.cos(a),z=Math.sin(a)
      leaf(b,j%2?lime:0xb4aa42,[0,.173*j,0],[3.71*x,1.73+.417*j,z*2.91],1.151,.73,.39,6)
      l.ball(.317,j%3?gold:chalk,[2.13*x,1.73+j*.273,1.91*z],1,7)
    }
  },{far:173,emission:w.lens(light),motion:(w,o,f)=>{
    o.scale.setScalar(leafing(w))
    o.rotation.z=.137*Math.cos(.571*w.t+f)
  }})
  halos(w,w.offset(pins,0,6.91,1.97),gold,17.719,13.731,.31,home)
  w.glow(w.offset(pins,0,6.39,6.931),gold,17.31,w=>2.931*light(w))
}
export const pottersRoad:Place={
  number:72,id:'otkuda-ty',name:'The Potter’s Road',accent:'#fcb35e',duration:232.066,
  description:'A clay pot breaks into thirteen pieces under an old tree, exposing golden roots as snow begins to fall.',
  setting:{
    light:[[0x1a254f,0xe49b67,0x806475,0xffbc6c,.717,.171],[0x314477,0x97b8dc,0x647fa3,0xc9d9ff,.783,.37],
      [0x385e8f,0xf7c27d,0xaf9693,0xffcf7d,.461,.131]],ground:['moor',0x54443e,0x887341],horizon:['ridge',0x3c385b,0x5b7393],
    sky:'moon',air:'snow',lamps:'bough',haze:3.191,overcast:.271,bearing:1.291,changes:[.331,.471,.671,.873],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(27.71,p.sign*12.491,1,-.193,p.outer?.149:-.149))
    vessel(w,plots)
    roots(w,plots)
    yield
    cottages(w,w.row((p,r)=>!p.feature()&&p.at(23.97,p.sign*8.73,r.range(.873,1.239),-.39)),{face:chalk,roof:blue,smoke:true,loft:true})
    orchard(w,belt(w,2,49.37,5.31,1.19,3.13),earth,[0xb77947,0xb07b49,0xcb7c42],gold,true)
    forestEdge(w,[0x30493e,0x3a5449,0x546654],19.71)
    scree(w,banks(w,2),[0x786253,earth,0x876457])
    mist(w,0x9ab0bb,.27,w=>.93-.49*home(w))
    w.play(w=>{w.brush.sparks.value=w.cue(104.71,109.13)*(1-.81*leafing(w))})
  },
}
