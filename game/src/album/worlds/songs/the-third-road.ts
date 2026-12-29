import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,leaf,stem,twig} from '../forms'
import {clusters,rose} from '../garden'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const stone=0x876763,oak=0x764233,velvet=0x921b39,ivory=0xf6ebd2,gold=0xf4af47,blue=0x2b6389,moss=0x446042
const gift=(w:World)=>w.cue(209.01,228.49)
const home=(i:number,w:World)=>1-w.cue(42.67+3*i,61.71+4*i)+w.cue([116.17,136.31,183.41][i],[128.71,148.17,194.41][i])
const place=(i:number,t:number):V=>[(i-1)*(11.91-4.71*t),.491+5.719*t,13.37-14.19*t]
const light=(w:World)=>.67+.591*gift(w)+.213*w.strength

function throne(w:World,plots:Pin[]){
  w.piece('Terrace of three roads',plots,(b,l)=>{
    for(let j=0;j<13;j++){
      const x=(j-6)*2.01
      boulder(b,j%3?stone:oak,[x,1.931,-6.31],[3.117,4.391,6.91],6211+j,7)
    }
    b.box(27.311,.591,9.311,stone,[0,5.873,-4.671])
    b.box(27.111,.231,9.21,moss,[0,6.237,-4.641])
    for(let i=0;i<3;i++){
      const tone=[velvet,gold,ivory][i]
      for(let j=0;j<17;j++){
        const [x,y,z]=place(i,j/16)
        b.box(4.171,y+1.317,1.931,stone,[x,y*.5-.681,z])
        b.box(4.117,.231,1.843,moss,[x,y+.091,z])
        b.box(2.617,.213,1.811,tone,[x,y+.137,z])
        if(j%3===1)for(const s of [-1,1]){
          b.cyl(.137,.217,1.771,oak,[x+s*2.11,y+.831,z],undefined,7)
          l.ball(.209,tone,[x+s*2.11,y+1.791,z],1,7,1.931)
        }
      }
      for(const s of [-1,1])stem(b,oak,t=>{
        const [x,y,z]=place(i,t)
        return [x+s*2.11,y+1.491,z]
      },.091,17,5)
    }
    for(const s of [-1,1])for(const q of [-1,1]){
      const x=3.137*s,z=-4.173+2.31*q
      b.cyl(.413,.791,5.19,oak,[x,8.67,z],undefined,8)
      b.cyl(.497,.619,.279,gold,[x,10.717,z],undefined,8)
      b.ball(.57,gold,[x,11.417,z],1,9)
    }
    b.box(7.311,1.097,5.63,oak,[0,9.361,-4.143])
    b.box(5.971,.749,4.69,velvet,[0,10.073,-4.19])
    b.box(6.319,8.771,.913,oak,[0,13.661,-6.37],[.071,0,0])
    b.box(5.671,7.931,.739,velvet,[0,13.561,-6.179],[.071,0,0])
    for(const s of [-1,1]){
      b.box(.971,.611,5.071,gold,[s*3.137,11.071,-4.191])
      b.cyl(.317,.619,9.47,gold,[s*3.091,14.11,-6.39],undefined,11)
      b.ball(.731,gold,[s*3.091,18.937,-6.397],1,11)
      twig(b,gold,[s*3.331,17.391,-6.371],[0,19.411,-6.131],.517,.319,9)
      for(let j=0;j<7;j++)l.ball(.116,gold,[s*2.31,10.98+j*.917,-5.57],1,7)
    }
    for(let j=0;j<11;j++){
      const a=tau*j/11
      leaf(l,gold,[0,14.131,-5.171],[2.19*Math.cos(a),14.131+2.19*Math.sin(a),-5.17],.33,.19,.13,5,.917)
    }
    brilliant(b,gold,[0,14.131,-5.11],[.91,1.391,.431],9)
  },{far:207,pigment:pigment(w,'wood'),emission:w.lens(light)})
}

