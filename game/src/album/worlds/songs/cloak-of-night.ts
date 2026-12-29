import * as T from 'three'
import {halos} from '../air'
import {flock} from '../flight'
import {banks,reeds} from '../flora'
import {boulder,loft,ring,stem,Strokes,surface,triangle,twig} from '../forms'
import {brilliant,enamel} from '../jewels'
import {Mantle} from '../mantle'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {granite} from '../stone'
import {tau,type Pin,type Place,type V,type World} from '../world'

const slate=0x273348,ink=0x161427,veil=0x443054,purple=0x594276,ash=0x66718e
const gold=0xd6a261,pearl=0xd8e6ff,blue=0x6baeff,amber=0xffae61
const flight=(w:World)=>w.cue(25.719,31.13)*(1-w.cue(44.61,49.917))+
  w.cue(70.17,75.713)*(1-w.cue(95.31,103.13))+.731*w.cue(120.17,126.17)*(1-w.cue(169.91,184.93))
const wind=(w:World)=>.137+.71*flight(w)+.417*w.cue(81.13,85.317)*(1-w.cue(89.31,95.13))+.13*w.strength
const coins=(w:World)=>w.cue(87.717,89.31)*(1-w.cue(98.37,100.719))
const light=(w:World)=>.73+.731*coins(w)+.37*flight(w)
const birds=(w:World)=>w.cue(139.41,140.19)*(1-w.cue(146.31,153.31))+
  w.cue(166.61,167.39)*(1-w.cue(174.31,183.73))

function king(w:World,pins:Pin[]){
  const base=new T.Object3D(),cape=new Mantle(),cloth=pigment(w,'cloth')
  cloth.emissive.set(0x0f0d22)
  const silver=pigment(w,'foil'),lamps=w.lens(light)
  w.play(w=>{
    const k=flight(w)
    base.position.set(-1.93+1.719*k*Math.cos(.731*w.t),16.39+6.171*k+.591*Math.cos(.917*w.t),-.917*Math.sin(.431*w.t))
    base.rotation.set(.139*k,.319*Math.sin(.417*w.t),.139*Math.cos(.817*w.t),'YXZ')
  })
  const fly=(_w:World,o:T.Object3D)=>{
    o.position.copy(base.position)
    o.quaternion.copy(base.quaternion)
  }
  w.piece('Travelling cloak',pins,b=>{
    surface(b,purple,cape.columns,cape.steps,(u,v)=>cape.point(u,v))
  },{far:139,pigment:cloth,motion:fly})
  const piece=w.site.root.getObjectByName('Travelling cloak') as T.InstancedMesh
  const sample=cape.dress(piece.geometry)
  w.play(w=>sample(w.t,wind(w)))
  w.piece('Wind king',pins,(b,l)=>{
    loft(b,ink,[[-10.113,.37,.17],[-6.919,1.719,1.917],[-3.731,2.417,1.913],[-1.931,3.317,2.317],
      [.139,4.319,3.37],[1.371,2.817,2.731],[1.917,2.17,2.319]],29)
    b.ball(3.131,veil,[0,3.117,.171],[1,1.17,1],21)
    b.ball(2.53,ink,[0,3.417,1.371],[1,1.01,.837],21)
    for(const s of [-1,1]){
      stem(b,purple,t=>[s*(1.731+1.391*Math.sin(t*Math.PI)),5.317-6.39*t,1.93+.317*Math.sin(t*4.71)],.493,21,9)
      const eye=(u:number,v:number):V=>{
        const x=s*(.371+1.713*u)
        return [x,3.391+.319*u+(v-.5)*.631*Math.sin(Math.PI*u),3.571-.691*u*u]
      }
      surface(l,pearl,13,5,eye,1.79)
      stem(l,blue,t=>eye(t,.13),.071,13)
      stem(b,gold,t=>[s*(.19+2.491*t),4.019+.571*t,3.43-.79*t*t],.137,13)
      stem(b,slate,t=>[s*3.317*t,-.317+.719*t*t,3.13-1.391*t*t],.571,21,7)
      for(let j=0;j<4;j++){
        const x=s*(.717+j*.573)
        twig(b,gold,[x,-.317,3.117-.139*j],[x,-1.931+.317*j,3.171-.139*j],.17,.039)
      }
    }
    brilliant(l,pearl,[0,-.419,3.719],[.731,1.131,.53],7)
    for(const s of [-1,1]){
      stem(b,gold,t=>[s*(2.317-1.991*t),-1.131-7.917*t,2.319-.89*t],t=>.131-.073*t,19,5)
      for(let j=0;j<7;j++){
        const y=-2.517-j*.731
        twig(b,ash,[s*(1.731-.209*j),y,2.317-.113*j],[0,y-.931,2.417-.093*j],.071,.037)
      }
    }
    for(let j=0;j<5;j++)l.ball(.137,j%2?pearl:amber,[0,-3.417-j*.947,2.417-.117*j],1,9)
    for(let j=0;j<11;j++){
      const a=tau*j/11,x=Math.sin(a),z=Math.cos(a)
      const tip:V=[x*3.317,6.119+1.313*(1+Math.cos(3.171*j)),z*3.317+.071]
      twig(b,gold,[x*2.391,5.13,z*2.391],tip,.471,.131,7)
      brilliant(l,j%2?amber:pearl,tip,[.291,.479,.291],7)
    }
    ring(b,gold,0,5.417,.113,2.619,2.619,.237)
    ring(l,amber,0,5.691,.113,2.677,2.677,.079)
  },{far:139,pigment:silver,emission:lamps,motion:fly})
  for(const s of [-1,1])w.piece('Sleeve of air '+s,pins,(b,l)=>{
    const cuff=(u:number,v:number):V=>{
      const a=u*tau,r=1.131+.817*v+.173*Math.cos(7*a)*v
      return [s*4.731*v,-4.317*v+r*Math.cos(a),2.37*v+r*Math.sin(a)]
    }
    surface(b,veil,37,17,cuff,1.37)
    for(const k of [.319,.83,1])stem(b,gold,t=>cuff(t,k),.113,37,5)
    for(let j=0;j<7;j++)l.ball(.13,pearl,cuff(j/7,1),1,7)
  },{far:139,pigment:cloth,emission:lamps,motion:(w,o)=>{
    fly(w,o)
    o.translateX(s*3.091)
    o.translateY(-.317)
    o.translateZ(1.317)
    o.rotateZ(s*(.173+.63*coins(w)+.219*Math.sin(.93*w.t)))
  }})
  halos(w,pins,blue,17.931,13.17,.191,light,139,undefined,(w,o)=>{
    fly(w,o)
    o.translateY(3.17)
    o.translateZ(5.419)
  })
  return base
}

