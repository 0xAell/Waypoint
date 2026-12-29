import {halos} from '../air'
import {flock} from '../flight'
import {banks,scree} from '../flora'
import {boulder,ring,stem,Strokes,surface,twig} from '../forms'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {escarpment} from '../stone'
import {breaker} from '../surf'
import {tau,type Pin,type Place,type V,type World} from '../world'

const salt=0xe4dad0,blush=0xc78968,basalt=0x283245,blue=0x46d9ee,gold=0xffaf4b,ash=0x694d4f
const seawater=(w:World)=>w.cue(13.31,18.91)*(1-w.cue(27.91,36.71))+w.cue(117.71,126.31)*(1-w.cue(132.71,141.31))
const melt=(w:World)=>.33*w.cue(47.31,50.51)+.31*w.cue(69.91,77.91)+.36*w.cue(85.19,95.91)
const shine=(w:World)=>.17+.741*melt(w)+.79*seawater(w)+.317*w.strength
const dip=(w:World)=>w.cue(117.71,126.31)*(1-w.cue(134.13,146.87))

const bump=(x:number,y:number)=>Math.exp(-x*x-y*y)
function width(y:number){
  const t=Math.max(0,Math.min(1,(y+6.171)/13.271))
  return (4.731+.69*t)*Math.sin(t*Math.PI)**.49*(1-.231*bump(0,(y+4.71)/2.631))
}
/** Sculpt in the frontal plane so that the lips, sockets, tear tracks
 * and eyelids follow exactly the same stone, including on a quarter turn. */
