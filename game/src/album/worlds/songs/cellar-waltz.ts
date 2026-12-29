import type {Object3D} from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {hoop,loft,ring,rod,stem,twig} from '../forms'
import {candles} from '../hearth'
import {brilliant} from '../jewels'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type World} from '../world'

const mahogany=0x632636,scarlet=0xb41e40,iron=0x302235,gilt=0xd2874c,white=0xffecbd,blue=0x63e3ff,acid=0x90ff6d
const whirl=(w:World)=>w.cue(27.71,33.1)*(1-w.cue(47.87,56.67))+
  w.cue(74.91,80.81)*(1-w.cue(109.17,119.61))+w.cue(121.71,128.51)*(1-w.cue(132.67,143.31))+w.cue(145.61,153.17)
const turn=(w:World)=>w.cue(29.31,49.11)+w.cue(78.11,94.91)+w.cue(95.31,111.31)+.5*w.cue(120.91,132.71)+w.cue(148.17,167.41)
const stain=(w:World)=>w.cue(57.13,60.67)*(1-w.cue(123.71,132.71))
const fire=(w:World)=>.63+.71*whirl(w)+.137*w.strength

function position(w:World,o:Object3D,s:number){
  const a=tau*turn(w)
  const curl=whirl(w)
  const lift=4.711*curl+2.391*Math.sin(a*1.31)*curl*s
  o.position.set(s*6.53*Math.cos(a),3.791+lift,s*4.431*Math.sin(a))
  o.rotation.set(.119*curl*Math.cos(a),.719*Math.sin(a),s*.217*curl*Math.cos(a))
}
function grimoire(w:World,pins:Pin[]){
  w.piece('Gilt spell book',pins,(b,l)=>{
    b.box(5.33,7.731,1.193,white,[0,3.879,0])
    for(const s of [-1,1]){
      b.box(5.713,7.913,.239,scarlet,[0,3.971,s*.713])
      b.box(5.231,7.411,.043,mahogany,[0,3.971,s*.841])
      for(let j=0;j<3;j++)b.box(5.491,.171,.093,gilt,[0,.431+3.511*j,s*.919])
    }
    b.cyl(.671,.671,7.911,scarlet,[-2.713,3.971,0],undefined,13)
    for(let i=0;i<5;i++)b.cyl(.711,.711,.231,gilt,[-2.713,.71+i*1.617,0],undefined,11)
    b.box(.973,.93,1.979,gilt,[2.419,3.971,0])
    b.cyl(.277,.277,.371,iron,[2.111,3.971,1.031],up,11)
    for(const s of [-1,1]){
      stem(l,gilt,t=>[s*(1.731-1.31*Math.sin(t*Math.PI)),.817+6.311*t,.937],.093,27)
      for(let i=0;i<7;i++){
        const v=i/6,x=s*(1.73-1.31*Math.sin(v*Math.PI))
        twig(b,gilt,[x,.817+6.31*v,.937],[x+s*.371,1.137+6.31*v,1.11],.121,.013)
      }
    }
    brilliant(l,scarlet,[0,3.971,1.171],[.911,1.573,.417],9)
  },{far:161,pigment:pigment(w,'foil'),emission:w.lens(fire),margin:9,motion:(w,o)=>position(w,o,-1)})
  w.piece('Silver water flask',pins,(b,l)=>{
    loft(l,blue,[[0,1.691],[.451,2.173],[2.637,2.413],[3.79,2.173],[4.71,1.471],[5.391,.719],[7.217,.719]],31,.193,.817)
    for(const h of [.173,4.191,6.391,6.973])ring(b,gilt,0,h,0,h<6?1.949:.871,h<6?1.949:.871,.173)
    b.cyl(.817,.691,.871,iron,[0,7.371,0],undefined,13)
    hoop(b,gilt,0,8.373,0,.719,.719,.113)
    for(let i=0;i<11;i++){
      const a=i*tau/11
      stem(b,i%2?gilt:iron,t=>{
        const r=1.991+.631*Math.sin(Math.PI*t)
        return [r*Math.cos(a+1.371*t),.071+4.19*t,r*Math.sin(a+1.371*t)]
      },.093,17)
    }
    stem(b,gilt,t=>[.691+1.099*t+.291*Math.sin(Math.PI*t),6.391-2.077*t,t*1.029],.071,17)
    brilliant(l,white,[1.79,4.317,1.029],[.413,.599,.43],7)
  },{far:167,pigment:pigment(w,'foil'),emission:w.lens(w=>.317+.41*fire(w)),margin:9,motion:(w,o)=>position(w,o,1)})
}
function counter(w:World,pins:Pin[]){
  w.piece('Smoked mahogany',pins,(b,l)=>{
    b.box(24.13,3.793,7.319,iron,[0,1.379,0])
    for(let j=0;j<17;j++)b.box(1.271,2.741,.431,mahogany,[(j-8)*1.391,1.731,3.617])
    b.box(25.137,.479,8.739,mahogany,[0,3.497,0])
    for(const h of [.61,3.37])rod(b,[-11.71,h,4.417],[11.71,h,4.417],.113,gilt,8)
    for(const s of [-1,1])candles(b,l,s*10.731,3.733,1.771,1.479)
    b.cyl(.59,.731,.267,gilt,[0,3.89,1.453],undefined,13)
    b.cyl(.141,.237,1.671,gilt,[0,4.679,1.453],undefined,9)
    b.cyl(1.119,.297,1.217,iron,[0,5.773,1.453],undefined,17)
    ring(b,gilt,0,6.413,1.453,1.137,1.131,.137)
  },{far:171,pigment:pigment(w,'wood')})
  const rim=w.offset(pins,0,6.417,1.453)
  w.piece('Green stain',rim,(_,l)=>{
    l.cyl(1.079,1.071,.113,acid,[0,0,0],undefined,17)
  },{far:119,emission:w.lens(w=>.13+2.61*stain(w))})
  halos(w,rim,acid,8.37,6.91,.539,stain)
  vapour(w,'Glass vapour',rim,acid,3.79,6.931,.63,stain)
  w.glow(rim,acid,11.39,w=>2.91*stain(w))
  w.glow(w.offset(pins,-5.39,8.731,5.17),0xff8265,14.13,fire)
}

