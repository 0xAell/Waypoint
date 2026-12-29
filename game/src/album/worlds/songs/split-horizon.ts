import * as T from 'three'
import {Rng} from '../../../core/math'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,scree} from '../flora'
import {flock} from '../flight'
import {boulder,loft,rod,Strokes,stem,twig,wire} from '../forms'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {breaker} from '../surf'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const ink=0x20283a,teal=0x4ad8d5,coral=0xff553a,ash=0x52646a,cream=0xffe3b6

function fault(w:World){
  return w.cue(27.66,33.72)*(1-w.cue(51,64)) + w.cue(94.69,100.89)*(1-.52*w.cue(132,151))
}
function flood(w:World){
  return .047+w.cue(33.82,36.92)*(1-w.cue(48.71,62))+1.14*w.cue(100.89,104.1)*(1-w.cue(121,143))
}
function flare(w:World){
  return w.cue(44.77,49.24)*(1-w.cue(52,64))+w.cue(110.62,117.26)*(1-w.cue(133,151))
}

/** Paired faces of the same geological fracture, with the broken edges
 * inset from a line of glowing stone. The seam widens in two passes. */
function schism(w:World,pins:Pin[]){
  const m=pigment(w,'stone')
  const pulse=w.lens(w=>.49+1.21*fault(w)+.79*flare(w)+w.strength*.19)
  for(const side of [-1,1]){
    const random=new Rng(3917+side)
    w.piece(side<0?'Western summit':'Eastern summit',pins,(b,l)=>{
      const rock=[0x193340,0x304856,0x465560,0x627775]
      for(let j=0;j<8;j++){
        const x=side*(2.27+(j%4)*2.2),z=(j<4?0:-3)+random.range(-.76,.71)
        const h=23.41-(j%4)*3.87+random.range(-3.14,1.31)
        const lean=side*random.range(.246,1.72)
        const r=random.range(1.51,2.69)
        loft(b,rock[j%4],[[-2,r*1.31,r*1.41,x,z],[h*.31,r,r*1.16,x+lean*.13,z+.41],
          [h*.83,r*.81,r*.97,x+lean*.67,z+.27],[h*.93,r*.49,r*.694,x+lean*.83,z],
          [h,.03,.03,x+lean,z-.83]],6,.29*j)
        const faultLine=(t:number):V=>[x+lean*t+side*.47*Math.sin(4.61*t+j),h*t,z+(.89-.17*t)*r]
        stem(l,j%3===0?coral:teal,faultLine,t=>.028+.089*Math.sin(Math.PI*t),6,4,1.11)
        for(let k=0;k<3;k++){
          const t=.29+k*.16
          const p=faultLine(t)
          twig(l,teal,p,[p[0]+side*r*.47,p[1]+1.77,p[2]-.31],.041,.004,4)
        }
      }
      const cut=new Strokes()
      let a:V=[side*.33,.0,2.11]
      for(let i=1;i<19;i++){
        const b:V=[side*(.49+.089*i+.336*Math.cos(i*3.971)),i*1.12,2.11-.032*i]
        cut.band(a,b,[.061,0,.039],.64)
        a=b
      }
      cut.merge(l,cream,2.64)
    },{far:311,cast:false,pigment:m,emission:pulse,margin:5,motion:(w,o,f)=>{
      const lift=fault(w)
      o.position.set(side*(lift*2.21+.64),lift*(1.19+.44*Math.cos(f)),0)
      o.rotation.z=-side*(.011+.123*lift)
    }})
  }
  halos(w,w.offset(pins,0,11.31,2.4),teal,16.81,26.71,.22,w=>.29+fault(w))
  w.piece('Chips of levitated basalt',pins,(b,l)=>{
    const r=new Rng(91182)
    for(let j=0;j<19;j++){
      const where:V=[r.range(-2.17,2.13),r.range(1,19),r.range(-1,2)]
      const size=r.range(.114,.69)
      boulder(b,ash,where,[size,size*1.65,size],476+j,5)
      l.box(.096,.217,.11,coral,[where[0],where[1],where[2]+size],tilt(j),1.79)
    }
  },{far:171,cast:false,motion:(w,o,f)=>{
    const k=fault(w)
    o.scale.setScalar(k)
    o.position.y=k*(4.19+.74*Math.sin(.61*w.t+f))
    o.rotation.y=.37*Math.sin(.46*w.t+f)
  }})
}

