import {halos} from '../air'
import {banks} from '../flora'
import {hoop,rod,stem,surface,twig} from '../forms'
import {clusters} from '../garden'
import {flame} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {shingle} from '../shore'
import {tau,type Pin,type Place,type V,type World} from '../world'

const ink=0x181927,stone=0x4e4355,iron=0x514653,white=0xffeee6,stalk=0x4f6349,scarlet=0xf32833,amber=0xff9454
const burn=(w:World)=>w.cue(43.79,51.09)*(1-w.cue(68.71,75.97))+w.cue(103.97,109.63)*(1-w.cue(125.83,143.33))
const bloom=(w:World)=>w.cue(14.79,20.31)*(1-w.cue(91.31,98.79))+w.cue(99.61,109.39)*(1-w.cue(127.39,143.91))
const light=(w:World)=>.317+.73*bloom(w)+.67*burn(w)+.17*w.strength
function lilies(w:World,pins:Pin[]){
  w.piece('Two tall stems',pins,(b,l)=>{
    for(const s of [-1,1]){
      stem(b,stalk,t=>[s*(4.67-.87*Math.sin(5.17*t)),5.931+7.17*t,1.31*t],t=>.279-.14*t,23,7)
      l.ball(.51,scarlet,[5.451*s,13.1,1.331],1,11,1.71)
      for(let j=0;j<5;j++){
        const a=tau*j/5
        rod(b,[5.451*s,13.1,1.331],[5.451*s+Math.cos(a),13.971,1.331+Math.sin(a)],.077,stalk)
      }
    }
  },{far:189,emission:w.lens(light)})
  const heads=[-1,1].flatMap(s=>w.offset(pins,5.451*s,13.1,1.33))
  const petals=heads.flatMap(p=>Array.from({length:17},()=>p))
  w.piece('Curling spider lilies',petals,(b,l)=>{
    // Reflexed petals pass back under their long, rising stamens.
    const petal=(t:number,v:number):V=>{
      const a=3.927*t-1.29
      const k=1.49+.71*t
      const edge=(v*2-1)*Math.sin(Math.PI*t)
      return [k*Math.sin(a)+1.431,.713+k*Math.cos(a)+.17*edge*edge+.123*Math.cos(13*t),edge*.41+.31*Math.sin(t*3.97)]
    }
    surface(b,scarlet,19,5,petal,2.17)
    stem(l,0xff3734,t=>petal(t,.5),.039,21,4)
    const anther=(t:number):V=>[4.239*t,3.591*t+.831*Math.sin(t*5.49),-.731*t]
    stem(l,0xff5b44,anther,.049,16,5,1.31)
    l.ball(.16,amber,anther(1),[1.47,.69,.87],7,2.11)
  },{far:161,emission:w.lens(light),cast:false,motion:(w,o,f,i)=>{
    const p=i%17,a=p*tau/17,k=bloom(w)
    const angle=.117*Math.sin(w.t+.61*p+f)
    o.rotation.set(angle*.71,a,.731-.967*k+.29*Math.sin(7.19*p)+angle,'YZX')
    o.scale.setScalar((.747+.311*k)*(.91+.239*Math.cos(13.39*p)))
  }})
  halos(w,heads,scarlet,15.93,11.37,.291,bloom)
  w.glow(w.offset(heads,1,1.39,3.31),scarlet,11.37,w=>3.73*bloom(w))
}

