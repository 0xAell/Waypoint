import * as T from 'three'
import {halos} from '../air'
import {banks,belt,reeds,willow} from '../flora'
import {leaf,loft,ring,stem,surface,twig} from '../forms'
import {fireGlass} from '../glaze'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const violet=0x9678ff,rose=0xff4fbd,orchid=0xd449aa,coral=0xffc8a7,milk=0xffe8cc
const plum=0x37224c,indigo=0x503897,mint=0x9bf8d2
const appearance=(w:World)=>w.cue(4.19,10.13)*(1-w.cue(80.13,82.31))+
  w.cue(93.81,99.13)*(1-w.cue(150.97,153.19))+w.cue(164.17,166.41)*(1-w.cue(174.37,176.91))
const lift=(w:World)=>w.cue(37.31,45.11)*(1-w.cue(45.11,46.73))+w.cue(108.41,116.07)*(1-w.cue(116.07,117.91))
const spell=(w:World)=>.31+appearance(w)*(.37+.31*lift(w)+.53*w.strength)
const flight=(w:World,o:T.Object3D)=>{
  const open=appearance(w),rise=lift(w)
  o.scale.setScalar(open)
  o.position.set(.67*Math.sin(w.t*.571),3.717+6.993*open+rise*6.31+.419*Math.cos(w.t*1.371),.39*Math.sin(.31*w.t))
  o.rotation.set(.071+.059*Math.cos(.83*w.t),.39*Math.sin(.579*w.t),.071*Math.sin(.619*w.t),'YXZ')
}

/** The joints of all four wings ride on the same spine. Lower wings
 * fold later than the larger pair on each downstroke. */
function wings(w:World,pins:Pin[]){
  const membrane=fireGlass(w,violet,rose,w=>.719+spell(w))
  membrane.transparent=true
  membrane.opacity=.49
  membrane.depthWrite=false
  membrane.forceSinglePass=true
  const tracer=w.lens(w=>.739+.73*spell(w))
  for(const s of [-1,1])for(const high of [false,true]){
    const wing=(u:number,v:number):V=>{
      const chord=Math.sin(Math.PI*u)**.73
      const width=(v-.5)*(high?5.731:4.139)*chord*(.53+u)
      const reach=(high?12.137:8.13)*u
      const climb=high?7.371*u+1.173*chord:-3.713*u+.317*chord
      return [s*(reach+(high?-.43:.391)*width),climb+width,-.71*u*u+.49*chord*Math.sin(Math.PI*v)]
    }
    w.piece((high?'High wing ':'Lower wing ')+s,pins,(b,l)=>{
      surface(b,0xffffff,41,13,wing)
      for(const v of [0,1])stem(l,high?rose:violet,t=>wing(t,v),t=>.117-.079*t,37,5)
      for(let j=0;j<7;j++){
        const v=.13+j*.123
        stem(l,j%3?rose:milk,t=>wing(t,v+.137*Math.sin(Math.PI*t)),t=>.053-.039*t,23,5,.731)
        l.ball(.093+j*.009,j%2?violet:milk,wing(.67+.17*Math.sin(j/6*Math.PI),v),1,6)
      }
      for(const u of [.39,.593,.89])stem(l,rose,t=>wing(u+.03*Math.cos(Math.PI*t*5),t),.027,19,4)
    },{far:167,pigment:membrane,emission:tracer,cast:false,motion:(w,o)=>{
      flight(w,o)
      o.translateX(.317*s*o.scale.x)
      o.translateY((high?.097:-.071)*o.scale.x)
      o.translateZ(-.37*o.scale.x)
      const cycle=w.t*7.413+(high?0:-.71)
      o.rotateY(s*(.497+.477*Math.cos(cycle)))
      o.rotateZ(s*.113*Math.sin(cycle))
    }})
  }
}

