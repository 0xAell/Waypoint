import {escort} from '../admiral'
import {halos} from '../air'
import {banks} from '../flora'
import {boulder,rod,stem,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,shingle} from '../shore'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const pearl=0xd2f9ff,turquoise=0x67ffd7,rose=0xffc4d2,gold=0xffbe65
const slate=0x272e49,wood=0x9d5343,milk=0xf3dfc7
const voyage=(w:World)=>w.cue(13.79,21.93)*(1-w.cue(27.81,43.17))+w.cue(71.61,105.73)*(1-w.cue(189.39,224.08))
const protection=(w:World)=>w.cue(54.31,61.13)*(1-w.cue(91.31,102.71))*.77+w.cue(109.61,124.39)
const light=(w:World)=>.713+.631*protection(w)+.319*w.strength
const vigil=(w:World)=>w.cue(22.53,29.91)*(1-w.cue(45.73,57.17))+w.cue(139.71,155.33)
const sail:Motion=(w,o,f)=>{
  o.position.set(-2.91+5.81*voyage(w),.131*Math.sin(.771*w.t+f),.831*Math.sin(.097*w.t+f))
  o.rotation.set(.051*Math.cos(.41*w.t+f),-.213+.39*voyage(w),.023*Math.sin(.619*w.t+f),'YXZ')
}

function pearls(w:World,ships:Pin[]){
  for(const [i,tone] of [pearl,turquoise,rose].entries()){
    // Three distinct half necklaces. The animated span never closes over
    // the deck. Pearl spacing is taken from the elliptical rail itself.
    const path=(t:number):V=>{
      const a=(.031+.941*t)*Math.PI
      return [(16.11+1.67*i)*Math.cos(a),(14.73+2.391*i)*Math.sin(a),.817*Math.sin(4*a)]
    }
    w.piece('Protector '+(i+1),ships,(b,l)=>{
      stem(l,tone,path,.043,53,4,.49)
      for(let j=0;j<=32;j++){
        const [x,y,z]=path(j/32)
        const r=(j%4?.261:.431)*(1+.271*Math.sin(Math.PI*j/32))
        b.ball(r,tone,[x,y,z],1,7)
        l.ball(.53*r,tone,[x,y+.171*r,z+.619*r],1,6,1.93)
      }
      for(const v of [0,1]){
        const [x,y,z]=path(v)
        twig(l,tone,[x,y,z],[x,y-1.691,z],.39,.01,8)
        l.ball(.671,tone,[x,y,z],1,8,1.77)
      }
    },{far:163,margin:17,pigment:pigment(w,'foil'),emission:w.lens(light),cast:false,
      motion:(w,o,f,k,p)=>{
        sail(w,o,f,k,p)
        const q=protection(w),a=.093*w.t+i*tau/3
        o.position.y+=2.917+(1-q)*1.31
        o.rotation.x+=(i-1)*.379+.193*Math.sin(a)
        o.rotation.y+=.191*Math.sin(a+.79)
        o.rotation.z+=.063*Math.sin(a+1.71)
        o.scale.set(1,q,1)
      }})
  }
  halos(w,w.offset(ships,0,18.71,0),turquoise,36.71,17.39,.197,protection)
}

function cliffWatch(w:World,pins:Pin[]){
  w.piece('A window above the cove',pins,(b,l)=>{
    for(let j=0;j<11;j++){
      const a=j*tau/11
      boulder(b,j%2?slate:0x424769,[Math.cos(a)*6.71,3.91,Math.sin(a)*5.31],[4.391,6.731+.79*Math.sin(j),4.11],601+j,7)
    }
    b.cyl(8.931,9.137,1.271,slate,[0,9.331,0],undefined,12)
    b.box(8.731,5.87,6.91,wood,[0,12.791,0])
    for(let j=0;j<17;j++)b.box(8.861,.119,7.031,0xb4705d,[0,10.11+.331*j,0])
    for(const s of [-1,1]){
      b.box(6.271,.39,8.319,slate,[s*2.493,16.971,0],[0,0,-s*.547])
      b.box(1.213,3.67,.319,slate,[s*3.137,13.173,3.591],[0,s*.217,0])
      for(let j=0;j<4;j++)b.box(1.211,.081,.413,milk,[s*3.137,12.131+j*.631,3.591],[0,s*.217,0])
      rod(b,[s*5.71,10.13,4.131],[s*5.71,12.391,4.131],.131,wood)
    }
    rod(b,[-5.71,12.391,4.131],[5.71,12.391,4.131],.113,wood)
    b.box(5.113,4.173,.471,milk,[0,13.231,3.317])
    l.box(4.631,3.617,.571,gold,[0,13.231,3.337])
    for(let j=0;j<3;j++)b.box(.159,3.691,.199,wood,[(j-1)*1.17,13.191,3.71])
    b.box(4.633,.123,.219,wood,[0,13.611,3.71])
    b.cyl(1.13,1.139,3.17,wood,[2.391,17.711,-1.719],undefined,4)
    b.cyl(1.291,1.339,.471,slate,[2.391,19.193,-1.719],undefined,4)
  },{far:203,pigment:pigment(w,'wood'),emission:w.lens(w=>.27+1.319*vigil(w))})
  halos(w,w.offset(pins,0,13.63,3.91),gold,11.73,11.31,.39,vigil)
}

export const pearlWatch:Place={
  number:60,id:'ketchchen',name:'Pearl Watch',accent:'#81f7df',duration:224.084,
  description:'A light burns in a cliff window while three strings of pearls rise over the admiral’s cutter.',
  setting:{
    light:[[0x0d264d,0xa9c4d2,0x7d95bd,0xeafff7,.613,.107],[0x0b183e,0x21858d,0x416881,0xb3f7df,.931,.273],
      [0x24234e,0xb48997,0x865f85,0xffb681,.751,.127]],ground:['sea',0x123452,0x2696a1],horizon:['sound',0x1e3748,0x43476a],
    sky:'aurora',air:'spray',lamps:'dock',wet:.91,haze:3.663,overcast:.231,bearing:.939,changes:[.123,.333,.671,.913],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(35.79,p.sign*9.93,1,-.209,p.outer?.083:-.083))
    escort(w,sites,sail,light)
    pearls(w,sites)
    w.glow(w.offset(sites,0,9.931,4.91),pearl,24.73,w=>2.193*light(w))
    yield
    cliffWatch(w,w.row((p,r)=>!p.feature()&&p.at(30.79,p.sign*r.range(-13.71,13.31),r.range(.713,1.219),-.39)))
    buoys(w,w.row(p=>p.at(13.731,-p.sign*19.71,1,-.39)))
    shingle(w,banks(w,2),[slate,0x536676,0x767d86])
    mist(w,0xa8e7f1,.31,w=>.23+.89*(1-voyage(w)))
    w.play(w=>{w.brush.sparks.value=.47+.391*voyage(w)})
  },
}
