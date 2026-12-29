import * as T from 'three'
import {halos} from '../air'
import {cat} from '../animals'
import {bars,hoop,ring,rod,stem,Strokes} from '../forms'
import {bowl} from '../hearth'
import {towers} from '../metro'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {saloon} from '../wheels'
import {across,tau,tilt,type Pin,type Place,type World} from '../world'

const sea=0x0a323e,indigo=0x181c39,neon=0x34f5e9,yellow=0xffb731,pink=0xfd4294,cream=0xffe19e
const monsoon=(w:World)=>w.cue(62.47,93.53)*(1-w.cue(127.31,163.51))
const lantern=(w:World)=>w.cue(50.66,60.93)*(1-.67*w.cue(118.4,128.79))+.67*w.cue(145.11,164.141)
const train=(w:World)=>w.cue(166.31,181.71)
const warm=(w:World)=>.71+.673*lantern(w)

function restaurant(w:World,places:Pin[]){
  w.piece('Noodle shop and yellow window',places,(b,l)=>{
    b.box(14.63,10.71,6.71,sea,[0,4.87,0])
    b.box(15.31,.531,9.13,indigo,[0,5.183,.743])
    b.box(14.93,.36,7.47,indigo,[0,10.291,0])
    l.box(8.71,4.21,.27,yellow,[-.317,7.93,3.41],undefined,1.67)
    b.box(9.11,.371,1.37,0x43596b,[-.317,5.811,3.861])
    for(const x of [-4.391,-2.913,2.041,3.701])b.box(.169,4.271,.361,indigo,[x,7.971,3.57])
    for(let i=0;i<12;i++){
      const x=-6.49+i*1.17
      b.box(.271,.119,9.17,pink,[x,5.47,.73])
      l.box(.951,2.913,.319,i%4?0xff9444:0xcd483d,[x,2.931,3.481],undefined,.817)
      b.box(1.021,.87,.147,0x6a2249,[x,4.43,4.913],tilt(.043*Math.sin(i)))
    }
    l.box(15.341,.193,.147,pink,[0,5.19,5.39],undefined,1.961)
    b.box(13.71,.317,1.791,0x71402d,[0,1.71,4.43])
    for(let j=0;j<5;j++){
      const x=j*2.47-4.69
      bowl(b,x,1.889,4.41,.731)
      b.cyl(.71,.71,.213,0x9b4240,[x,1.014,6.71],undefined,11)
      b.cyl(.141,.211,1.21,indigo,[x,.329,6.71],undefined,7)
      ring(b,0x795758,x,.59,6.71,.471,.471,.053)
    }
    b.box(2.41,7.17,.613,indigo,[6.441,8.71,3.431])
    for(let k=0;k<3;k++)stem(l,k%2?pink:neon,t=>[5.771+1.391*t,7.76+.471*Math.sin(t*5.39)+1.041*k,3.813],.091,13,6,2.17)
    hoop(l,pink,6.397,6.71,3.86,.711,.27,.081,Math.PI,Math.PI,2.13)
    rod(b,[-6.417,9.91,-.93],[-6.417,12.71,-.93],.113,indigo)
    b.cyl(.661,.719,.169,sea,[-6.417,11.73,-.93],undefined,9)
  },{far:171,emission:w.lens(warm)})
  const window=w.offset(places,-.391,6.031,4.17,2.13)
  cat(w,window,0x201525,0xdbc49c,0x68f7df,train)
  halos(w,w.offset(places,-.11,7.61,5.17),yellow,14.13,10.17,.43,warm)
  w.glow(w.offset(places,.31,4.737,5.331),0xff9857,9.34,w=>1.97*warm(w))
  const steam=[...w.offset(places,-4.61,2.13,4.53),...w.offset(places,2.81,2.13,4.53)]
  vapour(w,'Steam from the stall',steam,0xffc082,3.7,4.16,.731,w=>.37+.73*train(w))
  vapour(w,'Extractor fumes',w.offset(places,-6.417,11.59,-.93),0x548895,5.81,8.41,.53,warm)
}

