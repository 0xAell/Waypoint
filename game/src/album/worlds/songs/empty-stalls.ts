import {smooth} from '../../../core/math'
import {halos} from '../air'
import {falcon} from '../falcon'
import {banks} from '../flora'
import {rod,stem,Strokes,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {plots,tau,tilt,up,type Pin,type Place,type World} from '../world'

const velvet=0x911b32,flame=0xe33737,night=0x181622,wood=0x4c2532,cream=0xe8d5ba,gold=0xd69b4d,light=0xffbb67
const part=(w:World)=>.59*w.cue(.79,5.91)*(1-w.cue(6.17,8.37))+.47*w.cue(15.37,21.71)*(1-w.cue(22.47,24.71))+
  .63*w.cue(26.13,30.13)*(1-w.cue(30.17,32.47))+.87*w.cue(39.73,49.11)*(1-w.cue(50.19,56.53))+
  .71*w.cue(66.11,78.13)*(1-w.cue(92.71,96.47))+.47*w.cue(98.71,101.79)*(1-w.cue(110.13,113.81))+
  w.cue(122.79,133.47)*(1-w.cue(237.19,241.83))+.31*w.cue(243.61,245.71)*(1-w.cue(245.73,247.13))+
  .91*w.cue(249.11,259.73)*(1-w.cue(272.31,276.51))
const flight=(w:World)=>w.cue(137.91,143.71)*(1-w.cue(155.13,161.93))
const house=(w:World)=>.919-.317*part(w)+.13*w.strength+.77*w.cue(275.31,279.13)
const sky=(w:World)=>.217+.691*part(w)+.31*flight(w)
const width=11.571,n=18,length=.893

/** Each panel keeps the same material length under compression. Odd
 * hinges go upstage, even ones downstage. The two hems meet at zero. */
function curtains(w:World,pins:Pin[]){
  const strips=pins.flatMap(p=>Array(2*n).fill(p))
  w.piece('Velvet folds',strips,(b,l)=>{
    b.box(length,15.31,.119,velvet,[0,0,0],undefined,1.373)
    for(const y of [-7.193,-6.891,7.191]){
      b.box(length,.149,.137,gold,[0,y,0])
      l.box(length,.037,.141,light,[0,y,0])
    }
    for(const j of [-1,1])b.box(.051,14.137,.123,flame,[j*.371,.139,0])
  },{far:177,pigment:pigment(w,'cloth'),emission:w.lens(house),motion:(w,o,_f,i)=>{
    const j=i%n,s=i%(2*n)<n?-1:1
    const dx=(1-.777*part(w))*width/n,dz=Math.sqrt(length*length-dx*dx)
    o.position.set(s*(width-(j+.5)*dx),9.709,1.491+dz*.5)
    o.rotation.y=Math.atan2((j%2?1:-1)*dz,-s*dx)
  }})
  w.piece('Velvet pelmet',pins,(b,l)=>{
    for(let j=0;j<3;j++){
      const x=(j-1)*7.79
      for(let k=0;k<3;k++){
        const hem=(t:number)=>17.539-(2.391-k*.731)*Math.sin(Math.PI*t)
        surface(b,k%2?0x83152b:velvet,21,3,(t,v)=>[x+7.79*(t-.5),hem(t)*(1-v)+18.317*v,2.671+.217*k+.231*Math.sin(19.31*t)])
        stem(l,light,t=>[x+7.79*(t-.5),hem(t),2.671+.217*k+.231*Math.sin(19.31*t)],.061,21,5)
      }
    }
  },{far:193,pigment:pigment(w,'cloth'),emission:w.lens(house)})
}

function stage(w:World,pins:Pin[]){
  w.piece('Proscenium',pins,(b,l)=>{
    b.box(27.91,2.371,15.317,wood,[0,.831,0])
    b.box(28.31,.291,15.71,night,[0,1.937,0])
    b.box(26.13,17.391,2.391,night,[0,9.971,-6.531])
    for(const s of [-1,1]){
      const x=s*12.771
      b.box(2.573,17.39,10.117,wood,[x,10.47,-.61])
      for(const u of [-1,0,1]){
        b.cyl(.413,.43,15.71,gold,[x+.73*u,9.939,4.319],undefined,11)
        for(const y of [2.731,17.11])b.cyl(.531,.547,.317,cream,[x+.73*u,y,4.319],undefined,11)
      }
      l.box(.13,15.937,.179,light,[x,9.73,4.73])
      twig(b,gold,[x,18.319,3.17],[0,21.131,3.17],.291,.317,9)
    }
    b.box(28.79,1.131,12.31,wood,[0,18.479,-.39])
    for(let i=0;i<23;i++){
      const x=(i-11)*1.19
      for(const y of [2.13,18.517]){
        const z=y>3?5.817:7.13
        b.cyl(.371,.391,.317,night,[x,y,z],up,9)
        l.ball(.217,light,[x,y+.119,z+.131],1,7,1.919)
      }
    }
    for(let j=0;j<3;j++)b.box(13.319-.719*j,.53,1.219,wood,[0,.261+j*.531,9.73-j*.937])
  },{far:201,pigment:pigment(w,'wood'),emission:w.lens(house)})
  w.piece('A taped window',pins,(b,l)=>{
    b.box(14.93,12.919,.73,cream,[0,9.31,-4.873])
    l.box(14.37,12.39,.317,0x91acbc,[0,9.31,-4.391])
    b.box(.39,12.617,.371,wood,[0,9.31,-4.171])
    b.box(14.739,.31,.371,wood,[0,9.31,-4.171])
    for(const s of [-1,1])for(const v of [-1,1]){
      for(const k of [-1,1])b.box(8.839,.371,.157,0x564747,[s*3.617,9.31+v*3.13,-3.93],tilt(.693*k))
    }
    for(const s of [-1,1])rod(b,[s*7.31,2.13,-3.73],[s*7.31,16.39,-3.73],.231,wood)
  },{far:177,emission:w.lens(sky)})
  falcon(w,w.offset(pins,0,8.419,-2.917,1.493),{back:0x545c69,breast:cream,claw:gold,eye:light,power:sky,
    travel:(w,o)=>{
      const q=flight(w)
      o.scale.setScalar(q)
      o.position.set(.93*Math.sin(.713*w.t),q*(2.173+.731*Math.cos(.719*w.t)),1.13+4.91*q)
      o.rotation.set(-.113,.37*Math.sin(.47*w.t),.137*Math.cos(.71*w.t),'YXZ')
    },wing:(w,f)=>.491*Math.sin(2.77*w.t+f)})
  w.glow(w.offset(pins,0,9.137,8.171),light,21.37,w=>3.171*house(w))
  halos(w,w.offset(pins,0,18.617,6.171),light,17.91,5.17,.31,house)
}

// The empty stalls stand between theatres. A draft passes along the
// front row and reaches the discarded tickets a little later.
function draft(w:World,chairs:Pin[],paper:Pin[]){
  const delays=plots.filter(p=>!p.feature()).map(p=>p.phase*1.13)
  const age=(w:World,i:number)=>{
    if(w.reduced)return 0
    const t=w.t-137.91-delays[i]
    return t-7.31*Math.floor(t/7.31)
  }
  const hinges=chairs.flatMap(p=>[-1,1].map(side=>w.offset([p],side*1.3085,1.229,5.245)[0]))
  w.piece('Velvet tip seats',hinges,(b,l)=>{
    b.box(1.853,.269,1.049,velvet,[0,0,.471])
    b.box(1.757,.067,.93,0xa92f39,[0,.129,.481])
    b.box(1.67,.047,.907,0x612535,[0,-.133,.491])
    b.box(1.79,.079,.061,gold,[0,.031,.993])
    const fan=new Strokes()
    for(let j=-4;j<=4;j++){
      const u=j/4
      fan.band([u*.109,-.164,.141],[u*.749,-.164,.851-u*u*.286],[.017,0,0],3.69)
    }
    fan.merge(l,light,1.07)
    for(const side of [-1,1])b.ball(.042,cream,[side*.761,-.153,.819],[1,.43,1],5)
  },{cast:false,emission:w.lens(w=>.59+.33*house(w)+.43*flight(w)),motion:(w,o,_f,i)=>{
    const row=Math.floor(i/2)
    if(i%2!==Math.floor(delays[row])%2)return
    const t=age(w,row),bounce=Math.max(0,t-.57)
    // The spring overshoots once before it can hold the cushion upright.
    const ease=Math.exp(-3.47*bounce)*(Math.cos(12*bounce)+3.47/12*Math.sin(12*bounce))
    o.rotation.x=-(1.073+.121*flight(w)+.153*ease)*smooth(0,.57,t)*(1-smooth(3.41,5.27,t))
  }})

  const stock=w.lens(w=>.77+.17*house(w)+.19*flight(w))
  const slips=w.grade(w.offset(paper.filter((_,i)=>!plots[i].feature()),0,0,0))
  w.assembly(slips,97)
  // Both halves turn about the same perforation. Pitch into the light on
  // the way up, trail the loose end, then lay the ticket flat on the grade.
  for(const tail of [false,true]){
    w.piece(tail?'Ticket counterfoil':'Flying ticket',slips,(_,l)=>{
      if(tail){
        l.box(.31,.019,.534,velvet,[.155,0,0])
        for(const x of [.061,.213,.253])l.box(.019,.023,.449,light,[x,0,0])
      }else{
        l.box(.91,.019,.534,cream,[-.455,0,0])
        l.box(.061,.023,.534,flame,[-.819,0,0])
        for(let j=-3;j<=3;j++){
          l.box(.019,.023,.039,night,[-.041,0,j*.073])
          l.box(.029,.023,.311,velvet,[-.443+.057*j,0,0],[0,j*.217,0])
        }
      }
    },{emission:stock,motion:(w,o,f,i)=>{
      const u=smooth(.36,5.13,age(w,i))
      const sail=Math.sin(Math.PI*u)
      const wind=sail*(2.19+.47*flight(w))
      o.position.set(.19+1.47*sail*Math.sin(5.71*u+f),.023+wind,.31*sail*Math.cos(7.17*u+f))
      const fold=tail?.123+.613*sail*Math.sin(19.73*u+f):0
      o.rotation.set(sail*(-1.07+.319*Math.cos(12.73*u+f)),.317+tau*u,
        fold+.53*sail*Math.sin(17.13*u+f),'YXZ')
    }})
  }
}

export const emptyStalls:Place={
  number:84,id:'joker-james-zanaves',name:'Empty Stalls',accent:'#ed7352',duration:279.592,
  description:'Heavy red velvet parts to reveal four taped panes, a silver falcon and a theatre of empty chairs.',
  setting:{
    light:[[0x1c142f,0x812735,0x592434,0xff8b43,.931,.131],[0x131931,0x455275,0x34354b,0x9aacc3,.931,.219],
      [0x221730,0xaf5333,0x682d32,0xff7931,.873,.113]],ground:['paving',0x251e32,0x51323f],horizon:['city',0x1e1d36,0x573142],
    sky:'moon',air:'ash',lamps:'gas',haze:3.93,wet:.839,bearing:1.179,overcast:.431,changes:[.391,.513,.79,.93],
  },
  *build(w){
    const base=w.row(p=>p.feature()&&p.at(32.19,p.sign*10.731,1,-.119,p.outer?.113:-.113))
    w.assembly(base,187)
    curtains(w,base)
    stage(w,base)
    yield
    const chairs=w.grade(w.row((p,r)=>!p.feature()&&p.at(29.31,p.sign*9.91,r.range(.931,1.17),-.217)))
    w.assembly(chairs,157)
    w.piece('Empty seats',chairs,b=>{
      for(let j=0;j<4;j++){
        const h=.519+j*.531,z=4.71-j*3.317
        b.box(21.93,h+1,4.17,night,[0,h*.5-.491,z])
        for(let i=0;i<8;i++){
          const x=(i-3.5)*2.617
          b.box(2.191,1.71,.417,velvet,[x,h+1.379,z],[-.171,0,0])
          if(j===0&&(i===3||i===4))rod(b,[x-1.13,h+.71,z+.535],[x+1.13,h+.71,z+.535],.061,gold,7)
          else b.box(2.13,.371,1.531,velvet,[x,h+.71,z+.571])
          for(const s of [-1,1])b.box(.239,1.217,1.917,wood,[x+s*1.089,h+.61,z+.57])
        }
      }
    },{far:157,pigment:pigment(w,'cloth')})
    const paper=banks(w,1)
    draft(w,chairs,paper)
    w.piece('Ticket stubs',paper,b=>{
      for(let j=0;j<9;j++)b.box(.931,.037,.431,j%2?cream:velvet,[2.131*Math.sin(j),.097,1.31*Math.cos(j)],[0,j*.931,0])
    },{far:97})
    mist(w,0x8c635e,.317,w=>.31+.391*w.cue(169.93,173.11))
  },
}
