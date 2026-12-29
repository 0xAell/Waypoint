import * as T from 'three'
import {halos} from '../air'
import {banks,orchard,reeds} from '../flora'
import {boulder,leaf,ring,rod,stem,Strokes,triangle,twig} from '../forms'
import {flame} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {tau,tilt,type Motion,type Pin,type Place,type V,type World} from '../world'

const wet=0x1a2236,iron=0x222135,bark=0x492c2c,copper=0xbe6942,peach=0xfea351
const yellow=0xf6b943,fire=0xff5b17,milk=0xffeab7,rosewood=0x751e37,slate=0x41485e
const amber=(w:World)=>1-.73*w.cue(3118/60,3173/60)+.73*w.cue(53.13,56.319)-w.cue(7831/60,7886/60)
const candle=(w:World)=>.517+.217*w.strength+.49*(1-amber(w))
const storm=(w:World)=>.131+.79*w.cue(40.931,50.93)-.39*w.cue(61.13,71.317)+.871*w.cue(77.13,81.317)-.713*w.cue(131.71,143.17)
const crown=15.91,length=11.413,pace=Math.sqrt(9.81/length),rest=39.117
const arc=(t:number,k:number)=>t<0?0:Math.sin(t*pace)*k*Math.exp(-.073*t)
const angle=(w:World)=>arc(w.t-rest,.079)+arc(w.t-81.31,.213)+arc(w.t-116.17,.113)

function oak(w:World,pins:Pin[]){
  const spline=new T.CatmullRomCurve3([
    [-11.713,-1.731,-1.417],[-12.13,4.131,-.917],[-11.31,9.713,-.231],[-11.917,13.139,-.317],
    [-9.137,16.31,-.371],[-4.137,16.571,0],[3.717,16.571,0],[7.137,16.913,.391],
  ].map(([x,y,z])=>new T.Vector3(x,y,z)))
  const trunk=(t:number):V=>spline.getPoint(t).toArray()
  const radius=(t:number)=>1.931-1.37*t+.971*Math.exp(-13.31*t)
  w.piece('Oak over the water',pins,(b,l)=>{
    boulder(b,slate,[-11.731,-1.371,0],[6.717,3.17,6.17],937,11)
    for(let j=0;j<11;j++){
      const a=j*tau/11
      stem(b,bark,t=>[-12.13+5.713*t*Math.cos(a),3.317*(1-t)**2,5.317*t*Math.sin(a)],
        t=>.791-.673*t,13,7)
    }
    stem(b,bark,trunk,radius,83,17)
    for(let j=0;j<9;j++)stem(b,j%2?copper:rosewood,t=>{
      const [x,y,z]=trunk(t)
      const a=j*.417+.17*Math.sin(17*t+j)
      const r=radius(t)
      return [x+r*Math.cos(a)*Math.max(0,1-1.31*t),y+r*Math.cos(a)*Math.max(0,t*2-1),z+r*Math.sin(a)]
    },.079,63,4)
    const leaves=new Strokes()
    for(let j=0;j<8;j++){
      const t=.41+.071*j
      const [x,y,z]=trunk(t)
      const d=j>1?1:-1
      const tip:V=[x+d*(2.137+1.131*Math.sin(j*2.317)),y+4.31+2.917*Math.abs(Math.cos(j*2.713)),z+2.713*Math.cos(j*1.31)]
      const branch=(u:number):V=>[x+(tip[0]-x)*u+.719*Math.sin(u*Math.PI),y+(tip[1]-y)*u,z+(tip[2]-z)*u]
      stem(b,bark,branch,u=>.717-.617*u,17,7)
      for(let k=0;k<9;k++){
        const q=(k+1)/10,s=k%2?1:-1
        const p=branch(q),u:V=[p[0]+2.173*s,p[1]+2.319,p[2]+2.173*Math.sin(k)]
        twig(b,bark,p,u,.317*(1-q*.71),.047,5)
        for(let i=0;i<11;i++){
          const a=2.39996*i
          const end:V=[u[0]+1.131*Math.cos(a),u[1]+.719*Math.sin(2*a),u[2]+.791*Math.sin(a)]
          leaves.line(u,end,.087,.13)
        }
        if(k>3)boulder(b,k%2?rosewood:bark,u,[1.791,1.319,1.717],31*k+j)
      }
    }
    leaves.merge(b,copper)
    for(const s of [-1,1]){
      const x=s*3.317
      for(let j=0;j<3;j++)b.cyl(1.171,1.171,.171,j===1?iron:copper,[x+(j-1)*.23,16.531,0],tilt(Math.PI/2),13)
      l.ball(.173,peach,[x,crown,.617],1,9)
    }
    for(const s of [-1,1]){
      const arc=(t:number,y:number):V=>[s*(4.417+15.13*t),y,-7.317+5.17*t*t]
      for(const y of [1.13,2.713])stem(b,iron,t=>arc(t,y),.17,27)
      for(let k=0;k<13;k++){
        const t=k/12
        rod(b,arc(t,-.713),arc(t,3.131),.131,iron)
        l.ball(.139,peach,arc(t,3.131),1,7)
      }
    }
  },{far:157,pigment:pigment(w,'wood'),emission:w.lens(w=>.531*amber(w)+.13)})
}

