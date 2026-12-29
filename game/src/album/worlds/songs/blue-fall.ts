import * as T from 'three'
import {halos} from '../air'
import {banks,scree} from '../flora'
import {hoop,rod,stem,surface,twig} from '../forms'
import {lensing} from '../lensing'
import {pigment} from '../pigment'
import {escarpment} from '../stone'
import {tau,up,type Pin,type Place,type World} from '../world'

const amber=0xff9941,blue=0x89e4ff,foil=0xd9ddd6,rust=0xce7637,black=0x181934,dark=0x282452
const coming=(w:World)=>w.cue(26.39,53.17)*(1-w.cue(107.19,126.91))+w.cue(127.31,158.13)*(1-w.cue(219.71,255.73))
const duet=(w:World)=>w.arc(.205,.222,.398,.431)+w.arc(.612,.641,.839,.891)
const fall=(w:World)=>w.cue(135.61,158.13)*(1-w.cue(164.61,180.53))
const light=(w:World)=>.731+.31*coming(w)+.33*duet(w)+.169*w.strength
const bearing=new T.Vector3(),wing=new T.Quaternion(),root=new T.Quaternion(),bank=new T.Euler()

function foilCraft(w:World,sites:Pin[]){
  // The unfolding wings, running lights and body inherit one trajectory.
  // Retraction into the distant plane is continuous on either side of 158 s.
  function pose(w:World,o:T.Object3D,s=0){
    const q=fall(w),a=.469+.231*Math.sin(.109*w.t)
    const u=(.5-w.cue(158.21,171.83))*2
    const y=.291+.917*coming(w)
    o.position.set(-9.11*u*(1-q)+1.39*Math.sin(.157*w.t),(-12.17+2.19*y)*(1-q),15.171-13.31*q)
    o.rotation.set(.319+.061*Math.cos(.11*w.t),-.171*u,.217*y*(1-q)-.167,'YXZ')
    o.scale.setScalar(1-.957*q)
    if(!s)return
    root.copy(o.quaternion)
    bearing.set(s*1.51,.517,0).applyQuaternion(root).multiplyScalar(o.scale.x)
    o.position.add(bearing)
    const lift=a-.619*duet(w)+.471*q
    wing.setFromEuler(bank.set(.591,-s*.119,s*lift,'XYZ'))
    o.quaternion.multiply(wing)
  }
  w.piece('Photograph capsule',sites,(b,l)=>{
    b.ball(2.01,foil,[0,0,0],[1.131,.861,1.797],15)
    b.ball(1.931,black,[0,.277,1.231],[1.017,.891,1.211],15)
    b.ball(1.51,0x3a598a,[0,.71,1.69],[1.133,.811,1.23],16)
    hoop(b,rust,0,.231,2.29,1.817,1.381,.129)
    for(const s of [-1,1]){
      b.cyl(.871,.951,3.731,rust,[s*1.79,-.39,-1.53],up,11)
      b.cyl(.739,1.171,1.631,black,[s*1.79,-.39,-3.79],up,11)
      l.cyl(.913,.881,.317,blue,[s*1.79,-.39,-4.59],up,11,1.719)
      rod(b,[s*.91,-.871,1.71],[s*1.471,-1.41,-2.37],.181,black,7)
      l.ball(.21,amber,[s*1.971,.173,1.73],1,7,2.59)
      for(let j=0;j<5;j++)l.box(.139,.101,.411,blue,[s*2.641,-.39,-2.57+j*.51],undefined,1.37)
    }
    rod(b,[0,1.11,-1.91],[0,2.67,-2.731],.089,foil)
    l.ball(.17,amber,[0,2.67,-2.731],1,7,2.47)
  },{far:174,margin:21,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>pose(w,o)})
  for(const s of [-1,1])w.piece('Radiator foil',sites,(b,l)=>{
    function rib(t:number,v:number):[number,number,number]{
      return [s*(7.39*t+.919*t*Math.sin(v*Math.PI)),1.339*Math.sin(t*Math.PI)+.161*Math.cos(v*19.97)*t,
        1.69-3.391*v-3.39*t+.837*Math.sin(t*Math.PI)*(.51-v)]
    }
    surface(b,s<0?rust:0x437eb1,19,23,rib)
    for(let j=0;j<9;j++){
      stem(b,j%2?foil:black,t=>rib(t,j/8),.061,13,5)
      if(j===0||j===8)stem(l,s<0?amber:blue,t=>rib(t,j/8),.097,17,6,1.717)
    }
    for(const t of [.23,.71,1])stem(b,rust,v=>rib(t,v),.079,15,5)
    l.ball(.193,amber,rib(1,.51),1,7)
  },{far:151,margin:21,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>pose(w,o,s)})
}
function consoleShelf(w:World,pins:Pin[]){
  w.piece('Console and photograph',pins,(b,l)=>{
    b.cyl(4.73,5.13,1.91,black,[0,.391,0],undefined,9)
    b.cyl(4.77,4.83,.151,rust,[0,1.31,0],undefined,9)
    for(const s of [-1,1]){
      b.cyl(1.13,1.419,2.71,dark,[s*2.13,2.59,0],undefined,9)
      twig(b,foil,[s*4.73,1.11,0],[s*3.731,3.639,0],.191,.13,8)
      l.ball(.197,s<0?amber:blue,[s*3.731,3.63,0],1,6,1.93)
    }
    b.box(8.53,1.391,1.77,black,[0,4.131,0])
    for(let j=0;j<15;j++)l.box(.29,.29,.137,j%3?amber:blue,[j*.49-3.439,4.271,.897],undefined,.79)
    b.cyl(2.177,2.177,.91,rust,[-1.73,6.13,.131],up,21)
    b.cyl(1.911,1.911,.971,dark,[-1.73,6.13,.131],up,21)
    for(let j=0;j<24;j++){
      const a=j*tau/24
      l.box(.053,j%3?.237:.429,.071,blue,[-1.73+1.631*Math.sin(a),6.13+1.631*Math.cos(a),.63],[0,0,-a])
    }
    rod(b,[.97,4.39,0],[.97,7.71,0],.139,rust)
    rod(b,[3.39,4.39,0],[3.39,7.71,0],.139,rust)
    b.box(3.37,3.91,.19,foil,[2.21,6.131,.19])
    l.box(2.93,3.013,.217,0xffaa57,[2.21,6.39,.19],undefined,.591)
    for(const s of [-1,1]){
      const x=2.21+s*.571
      b.ball(.431,black,[x,6.931+s*.119,.319],[.871,1.19,.33],11)
      b.ball(.673,black,[x,5.741,.319],[1.01,1.237,.31],11)
      b.box(1.27,.097,.16,black,[x,7.223+s*.119,.39])
    }
  },{far:147,emission:w.lens(w=>.41+w.cue(36.13,41.97))})
  w.piece('Stranded compass',w.offset(pins,-1.73,6.13,.717),(b,l)=>{
    for(const s of [-1,1])twig(l,s<0?blue:amber,[0,0,0],[0,s*1.541,0],.311,.017,6)
    b.cyl(.347,.347,.51,rust,[0,0,0],up,11)
  },{far:137,motion:(w,o)=>{
    const fail=w.cue(28.91,32.31)*(1-w.cue(211.31,241.17))
    o.rotation.z=.391+fail*(.79*Math.sin(1.157*w.t)+.61*Math.sin(2.413*w.t)+.331)
  }})
  halos(w,w.offset(pins,2.21,6.31,.971),amber,7.91,6.37,.31,w=>w.cue(36.11,41.79))
}