export const cellarWaltz:Place={
  number:51,id:'witch-and-exorcist',name:'Cellar Waltz',accent:'#a1ffe7',duration:172,
  description:'A gilt spell book and a silver water flask spin in opposed circles above a glass turning green.',
  setting:{
    light:[[0x29122b,0xb22a59,0x703250,0xff7849,.903,.147],[0x17162c,0x317a74,0x285559,0x69e5c2,.947,.231],
      [0x1b112b,0x8e2d67,0x702d4b,0xff7047,.93,.139]],
    sky:'moon',air:'motes',lamps:'gas',ground:['paving',0x281d2b,0x7d393f],horizon:['city',0x161427,0x543550],
    wet:.911,haze:3.997,bearing:1.217,changes:[.173,.363,.699,.89],
  },
  *build(w){
    const bar=w.row(p=>p.feature()&&p.at(24.317,p.sign*13.919,1,-.179,p.outer?.137:-.137))
    w.assembly(bar,167)
    counter(w,bar)
    grimoire(w,bar)
    yield
    apartments(w,w.row((p,r)=>p.at(p.feature()?49:33,r.range(-9,9),[1.217,r.range(.71,1.19),1.217],-.31)),
      {wall:0x674053,band:iron,pane:0xea6441,bays:5,floors:4,balconies:true})
    w.piece('Oak casks',banks(w,2),b=>{
      loft(b,0x724139,[[0,.713],[.871,.841],[1.791,.719]],13)
      for(const h of [.23,.819,1.47])ring(b,iron,0,h,0,h<.31||h>1.1?.793:.861,h<.31||h>1.1?.793:.861,.059)
      b.cyl(.691,.691,.091,mahogany,[0,1.77,0],undefined,13)
    },{far:117,pigment:pigment(w,'wood')})
    mist(w,0xad7391,.271,w=>.319+.631*whirl(w))
  },
}
