import {smooth} from '../../../core/math'
import {halos} from '../air'
import {banks,belt,orchard} from '../flora'
import {hoop,rod,stem,Strokes,surface} from '../forms'
import {cushion,slipper} from '../linens'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {microphone} from '../stage'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const snow=0xebeefe,ink=0x15233e,steel=0x59789d,sky=0x76dcff,ruby=0x852e5d,cobalt=0x244bba
const lost=(w:World)=>w.arc(.283,.329,.351,.391)+w.arc(.531,.584,.62,.831)
const echo=(w:World)=>.171+.931*w.arc(.16,.223,.509,.617)+.691*w.arc(.691,.791,.817,.963)
const miles=(w:World)=>w.cue(99.67,120.53)
const gone=(w:World)=>w.cue(122.81,131.31)

function bed(w:World,plots:Pin[]){
  w.piece('Sleepless iron bed',plots,(b,l)=>{
    b.box(13.21,.381,8.67,ink,[0,1.569,0])
    b.box(13.37,1.27,8.49,snow,[0,2.391,0])
    for(const s of [-1,1]){
      const h=s<0?5.71:3.471
      const x=s*6.93
      for(const d of [-1,1]){
        const z=d*4.291
        b.cyl(.19,.211,h+.617,steel,[x,h*.5-.117,z],undefined,8)
        b.ball(.341,steel,[x,h+.31,z],1,8)
        l.ball(.217,sky,[x,h+.61,z],1,7,2.41)
        rod(b,[-6.91,1.891,z],[6.93,1.891,z],.149,steel)
      }
      for(let i=-4;i<5;i++)rod(b,[x,1.77,i*.861],[x,h,i*.861],.084,steel,5)
      rod(b,[x,h,-4.29],[x,h,4.29],.137,steel)
      cushion(b,snow,cobalt,[-4.41,3.71,s*1.931],1.937,.671,1.797,.169)
    }
  },{far:177,pigment:pigment(w,'foil'),emission:w.lens(echo)})
  w.piece('Blue duvet',plots,(b,l)=>{
    const y=(x:number,z:number)=>3.361+.19*Math.sin(x*2+z*.697)-2.391*Math.max(0,Math.abs(z)-4.061)
    surface(b,cobalt,24,24,(u,v)=>{
      const x=-2.819+9.47*u,z=(v-.5)*9.31
      return [x,y(x,z),z]
    })
    const check=new Strokes()
    for(let i=0;i<12;i++)for(let j=0;j<23;j++){
      const x=-2.29+.757*i,z=-4.541+j*.391
      check.band([x,y(x,z)+.069,z],[x,y(x,z+.391)+.069,z+.391],[.019,0,.011])
    }
    check.merge(l,sky,.693)
  },{far:157,pigment:pigment(w,'cloth'),emission:w.lens(echo)})
  vapour(w,'Cloud under the quilt',w.offset(plots,0,-.411,2.73),0x7dc5ff,23.71,4.71,.47,echo)
}