function shoal(w:World,spires:Pin[]){
  const ledges=w.grade(w.offset(spires,0,0,0))
  for(const p of ledges)p.matrix.elements[13]+=.83
  w.piece('Scree and shattered shelves',ledges,b=>{
    const r=new Rng(28433)
    for(let i=0;i<38;i++){
      const a=tau*i/38
      const x=Math.cos(a)*r.range(8.67,12.93)
      const z=Math.sin(a)*r.range(3.31,5.61)-1.27
      const s=r.range(.58,2.11)
      boulder(b,[0x203642,0x365564,0x455964,ink][i%4],[x,-.19,z],[s*1.36,s*r.range(.57,1.91),s],20471+i,6)
    }
    for(let i=0;i<29;i++){
      const x=r.range(-14.6,14.4)
      const s=r.range(.26,.92)
      boulder(b,ash,[x,-.11,r.range(2.3,6.4)],[s*1.34,s*.91,s],55217+i,5)
    }
  },{far:221,pigment:pigment(w,'stone'),cast:false})
  w.piece('Rip tide',ledges,(_b,l)=>{
    const fringe=new Strokes()
    const foam=(f:number,r:number,h:number):V=>{
      const a=f*tau
      const q=1+.079*Math.sin(9*a)+.029*Math.cos(23*a)
      return [(13+r)*q*Math.cos(a),.13+h+.08*Math.sin(13*a),(6+r)*q*Math.sin(a)-.8]
    }
    const r=new Rng(72795)
    for(let j=0;j<244;j++){
      const f=r.next(),d=r.range(-1.31,1.99),h=r.range(-.12,.24)
      fringe.line(foam(f,d,h),foam(f+r.range(.002,.037),d,h*.75),r.range(.025,.091),.31)
    }
    fringe.merge(l,0xbdebe8,1.17)
  },{cast:false,far:197,emission:w.lens(w=>.39+.61*flood(w)),motion:(w,o,f)=>{
    const roll=.56*w.t+f
    o.position.y=.13*Math.sin(roll*1.73)
    o.scale.set(1+.049*Math.sin(roll),1,1+.104*Math.cos(roll))
  }})
  vapour(w,'Surf against the rocks',w.offset(ledges,0,-.44,6.7),0xa6e4dc,19,3.87,.286,w=>.51+flood(w))
}

function horns(w:World){
  const posts=w.row((p,r)=>p.at(9.17,r.range(-17,17),r.range(.71,1.11),-.19,p.outer?.67:-.63))
  w.piece('Harbour horns',posts,(b,l)=>{
    b.cyl(.413,.571,1.58,ash,[0,.114,0],undefined,8)
    b.cyl(.149,.23,4.89,cream,[0,2.9,0],undefined,8)
    for(let k=0;k<4;k++)b.cyl(.237,.241,.36,coral,[0,1.83+k*.711,0],undefined,8)
    for(const sign of [-1,1]){
      b.box(2.17,.091,.164,ink,[0,4.21,0])
      const x=sign*.739
      b.cyl(.69,.157,1.19,cream,[x,4.69,.261],[Math.PI/2,0,0],12)
      b.cyl(.626,.41,.091,ink,[x,4.69,.821],[Math.PI/2,0,0],12)
      l.torus(.57,.031,coral,[x,4.69,.879],undefined,tau,1.41)
      b.cyl(.159,.18,.217,ash,[x,4.69,.91],[Math.PI/2,0,0],8)
      wire(b,[0,3.76,0],[x,4.42,-.34],.037,ink,.416,8)
      rod(b,[sign*.21,.271,0],[sign*.74,1.54,0],.061,ink,5)
    }
    l.ball(.17,teal,[0,5.47,0],[1,1.37,1],8,2.37)
    b.box(.73,.89,.53,ink,[0,1.06,.21])
    for(let j=0;j<3;j++)l.box(.54,.06,.053,coral,[0,.91+.139*j,.496],undefined,1.27)
  },{far:163,emission:w.lens(w=>.57+.613*fault(w)+.21*w.strength)})
  halos(w,w.offset(posts,0,5.47,.24),teal,3.1,3.1,.34,w=>.27+fault(w))
}