function face(x:number,y:number){
  const t=Math.abs(x),rx=width(y)
  const q=Math.sqrt(Math.max(0,1-(t/(rx+.001))**2))
  const nose=1.731*bump(x/.689,(y+.417)/1.731)+.791*bump(x/.83,(y+1.031)/.511)
  const cheek=.891*bump((t-2.63)/1.631,(y+.771)/1.931)
  const brow=.571*bump((t-2.173)/1.617,(y-2.319+.071*t)/.537)
  const orbit=-.913*bump((t-2.13)/1.331,(y-1.193)/.937)
  const mouth=.331*bump(x/1.713,(y+2.961)/.717)+.39*bump(x/1.197,(y+4.917)/.713)
  return -.347+q*(rx*.991+nose+cheek+brow+orbit+mouth)
}
function sleeper(w:World,pins:Pin[]){
  const stone=pigment(w,'stone')
  const light=w.lens(shine)
  w.play(w=>{stone.color.setHex(salt).lerp(w.accent,.479*melt(w))})
  w.piece('Salt face',pins,(b,l)=>{
    surface(b,salt,129,79,(u,v)=>{
      const a=tau*(u-.5),y=v*13.271-6.171,x=width(y)*Math.sin(a)
      return [x,y,Math.cos(a)>=0?face(x,y):-.347+width(y)*Math.cos(a)]
    },1.239)
    for(const s of [-1,1]){
      const curve=(t:number,y:number,d:number):V=>{
        const x=s*(.957+2.397*t)
        const h=y-.319*Math.sin(t*Math.PI)+.09*t
        return [x,h,face(x,h)+d]
      }
      stem(b,ash,t=>curve(t,1.391,.09),t=>.061+.131*Math.sin(Math.PI*t),27)
      stem(l,blue,t=>curve(t,1.191,.139),t=>.037+.071*Math.sin(Math.PI*t),27)
      stem(b,basalt,t=>curve(t,2.157,.137),t=>.071+.131*Math.sin(Math.PI*t),19)
      for(let j=0;j<3;j++){
        const x=s*(1.71+.431*j)
        stem(l,j%2?blue:gold,t=>{
          const y=.971-t*(3.39+.91*j),a=x+.039*Math.sin(t*7.371+j)
          return [a,y,face(a,y)+.079]
        },.043,31,5,.73)
      }
      b.ball(.19,ash,[s*.491,-1.319,face(.491,-1.319)+.071],[1.11,.49,.619],9)
      for(let j=0;j<7;j++){
        const x=s*(1.39+j*.531),y=6.19-j*.317
        brilliant(b,j%2?0x91a9a3:0xd6ccb7,[x,y,-.49],[.813,1.17+Math.sin(j*3.71)**2,.87],7)
      }
    }
    stem(b,ash,t=>{
      const x=(t-.5)*3.197,y=-2.91+.039*x*x-.119*Math.cos(x*3.93)
      return [x,y,face(x,y)+.081]
    },t=>.043+.071*Math.sin(Math.PI*t),27)
    const veins=new Strokes()
    for(let j=0;j<23;j++){
      const x=2.71*Math.sin(j*6.97),y=3.19+1.341*Math.cos(j*3.13)
      veins.line([x,y,face(x,y)+.079],[x+.117,y+.17,face(x+.117,y+.17)+.079],.023)
    }
    veins.merge(b,blush)
  },{far:157,pigment:stone,emission:light,margin:12,motion:(w,o)=>{
    o.position.y=8.91-6.171*dip(w)
    o.rotation.y=.31+.113*Math.sin(w.t*.217)
  }})
  const count=29
  w.piece('Amber runoff',pins.flatMap(p=>Array(count).fill(p)),(_,l)=>{
    l.ball(.139,gold,[0,0,0],[1,2.17,1],7)
  },{far:121,margin:14,cast:false,emission:light,motion:(w,o,_f,i)=>{
    const j=i%count,t=(j*.618+w.t*.537)%1
    const x=(j%2?1:-1)*(1.371+1.517*Math.cos(j*5.13)**2)
    const y=.87-10.91*t*t
    const z=face(x,Math.max(-2.63,y))+.183+.631*t
    const a=.31+.113*Math.sin(w.t*.217)
    o.position.set(x*Math.cos(a)+z*Math.sin(a),8.91-6.171*dip(w)+y,z*Math.cos(a)-x*Math.sin(a))
    o.scale.setScalar(melt(w)*(.391+1.731*t))
  }})
  w.glow(w.offset(pins,-2.91,10.19,8.91),blue,13.31,w=>1.137*(1-dip(w)))
  w.glow(w.offset(pins,5.737,9.531,6.831),gold,11.71,w=>2.39*melt(w))
}
function basin(w:World,pins:Pin[]){
  w.piece('Basalt pool',pins,(b,l)=>{
    boulder(b,basalt,[0,-.39,-2.91],[9.17,5.61,6.81],543,11)
    for(let i=0;i<23;i++){
      const a=tau*i/23,x=Math.cos(a),z=Math.sin(a)
      const h=2.131+1.19*Math.cos(a*2.17)**2+1.431*(1-z)
      twig(b,i%2?ash:basalt,[7.617*x,-1,5.17*z+2.479],[8.317*x,h,6.719*z+2.47],1.913,1.49,6)
    }
    ring(l,blue,0,1.417,5.417,6.931,4.19,.071)
  },{far:179,pigment:pigment(w,'stone'),emission:w.lens(shine)})
  halos(w,w.offset(pins,0,5.391,4.139),blue,19.31,11.71,.39,seawater)
}
export const saltDawn:Place={
  number:54,id:'zarya',name:'Dawn in Salt',accent:'#ffa766',duration:146.87,
  description:'The rising sun draws amber tears from a sleeping salt cliff before it dives into turquoise spray.',
  setting:{
    light:[[0x19304d,0x6499bb,0x38597b,0xb0e5fa,.743,.131],[0x181125,0x792242,0x542640,0xff8b51,.961,.081],
      [0x5b3968,0xff8e54,0xb9624c,0xffcd67,.43,.259]],
    sky:'sun',air:'spray',lamps:'dock',ground:['sea',0x183852,0x498692],horizon:['sound',0x1d293e,0x544561],
    wet:.937,haze:3.471,bearing:1.213,changes:[.11,.171,.271,.571],
  },
  *build(w){
    const stones=w.row(p=>p.feature()&&p.at(27.413,p.sign*12.17,1,-.191,p.outer?.213:-.213))
    basin(w,stones)
    sleeper(w,stones)
    yield
    const crests=w.row(p=>p.at(p.feature()?17.417:26.37,p.sign*(p.feature()?12.31:-13.71),1,-.29))
    breaker(w,crests,w=>seawater(w)*(.71+.59*dip(w)),[0x194b6b,0x1b96a9,0x47cee3,0x9bfefa])
    escarpment(w,w.row((p,r)=>p.at(p.outer?63:49.71,-p.sign*14.91,r.range(.731,1.27),-.871)),[basalt,0x5c6573,ash],0x42959f,541)
    flock(w,w.row(p=>p.feature()&&p.at(36.71,-p.sign*4.1,1,17.319)),{body:salt,wing:0xece6dd,tip:basalt,count:7,size:2.19})
    scree(w,banks(w,2),[ash,basalt,0x6e6358])
    mist(w,0x6ad4ee,.431,w=>.317+seawater(w))
  },
}
