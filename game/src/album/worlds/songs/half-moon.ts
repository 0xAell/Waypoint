import * as T from 'three'
import {halos} from '../air'
import {firepit,grassShoulder} from '../camp'
import {scarf,silk} from '../fabric'
import {flock} from '../flight'
import {banks,belt,forestEdge,leaves,orchard} from '../flora'
import {boulder,hoop,rod,stem,surface} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const turquoise=0x16ebe7,ivory=0xffecb9,leavesPaint=[0x1c4039,0x29583d,0x72884c],bark=0x3d2631
const separate=(w:World)=>.57*w.cue(23.41,31.961)*(1-w.cue(63.1,72.96))+.71*w.cue(73.98,81.04)*(1-w.cue(102.91,111.71))+
  w.cue(122.76,132)
const wave=(w:World)=>w.cue(112.61,118.19)
const warmth=(w:World)=>.37+1.04*(1-w.cue(35.3,61.51))+.73*w.cue(103.61,122.1)*(1-w.cue(129.2,163.93))

function moon(w:World,at:Pin[]){
  const disk=w.lens(w=>1.17+.43*separate(w))
  const compile=disk.onBeforeCompile
  disk.customProgramCacheKey=()=>'night-album-harvest'
  disk.onBeforeCompile=(shader,r)=>{
    compile.call(disk,shader,r)
    Object.assign(shader.uniforms,w.brush)
    const seed='varying vec3 limestone;\n'
    shader.vertexShader=seed+shader.vertexShader.replace('#include <project_vertex>',`
      limestone=position;
      #include <project_vertex>
    `)
    shader.fragmentShader=seed+'uniform sampler2D field;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 p=limestone.xy+.357*limestone.z;
      vec4 ore=texture2D(field,p*.043);
      vec4 sea=texture2D(field,p*.139+ore.gr*.21);
      float weather=.47*ore.g+.21*ore.r+.32*sea.b;
      float terrain=.47+.76*smoothstep(.29,.61,weather);
      float limb=.79+.23*smoothstep(.0,5.,limestone.z);
      outgoingLight*=terrain*limb;
      #include <opaque_fragment>
    `)
  }
  for(const s of [-1,1]){
    w.piece(s<0?'Moon set aside':'Moon left behind',at,(_,l)=>{
      surface(l,ivory,29,22,(u,v)=>{
        const a=tau*u,b=v*Math.PI*.5
        return [s*7.17*Math.sin(b),7.17*Math.sin(a)*Math.cos(b),5.371*Math.cos(a)*Math.cos(b)]
      })
      surface(l,turquoise,29,2,(u,v)=>[0,v*7.17*Math.sin(u*tau),v*5.371*Math.cos(u*tau)])
      hoop(l,ivory,0,0,0,7.641,7.641,.047,s<0?Math.PI*.5:-Math.PI*.5,Math.PI,1.63,49)
    },{far:124,emission:disk,motion:(w,o)=>{
      o.position.set(s*(.041+3.61*separate(w)),.53*Math.sin(w.t*.261)+.71*s*wave(w),0)
      o.rotation.set(.17*wave(w),s*.23*separate(w),s*.31*separate(w))
    }})
  }
  halos(w,w.offset(at,0,0,5.39),ivory,46,43,.541,w=>.83+.37*separate(w),124)
  w.glow(w.offset(at,0,-6,3.31),0xabe3cd,16.31,w=>.57+.361*wave(w))
}

function farewell(w:World,at:Pin[]){
  w.assembly(at,149)
  w.piece('Two bark stakes',at,b=>{
    for(const s of [-1,1]){
      const x=s*5.713
      rod(b,[x,-.51,0],[x,6.69,0],.234,bark)
      boulder(b,0x323a32,[x,.071,0],[1.34,.849,1.261],71+s,9)
      stem(b,ivory,t=>[x+.24*Math.sin(tau*4*t),5.93+.37*t,.24*Math.cos(tau*4*t)],.064,26,5)
    }
  },{far:163,pigment:pigment(w,'wood')})
  const cloth=silk(w,6.37,w=>.23+1.31*wave(w)+.16*w.strength)
  for(const side of [-1,1]){
    const pins=w.offset(at,5.713*side,6.09,0)
    w.piece('Turquoise half scarf',pins,b=>{
      scarf(b,-side,6.26,1.781,turquoise,0xffd293)
    },{far:143,cast:false,pigment:cloth,motion:(w,o)=>{
      o.rotation.set(.171,.19*side*wave(w),side*(.731-.153*Math.cos(w.t*1.73)-.761*wave(w)))
      o.scale.x=1-.33*separate(w)
    }})
  }
}

export const halfMoon:Place={
  number:7,id:'polovinka',name:'Half Moon Clearing',accent:'#53ebcd',duration:175.013,
  description:'An enormous moon parts over green leaves and two lengths of a turquoise scarf.',
  setting:{
    light:[[0x07111f,0x315454,0x263839,0xffcc83,.951,.189],[0x123458,0xed9b7b,0x79616a,0xffce82,.591,.127],
      [0x090e22,0x38697f,0x224254,0x85e0d3,.917,.211]],
    sky:'aurora',air:'fireflies',ground:['sod',0x102b1c,0x475730],horizon:['forest',0x0b1c28,0x334d41],
    lamps:'bough',wet:.37,overcast:.091,bearing:-.411,haze:4.14,changes:[.281,.409,.631,.839],
  },
  *build(w){
    const glade=w.row(p=>p.feature()&&p.at(24.47,p.sign*14.61,1,-.09,p.outer?.191:-.191))
    moon(w,w.offset(glade,0,13.04,-14.31))
    farewell(w,glade)
    firepit(w,w.offset(glade,0,0,6.47,1.217),warmth)
    yield
    const groves=w.row((p,r)=>[-17,-9,p.feature()?-22:16].map(k=>p.at(r.range(16,34),p.sign*k,r.range(1.13,2.13),-.33)))
    orchard(w,groves,bark,leavesPaint)
    forestEdge(w,leavesPaint,19)
    orchard(w,w.row((p,r)=>!p.feature()&&p.at(46.17,p.sign*7.13,r.range(1.77,2.87),-.51)),bark,leavesPaint)
    grassShoulder(w,banks(w,3),leavesPaint,.93)
    leaves(w,belt(w,3,9.86,1.07),leavesPaint)
    yield
    const nests=w.row(p=>p.feature(4,1)&&p.at(29,0,1,11.91))
    flock(w,nests,{body:0xb98261,wing:0xffce81,tip:0x693f39,count:7,size:.83,speed:.86,
      rise:w=>w.cue(59.73,70.71)*6.31})
    mist(w,new T.Color(0x5fb9aa),.279,w=>.43+wave(w),4.79)
    w.play(w=>{w.brush.sparks.value=.47+.681*wave(w)})
  },
}
