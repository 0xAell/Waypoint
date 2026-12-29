import {Rng,smooth} from '../../../core/math'
import {halos} from '../air'
import {apartments,pane} from '../buildings'
import {banks,scree} from '../flora'
import {boulder,hoop,rod,twig} from '../forms'
import {cup,shade} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tilt,type Pin,type Place,type World} from '../world'

const wood=0x694034,walnut=0x422c2d,bone=0xd8bb92,clay=0x9b4c36,brass=0xd6a24c,amber=0xffbe64
const stone=[0x544b46,0x756b61,0x827267,0x585154,0xb19980]
const gather=(w:World)=>w.cue(50.93,73.31)*(1-w.cue(92.61,114.39))+w.cue(138.41,178.731)
const white=(w:World)=>w.cue(101.37,111.17)*(1-w.cue(117.41,136.17))
const home=(w:World)=>.247+1.29*(1-w.cue(33.91,47.291))+.77*w.cue(174.11,193.39)

function dresser(w:World,pins:Pin[]){
  w.piece('The empty dresser',pins,(b,l)=>{
    b.box(9.71,7.271,.61,walnut,[0,4.17,-1.87])
    b.box(10.19,.541,4.97,wood,[0,7.671,0])
    b.box(10.47,.193,5.11,brass,[0,7.913,0])
    b.box(10.01,.451,4.51,walnut,[0,.61,0])
    for(const s of [-1,1]){
      b.box(.543,7.31,4.193,wood,[s*4.571,4.041,0])
      rod(b,[s*4.39,.773,2.071],[s*4.39,7.371,2.071],.113,brass)
      for(const d of [-1,1])b.ball(.431,wood,[s*4.279,.303,d*1.73],[1,1.31,1],7)
    }
    for(let i=0;i<4;i++)b.box(9.41,.17,4.13,walnut,[0,.91+i*1.619,0])
    cup(b,1.73,8.019,.731,1.37,bone)
    shade(b,l,-2.27,8.019,.41,1.737,amber)
    b.box(.77,.137,1.413,0x7b302c,[-.191,8.073,.43],tilt(-.017))
  },{far:169,pigment:pigment(w,'wood'),emission:w.lens(home)})
  const drawers=pins.flatMap(p=>[p,p,p,p])
  w.piece('Sliding drawers',drawers,b=>{
    b.box(8.41,1.419,.311,wood,[0,0,2.073])
    b.box(8.213,.169,3.77,walnut,[0,-.547,0])
    for(const s of [-1,1]){
      b.box(.213,1.231,3.841,walnut,[s*3.97,0,0])
      b.box(3.713,1.057,.11,clay,[s*2.023,-.037,2.227])
      b.box(3.471,.859,.113,wood,[s*2.023,-.037,2.261])
      b.ball(.211,brass,[s*2.13,.071,2.381],1,7)
      hoop(b,brass,s*2.13,-.119,2.431,.419,.283,.077,0,Math.PI*2,1,11)
    }
  },{far:163,pigment:pigment(w,'wood'),margin:9,motion:(w,o,_f,i)=>{
    const j=i%4
    const open=w.cue(19.13+j*1.47,22.79+j*1.47)*(1-w.cue(166.13+j*1.93,180.61+j*1.93))
    o.position.set(0,1.741+j*1.619,open*(1.87+.911*Math.cos(j*3.17)))
  }})
  halos(w,w.offset(pins,-2.27,10.141,.871),amber,9.171,9.83,.37,home)
  w.glow(w.offset(pins,-2.27,9.713,.87),amber,8.17,w=>2.41*home(w))
}