const seat:Motion=(w,o)=>{
  const a=angle(w)
  o.position.set(0,crown-length*Math.cos(a),-length*Math.sin(a))
  o.rotation.x=a*.319
}

function empty(w:World,pins:Pin[]){
  w.piece('Two iron chains',pins,b=>{
    for(const s of [-1,1])for(let j=0;j<23;j++){
      const y=-length*(j+.5)/23
      stem(b,j%7?iron:copper,t=>{
        const x=.171*Math.sin(tau*t)
        return [s*3.317+(j%2?0:x),y+.313*Math.cos(tau*t),j%2?x:0]
      },.057,13,5)
    }
  },{far:157,pigment:pigment(w,'foil'),motion:(w,o)=>{
    o.position.y=crown
    o.rotation.x=angle(w)
  }})
  w.piece('An empty swing',pins,(b,l)=>{
    for(let j=0;j<4;j++){
      b.box(7.713,.413,.791,j%2?copper:bark,[0,-.131,(j-1.5)*.791])
      for(const s of [-1,1])b.ball(.137,iron,[s*3.317,.071,(j-1.5)*.791],1,7)
    }
    for(const s of [-1,1]){
      b.box(.491,.437,3.471,iron,[s*3.317,-.291,0])
      l.box(.391,.131,3.573,peach,[s*3.317,-.171,0])
    }
    l.box(7.913,.093,.173,peach,[0,-.117,1.617])
  },{far:157,pigment:pigment(w,'wood'),emission:w.lens(w=>.37+.63*amber(w)),motion:seat})
  w.piece('Leaf on the seat',pins,(b,l)=>{
    for(const d of [-1,1])leaf(b,copper,[0,0,0],[1.717,.113,d*.73],.419,.31,.317,7)
    leaf(l,peach,[0,0,0],[2.117,.19,.031],.691,.437,.131,9)
    twig(b,bark,[-.731,.217,0],[1.717,.371,0],.073,.037)
  },{far:157,pigment:pigment(w,'cloth'),emission:w.lens(w=>.671+.571*amber(w)),motion:(w,o,f,i,p)=>{
    seat(w,o,f,i,p)
    const t=w.cue(31.317,rest)
    o.translateX(-.713+(1-t)*(-7.31+2.717*Math.sin(t*14.131)))
    o.translateY(.139+17.913*(1-t))
    o.translateZ(.371+1.917*Math.sin(t*9.417)*(1-t))
    o.rotateX(1.317*Math.sin(Math.PI*t))
    o.rotateY(.317+tau*t)
    o.rotateZ(-.719*(1-t))
  }})
}

function park(w:World,pins:Pin[]){
  w.piece('Bowed park lamp',pins,(b,l)=>{
    boulder(b,slate,[12.173,-.417,0],[4.913,2.131,4.137],431)
    b.cyl(.617,1.171,4.317,iron,[13.317,2.619,0],undefined,11)
    b.cyl(.317,.479,12.131,iron,[13.317,8.171,0],undefined,11)
    stem(b,iron,t=>[10.131+3.191*Math.cos(t*2.071),14.131+2.317*Math.sin(t*2.071),0],.271,29,7)
    for(let j=0;j<7;j++)ring(b,copper,13.317,3.117+j*.331,0,.617,.617,.093)
    rod(b,[8.617,15.977,0],[8.617,14.731,0],.191,iron)
    b.cyl(.771,1.917,1.137,iron,[8.617,14.517,0],undefined,13)
    b.cyl(.231,.717,.671,copper,[8.617,15.417,0],undefined,13)
    l.ball(1.317,milk,[8.617,13.617,0],[1,.917,1],17)
    for(let j=0;j<8;j++){
      const a=tau*j/8
      const x=8.617+1.317*Math.sin(a),z=1.317*Math.cos(a)
      rod(b,[x,12.617,z],[x,14.117,z],.097,iron)
    }
    ring(b,iron,8.617,12.717,0,1.391,1.391,.13)
  },{far:157,pigment:pigment(w,'foil'),emission:w.lens(w=>2.917*amber(w))})
  const lamp=w.offset(pins,8.617,13.417,0)
  beam(w,lamp,peach,14.713,4.41,(_w,o)=>{o.rotation.x=Math.PI/2},w=>.317*amber(w))
  halos(w,lamp,peach,17.319,21.713,.871,amber,157)
  w.glow(lamp,peach,23.13,w=>2.917*amber(w))
  const candleAt=w.offset(pins,10.417,.137,4.137)
  w.piece('Candle on a stone',candleAt,b=>{
    boulder(b,wet,[0,-.317,0],[3.417,1.431,3.417],733)
    b.cyl(1.617,1.931,.391,bark,[0,1.13,0],undefined,21)
    b.cyl(1.137,1.417,3.717,milk,[0,3.131,0],undefined,23)
    for(let j=0;j<17;j++){
      const a=tau*j/17
      twig(b,peach,[1.131*Math.cos(a),4.917,1.131*Math.sin(a)],
        [1.317*Math.cos(a),4.13-.731*Math.sin(j*1.713),1.317*Math.sin(a)],.137,.061)
    }
    rod(b,[0,4.71,0],[0,5.317,0],.073,iron)
  },{far:157,pigment:pigment(w,'stone')})
  flame(w,w.offset(candleAt,0,5.073,0,1.231),candle,false,157)
  w.glow(w.offset(candleAt,0,6.317,1.317),fire,11.931,w=>3.91*candle(w))
}

