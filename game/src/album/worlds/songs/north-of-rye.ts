import {halos} from '../air'
import {banks} from '../flora'
import {boulder,hoop,ring,rod,triangle,twig} from '../forms'
import {grain} from '../grain'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const ivory=0xffecbd,copper=0xb4703b,ink=0x2a1b32,straw=0xb07239,ochre=0xf8ac43,ruby=0xb8313e
const returns=[21.47,92.81,148.91,176.31]
function light(w:World){
  let hot=0
  for(const t of returns)hot+=w.cue(t-4.11,t+.139)*(1-w.cue(t+7.51,t+13.39))
  return .21+1.019*hot+.217*w.strength
}
const blaze=(w:World)=>w.cue(28.91,37.71)*(1-w.cue(40.31,52.17))+w.cue(99.71,108.71)*(1-w.cue(120.91,131.39))
function compass(w:World,pins:Pin[]){
  w.piece('Rye lantern tower',pins,(b,l)=>{
    boulder(b,0x533239,[0,-.73,0],[7.317,2.441,7.817],509,11)
    for(let j=0;j<6;j++){
      const r=4.19-j*.237
      b.cyl(r-.237,r,1.79,j%2?ivory:ruby,[0,1.761+j*1.773,0],undefined,19)
      for(const s of [-1,1]){
        const a=j*.317+s*1.27,x=Math.sin(a)*r,z=Math.cos(a)*r
        l.box(.739,1.113,.579,ochre,[x,1.779+j*1.779,z],[0,a,0])
      }
    }
    b.cyl(4.61,3.117,.73,ink,[0,11.61,0],undefined,23)
    for(let j=0;j<23;j++){
      const a=j*tau/23
      const x=4.41*Math.cos(a),z=4.41*Math.sin(a)
      rod(b,[x,11.89,z],[x,13.19,z],.071,copper,7)
    }
    ring(b,copper,0,13.19,0,4.41,4.41,.123,1,47)
    b.cyl(2.739,2.739,1.379,ink,[0,12.573,0],undefined,23)
    b.box(1.713,2.71,.471,copper,[0,2.893,3.891])
    b.box(1.411,2.511,.431,ink,[0,2.87,4.091])
    l.box(.917,.731,.139,ochre,[0,3.431,4.311])
    for(const s of [-1,1])twig(b,copper,[s*1.991,11.97,0],[s*5.73,16.49,0],.31,.14,9)
  },{far:213,emission:w.lens(light)})
  const high=w.offset(pins,0,18.191,0)
  w.piece('Star compass',high,(b,l)=>{
    for(const r of [5.317,5.939,6.317])hoop(b,copper,0,0,0,r,r,.149,0,tau,1,57)
    for(let j=0;j<48;j++){
      const a=tau*j/48,x=Math.cos(a),y=Math.sin(a)
      b.box(.731,.131,.413,ink,[x*5.71,y*5.71,0],tilt(a))
      if(j%3===0)l.ball(.193,ivory,[x*6.341,y*6.341,0],1,7,1.319)
    }
    for(let k=0;k<8;k++){
      const a=tau*k/8
      const x=Math.cos(a),y=Math.sin(a),r=k%2?3.717:5.413
      const tip:V=[x*r,y*r,0],heart:V=[0,0,.781]
      triangle(l,ochre,heart,[x+y,y-x,0],tip,1.27)
      triangle(b,ivory,tip,[x-y,y+x,0],heart)
    }
    l.cyl(.979,.979,1.71,ivory,[0,0,0],up,21,1.91)
  },{far:229,pigment:pigment(w,'foil'),emission:w.lens(light)})
  w.piece('True bearing',high,(b,l)=>{
    triangle(b,ruby,[-.71,0,1.117],[.71,0,1.117],[0,6.317,1.117])
    triangle(b,ivory,[-.71,0,1.117],[.71,0,1.117],[0,-5.731,1.117])
    brilliant(l,ivory,[0,0,1.319],[.731,.719,.73],9)
  },{far:177,motion:(w,o)=>{
    const seek=1.27*Math.sin(w.t*.291)+.311*Math.cos(w.t*1.031)
    o.rotation.z=-.537+seek*(1-.71*light(w))
  }})
  halos(w,high,ochre,23.19,23.19,.51,light)
  beam(w,high,ochre,63.71,7.317,(w,o,f)=>{o.rotation.set(-.031,w.t*.411+f,0,'YXZ')},w=>.237*light(w))
  w.glow(w.offset(pins,0,14.371,3.79),ochre,17.31,w=>2.17*light(w))
}
function runner(w:World,pins:Pin[]){
  const count=21
  w.piece('Running star',pins.flatMap(p=>Array(count).fill(p)),(_,l)=>{
    brilliant(l,ivory,[0,0,0],[.359,.721,.391],7)
    brilliant(l,ochre,[0,0,0],[.793,.231,.37],7)
  },{far:159,margin:23,cast:false,emission:w.lens(w=>.717+light(w)),motion:(w,o,_f,i)=>{
    const j=i%count
    const a=w.t*.431-.057*j
    o.position.set(13.491*Math.sin(a),4.731+2.11*Math.sin(a*2.17),7.173*Math.cos(a))
    o.scale.setScalar(j?1-j/count:1.931)
    o.rotation.z=.73*Math.cos(a)
  }})
}
export const northOfRye:Place={
  number:50,id:'v-posledniy-raz',name:'North of Rye',accent:'#ffb647',duration:204.096,
  description:'A streaking star circles a lighthouse in the rye and draws its compass needle home four times.',
  setting:{
    light:[[0x17142d,0xa23e38,0x612f42,0xff8027,.857,.141],[0x10122b,0x513264,0x372549,0xbe90ff,.947,.217],
      [0x3a2447,0xfb8743,0x91454a,0xffbf5f,.691,.197]],ground:['sod',0x3f2721,0x876339],horizon:['folds',0x201e31,0x58384d],
    sky:'comet',air:'embers',lamps:'mast',wet:.53,haze:3.17,bearing:1.217,changes:[.189,.351,.579,.791],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(31.79,p.sign*13.437,1,-.31,p.outer?.17:-.17))
    w.assembly(sites,213)
    compass(w,sites)
    runner(w,sites)
    yield
    grain(w,banks(w,4,1.171,1.131),straw,ochre,w=>.713+.479*blaze(w),w=>.071+blaze(w))
    grain(w,banks(w,4,2.713,12.431),0x956639,straw,w=>.53+.49*blaze(w),blaze,39)
    mist(w,0xbbb3c9,.277,w=>.239+.719*blaze(w))
  },
}
