import * as T from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {banks} from '../flora'
import {forecaster} from '../forecaster'
import {hoop,ring,rod,stem,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,shingle} from '../shore'
import {across,tau,up,type Pin,type Place,type V,type World} from '../world'

const red=0xff2338,fold=0x921730,scarlet=0xff6149,cream=0xffc088,plum=0x1c1539,brass=0xbe7853
const steel=0x59546e,amber=0xffb84c,blue=0x84eafa
const surfaceTime=(w:World)=>w.cue(77.37,84.19)-w.cue(97.11,102.931)
const heat=(w:World)=>.731+.41*w.cue(30.91,34.71)+.19*w.strength
const portholes=(w:World)=>.57+.971*w.cue(85.319,91.137)
const height=(t:number)=>16.17+1.317*Math.sin(.717*t)+1.97*Math.cos(.231*t)
  -7.173*smooth(18.71,22.713,t)+11.713*smooth(23.013,26.917,t)-9.417*smooth(27.217,31.417,t)
  +6.917*smooth(31.719,34.317,t)+3.731*smooth(78.319,82.717,t)-10.17*smooth(103.97,107.91,t)
  +8.39*smooth(108.11,111.17,t)+31.17*smooth(150.917,166.394,t)

/** The plane climbs and dips on a banked ellipse. Follow the tangent
 * and balance the transverse acceleration against gravity. The trail
 * samples this same path at earlier instants, including after a seek. */
export function pilot(t:number,o:T.Object3D,attitude=true){
  const rise=Math.max(0,Math.min(1,(t-95.717)/4.019))
  const rate=.437+.277*rise*rise*(3-2*rise)
  const a=(t-91.517)*.437+.277*(4.019*rise**3*(1-.5*rise)+Math.max(0,t-99.736))
  const x=14.193,z=10.917,c=Math.cos(a),s=Math.sin(a)
  o.position.set(x*s,height(t),z*c)
  if(!attitude)return
  const r=Math.hypot(x*c,z*s)
  const pitch=Math.atan2(height(t+.003)-height(t-.003),.006*rate*r)
  const roll=-Math.atan2(x*z*rate*rate/r,9.81*Math.cos(pitch))
  o.rotation.set(roll,Math.atan2(z*s,x*c),pitch,'YZX')
}

function flight(w:World,pins:Pin[]){
  const paper=pigment(w,'cloth')
  paper.emissive.set(0x670912)
  w.piece('Red glider',pins,(b,l)=>{
    const nose:V=[8.311,0,0],keel:V=[-5.137,-2.17,0]
    for(const s of [-1,1]){
      const seam:V=[-5.131,.23,s*.671],end:V=[-7.13,.91,s*5.731],tip:V=[-7.517,1.917,s*5.973]
      const edge:V=[-3.13,.671,s*4.25]
      triangle(b,fold,nose,keel,seam,1.927)
      triangle(b,s>0?red:scarlet,nose,seam,end,2.117)
      triangle(b,red,edge,end,tip,1.731)
      twig(l,cream,nose,seam,.041,.093)
      twig(l,scarlet,nose,end,.067,.131)
      rod(l,seam,end,.071,scarlet)
      rod(l,end,tip,.113,cream)
      const p:V=[-1.723,.391,s*2.117]
      triangle(l,cream,p,[-4.17,.591,s*2.417],[-3.419,.617,s*3.731])
    }
    twig(l,red,nose,keel,.031,.137,6)
  },{far:173,pigment:paper,emission:w.lens(heat),motion:(w,o)=>pilot(w.t,o)})
  const n=31
  w.piece('Shed flecks of paper',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    triangle(l,cream,[-.23,0,0],[.23,.39,0],[.17,0,.37])
    triangle(l,red,[-.23,0,0],[-.31,.29,-.51],[.17,0,.37])
  },{far:159,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const age=(w.t*.413+(i%n)/n)%1
    pilot(w.t-(.83+age*2.421),o,false)
    o.position.y-=1.137+3.713*age**2
    o.position.x+=.719*Math.cos(i*7.31)*age
    o.rotation.set(age*7.317,i,age*9.91)
    o.scale.setScalar(1.131*Math.sin(Math.PI*age)**.731)
  }})
  halos(w,pins,red,20.913,12.371,.217,heat,173,undefined,(w,o)=>pilot(w.t,o,false))
}

const at=(t:number)=>-21.917+41.13*t
const shell=(t:number)=>5.79*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.431)*(.73+.531*t)