function axisTrain(w:World,at:Pin[]){
  w.piece('The inside track',at,(b,l)=>{
    for(const r of [12.17,14.09])hoop(b,sea,0,0,0,r,r,.37,0,tau,1,67)
    hoop(l,neon,0,0,.21,14.19,14.19,.121,0,tau,2.1,77)
    const braces=new Strokes()
    for(let i=0;i<63;i++){
      const a=i*tau/63
      braces.line([12.17*Math.sin(a),12.17*Math.cos(a),0],[14.09*Math.sin(a+.071),14.09*Math.cos(a+.071),0],.141)
    }
    braces.merge(b,0x39778a)
    for(const s of [-1,1]){
      b.box(1.39,12.71,3.17,sea,[s*9.17,-11.371,0],tilt(-s*.081))
      l.box(.19,9.39,.371,pink,[s*9.61,-12.319,1.61],undefined,1.41)
    }
  },{far:198,emission:w.lens(w=>.31+.43*lantern(w))})
  const cars=at.flatMap(p=>Array.from({length:7},()=>p))
  w.piece('Axis train',cars,(b,l)=>{
    b.box(4.73,2.331,2.13,indigo)
    b.box(4.63,.431,2.231,0xb3d9cf,[0,-.811,0])
    l.box(4.61,.191,2.319,pink,[0,-.671,0],undefined,1.741)
    for(const x of [-1.61,-.531,.531,1.61])l.box(.779,.951,2.179,0x6ffafa,[x,.073,0],undefined,1.39)
    b.cyl(.37,.371,4.61,sea,[0,1.11,0],across,9)
    l.ball(.164,cream,[2.29,.611,1.071],1,7,2.37)
  },{far:179,cast:false,margin:17,pigment:pigment(w,'foil'),emission:w.lens(warm),
    motion:(w,o,_f,i)=>{
      const angle=(i%7)*.379-w.t*.251-.613*monsoon(w)
      o.position.set(13.071*Math.sin(angle),13.071*Math.cos(angle),1.541)
      o.rotation.z=-angle
    }})
}

function ceiling(w:World){
  const roof=w.row(p=>p.lane===1&&p.feature(3,1)&&p.at(68.91,0,1,46.61))
  w.piece('City on the ceiling',roof,(b,l)=>{
    b.box(241.41,5.71,15.37,indigo,[0,0,0],[0,Math.PI/2,0])
    for(let k=0;k<21;k++){
      const z=(k-10)*10.971,y=11.71+8.91*Math.sin(k*2.973)
      b.box(13.71,y,8.17,sea,[0,-2.41-y*.5,z])
      l.box(13.913,.231,8.37,k%2?neon:pink,[0,-2.147-y,z])
      for(let i=0;i<6;i++)l.box(13.75,.441,1.37,0x65abbc,[0,-2.67-y*(i+.5)/7,z+(i%2?1.83:-1.71)])
      bars(b,indigo,[-8.17,-2.813,z],[8.17,2.417,z],.37)
    }
  },{far:361,cast:false,emission:w.lens(w=>.41+.43*lantern(w))})
  const cabs=w.row(p=>p.feature(2)&&p.at(23.71,-p.sign*13.461,1,12.61))
  w.piece('Taxi halos',cabs,(b,l)=>{
    saloon(b,l,0xe39a25,true)
    ring(l,neon,0,-.171,0,2.451,1.061,.076,2.13)
  },{far:184,margin:36,cast:false,motion:(w,o,f)=>{
    const a=w.t*.19+f
    o.position.set(27.71*Math.sin(a),2.893*Math.cos(a*2),7.71*Math.cos(a))
    o.rotation.y=Math.atan2(7.71*Math.sin(a),27.71*Math.cos(a))
    o.rotation.z=.119*Math.sin(2*a)
  }})
}

export const spinward:Place={
  number:18,id:'rainline',name:'Spinward Market',accent:'#33e4da',duration:247.253,
  description:'A cat watches the axis train loop above a noodle shop beneath an upside-down city.',
  setting:{
    light:[[0x06162d,0x307578,0x185565,0x51d6e4,.944,.174],[0x041329,0x28416b,0x193450,0x729cff,.991,.296],
      [0x101329,0x803655,0x492b48,0xff954f,.917,.169]],
    sky:'storm',air:'rain',ground:['paving',0x0b1823,0x27565c],horizon:['city',0x051621,0x263245],
    lamps:'relay',wet:.99,overcast:.837,haze:4.37,bearing:-.637,
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(25.17,p.sign*14.71,1,-.271,p.outer?.211:-.211))
    restaurant(w,plots)
    axisTrain(w,w.offset(plots,0,15.841,-6.837,.91))
    yield
    ceiling(w)
    yield
    towers(w,w.row((p,r)=>p.at(p.outer?54:49.91,0,[r.range(1.09,1.471),r.range(.51,1.391),.871],-.51)),
      {shell:0x0f293a,line:neon,edge:indigo,light:yellow,sky:0x3d92ba,power:warm})
    mist(w,0x49bcca,.51,w=>.39+.67*monsoon(w),8.41)
    const white=new T.Color(0x96bdd6)
    w.play(w=>{
      const flash=w.cue(103.13,105.57)*(1-w.cue(105.61,111.91))
      w.site.light.fog.lerp(white,flash*.51)
      w.site.light.fill+=.71*flash
      w.brush.sparks.value=.71+.89*monsoon(w)
    })
  },
}
