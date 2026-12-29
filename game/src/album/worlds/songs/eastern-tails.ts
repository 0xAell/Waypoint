import {halos} from '../air'
import {banks,reeds} from '../flora'
import {hoop,ring,rod,stem,surface,triangle,twig,wire} from '../forms'
import {cup} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import type {Pin,Place,V,World} from '../world'

const lacquer=0x742330,rust=0xc44d25,black=0x211c2b,indigo=0x3e3d66,paper=0xffdca9,clay=0x963927
const fire=0xff7731,gold=0xffbe57,red=0xf32225
const reveal=(w:World)=>.11+.19*w.cue(14.39,29.73)+.71*w.cue(84.87,93.41)-.71*w.cue(134.37,148.43)+.537*w.cue(161.37,174.71)
const hunt=(w:World)=>w.cue(98.71,108.93)*(1-w.cue(125.39,149.19))
const bright=(w:World)=>.41+.83*reveal(w)+.641*hunt(w)

function vixen(w:World,pins:Pin[]){
  w.piece('Vixen · lacquer and stone',pins,b=>{
    b.cyl(5.671,6.731,1.731,black,[0,.491,0],undefined,8)
    b.cyl(5.351,5.791,.639,lacquer,[0,1.63,0],undefined,8)
    ring(b,gold,0,1.517,0,5.87,5.87,.123,1,8)
    b.ball(2.41,indigo,[0,4.19,-.319],[1.041,1.37,1.219],9)
    twig(b,black,[0,3.691,.719],[0,8.737,1.391],2.091,1.291,9)
    for(const s of [-1,1]){
      const x=1.919*s
      b.ball(1.71,black,[x,3.517,.29],[.817,1.113,1.339],9)
      b.ball(.611,paper,[x,2.413,2.071],[1,.679,1.77],8)
      twig(b,indigo,[s*1.113,6.671,1.571],[s*.741,2.39,2.717],.637,.37,8)
      b.ball(.53,paper,[s*.741,2.271,2.931],[1,.671,1.47],8)
      for(let j=0;j<5;j++){
        const y=7.71-j*.537
        triangle(b,j%2?paper:gold,[0,y+.49,3.073],[s*(1.871-.19*j),y+.619,2.31],[0,y-.491,3.241])
      }
    }
    ring(b,lacquer,0,7.697,1.29,1.89,1.751,.287)
    hoop(b,gold,0,7.217,3.243,.497,.573,.111)
  },{far:173,pigment:pigment(w,'foil')})
  w.piece('Vixen · watchful head',w.offset(pins,0,9.381,1.59),(b,l)=>{
    b.ball(2.114,indigo,[0,0,0],[1.279,.877,1.093],10)
    twig(b,black,[0,.219,1.171],[0,-.471,3.811],1.173,.447,8)
    b.ball(.531,black,[0,-.411,3.77],[1.079,.713,.693],8)
    for(const s of [-1,1]){
      twig(b,indigo,[s*1.571,.97,.19],[s*2.793,4.173,-.131],1.17,.073,5)
      triangle(b,lacquer,[s*1.311,1.173,1.137],[s*2.381,1.27,.973],[s*2.531,3.47,.419])
      triangle(b,paper,[s*3.171,-.277,.931],[s*1.271,-1.581,1.11],[0,-.79,3.631])
      l.ball(.419,gold,[s*1.11,.31,1.891],[1.731,.719,.51],9,2.77)
      b.ball(.241,black,[s*1.041,.331,2.037],[.491,1.173,.371],7)
      twig(b,paper,[s*.391,.473,2.29],[s*2.173,1.13,1.391],.173,.031,6)
      for(let j=0;j<3;j++)rod(b,[s*.741,-.531,2.93],[s*3.41,-.671+.257*j,2.171],.019,paper,4)
    }
  },{far:177,margin:9,emission:w.lens(bright),motion:(w,o,f)=>{
    o.rotation.set(.193+.117*Math.sin(w.t*.73+f),.317*Math.sin(.217*w.t+f)+.911*hunt(w),-.13*reveal(w))
  }})
  const tails=w.offset(pins,0,4.31,-2.19).flatMap(p=>Array.from({length:9},()=>p))
  w.piece('Nine folding copper tails',tails,(b,l)=>{
    const plume=(u:number,v:number):V=>{
      const d=(u-.5)*2,crest=Math.sin(Math.PI*v)
      return [.937*Math.sin(v*9.47)+1.61*d*crest,15.641*v,.97*Math.sin(v*6.91)-.73*Math.abs(d)*crest+.1*Math.cos(u*17.71)]
    }
    surface(b,rust,9,23,plume)
    surface(l,fire,9,7,(u,v)=>{const q=plume(u,.73+v*.27);q[2]+=.053;return q},1.71)
    for(const d of [0,.5,1])stem(b,d?paper:gold,t=>plume(d,t),t=>.131-.09*t,23,5)
    for(let i=1;i<8;i++)stem(l,gold,t=>plume(t,.147+i*.071),.037,7,4,1.131)
  },{far:186,margin:21,cast:false,pigment:pigment(w,'foil'),emission:w.lens(bright),motion:(w,o,f,i)=>{
    const j=i%9-4,k=reveal(w)
    const a=j*(.117+.277*k)
    o.position.z=-.263*Math.abs(j)
    o.rotation.set(-.151+.096*Math.sin(.719*w.t+f+j),.073*j,a+.031*Math.cos(.691*w.t-j))
    o.scale.setScalar(.47+.53*k-.039*Math.abs(j))
  }})
  halos(w,w.offset(pins,0,11.93,-3.31),red,24.71,21.17,.319,bright)
  w.glow(w.offset(pins,0,7.11,6.09),fire,9.41,w=>2.17*bright(w))
}