export const blueFall:Place={
  number:59,id:'singularity',name:'Blue Fall',accent:'#93dcff',duration:257.944,
  description:'A winged capsule falls into a dark star above a photograph and a broken compass.',
  setting:{
    light:[[0x0b0c29,0x3d498d,0x29335d,0x88c6fa,.89,.233],[0x04041c,0x713c73,0x352644,0xff9961,.911,.191],
      [0x0d114b,0xbb5491,0x59417e,0xa9dfff,.833,.317]],ground:['basalt',0x292037,0x463c74],horizon:['folds',0x27234d,0x545ba1],
    air:'stars',sky:'nebula',lamps:'relay',haze:2.177,bearing:.491,overcast:.129,wet:.671,changes:[.173,.267,.631,.821],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(36.39,p.sign*10.91,1,-.191,p.outer?.17:-.17))
    const star=w.offset(plots,0,21.73,-6.731)
    lensing(w,star,light,coming)
    foilCraft(w,star)
    w.glow(w.offset(plots,0,17.31,4.171),amber,27.39,w=>light(w)*3.31)
    yield
    consoleShelf(w,w.row((p,r)=>p.at(18.131,p.feature()?p.sign*1.91:r.range(-19.1,14.91),.933,-.19,p.outer?.23:-.23)))
    const rocks=w.row((p,r)=>!p.feature()&&p.at(46.37,p.sign*2.11,r.range(.71,1.13),-.91))
    escarpment(w,rocks,[0x312654,0x36346c,0x644175],blue,5901)
    scree(w,banks(w,3),[black,0x3e3f65,dark])
  },
}