function memorial(w:World,site:Pin[]){
  const count=41
  const chips=site.flatMap(p=>Array.from({length:count},()=>p))
  const r=new Rng(1139)
  const path=Array.from({length:count},(_,i)=>{
    const a=i*2*Math.PI/count+r.range(-.039,.039)
    return {x:Math.sin(a)*r.range(9.29,10.63),y:10.63+Math.cos(a)*r.range(8.71,9.77),
      z:r.range(4.93,6.51),s:r.range(.61,1.031),start:r.range(-13.391,11.61),shore:r.range(5.73,11.93),a}
  })
  w.piece('Forty-one stones',chips,(b,l)=>{
    boulder(b,stone[2],[0,0,0],[.919,1.391,.741],5731)
    boulder(b,stone[1],[.34,.317,.213],[.413,.597,.539],987,6)
    twig(l,bone,[-.491,.17,.679],[.497,.391,.593],.061,.013,4)
    twig(l,amber,[.029,.271,.723],[.219,.911,.391],.037,.006,4)
  },{far:161,pigment:pigment(w,'stone'),emission:w.lens(w=>.071+1.479*gather(w)),margin:26,motion:(w,o,_f,i)=>{
    const p=path[i%count]
    const q=smooth((i%count)/91,.543+(i%count)/91,gather(w))
    const flight=Math.sin(q*Math.PI)
    o.position.set(p.start+(p.x-p.start)*q+2.871*flight*Math.cos(p.a),
      .231+(p.y-.231)*q+6.841*flight,p.shore+(p.z-p.shore)*q)
    o.rotation.set(p.a+.297*q,.517*p.a+q*2.871,-p.a+1.91*flight)
    o.scale.setScalar(p.s)
  }})
  w.piece('Remnants of a wallpapered room',site,(b,l)=>{
    for(const x of [-10.37,9.71]){
      b.box(6.391,11.691,.471,wood,[x,5.11,-4.37])
      b.box(5.91,10.131,.271,bone,[x,4.693,-4.1])
      for(let i=0;i<13;i++)b.box(.109,10.391,.179,0xa37954,[x-2.741+i*.461,4.74,-3.941])
      pane(b,l,x,6.473,-3.799,3.891,5.61,walnut,amber,true,1.13)
      for(let j=0;j<3;j++)b.box(5.11,.69,.37,wood,[x,4.137+j*1.47,-3.417],tilt(j%2?.19:-.079))
      for(const s of [-1,1])b.box(.411,12.713,.917,walnut,[x+s*2.97,5.741,-4.11])
      b.box(7.37,.71,.941,wood,[x,11.617,-4.071],tilt(x<0?.413:-.311))
    }
    for(let i=0;i<11;i++)b.box(10.37,.377,.911,wood,[0,.123-.036*i,2.61+i*.911],tilt(.014*Math.sin(i)))
  },{far:183,pigment:pigment(w,'wood'),emission:w.lens(home)})
}

export const stones:Place={
  number:25,id:'po-kamushku',name:'Stone Inventory',accent:'#efb98a',duration:208.809,
  description:'Forty-one pebbles rise from the sand around a dresser in a roofless room, then settle into a ring.',
  setting:{
    light:[[0x755444,0xfcb069,0xb08a74,0xffbf63,.433,.147],[0x455262,0xc5c0b8,0xa7a5a4,0xe2edec,.473,.197],
      [0x394f5f,0xf99c69,0xad7359,0xffc571,.41,.191]],ground:['sand',0x92715b,0xbe9571],
    horizon:['dunes',0x5e4a48,0xb68c72],sky:'storm',air:'snow',lamps:'gas',wet:.161,bearing:-.438,haze:4.17,
    changes:[.27,.51,.581,.896],
  },
  *build(w){
    w.clouds(w=>.309+.649*white(w))
    w.play(w=>{w.brush.sparks.value=.13+1.43*white(w);w.brush.breeze.value=.67+1.61*white(w)})
    const room=w.row(p=>p.feature()&&p.at(25.341,p.sign*14.71,1,-.193,p.outer?.211:-.211))
    w.assembly(room,169)
    dresser(w,room)
    memorial(w,room)
    yield
    const rows=w.row((p,r)=>!p.feature()&&p.at(28,r.range(-7,7),[1.31,r.range(.41,.931),1],-.913))
    apartments(w,rows,{wall:0x977662,band:wood,pane:amber,floors:3,bays:7,power:home,balconies:true})
    scree(w,banks(w,4),stone)
    mist(w,0xdfccc1,.389,w=>.391+white(w))
  }
}