function arches(w:World,pins:Pin[]){
  w.piece('Lancet bridge',pins,(b,l)=>{
    for(const x of [-15,-5,5,15]){
      b.cyl(1.31,1.619,5.97,stone,[x,2.47,0],undefined,8)
      b.cyl(1.619,1.773,.673,ink,[x,1.09,0],undefined,8)
      for(const s of [-1,1]){
        twig(b,ink,[x,-.317,1.531*s],[x,5.713,.719*s],.67,.419,8)
        l.box(.131,2.97,.13,amber,[x,2.61,1.872*s])
      }
    }
    for(const x of [-10,0,10])for(const s of [-1,1]){
      const point=(t:number,v:number):V=>[x+s*4.11*(1-t*t),1.11+4.719*t,3.391*v-1.69]
      surface(b,stone,13,2,point)
      for(const u of [0,1]){
        stem(b,ink,t=>point(t,u),.31,13,7)
        stem(l,amber,t=>point(t,u),.323,13,7,.219)
        for(let k=0;k<10;k++){
          const [a,y,z]=point(Math.sqrt(k/10),u)
          const h=5.91-y
          b.box(.59,h,.93,k%2?stone:ink,[a,5.91-h/2,z])
        }
      }
    }
    b.box(34.41,.971,4.73,ink,[0,5.973,0])
    b.box(34.73,.173,4.87,stone,[0,6.471,0])
    for(const s of [-1,1]){
      for(let j=0;j<31;j++)b.box(.113,1.57,.19,iron,[(j-15)*1.11,7.311,2.23*s])
      b.box(34.71,.19,.17,ink,[0,8.13,2.23*s])
      const x=s*14.67
      b.cyl(.59,.793,3.67,ink,[x,8.369,0],undefined,9)
      b.cyl(1.61,1.13,.719,stone,[x,10.111,0],undefined,9)
      for(let j=0;j<4;j++)b.box(.137,2.731,.191,iron,[x+1.131*Math.cos(j*tau/4),11.781,1.19*Math.sin(j*tau/4)])
      b.cyl(.317,1.371,1.71,ink,[x,13.91,0],undefined,9)
    }
  },{far:193,pigment:pigment(w,'stone'),emission:w.lens(light)})
  const lamps=[-1,1].flatMap(s=>w.offset(pins,s*14.67,10.39,0,1.039))
  const deck=Array.from({length:11},(_,j)=>w.offset(pins,(j-5)*2.651,6.39,-1.93,1.71+.431*Math.sin(j*2.31))).flat()
  flame(w,lamps,w=>.173+.713*w.cue(13.41,15.13))
  flame(w,deck,burn)
  w.glow(w.offset(pins,0,8.591,1.319),amber,21.739,w=>4.31*burn(w))
}
function transept(w:World,pins:Pin[]){
  w.piece('River rose windows',pins,(b,l)=>{
    b.box(13.19,15.31,7.93,ink,[0,6.93,0])
    b.box(15.71,.391,8.491,stone,[0,14.41,0])
    for(const s of [-1,1]){
      b.box(9.731,.73,8.31,stone,[s*3.31,17.273,0],[0,0,-s*.773])
      b.box(1.37,19.311,1.93,ink,[s*6.59,9.331,4.13])
      b.cyl(.017,1.391,5.19,stone,[s*6.59,21.471,4.13],undefined,6)
    }
    for(let j=0;j<12;j++){
      const a=j*tau/12,x=2.97*Math.cos(a),y=9.193+2.97*Math.sin(a)
      hoop(b,stone,x,y,4.13,.731,.731,.11,0,tau,1,13)
      l.ball(.791,j%2?scarlet:white,[x,y,4.11],[.93,.93,.231],8,.71)
      rod(b,[0,9.193,4.19],[x,y,4.19],.119,stone)
    }
    hoop(b,stone,0,9.193,4.13,4.13,4.13,.291)
    l.ball(1.471,amber,[0,9.193,4.11],[1,1,.11],12)
  },{far:217,emission:w.lens(light)})
}
export const scarletCrossing:Place={
  number:61,id:'krasivo',name:'Scarlet Crossing',accent:'#ff5965',duration:146.296,
  description:'Two spider lilies unfurl on an old stone bridge that burns twice between the rose windows.',
  setting:{
    light:[[0x151631,0x394371,0x303250,0xed9b81,.817,.161],[0x2d3041,0x878796,0x626675,0xc8b9ba,.851,.217],
      [0x241635,0xd04437,0x6b3245,0xff9157,.891,.129]],ground:['river',0x151a32,0x40466a],horizon:['spires',0x1f2136,0x443243],
    air:'ash',sky:'moon',lamps:'gas',wet:.97,bearing:.671,haze:3.93,overcast:.571,changes:[.413,.513,.659,.743],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(30.131,p.sign*10.91,1,-.193,p.outer?.171:-.171))
    arches(w,sites)
    lilies(w,sites)
    yield
    transept(w,w.row((p,r)=>!p.feature()&&p.at(26.73,p.sign*r.range(-14.91,14.41),r.range(.791,1.331),-.39)))
    shingle(w,banks(w,2),[stone,iron,ink])
    clusters(w,banks(w,2),[white,white,scarlet],stalk)
    mist(w,0x7a6075,.291,w=>.419+.613*burn(w))
    w.play(w=>{w.brush.sparks.value=.271+1.731*burn(w)})
  },
}