function guardian(w:World,pins:Pin[]){
  const cloth=pigment(w,'cloth'),radiance=w.lens(spell)
  cloth.emissive.set(0x3b1234)
  w.piece('Keeper of the pool',pins,(b,l)=>{
    // Gown in two tiers, cut deeper between every pair of folds.
    loft(b,indigo,[[-2.13,.89,.61],[-1.371,.591,.49],[-.919,.613,.47],[-.13,.871,.57],[.231,.731,.471],[.431,.271,.237]],21)
    ring(l,rose,0,-1.13,0,.631,.51,.091)
    for(const outer of [false,true]){
      const hem=(u:number,t:number):V=>{
        const a=u*tau+.171*t,k=Math.cos(11*a+.19*t),zig=.71+.29*k
        const r=.591+(outer?.137:0)+t**1.71*(outer?1.931:1.537)*zig
        return [r*Math.sin(a),-1.19-t*((outer?2.791:3.871)+.217*k),r*.791*Math.cos(a)-.639*t*t]
      }
      surface(b,outer?orchid:indigo,77,11,hem)
      stem(l,outer?rose:violet,t=>hem(t,1),.073,93,5)
      for(let j=0;j<11;j++)l.ball(.111,milk,hem(j/11,.89),1,7)
    }
    for(const s of [-1,1]){
      const ankle:V=[s*.391,-5.737+(s>0?.37:0),s*.317]
      twig(b,violet,[s*.313,-4.071,0],ankle,.257,.131,7)
      twig(b,rose,ankle,[s*.513,ankle[1]-.431,ankle[2]+.317],.19,.093,9)
      b.ball(.273,indigo,[s*.717,.057,0],1,9)
    }
    b.cyl(.257,.317,.717,coral,[0,.61,0],undefined,11)
    b.ball(1,coral,[0,1.439,.079],[.819,.913,.791],19)
    b.ball(1,indigo,[0,1.693,-.177],[.971,1.113,.93],19)
    for(let j=-3;j<=3;j++){
      const r=j*.263
      stem(b,j%2?indigo:violet,t=>[
        r+.71*t*Math.sin(4.73*t+.3*j)+.731*t*t,
        2.13-t*(3.931-.119*Math.abs(j)),
        -.63-.43*Math.cos(r)-.417*t+.39*Math.sin(t*6.17)
      ],t=>.291*(1-.91*t),19,7)
    }
    for(const s of [-1,1]){
      stem(b,indigo,t=>[s*(.11+.831*Math.sin(2.13*t)),2.517-1.391*t,.651-.491*t*t],t=>.237*(1-.83*t),13)
      twig(b,coral,[s*.731,1.49,.079],[s*1.371,1.931,-.019],.213,.021,9)
      b.ball(.093,plum,[s*.317,1.417,.817],[1,1.731,1],9)
      l.ball(.033,milk,[s*.317,1.483,.891],1,5)
      for(let j=0;j<3;j++)l.ball(.031,rose,[s*(.361+.079*j),1.173+.037*j,.781-.053*j],1,5)
      stem(l,rose,t=>[s*(.617+.973*t),2.137+1.571*t,.517-.319*Math.sin(Math.PI*t)],t=>.091-.067*t,11)
      l.ball(.113,milk,[s*1.59,3.708,.517],1,7)
    }
    stem(b,0xab374f,t=>[(t-.5)*.391,.981+.039*Math.cos(tau*t),.771-.071*Math.abs(t-.5)],.031,11)
    for(let j=-2;j<=2;j++){
      leaf(l,j%2?rose:violet,[j*.061,2.137,.771],[j*.413,3.317-.391*Math.abs(j),.491],.217,.131,0,7)
    }
    l.ball(.137,milk,[0,2.237,.931],1,9)
    l.ball(.171,mint,[0,.091,.591],1,9)
  },{far:167,motion:flight,pigment:cloth,emission:radiance})
  for(const s of [-1,1])w.piece('Reach '+s,pins,(b,l)=>{
    const elbow:V=[s*1.317,-.619,.39],wrist:V=[s*2.639,-.491,1.137]
    twig(b,violet,[0,0,0],elbow,.239,.183,9)
    b.ball(.189,violet,elbow,1,9)
    twig(b,coral,elbow,wrist,.179,.117,9)
    b.ball(.169,coral,[s*2.731,-.491,1.19],[1.31,.73,1],9)
    l.ball(.147,rose,wrist,1,11)
    for(let j=0;j<4;j++)twig(b,coral,[s*2.817,-.491,1.091+j*.071],[s*(3.137-.03*j),-.37-.053*j,1.13+j*.113],.043,.031)
  },{far:167,pigment:cloth,emission:radiance,motion:(w,o)=>{
    flight(w,o)
    o.translateX(s*.717*o.scale.x)
    o.translateY(.057*o.scale.x)
    o.rotateZ(s*(.217+.239*s+.417*lift(w)+.273*Math.sin(1.631*w.t+s)))
  }})
}

