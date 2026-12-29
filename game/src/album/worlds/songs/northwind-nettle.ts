import * as T from 'three'
import {halos} from '../air'
import {banks,belt,conifers,reeds} from '../flora'
import {boulder,leaf,stem,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const blue=0x27445b,teal=0x2b7375,leafGreen=0x288067,green=0x84ad77,white=0xd8f9f8
const frost=0x8addff,rose=0xdb3a58,coral=0xff745f
const melt=(w:World)=>w.cue(146.819,150.391)
const bloom=(w:World)=>w.cue(89.61,95.971)
const gust=(w:World)=>.091+.69*w.cue(9.73,20.81)*(1-w.cue(24.13,36.19))+
  .913*w.cue(45.19,49.97)*(1-w.cue(65.13,73.17))+.713*w.cue(96.91,99.49)*(1-w.cue(113.81,130.31))+
  .29*w.cue(151.91,157.31)*(1-w.cue(171.71,184.93))
const radiance=(w:World)=>.617+.671*bloom(w)+.217*w.strength
const segments=23,length=.931,trichomes=61
const height=(i:number)=>.717-.371*i/segments

/** A chain of rigid internodes carries the stinging hairs and the
 * paired leaves. Bend changes their direction and preserves length. */
function axis(w:World,pins:Pin[]){
  const chain=Array.from({length:segments+1},()=>new T.Object3D())
  const force=new T.Euler()
  w.play(w=>{
    const k=gust(w)
    chain[0].position.y=.071
    for(let i=0;i<segments;i++){
      const t=(i+.5)/segments,phase=w.t*1.479-3.317*t
      const twist=.173*Math.sin(phase)+.091*Math.cos(1.371*phase)
      const lean=.097+k*(.917+.31*Math.sin(phase)+.117*Math.sin(2.31*phase))
      const p=chain[i]
      p.quaternion.setFromEuler(force.set(t*twist,0,-t*lean-.119*Math.sin(9.317*t+w.t*.391),'ZXY'))
      chain[i+1].position.set(0,length,0).applyQuaternion(p.quaternion).add(p.position)
    }
    chain[segments].quaternion.copy(chain[segments-1].quaternion)
  })
  const paint=pigment(w,'wood')
  const glaze=new T.Color(frost),sap=new T.Color(0xb4e494)
  w.play(w=>paint.color.copy(glaze).lerp(sap,melt(w)))
  w.piece('Nettle internodes',pins.flatMap(p=>Array(segments).fill(p)),(b,l)=>{
    b.cyl(.993,1,1,teal,[0,.5,0],undefined,13)
    b.ball(1,green,[0,0,0],[1,.39,1],11)
    for(let j=0;j<7;j++){
      const a=j*tau/7
      twig(l,j%3?frost:coral,[Math.cos(a),0,Math.sin(a)],[Math.cos(a),1,Math.sin(a)],.043,.031,5)
    }
  },{far:179,pigment:paint,emission:w.lens(w=>.57+.171*gust(w)),motion:(_w,o,_f,i)=>{
    const j=i%segments,p=chain[j]
    o.position.copy(p.position)
    o.quaternion.copy(p.quaternion)
    o.scale.set(height(j),length,height(j))
  }})
  w.piece('Sixty-one stinging hairs',pins.flatMap(p=>Array(trichomes).fill(p)),(b,l)=>{
    twig(b,green,[0,0,0],[1.61,.973,0],.23,.043,7)
    twig(l,white,[1.51,.913,0],[1.913,1.171,0],.093,.011,7)
  },{far:179,pigment:paint,emission:w.lens(w=>.91+.719*gust(w)),motion:(w,o,_f,i)=>{
    const j=i%trichomes,n=1+Math.floor(j/3),p=chain[n]
    o.position.copy(p.position)
    o.quaternion.copy(p.quaternion)
    o.translateY(length*(j%3+.39)/3)
    o.rotateY(.911*n+tau*j/3)
    o.translateX(height(n)*.907)
    o.scale.setScalar((1-melt(w))*(.731+.193*Math.sin(j)))
  }})
  return chain
}

function leaves(w:World,pins:Pin[],chain:T.Object3D[]){
  const foliage=pigment(w,'cloth')
  const ice=new T.Color(0xb1d1ff),summer=new T.Color(0xc5f177)
  w.play(w=>foliage.color.copy(ice).lerp(summer,melt(w)))
  const pairs=7,sections=39
  const shape=(u:number,t:number):V=>{
    const width=Math.sin(Math.PI*u)**.719*(1.23-.39*u)
    const teeth=.819+.181*Math.abs(2*((11*u)%1)-1)
    const offset=(2*t-1)*3.117*width*teeth
    const x=1.719+7.917*u-.317*Math.abs(offset)
    const y=.317+1.731*width-.131*Math.abs(offset)-1.119*u*u
    const z=offset+.071*u
    return [x,y,z]
  }
  const blades=pins.flatMap(p=>Array(2*pairs).fill(p))
  function bend(w:World,o:T.Object3D,j:number){
    const k=Math.floor(j/2),s=j%2?1:-1
    const n=4+k*3,p=chain[n],t=w.t*1.371-k*.31
    o.position.copy(p.position)
    o.quaternion.copy(p.quaternion)
    o.rotateY((k%2?.91:-.37)+(s>0?0:Math.PI)+.139*Math.sin(t))
    o.rotateX(-.713*s+.173*Math.sin(t*2.39))
    o.rotateZ(.171*(k-3)-s*(.071+.137*Math.cos(t))*gust(w)+.079*melt(w))
    o.scale.setScalar(.53+.53*Math.sin(Math.PI*(.093+.141*k)))
  }
  w.piece('Opposite serrated leaves',blades,(b,l)=>{
    stem(b,teal,t=>[2.319*t,.431*t,.071*t],.137,11,6)
    surface(b,leafGreen,66,9,shape,1.79)
    stem(l,green,t=>shape(t,.5),t=>.091-.077*t,sections,6)
    for(let j=0;j<11;j++)for(const u of [0,1]){
      const end=(j+.917)/11
      stem(l,j%3?frost:green,t=>shape(end-.081*(1-t),.5+(u-.5)*t),t=>.039-.019*t,11,4,.97)
    }
  },{far:179,pigment:foliage,emission:w.lens(w=>.417+.513*gust(w)),motion:(w,o,_f,i)=>bend(w,o,i%(2*pairs))})

  // Each crystal slips down the raised midrib as the thaw reaches it.
  // Interpolate the actual segments, including the steep final bend.
  const vein=Array.from({length:sections+1},(_,i)=>shape(i/sections,.5))
  w.piece('Rime on the midribs',blades,(_,l)=>{
    l.ball(.123,white,[0,.057,0],[1,.71,1],6,1.317)
    for(let k=0;k<6;k++){
      const a=tau*k/6,x=Math.cos(a),z=Math.sin(a)
      twig(l,white,[0,.057,0],[.341*x,.097,.341*z],.057,.023,5,1.31)
      for(const s of [-1,1])twig(l,frost,[.181*x,.079,.181*z],
        [.239*x-s*.091*z,.117,.239*z+s*.091*x],.041,.013,4,1.31)
    }
  },{far:179,cast:false,emission:w.lens(w=>.971+.331*gust(w)),motion:(w,o,_f,i)=>{
    const j=i%(2*pairs)
    bend(w,o,j)
    const delay=(5*j%14)*.101,start=146.819+delay
    const slip=w.cue(start,start+1.791)
    const a=sections*(1-(.317+.063*Math.sin(j*3.41))*(1-slip))
    const k=Math.min(sections-1,Math.floor(a)),t=a-k
    const p=vein[k],q=vein[k+1],size=o.scale.x
    o.translateX(size*(p[0]+t*(q[0]-p[0])))
    o.translateY(size*(p[1]+t*(q[1]-p[1])))
    o.translateZ(size*(p[2]+t*(q[2]-p[2])))
    o.rotateZ(Math.atan2(q[1]-p[1],q[0]-p[0]))
    o.rotateY(j*1.971+.717*slip)
    o.scale.multiplyScalar(w.cue(9.73,20.81)*(1-w.cue(start+1.413,start+2.251)))
  }})
  const n=13
  w.piece('Scarlet clusters',pins.flatMap(p=>Array(n).fill(p)),(b,l)=>{
    stem(b,green,t=>[3.731*t,.913*t+1.391*Math.sin(t*Math.PI),.371*t],t=>.173-.113*t,17)
    for(let j=0;j<9;j++){
      const a=j*tau/9,x=Math.cos(a),z=Math.sin(a)
      leaf(b,j%2?rose:coral,[3.73,.917,.371],[3.73+1.919*x,2.137,.371+1.917*z],.757,.491,.117,7)
      leaf(l,j%2?coral:rose,[3.73,.917,.371],[3.73+1.717*x,1.79,.371+1.717*z],.417,.371,.093,7)
      l.ball(.131,white,[3.73+.53*x,2.039,.371+.53*z],1,7)
    }
    l.ball(.673,coral,[3.731,1.731,.371],1,13,1.571)
  },{far:179,emission:w.lens(radiance),motion:(w,o,_f,i)=>{
    const j=i%n,p=chain[segments-Math.floor(j/2)]
    o.position.copy(p.position)
    o.quaternion.copy(p.quaternion)
    o.rotateY(j*2.39996+w.t*.031)
    o.rotateZ(.13-.09*j+.171*Math.sin(.87*w.t+.391*j))
    o.scale.setScalar((1.17-.053*j)*w.cue(89.61+.271*j,94.51+.271*j))
  }})
  halos(w,pins,rose,31.73,27.319,.417,bloom,179,undefined,(_w,o)=>{o.position.copy(chain[segments-2].position)})
}

function gusts(w:World,pins:Pin[]){
  const wind=w.lens(()=>1)
  wind.transparent=true
  wind.depthWrite=false
  wind.blending=T.AdditiveBlending
  w.play(w=>{wind.opacity=w.reduced?0:.367*gust(w)*(1-.51*melt(w))})
  w.piece('Ribbons of driven snow',pins.flatMap(p=>Array(63).fill(p)),(_,l)=>{
    surface(l,white,17,1,(u,t)=>{
      const k=Math.sin(Math.PI*u)
      return [6.37*u,.71*k+.13*k*(t-.5),.17*k]
    })
  },{far:157,cast:false,reflect:false,emission:wind,motion:(w,o,_f,i)=>{
    const j=i%63
    const t=(.6191*j+w.t*(.319+.071*Math.cos(j)))%1
    const a=t*8.917+j*.713
    o.position.set(37.93*(t-.5),4.91+17.71*((j*.3871)%1)+.913*Math.sin(a),7.137*Math.cos(j*3.161))
    o.rotation.z=.17*Math.cos(a)
    o.scale.setScalar(Math.sin(Math.PI*t)*(.13+gust(w)))
  }})
}

export const northwind:Place={
  number:102,id:'severnyy-veter',name:'Northwind Nettle',accent:'#f45864',duration:192.702,
  description:'A nettle bends in an ice storm, opens its scarlet flowers and draws in all sixty-one stinging hairs.',
  setting:{
    light:[[0x07243b,0x4e8397,0x315063,0x89d6ff,.881,.231],[0x1c3651,0x966175,0x66485c,0xff8391,.817,.119],
      [0x2e657f,0xffae79,0x8b7381,0xffb583,.427,.231]],ground:['ice',0x335568,0x7cabb9],horizon:['shelf',0x163042,0x40617b],
    sky:'aurora',air:'snow',lamps:'frost',wet:.773,haze:4.137,bearing:1.137,overcast:.391,changes:[.119,.271,.671,.787],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(33.319,p.sign*7.319,1,-.17))
    w.assembly(sites,179)
    const chain=axis(w,sites)
    leaves(w,sites,chain)
    gusts(w,sites)
    yield
    w.piece('Defrosting roots',sites,b=>{
      for(let j=0;j<17;j++){
        const a=j*2.39996
        boulder(b,j%2?blue:teal,[4.37*Math.sin(a),-.391,3.137*Math.cos(a)],[2.171,1.713+.537*Math.sin(j),2.319],131+j)
        stem(b,green,t=>[6.717*t*Math.sin(a),1.137+1.417*Math.sin(Math.PI*t)-1.417*t,5.73*t*Math.cos(a)],t=>.537-.491*t,11)
      }
    },{far:191,pigment:pigment(w,'snow')})
    conifers(w,belt(w,2,51.171,7.39),[blue,teal,leafGreen],white,19.73)
    reeds(w,banks(w,2),[blue,teal,green],rose)
    w.glow(w.offset(sites,0,16.713,7.917),rose,29.17,w=>.317+1.73*bloom(w))
    mist(w,0x8bc1d7,.39,w=>.297+.619*gust(w))
    w.play(w=>{
      w.brush.breeze.value=.171+2.39*gust(w)
      w.brush.sparks.value=.23+1.37*gust(w)-.17*melt(w)
    })
  },
}
