import {halos} from '../air'
import {apartments,fence,pane} from '../buildings'
import {orchard} from '../flora'
import {rod,stem,wire} from '../forms'
import {bench,guitarCase,pack,stationClock} from '../keepsakes'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {electric,sleepers,viaduct,type Rail,type Run} from '../rail'
import {roll} from '../turns'
import {type Pin,type Place,type World} from '../world'

const ink=0x263740,green=0x38664f,coral=0xcf4931,amber=0xffbe66,cream=0xf6dfad
const arrival=(w:World)=>w.cue(39.93,48.36)*(1-w.cue(55.41,62.31))
const kioskLight=(w:World)=>.23+.37*w.site.light.dark+1.14*w.cue(106.46,112.31)*(1-w.cue(119.13,136.27))

// A late kiosk stop holds while the city falls asleep.
export function distance(t:number){
  return (roll(t,15,22)-roll(t,45,48))*(374/28)+
    (roll(t,55,58)-roll(t,98,102))*(748/43.5)+roll(t,116,125)*15.93
}

function station(w:World,pins:Pin[]){
  const light=(w:World)=>.62+.71*w.site.light.dark+.39*arrival(w)
  w.piece('Gabled footbridge waiting room',pins,(b,l)=>{
    b.box(18.1,.691,6.98,0x695b56,[0,.071,0])
    b.box(18.19,.17,7.18,cream,[0,.423,0])
    b.box(15.61,3.71,4.16,0x975038,[0,2.321,-.766])
    for(const s of [-1,1]){
      b.box(8.19,.17,5.19,green,[4.18*s,4.71,-.693],[0,0,-.13*s])
      for(let i=0;i<4;i++){
        const x=s*(1.91+i*1.97)
        pane(b,l,x,2.41,1.381,1.17,1.77,cream,amber,true,1)
        b.box(.137,3.84,.139,green,[x,2.34,2.64])
        rod(b,[x,3.26,2.67],[x,4.27,3.67],.074,green)
      }
      b.box(.991,3.13,.27,green,[s*.521,2.08,1.411])
      l.box(.68,1.76,.067,amber,[s*.522,2.49,1.58],undefined,1.39)
      b.box(.163,1.21,.138,cream,[s*.513,2.19,1.612])
    }
    b.box(18.21,.171,2.97,green,[0,4.23,2.671])
    b.box(18.34,.26,.198,cream,[0,4.13,4.11])
    l.box(17.62,.08,.16,amber,[0,3.963,4.02],undefined,1.7)
    b.box(.143,2.49,.149,green,[0,4.79,3.636])
    for(const q of [-1,1]){
      rod(b,[q*1.92,4.23,3.636],[q*.631,5.591,3.636],.094,green)
    }
    b.box(4.38,.11,1.21,0x7e6e61,[0,.217,4.37])
    bench(b,-4.17,.54,2.41,3.86,0xaf6138,green)
    bench(b,4.19,.54,2.41,3.86,0xaf6138,green)
    b.box(2.21,.38,1.36,0x766156,[6.46,4.82,-.43])
    b.cyl(.319,.377,2.36,ink,[6.11,5.191,-.36],undefined,9)
  },{emission:w.lens(light),far:236})
  vapour(w,'Steam from the tea counter',w.offset(pins,6.11,6.24,-.36),0xffdbb9,6.71,7.71,.34,w=>.76+.79*arrival(w))
  stationClock(w,w.offset(pins,0,5.54,3.61,.94),cream,green,light)
  halos(w,w.offset(pins,0,5.39,4.11),amber,6.8,6.8,.21,light)
}