function boat(w:World,pins:Pin[]){
  const crossing=(w:World)=>w.cue(71.371,105.317)
  const sailing:Motion=(w,o)=>{
    const x=-18.717+18.317*crossing(w)+3.713*w.cue(119.719,158.317)
    o.position.set(x,.091*Math.sin(w.t*2.17),11.391+.813*Math.cos(w.t*.413))
    o.rotation.set(.097*Math.sin(1.79*w.t),.13*Math.sin(w.t*.37),.057*Math.sin(w.t*2.17))
    o.scale.setScalar(w.cue(71.13,78.717))
  }
  const paper=pigment(w,'cloth')
  paper.emissive.set(0x3b3943)
  w.piece('Paper boat',pins,(b,l)=>{
    const tip:V=[0,4.171,0]
    for(const s of [-1,1]){
      const base:V=[0,1.13,s*1.713]
      for(const d of [-1,1]){
        const a:V=[4.917*d,2.371,0],q:V=[2.913*d,-.371,s*.71]
        triangle(b,d>0?milk:0xd7e2f7,a,base,q)
        triangle(b,d>0?milk:0xd7e2f7,base,[0,-.317,s*.917],q)
        triangle(b,peach,base,tip,[d*3.417,1.637,s*.319])
        rod(b,[d*3.417,1.637,s*.319],tip,.057,milk)
        rod(l,base,a,.071,yellow)
      }
    }
  },{far:157,pigment:paper,emission:w.lens(candle),motion:sailing})
  w.piece('Wake of the little boat',pins,(_,l)=>{
    for(let j=0;j<4;j++)ring(l,milk,0,.131,0,4.391+j*.931,1.717+j*.419,.049,1,41)
  },{far:157,emission:w.lens(w=>.29*candle(w)),motion:(w,o,f,i,p)=>{
    sailing(w,o,f,i,p)
    o.rotation.set(0,0,0)
  }})
}

export const lastFlame:Place={
  number:116,id:'esli-budesh',name:'The Last Flame',accent:'#ff9951',duration:162.702,
  description:'A leaf settles on an empty swing as a paper boat approaches the last candle under a fading park lamp.',
  setting:{
    light:[[0x27365b,0x8e5771,0x4d4266,0xe77152,.871,.137],[0x21254d,0x684367,0x38344e,0xc57649,.931,.169],
      [0x0c1637,0x344969,0x182443,0x7b95c9,.991,.133]],ground:['reed',0x111937,0x233440],horizon:['forest',0x111f38,0x49334b],
    sky:'storm',disc:.051,air:'rain',lamps:'gas',wet:.973,haze:4.317,bearing:1.23,overcast:.57,changes:[.19,.313,.713,.819],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(37.731,p.sign*10.317,1,-.171,p.outer?.117:-.117))
    w.assembly(sites,157)
    oak(w,sites)
    empty(w,sites)
    yield
    park(w,sites)
    boat(w,sites)
    reeds(w,banks(w,3),[wet,slate,bark],copper)
    orchard(w,w.row((p,r)=>!p.feature()&&p.at(29.317,p.sign*9.113,r.range(1.317,2.719),-.37)),
      bark,[rosewood,slate,wet],peach,true)
    mist(w,0x9076c7,.313,w=>.317+.47*storm(w))
    w.clouds(w=>.417+.339*storm(w))
    w.play(w=>{w.brush.sparks.value=storm(w)})
  },
}