function inns(w:World,site:Pin[]){
  w.piece('Lantern tea houses',site,(b,l)=>{
    b.box(17.411,.931,11.61,black,[0,.19,0])
    b.box(14.797,7.917,7.341,clay,[0,4.17,-.91])
    for(let j=0;j<11;j++){
      const x=(j-5)*1.321
      l.box(1.171,5.337,.239,paper,[x,3.391,2.87],undefined,.63)
      b.box(.117,6.113,.213,lacquer,[x,3.717,3.041])
      for(let k=0;k<4;k++)b.box(1.37,.117,.217,lacquer,[x,1.37+k*1.371,3.071])
    }
    for(const y of [6.41,10.11]){
      const r=y>9?7.93:10.111
      for(const d of [-1,1]){
        const roof=(u:number,v:number):V=>[r*(2*u-1),y+3.071*(1-v)**2+1.417*(2*u-1)**4,d*v*6.731-.91]
        surface(b,black,19,9,roof)
        for(let k=0;k<15;k++)stem(b,indigo,t=>roof(k/14,t),.091,9,5)
        stem(b,rust,t=>roof(t,1),.237,19,6)
      }
    }
    for(const s of [-1,1])b.box(.519,8.379,.519,lacquer,[s*8.051,4.011,4.971])
    table(b,0,.63,5.617,7.731,1.679,1.791,black)
    for(const s of [-1,1])cup(b,1.63*s,2.31,5.71,1.17,paper)
    wire(b,[-8.17,7.171,5.39],[8.17,7.171,5.39],.061,black,1.741)
    for(let i=0;i<7;i++){
      const u=(i+.5)/7,x=(u-.5)*16.34,h=6.271-6.964*u*(1-u)
      l.ball(.637,red,[x,h,5.39],[1,1.53,1],11,1.87)
      for(const y of [-.81,0,.81])ring(b,black,x,h+y,5.39,y?.391:.671,y?.391:.671,.073,1,9)
    }
  },{far:187,pigment:pigment(w,'wood'),emission:w.lens(bright)})
}

export const easternTails:Place={
  number:37,id:'okhota-na-lisitsu',name:'Nine Copper Tails',accent:'#ff752f',duration:192.393,
  description:'A seated lacquer vixen opens nine copper tails above a scarlet river and lantern tea houses.',
  setting:{
    light:[[0x61485d,0xff9969,0xd46e55,0xffad56,.39,.113],[0x1b1836,0xb32d47,0x8c343a,0xff4449,.847,.381],
      [0x261838,0x75425e,0x6e3c5c,0xb48bff,.917,.313]],ground:['river',0x5b1627,0xce3923],horizon:['spires',0x29223b,0x6c3041],
    sky:'sun',air:'leaves',lamps:'lantern',wet:.873,haze:3.27,bearing:.793,disc:.119,changes:[.11,.473,.683,.911],
  },
  *build(w){
    const court=w.row(p=>p.feature()&&p.at(27.791,p.sign*12.31,1,-.143,p.outer?.211:-.211))
    w.assembly(court,173)
    vixen(w,court)
    yield
    inns(w,w.row((p,r)=>p.at(p.feature()?51.193:27.17,-p.sign*12.373,r.range(.93,1.231),-.471)))
    reeds(w,banks(w,3),[indigo,black,clay],gold,true)
    mist(w,0xe78863,.31,w=>.391+hunt(w))
  }
}
