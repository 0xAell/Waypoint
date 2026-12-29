import {halos} from '../air'
import {rod,stem,surface,wire} from '../forms'
import {kites} from '../kites'
import {towers} from '../metro'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {saloon} from '../wheels'
import {tilt,type Pin,type Place,type World} from '../world'

const onyx=0x151a36,blue=0x344279,pearl=0xe5deee,coral=0xfe526d,lime=0x98ffe3,apricot=0xffc65d
const away=(w:World)=>w.arc(.014,.177,.203,.269)+w.arc(.284,.419,.477,.549)+w.arc(.558,.697,.741,.796)+w.rise(.803,.972)
const open=(w:World)=>.61+away(w)*.691+.13*w.strength
const hill=(x:number)=>3.19+.174*x+.00871*x*x
const ramp=(t:number)=>(t-.5)*46

function flyway(w:World,pins:Pin[]){
  w.piece('Highway on stilts',pins,(b,l)=>{
    surface(b,onyx,38,1,(u,v)=>[ramp(u),hill(ramp(u)),(v-.5)*7.37])
    for(const s of [-1,1]){
      const z=s*3.71
      surface(b,blue,38,1,(u,v)=>[ramp(u),hill(ramp(u))-1.37*v,z])
      for(const y of [-.439,.19])stem(l,y>0?coral:apricot,t=>[ramp(t),hill(ramp(t))+y,z+s*.071],.073,24,5,1.73)
      for(let i=0;i<16;i++){
        const x=3*i-22.5,y=hill(x)
        b.box(.17,1.27,.177,pearl,[x,y+.46,z])
        l.ball(.13,apricot,[x,y+1.17,z],[1,1.77,1],7,1.61)
        if(i%3===0){
          b.box(1.17,y+1.91,.911,blue,[x,y*.5-.931,s*2.531])
          rod(b,[x,y-.97,z],[x+3.77,.16,s*1.3],.157,blue)
          rod(b,[x,y-1.21,z],[x,y-1.21,0],.23,pearl)
        }
      }
      stem(b,pearl,t=>[ramp(t),hill(ramp(t))+.87,z],.073,24)
      for(let x=-21;x<22;x+=4)b.box(1.83,.051,.114,pearl,[x,hill(x)+.034,s*2.713],tilt(Math.atan(.174+.01742*x)))
    }
    surface(b,blue,34,1,(u,v)=>[ramp(u),hill(ramp(u))-1.37,(v-.5)*7.37])
    for(const x of [-23,23])b.box(.113,1.37,7.43,blue,[x,hill(x)-.69,0])
  },{far:201,emission:w.lens(open)})
  w.piece('Pearlescent getaway',pins,(b,l)=>{
    saloon(b,l,coral)
    for(const s of [-1,1]){
      b.box(1.371,.061,.181,pearl,[1.71,1.024,.23*s])
      b.box(2.151,.041,.181,pearl,[-.231,1.673,.23*s])
      l.box(.53,.139,.174,lime,[-2.713,.393,.671*s])
      stem(l,coral,t=>[-2.473-4.743*t,.736+.113*Math.sin(4.71*t),s*.877],t=>.067*(1-t),11,5,2.13)
      stem(l,apricot,t=>[-2.47-3.61*t,.56+.21*t,s*.627],t=>.037*(1-t),9,5,1.87)
    }
  },{far:171,pigment:pigment(w,'foil'),emission:w.lens(open),margin:26,motion:(w,o,f)=>{
    const x=-13.41+29.59*away(w)+1.11*Math.sin(.73*w.t+f)
    o.position.set(x,hill(x)+.131,0)
    o.rotation.z=Math.atan(.174+.01742*x)
    o.scale.setScalar(1.941)
  }})
}

export const runaway:Place={
  number:20,id:'take-me-there',name:'Twin Kite Run',accent:'#fda66d',duration:134.931,
  description:'A coral saloon climbs a flying slip road after two paper kites above the sleeping city.',
  setting:{
    light:[[0x090939,0x832764,0x3c3375,0xdf84c6,.821,.109],[0x211450,0xff616c,0x954876,0xff8e53,.537,.146],
      [0x70489b,0xffc475,0xf1865c,0xffbd57,.21,.239]],ground:['paving',0x211c3a,0x575679],
    horizon:['city',0x151431,0x585595],air:'motes',sky:'binary',lamps:'boulevard',wet:.691,bearing:.81,haze:3.87,
  },
  *build(w){
    const pads=w.row(p=>p.feature(2)&&p.at(23.53,p.sign*4.91,1,-.19,p.outer?.13:-.13))
    flyway(w,pads)
    yield
    const wings=w.offset(pads,-7.71,15.11,-.73,1.31)
    kites(w,wings,coral,pearl,apricot,away)
    kites(w,w.offset(pads,4.11,19.41,-.31,1.49),lime,apricot,blue,away)
    vapour(w,'Vapour trails',w.offset(pads,21.47,6.71,-.81),0xff8bac,13,7.11,.41,open)
    const lights=w.row((p,r)=>p.at(11.53,r.range(-8,8),1,0))
    w.piece('Crosswind markings',lights,(b,l)=>{
      for(const s of [-1,1]){
        b.cyl(.093,.237,5.13,blue,[s*8.71,2.311,0],undefined,7)
        wire(b,[s*8.71,4.73,0],[0,3.19,0],.031,onyx,.71)
        l.ball(.279,lime,[s*8.71,4.943,0],1,8,2.114)
        for(let i=0;i<3;i++){
          const x=i*1.97-2.31
          l.box(1.91,.17,.164,apricot,[x,1.93+.53*s,0],tilt(-s*.67),1.91)
          b.box(.19,1.97,.14,blue,[x,.81,-.31])
        }
      }
    },{far:139,cast:false,emission:w.lens(open)})
    halos(w,w.offset(lights,0,1.93,.21),coral,11.49,5.11,.27,open)
    yield
    const skyline=w.row((p,r)=>p.at(p.feature(2)?51:36,p.sign*r.range(-6,7),[1,r.range(.26,.94),1],-.31))
    towers(w,skyline,{shell:onyx,line:pearl,edge:blue,light:apricot,sky:lime,power:w=>1.23-w.p*.81})
    mist(w,0xf4a5b2,.153,open)
  }
}