function forecourts(w:World,pins:Pin[]){
  w.piece('Two pumps and a milk counter',pins,(b,l)=>{
    b.box(17.81,.267,9.41,0x847065,[0,-.041,0])
    b.box(17.14,.489,8.72,coral,[0,4.21,0])
    l.box(17.17,.171,8.74,amber,[0,4.29,.051],undefined,1.48)
    for(const s of [-1,1]){
      const x=s*6.36
      b.cyl(.223,.257,4.16,cream,[x,2.119,0])
      l.box(2.66,.113,1.44,amber,[x,3.91,1.79],undefined,1.71)
    }
    b.box(5.21,3.61,4.39,0x908365,[-4.51,1.91,-.69])
    pane(b,l,-4.53,2.173,1.54,4.64,1.99,coral,amber,true,1.58)
    b.box(5.43,.169,.81,cream,[-4.51,1.047,1.89])
    for(let j=0;j<12;j++){
      const h=.371+.249*Math.sin(j*.791)
      b.cyl(.116,.133,h,[green,coral,0x8790a5,0x6d4424][j%4],[-6.53+j*.36,1.16+h*.5,1.98],undefined,6)
    }
    for(let i=0;i<2;i++){
      const x=.61+i*3.81
      b.box(2.19,.196,1.57,cream,[x,.131,1])
      b.box(.99,1.83,.619,coral,[x,1.061,1])
      b.box(.872,.71,.643,cream,[x,1.443,1])
      l.box(.69,.293,.121,0x89ecbb,[x,1.48,1.31],undefined,1.281)
      stem(b,ink,t=>[x+.39+.86*Math.sin(Math.PI*t),1.42+.25*Math.sin(t*6.28)-.69*t,1.037],.058,13,6)
      b.box(.21,.341,.19,green,[x+.461,1.46,1.139])
    }
    wire(b,[-5.87,3.86,3.41],[6.39,3.86,3.41],.039,ink,.416)
  },{emission:w.lens(kioskLight),far:197})
  halos(w,w.offset(pins,-4.4,2.013,3.27),0xff9851,11,6,.37,kioskLight)
}

export const amberJunction:Place={
  number:68,id:'relsy-i-poezda',name:'Amber Junction',accent:'#ffaf6b',duration:200.014,
  description:'The last sleeper waits above a kiosk, a guitar case and a single packed bag.',
  setting:{
    light:[
      [0x573457,0xf59c58,0x915e55,0xffc36a,.44,.237],
      [0x0b1627,0x823947,0x44334a,0xdf8874,.953,.114],
      [0x27304d,0xf9854d,0x97475a,0xffcf87,.692,.154],
    ],
    ground:['yard',0x332e34,0x6a5c48],horizon:['city',0x282738,0x735a61],
    sky:'sun',air:'leaves',lamps:'platform',bearing:-.37,wet:.61,overcast:.36,haze:3.61,
    changes:[.217,.501,.691,.991],
  },
  *build(w){
    const runs:Rail[]=[
      {x:37.6,reverse:false,deck:8.18,phase:35},
      {x:192.57,reverse:true,deck:8.43,phase:274},
    ]
    const run:Run={spacing:374,cars:6,length:16.59,position:w=>distance(w.reduced?0:w.seconds)}
    viaduct(w,runs,green,0xc79366)
    yield
    const train={sides:0xc39059,lower:0x872b24,belt:0xffdf99,glass:0x162532,light:0xffc66e,
      power:(w:World)=>.79+.616*w.site.light.dark+.24*arrival(w)}
    sleepers(w,runs,run,train)
    electric(w,runs,run,{...train,lower:coral,sides:0x48686e})
    yield
    const desks=w.row(p=>(p.i%3===2||p.i===78)&&p.at(17.4,p.sign*11.36,1,-.083,p.outer?.171:-.171))
    station(w,desks)
    forecourts(w,w.row(p=>p.i%3===0&&p.i!==78&&p.at(16.7,p.sign*3,.973,-.071)))
    yield
    const bags=w.row(p=>p.i%3!==0&&p.at(6.41,p.sign*16.36,1.34,-.086,p.outer?.19:-.19))
    w.piece('One packed bag and a guitar',bags,b=>{
      bench(b,0,0,0,3.81,0xa8693a,green)
      pack(b,-.63,.544,.021,1.32,coral)
      guitarCase(b,1.54,0,.411,1.38,0x652e2e,.261)
      b.box(.426,.034,.274,0xfedb9a,[.334,.54,.02],[0,.21,0])
    },{far:101,pigment:pigment(w,'wood')})
    fence(w,w.row(p=>p.at(5.71,-p.sign*17.2)),green,false,14.6)
    orchard(w,w.row((p,r)=>p.at(r.range(9,16),-p.sign*r.range(11,22),r.range(1.17,1.94),-.31)),0x613f35,
      [0x5c5331,0xcc7037,0x956433,0xe5a344])
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?r.range(49,71):r.range(44,53),r.range(-6,6),
      [r.range(.97,1.42),r.range(.47,1.4),1],-.061)),{
      wall:0x8c6457,band:0x75453d,trim:0x47323b,pane:0xffbb69,floors:7,bays:7,
      bright:.417,power:w=>.73+.411*w.site.light.dark-.671*w.cue(89.37,99.26),
    })
    w.play(w=>{w.brush.sparks.value=1.371-.71*w.cue(83.41,101.1)+.39*w.cue(162.91,197.1)})
  },
}