const count=19
const x=(j:number)=>j*1.071-9.641
const y=(j:number)=>3.341+j*.847
const z=(j:number)=>2.61*Math.sin(j*.359)
function stairs(w:World,start:Pin[]){
  const steps=start.flatMap(p=>Array.from({length:count},()=>p))
  w.piece('The running staircase',steps,(b,l)=>{
    b.box(1.21,.231,3.471,steel,[0,-.134,0])
    b.box(1.219,.071,3.473,ink,[0,-.034,0])
    l.box(.911,.109,3.487,sky,[0,-.126,0],undefined,1.741)
    for(const side of [-1,1])b.box(.111,.319,3.37,snow,[side*.53,-.173,0])
  },{far:186,margin:24,emission:w.lens(w=>.437+echo(w)),motion:(w,o,f,i)=>{
    const j=i%count,fall=lost(w)*smooth(2,11,j)
    o.position.set(x(j)+fall*1.631*Math.sin(j*3.61),y(j)-fall*(3.41+.4*j+.497*Math.sin(f+j)),z(j))
    o.rotation.set(.431*fall*Math.sin(j),.281*fall,.73*fall*Math.cos(j*2.37))
  }})
  for(const s of [-1,1])w.piece('Running shoe '+s,start,(b,l)=>{
    slipper(b,ruby,snow)
    hoop(l,0xff897b,-.53,.67,.467,.159,.147,.047,0,tau,1.731,12)
    stem(l,sky,t=>[-.91+1.97*t,.167+.041*Math.sin(t*Math.PI),.419],.067,7,4,1.191)
  },{
    far:173,margin:24,motion:(w,o)=>{
      const stride=miles(w)*8.473+(s>0?.531:0)
      const idle=w.reduced?.5:stride%1
      const foot=smooth(.11,.879,idle)
      const j=1.071+(w.reduced?stride:Math.floor(stride)+foot)*2-(s>0?1:0)
      const fall=lost(w)*smooth(2,11,j)
      o.position.set(x(j),y(j)+.11+.71*Math.sin(foot*Math.PI)-fall*4,z(j)+s*.61)
      o.rotation.z=1.13*Math.sin(foot*6.28)-.61*fall
      o.scale.setScalar(1.337*w.cue(92.71,100.049)*(1-gone(w)))
    }
  })
  const top=w.offset(start,x(count-1),y(count-1),z(count-1))
  w.piece('Suspended voice',top,(b,l)=>{
    microphone(b,0,0,0,1.761,.079)
    stem(b,ink,t=>[-3.813*t,-4.741*t+.571*Math.sin(7.11*t),Math.sin(4.71*t)],.039,17)
    for(let i=0;i<3;i++)hoop(l,sky,.141,2.037,0,.33+.24*i,.33+.24*i,.023,tau*.31,tau*.367,2.17,13)
  },{far:147,margin:11,emission:w.lens(echo),motion:(w,o)=>{
    const further=miles(w)
    o.scale.setScalar(2.861-1.43*further)
    o.position.set(4.71*further,1.33*further, -6.31*further)
    o.rotation.z=.074*Math.sin(w.t*.71)
  }})
  halos(w,w.offset(top,0,4.71,0),sky,11.71,10.93,.37,echo)
}

export const sleepwalk:Place={
  number:22,id:'must-have-been-a-dream',name:'Sleepwalker Steps',accent:'#80cbff',duration:256.697,
  description:'Two running shoes chase a retreating microphone up the blue stairs of an iron bed.',
  setting:{
    light:[[0x161331,0x596b99,0x45517e,0xada0da,.77,.39],[0x091338,0x2366ab,0x20599c,0x67c9ff,.96,.214],
      [0x312952,0xcf8094,0x956e99,0xffcbad,.49,.113]],ground:['ice',0x112861,0x366c9f],
    horizon:['folds',0x25234a,0x55649d],sky:'moon',air:'mist',lamps:'hoop',wet:.561,bearing:1.031,haze:3.63,
    changes:[.131,.341,.673,.979],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(23.49,p.sign*14.31,1,-.193,p.outer?.23:-.23))
    bed(w,w.offset(plots,-6.119,0,0))
    stairs(w,w.offset(plots,2.839,0,0))
    yield
    const pillows=belt(w,2,32,8,.91,1.73)
    w.piece('Cloud of pillows',pillows,b=>cushion(b,snow,cobalt,[0,0,0],2.741,.891,2.117,.137),
      {far:147,pigment:pigment(w,'cloth'),margin:24,motion:(w,o,f)=>{
        o.position.y=7.41+5.71*Math.sin(f+.223*w.t)+7.43*lost(w)
        o.rotation.set(.491+f,.041*w.t+f,.41*Math.sin(.197*w.t+f))
      }})
    orchard(w,w.row((p,r)=>p.at(p.feature()?49:27,-p.sign*7.341,r.range(1.69,2.173),-.539)),0x393858,[steel,cobalt,ink],sky,true)
    w.piece('Spheres in the mist',banks(w,2),(b,l)=>{
      b.cyl(.094,.113,1.643,steel,[0,.67,0],undefined,8)
      l.ball(.49,sky,[0,1.497,0],1,11,1.973)
      for(let i=0;i<3;i++)b.box(1.21,.047,.047,snow,[0,1.51,0],tilt(i*1.047))
    },{far:109,emission:w.lens(echo)})
    mist(w,0x72b2ed,.379,w=>.813+lost(w),5.93)
  }
}