function submarine(w:World,pins:Pin[]){
  const metal=pigment(w,'foil')
  const afloat=(w:World,o:T.Object3D)=>{
    o.position.set(0,-17.37+18.31*surfaceTime(w)+.19*Math.sin(w.t*2.731),-1.317)
    o.rotation.z=.023*Math.sin(w.t*1.971)-.197*Math.sin(surfaceTime(w)*Math.PI)
    if(surfaceTime(w)<.01)o.scale.setScalar(0)
  }
  w.piece('Forecast vessel',pins,(b,l)=>{
    for(let i=0;i<7;i++)surface(b,i%2?plum:steel,27,7,(u,v)=>{
      const t=(v+i)/7,r=shell(t)
      return [at(t),r*Math.cos(u*tau),r*Math.sin(u*tau)]
    })
    for(let j=0;j<31;j++){
      const t=.019+.032*j,r=shell(t)
      stem(b,j%4?plum:brass,u=>[at(t),r*Math.cos(u*tau),r*Math.sin(u*tau)],.077,31)
    }
    b.box(7.317,4.931,4.317,steel,[2.31,7.173,0])
    b.box(7.717,.571,4.631,plum,[2.31,9.71,0])
    for(let j=0;j<6;j++)l.box(.771,.719,4.391,amber,[-.43+j*1.091,8.517,0])
    for(const x of [-.17,1.719,4.731]){
      const y=13.13+.371*x
      rod(b,[x,9.31,0],[x,y,0],.217,plum)
      b.cyl(.39,.39,1.413,brass,[x+.531,y,0],across,11)
      l.cyl(.317,.317,.191,blue,[x+1.319,y,0],across,9)
    }
    for(const s of [-1,1]){
      triangle(b,steel,[-18.319,0,0],[-11.137,0,0],[-20.17,0,s*9.317])
      triangle(b,steel,[-18.319,0,0],[-13.719,0,0],[-19.31,s*8.317,0])
      rod(b,[-19.31,0,0],[-19.31,0,s*9.137],.191,brass)
    }
    for(let j=0;j<12;j++){
      const t=.171+j*.061,r=shell(t),x=at(t)
      const z=Math.sqrt(r*r-1.713**2)
      b.cyl(.931,.931,.673,plum,[x,1.713,z],up,19)
      hoop(b,brass,x,1.713,z+.379,.851,.851,.13)
    }
  },{far:159,pigment:metal,emission:w.lens(portholes),motion:afloat})
  const local=new T.Object3D()
  w.piece('Twelve star ports',pins.flatMap(p=>Array(12).fill(p)),(_,l)=>{
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      triangle(l,amber,[0,0,0],[.79*Math.cos(a),.79*Math.sin(a),0],[.37*Math.cos(a+.351),.37*Math.sin(a+.351),.13])
      triangle(l,cream,[0,0,0],[.79*Math.cos(a),.79*Math.sin(a),0],[.37*Math.cos(a-.351),.37*Math.sin(a-.351),.13])
    }
    l.ball(.33,blue,[0,0,.13],1,9)
  },{far:159,emission:w.lens(w=>2.13*portholes(w)),motion:(w,o,_f,i)=>{
    const j=i%12,t=.171+j*.061,r=shell(t)
    const a=89.917+.31*j
    afloat(w,local)
    o.position.set(at(t),1.713,Math.sqrt(r*r-1.713**2)+.419).applyQuaternion(local.quaternion).add(local.position)
    o.scale.setScalar(w.cue(a,a+.491)*surfaceTime(w))
    o.rotation.z=local.rotation.z+w.t*.47
  }})
  w.piece('Surface wake',pins.flatMap(p=>Array(7).fill(p)),(_,l)=>{
    ring(l,blue,0,0,0,1,.431,.009,1,81)
  },{far:159,cast:false,emission:w.lens(portholes),motion:(w,o,_f,i)=>{
    const u=(w.t*.231+i%7/7)%1
    o.position.set(-1.317,.137,-1.317)
    o.scale.set(15.31+5.37*u,17*Math.sin(u*Math.PI)*surfaceTime(w),13.41+9.93*u)
    if(surfaceTime(w)<.01)o.scale.setScalar(0)
  }})
  w.glow(w.offset(pins,0,6.713,5.113),blue,29.17,w=>1.317*surfaceTime(w))
}

export const forecastSea:Place={
  number:107,id:'zabytyy-bog',name:'The Forecast Sea',accent:'#fd6159',duration:166.394,
  description:'A red paper glider banks over a submarine with twelve little stars in its portholes.',
  setting:{
    light:[[0x363455,0xec7778,0x9b506a,0xffb277,.693,.191],[0x121139,0x614393,0x493276,0x7db8eb,.917,.217],
      [0x492455,0xff7547,0x923e5a,0xff9447,.751,.117]],ground:['sea',0x191333,0x38386b],horizon:['sound',0x141536,0x332f5e],
    sky:'comet',disc:.061,air:'spray',lamps:'dock',wet:.891,haze:4.71,bearing:1.117,overcast:.441,changes:[.213,.401,.677,.887],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(47.301,p.sign*12.241,1,-.17,p.outer?.091:-.091)))
    flight(w,sites)
    yield
    submarine(w,sites)
    shingle(w,banks(w,3),[steel,plum,brass])
    buoys(w,w.row((p,r)=>p.at(21.139,-p.sign*18.731,r.range(2.317,3.131),-.17)),red,blue,.371)
    mist(w,0xb595fc,.27,w=>.231+.791*surfaceTime(w))
    w.play(w=>{w.brush.sparks.value=.317+2.131*surfaceTime(w)})
    forecaster(w,sites,pilot)
  },
}