function lily(w:World,pins:Pin[]){
  const core=w.offset(pins,0,.513,0)
  w.piece('Heart of the lily',core,(b,l)=>{
    loft(b,0x447c70,[[-.917,1.173],[.117,2.419],[1.13,2.781],[1.719,2.739],[1.517,1.19]],23)
    for(let j=0;j<13;j++){
      const a=j*tau/13
      const x=Math.sin(a),z=Math.cos(a)
      leaf(b,j%2?0x23555b:0x31787b,[0,0,0],[11.93*x,.11,11.93*z],4.13,.837,.071,11)
      leaf(b,j%2?0x448a81:0x6f9f78,[.317*x,.113,.317*z],[3.91*x,2.317,3.91*z],1.173,.117,.13,9)
      stem(l,mint,t=>[11.931*x*t,.137+.837*Math.sin(Math.PI*t),11.931*z*t],.047,11,4,.49)
    }
    l.ball(1,coral,[0,1.13,0],[1.931,.671,1.931],17)
    for(let j=0;j<17;j++){
      const a=j*tau/17,x=1.391*Math.sin(a),z=1.391*Math.cos(a)
      twig(b,rose,[x,.91,z],[1.39*x,2.31,1.39*z],.137,.091)
      l.ball(.17,milk,[1.39*x,2.31,1.39*z],1,7)
    }
  },{far:193,emission:w.lens(spell)})
  const petals=core.flatMap(p=>Array.from({length:23},(_,i)=>w.offset([p],0,0,0,1,i<13?tau*i/13:tau*(i-13)/10)[0]))
  w.piece('Opening petals',petals,(b,l)=>{
    const petal=(u:number,v:number):V=>{
      const shell=Math.sin(Math.PI*u)**.791,x=(v-.5)*4.719*shell
      return [x,.137+.31*u+2.913*u*u+.113*x*x,7.731*u]
    }
    surface(b,orchid,21,9,petal)
    for(const v of [0,1])stem(l,rose,t=>petal(t,v),.053,21,5)
  },{far:167,emission:w.lens(spell),motion:(w,o,_f,i)=>{
    const inner=i%23>=13
    o.scale.setScalar(inner?.73:1)
    o.rotation.x=-(inner?.571:.097)-.81*(1-appearance(w))
  }})
  halos(w,w.offset(core,0,2.91,0),rose,23.71,11.17,.47,spell)
  w.glow(w.offset(core,0,6.391,3.91),rose,17.731,w=>2.319*spell(w))
  w.glow(w.offset(core,0,13.137,7.319),milk,13.371,w=>1.917*spell(w))
}

export const keeper:Place={
  number:95,id:'fairy',name:'The Lily Keeper',accent:'#ff4fbd',duration:183.159,
  description:'A four-winged keeper rises twice over a lily, then recedes into the closing petals.',
  setting:{
    light:[[0x161036,0x5f3087,0x39235b,0xf885ff,.961,.191],[0x26134c,0xa960a4,0x693581,0xff8bd9,.897,.217],
      [0x0c1633,0x464386,0x242958,0x8e9cf9,.953,.253]],ground:['river',0x161237,0x392365],horizon:['forest',0x110f2d,0x3a3167],
    sky:'nebula',air:'fireflies',lamps:'lantern',wet:.731,haze:4.173,bearing:1.371,overcast:.13,changes:[.113,.293,.713,.883],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(31.31,p.sign*11.317,1,-.13,p.outer?.117:-.117))
    guardian(w,sites)
    wings(w,sites)
    yield
    lily(w,sites)
    const green:[number,number,number]=[0x222144,0x305261,0x5b8d83]
    reeds(w,banks(w,2),green,rose,true)
    willow(w,belt(w,2,51.319,7.931,1.49,2.319),plum,green,violet)
    mist(w,0x8645ac,.31,w=>.31+.417*appearance(w))
    w.play(w=>{w.brush.sparks.value=.47+1.713*spell(w)})
  },
}