function sons(w:World,pins:Pin[]){
  function returnHome(i:number):Motion{
    return (w,o,f)=>{
      const t=home(i,w),[x,y,z]=place(i,t)
      o.position.set(x,y+.913+.169*Math.sin(f+.731*w.t),z)
      o.rotation.set(.17,.49*Math.sin(w.t*.131+f),i===0?-.191:0)
      o.scale.setScalar(.391+.567*t)
    }
  }
  w.piece('First son • sword',pins,(b,l)=>{
    twig(b,ivory,[0,.37,0],[0,5.93,0],.61,.41,4)
    twig(b,ivory,[0,5.93,0],[0,7.031,0],.419,0,4)
    b.box(3.47,.391,.537,gold,[0,1.871,0])
    b.cyl(.239,.239,1.931,velvet,[0,.891,0],undefined,11)
    b.ball(.47,gold,[0,0,0],1,9)
    l.box(.171,4.31,.817,velvet,[0,4.019,0])
    brilliant(b,velvet,[0,1.871,.231],[.571,.771,.379],8)
  },{far:159,margin:21,pigment:pigment(w,'foil'),motion:returnHome(0)})
  w.piece('Second son • fortune',pins,(b,l)=>{
    b.box(4.631,2.391,2.371,oak,[0,1.173,0])
    b.box(4.731,1.993,.731,blue,[0,3.191,-1.571],[-.531,0,0])
    for(const s of [-1,1])b.box(.391,2.47,2.411,gold,[s*1.47,1.171,0])
    b.box(.831,1.13,.173,gold,[0,1.61,1.231])
    for(let j=0;j<37;j++){
      const a=2.39996*j,r=Math.sqrt(j/37)
      const x=r*1.917*Math.cos(a),z=.913*r*Math.sin(a)
      b.cyl(.489,.49,.239,gold,[x,3.331-r*1.03,z],[.23*Math.sin(a),0,.317*Math.cos(a)],11)
      if(j%4===0)l.ball(.113,gold,[x,3.439-r*1.03,z],1,6,1.891)
    }
  },{far:159,margin:21,pigment:pigment(w,'foil'),motion:returnHome(1)})
  w.piece('Third son • wildflower',pins,(b,l)=>{
    stem(b,moss,t=>[.39*Math.sin(t*6.27),3.17*t,0],.139,17)
    for(const s of [-1,1])leaf(b,moss,[0,1.39,0],[s*1.819,2.13,.19],.537,.437,.27)
    rose(b,[0,3.47,0],1.311,ivory)
    l.ball(.571,0xffda83,[0,3.671,.331],1,9,1.937)
  },{far:159,margin:21,emission:w.lens(light),motion:returnHome(2)})
  w.piece('Heir’s circlet',pins,(b,l)=>{
    b.cyl(2.191,1.931,1.17,gold,[0,.617,0],undefined,19)
    for(let j=0;j<11;j++){
      const a=tau*j/11,x=Math.cos(a),z=Math.sin(a)
      twig(b,gold,[2.067*x,1.093,2.067*z],[2.473*x,2.537,2.473*z],.57,.119,5)
      l.ball(.17,ivory,[2.473*x,2.537,2.473*z],1,7,1.87)
      brilliant(b,j%2?blue:velvet,[2.11*x,.61,2.11*z],[.39,.43,.39],7)
    }
  },{far:169,margin:17,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    const t=gift(w)
    o.position.set(7.2*t,20.391+3.17*Math.sin(t*Math.PI)-7.93*t,-5.77+4.93*t)
    o.rotation.y=.137*w.t
  }})
  halos(w,w.offset(pins,7.19,11.791,-.81),gold,17.61,17.61,.41,gift)
  w.glow(w.offset(pins,7.19,11.791,3.71),gold,13.31,w=>2.791*gift(w))
}

export const thirdRoad:Place={
  number:62,id:'ballad-of-three-sons',name:'The Third Road',accent:'#ffd584',duration:306.341,
  description:'Three roads lead to a high oak throne, and the crown chooses a wildflower over a sword and a chest of gold.',
  setting:{
    light:[[0x14244a,0x9d89a1,0x646b8c,0xdac1ec,.717,.21],[0x353969,0xd87052,0x92565e,0xff733f,.61,.131],
      [0x225787,0xffbb75,0x9d998d,0xffdd7d,.241,.371]],ground:['garden',0x284d3f,0x668146],horizon:['ridge',0x263f5e,0x697054],
    sky:'moon',air:'petals',lamps:'copper',haze:3.07,wet:.471,bearing:1.181,changes:[.301,.461,.617,.807],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(31.31,p.sign*9.731,1,-.33,p.outer?.197:-.197))
    w.assembly(plots,171)
    throne(w,plots)
    sons(w,plots)
    yield
    cottages(w,w.row((p,r)=>!p.feature()&&p.at(26.91,p.sign*11.37,r.range(.917,1.361),-.29)),{face:ivory,roof:blue,smoke:true})
    const tiers=[0x193b3a,0x235242,0x497349]
    conifers(w,belt(w,2,48.27,4.731),tiers,undefined,16.39)
    forestEdge(w,tiers,21.39)
    clusters(w,banks(w,3),[ivory,velvet,gold])
    mist(w,0x867b99,.173)
    w.play(w=>{w.brush.sparks.value=.331+1.471*gift(w)})
  },
}