function silver(w:World,pins:Pin[],origin:T.Object3D){
  const n=7
  const coinsAt=pins.flatMap(p=>Array(n).fill(p))
  const chipped=(u:number):V=>{
    const a=tau*u,k=Math.max(0,1-Math.abs(u-.169)*19)
    return [1.613*Math.cos(a)*(1-.49*k),1.613*Math.sin(a)*(1-.49*k),0]
  }
  w.piece('Seven moon coins',coinsAt,(b,l)=>{
    for(let j=0;j<47;j++){
      const a=chipped(j/47),z=chipped((j+1)/47)
      triangle(l,pearl,[0,0,.13],[a[0],a[1],.13],[z[0],z[1],.13])
      triangle(l,pearl,[0,0,-.13],[a[0],a[1],-.13],[z[0],z[1],-.13])
      twig(b,ash,a,z,.173,.173,5)
    }
    for(const s of [-1,1]){
      surface(b,slate,31,5,(u,t)=>{
        const q=(u-.5)*Math.PI
        const x=-Math.cos(q)*(.917-.813*t)+.13*Math.sin(q)
        return [x,1.137*Math.sin(q),s*.173]
      })
      for(const x of [.317,.719,.311])b.ball(.117,slate,[x,x===.719?.171:x===.317?.671:-.531,.173*s],1,7)
      twig(b,slate,[-1.13,-.71,.171*s],[-.917,-1.17,.171*s],.073,.049)
    }
  },{far:139,pigment:pigment(w,'foil'),emission:enamel(w,light),motion:(w,o,_f,i)=>{
    const j=i%n,f=w.cue(93.61+.617*j,96.139+.617*j)
    const a=tau*j/n+w.t*.731
    const r=12.137+6.73*f
    o.position.copy(origin.position)
    o.position.x+=Math.sin(a)*r
    o.position.y+=Math.cos(a)*r*.391-8.913-17.31*f*f
    o.position.z+=7.319+1.391*Math.sin(a)+7.917*f
    o.rotation.set(.131*Math.cos(3*a),.617*Math.sin(2*a)+f*tau,.13*Math.cos(a))
    o.scale.setScalar(.873*coins(w)*(1-f))
  }})
}

export const nightCloak:Place={
  number:105,id:'korol-vozdukha',name:'Cloak of Night',accent:'#9cbeff',duration:197.207,
  description:'A hollow cloak lifts over the crags, releases seven chipped moon coins and sends two flights of crows into the sky.',
  setting:{
    light:[[0x0c1635,0x464574,0x302d52,0x7184cd,.977,.171],[0x081830,0x4a73a1,0x213958,0x9ce4ff,.891,.231],
      [0x171737,0x864967,0x572d4d,0xdba3d3,.91,.147]],ground:['reed',0x101b2c,0x3d4450],horizon:['spires',0x111932,0x353a54],
    sky:'comet',air:'stars',lamps:'hoop',haze:4.937,bearing:1.171,overcast:.37,changes:[.319,.419,.713,.877],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(42.319,p.sign*9.731,1,-.19,p.outer?.119:-.119))
    const base=king(w,pins)
    silver(w,pins,base)
    yield
    flock(w,w.offset(pins,0,11.91,1.317),{body:ink,wing:slate,tip:purple,count:11,show:w=>birds(w)*2.171,
      rise:w=>12.317*birds(w),speed:.531,beat:6.17,broad:1.19})
    w.piece('The crags',pins,b=>{
      const seams=new Strokes()
      granite(b,seams,[-8.371,-.731,0],[8.917,7.391,8.13],[slate,ash,ink],7713)
      granite(b,seams,[7.917,-.731,-4.371],[10.117,5.917,9.171],[ink,slate,ash],7714)
      seams.merge(b,ash)
    },{far:139,pigment:pigment(w,'stone')})
    w.piece('Bog stones',w.row((p,r)=>!p.feature()&&p.at(23.17,p.sign*7.317,r.range(.717,1.731),-.13)),b=>{
      for(let j=0;j<11;j++){
        const a=j*2.39996
        boulder(b,j%2?slate:ash,[4.917*Math.cos(a),-.931,3.917*Math.sin(a)],[3.73,5.317+2.917*Math.sin(j),4.31],9173+j)
      }
    },{far:179,pigment:pigment(w,'stone')})
    reeds(w,banks(w,2),[ink,slate,veil],pearl)
    w.glow(w.offset(pins,-2.17,19.317,12.39),pearl,29.317,w=>.731+1.171*light(w))
    mist(w,0x625e9b,.391,w=>.717-.371*wind(w))
    w.play(w=>{w.brush.breeze.value=.31+wind(w)})
  },
}