export const splitHorizon:Place={
  number:1,id:'zakrichu-na-ves-mir',name:'Split Horizon',accent:'#62f6e7',duration:153,
  description:'Harbour horns face the split mountains as a wave of coral light races through the flats.',
  setting:{
    light:[
      [0x0c3859,0xee876b,0x64767e,0xffac74,.33,.163],
      [0x07132c,0x226d77,0x1b4252,0x90f4ea,.92,.214],
      [0x324a76,0xf5956f,0xbf7772,0xffba65,.31,.211],
    ],
    ground:['sea',0x053b46,0x218b8d],horizon:['spires',0x14263a,0x517580],
    air:'embers',sky:'binary',lamps:'relay',wet:.89,bearing:-.314,overcast:.291,haze:3.17,
    changes:[.313,.446,.581,.764],
  },
  *build(w){
    const sunset=new T.Color(0xfe5639)
    w.play(w=>{
      const glow=flare(w)
      const {light}=w.site
      light.sun.lerp(sunset,.591*glow)
      light.fog.lerp(sunset,.29*glow)
      light.horizon.lerp(sunset,.63*glow)
      w.brush.sparks.value=.217+1.24*glow+.371*fault(w)
      w.brush.breeze.value=.793+.689*flood(w)
    })
    const spires=w.row((p,r)=>p.group%3!==2&&p.at(p.outer?r.range(31,53):r.range(33,39),
      p.sign*(p.i===95?9:r.range(-7,8)),r.range(.77,1.31),-1.41,r.range(-.19,.21)))
    schism(w,spires)
    yield
    const rollers=w.row((p,r)=>p.at(r.range(18.41,23.11),p.sign*r.range(-6.12,7.34),r.range(.796,1.25),-.24,r.range(-.33,.31)))
    breaker(w,rollers,flood,[0x155967,0x16777a,0x20928d,0x2fb7b1,0x7ec9b7,0x319997],0xe5fff7)
    vapour(w,'Sea spume',w.offset(rollers,0,-1,4),0xadfff4,17,11,.47,flood)
    horns(w)
    yield
    const flats=w.row((p,r)=>p.group%3===2&&p.at(31,0,r.range(.93,1.26),-.16,r.range(-.2,.21)))
    apartments(w,flats,{wall:0x526575,band:0x315667,trim:0x7d9998,pane:0xff633b,floors:5,bays:7,
      balconies:true,fireEscape:true,power:w=>.27+2.27*flare(w)})
    const district=w.row((p,r)=>p.outer&&p.at(62,r.range(-9,9),r.range(.91,1.57),-.38))
    apartments(w,district,{wall:0x304c58,band:0x1e344c,pane:0xff705b,floors:6,bays:5,power:w=>.41+1.81*flare(w)})
    yield
    scree(w,banks(w,4),[0x243945,0x425462,0x253d43])
    const nests=w.row(p=>p.group%6===1&&p.at(26,0,1,12))
    flock(w,nests,{body:cream,wing:0x83989f,tip:ink,count:6,size:1.21,rise:w=>flood(w)*7.31})
    shoal(w,spires)
  }
}
