import {halos} from '../air'
import {banks,belt,orchard} from '../flora'
import {boulder,ring,rod,stem,surface,twig} from '../forms'
import {clusters} from '../garden'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,turn,type Pin,type Place,type V,type World} from '../world'

const brass=0xc78a4a,sand=0xf7ae42,bone=0xebe1c6,ivory=0xffe4b3,ink=0x1e1830,rust=0xaf282d
const H=7.93,R=5.19,r=.139,neck=.413
const dance=(w:World)=>w.cue(31.97,44.61)*(1-w.cue(76.83,84.79))+w.cue(104.93,113.31)*(1-w.cue(141.81,154.13))
const nod=(w:World)=>w.cue(96.91,100.97)*(1-w.cue(104.91,109.31))
const light=(w:World)=>.51+.619*dance(w)+.17*w.strength
const remaining=(w:World)=>1-Math.min(1,Math.max(0,(w.seconds-16.01)/(141.83-16.01)))

// In a tapered vessel, height is not proportional to volume. Equal
// radii on either side of the throat bound complementary quantities.
export const sandRadius=(fraction:number)=>Math.cbrt(r**3+fraction*(R**3-r**3))
const sandHeight=(w:World)=>H*(sandRadius(remaining(w))-r)/(R-r)
function flow(w:World,pins:Pin[]){
  const layer=pigment(w,'stone')
  const cut={value:H}
  w.play(w=>{cut.value=neck+sandHeight(w)})
  const base=layer.onBeforeCompile
  layer.customProgramCacheKey=()=>'album-moving-sand-1'
  layer.onBeforeCompile=(s,renderer)=>{
    base.call(layer,s,renderer)
    s.uniforms.sandLine=cut
    s.fragmentShader='uniform float sandLine;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      if(swatch.y>(swatch.y>0.?sandLine:-sandLine)) discard;
      #include <color_fragment>
    `).replace('#include <opaque_fragment>',/*glsl*/`
      outgoingLight+=.391*diffuseColor.rgb;
      #include <opaque_fragment>
    `)
  }
  w.piece('Sand chambers',pins,b=>{
    for(const s of [-1,1])surface(b,sand,39,1,(u,v)=>{
      const d=r+v*(R-r)
      return [d*Math.cos(u*tau),s*(neck+v*H),d*Math.sin(u*tau)]
    },1.379)
  },{far:193,pigment:layer,cast:false})
  for(const s of [-1,1])w.piece(s>0?'Emptying surface':'Filling surface',pins,b=>{
    b.cyl(1,1,.051,ivory,[0,0,0],undefined,41)
  },{far:179,cast:false,motion:(w,o)=>{
    const radius=sandRadius(remaining(w))
    o.scale.set(radius,1,radius)
    o.position.y=s*(neck+sandHeight(w))
  }})
  const count=51
  w.piece('Last grains',pins.flatMap(p=>Array(count).fill(p)),(_,l)=>{
    l.ball(.087,ivory,[0,0,0],1,5,1.379)
  },{far:131,cast:false,motion:(w,o,_f,i)=>{
    const j=i%count,t=(w.t*1.171+j/count)%1
    const d=.103+.11*t*t
    o.position.set(d*Math.cos(j*7.913),neck-(2*neck+sandHeight(w))*t*t,d*Math.sin(j*7.913))
    o.scale.setScalar(w.cue(15.91,16.63)*(1-w.cue(141.41,142.31)))
  }})
}
function vessel(w:World,pins:Pin[]){
  w.piece('Brass hourglass',pins,(b,l)=>{
    for(const s of [-1,1]){
      b.cyl(6.93,7.119,.719,ink,[0,s*8.731,0],undefined,37)
      for(const y of [8.379,8.917])ring(b,brass,0,y*s,0,6.919,6.919,.231,1,51)
      ring(l,ivory,0,s*8.31,0,5.419,5.419,.093,1,41)
      for(let j=0;j<13;j++){
        const a=j*tau/13,x=Math.cos(a),z=Math.sin(a)
        twig(b,brass,[x*.31,s*.31,z*.31],[x*5.431,s*8.381,z*5.431],.053,.093,7)
        b.ball(.417,brass,[6.41*x,s*9.291,6.41*z],1,9)
      }
    }
    for(let j=0;j<4;j++){
      const a=tau*j/4+.741,x=6.591*Math.cos(a),z=6.591*Math.sin(a)
      rod(b,[x,8.411,z],[x,-8.411,z],.191,brass,9)
      for(const h of [-7.31,0,7.31])brilliant(l,sand,[x,h,z],[.519,.791,.521],7)
    }
    ring(b,brass,0,0,0,.431,.431,.193,1,13)
  },{far:203,pigment:pigment(w,'foil'),emission:w.lens(light)})
  w.piece('Two lines of dance steps',pins,b=>{
    for(let j=0;j<38;j++){
      const a=tau*j/38
      for(const s of [-1,1]){
        const r=10.91+s*1.131+(j%2?.313:-.313)
        const x=Math.cos(a),z=Math.sin(a)
        b.box(.911,.117,.347,s>0?rust:ink,[r*x,-9.37,r*z],turn(-a-1.571))
        b.box(.331,.131,.317,s>0?rust:ink,[r*x-.717*z,-9.37,r*z+.717*x],turn(-a-1.571))
      }
    }
    b.cyl(13.17,13.713,1.717,brass,[0,-10.271,0],undefined,49)
  },{far:157,pigment:pigment(w,'stone')})
}
function hand(w:World,pins:Pin[],s:number){
  w.piece('Waltzing glove '+s,pins,(b,l)=>{
    for(const d of [-1,1])twig(b,bone,[s*(13.171+d*.391),-9.431,d*.27],[s*(11.171+d*.417),-2.41,d*.431],.511,.363,7)
    b.ball(.781,brass,[s*11.173,-2.391,0],[1.213,.673,1.17],11)
    for(let j=0;j<5;j++){
      const z=(j-2)*.891
      const h=j===4?1.179:2.137+.617*Math.sin(j*1.19)
      const chain:V[]=[[s*11.171,-2.41,z*.33],[s*(9.717+.117*j),.731,z],
        [s*8.731,h,z*1.181],[s*7.419,h+.171,z*1.193],[s*6.69,h-.71,z*1.21]]
      for(let k=1;k<chain.length;k++){
        twig(b,bone,chain[k-1],chain[k],.271-.023*k,.213-.019*k,8)
        b.ball(.291-.019*k,bone,chain[k],1,7)
      }
    }
    ring(b,ink,11.171*s,-2.41,0,1.119,1.619,.171)
    brilliant(l,rust,[s*10.91,-2.413,1.731],[.671,.471,.491],9)
    stem(b,brass,t=>[s*(12.731-1.37*t)+1.071*Math.cos(t*13.71),-8.371+t*5.731,1.071*Math.sin(t*13.71)],.139,37)
    boulder(b,ink,[s*12.31,-9.319,.11],[2.791,1.139,2.13],673+s,9)
  },{far:179,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.rotation.y=.371*Math.sin(.391*w.t)*dance(w)+Math.PI*nod(w)
    o.position.y=.47*nod(w)+.139*Math.sin(.491*w.t+s)*dance(w)
  }})
}
export const lastGrain:Place={
  number:56,id:'dance-macabre',name:'The Last Grain',accent:'#ffc669',duration:174.915,
  description:'Two ivory hands turn around a brass hourglass as its final grains fall between them.',
  setting:{
    light:[[0x2b1531,0x9b3b55,0x5b334d,0xffb453,.891,.119],[0x171633,0x763253,0x462748,0xff9441,.919,.189],
      [0x0f192b,0x4a5b75,0x384a69,0x8be7ff,.953,.207]],
    sky:'moon',air:'leaves',lamps:'gas',ground:['sand',0x512a35,0x875645],horizon:['folds',0x30223a,0x644050],
    wet:.617,haze:4.37,bearing:1.213,changes:[.191,.317,.639,.831],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(27.717,p.sign*12.631,1,9.377,p.outer?.113:-.113))
    vessel(w,pins)
    flow(w,pins)
    for(const s of [-1,1])hand(w,pins,s)
    halos(w,pins,sand,17,21,.239,light)
    w.glow(w.offset(pins,0,3.71,5.171),0xffb067,17.71,light)
    yield
    clusters(w,banks(w,2),[rust,0xfd7145,0xb75e39])
    orchard(w,belt(w,2,44.71,6.13,1.119,2.11),ink,[0x943443,0x752f4b,0xb25129],undefined,true)
    mist(w,0xb97399,.417,w=>.39+.63*nod(w))
  },
}
