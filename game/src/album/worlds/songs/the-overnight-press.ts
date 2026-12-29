import type {Object3D} from 'three'
import {pane} from '../buildings'
import {banks} from '../flora'
import {hoop,rod,stem,Strokes,surface,triangle,twig} from '../forms'
import {halos} from '../air'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {lines} from '../post'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const cast=0x253039,coal=0x161c2a,iron=0x707279,concrete=0x515665,white=0xc7d4d7
const ink=0x23243a,leaf=0xead7b1,oxide=0xa23e34,ember=0xff6531,honey=0xffb361
const copies=[57.917,105.917,153.917],speed=2.919
const glow=(w:World)=>w.cue(53.73,57.917)*(1-w.cue(68.13,76.31))+
  w.cue(101.79,105.917)*(1-w.cue(116.13,124.31))+w.cue(149.79,153.917)*(1-w.cue(166.31,178.31))
const light=(w:World)=>.093+glow(w)*1.739+.073*w.strength
/** Integrate a trapezoidal speed profile so every sheet leaves the
 * rollers at the speed of their common tangent. */
function travel(w:World){
  let distance=0
  for(const time of copies){
    const t=w.seconds-(time-2)
    if(t<=0)continue
    const tail=Math.min(1,Math.max(0,t-13.71))
    distance+=Math.min(1,t)**2*.5+Math.min(12.71,Math.max(0,t-1))+tail-.5*tail**2
  }
  return distance*speed
}

function press(w:World,pins:Pin[]){
  const centre=w.offset(pins,-.49,8.73,0)
  w.piece('Iron carriage',centre,(b,l)=>{
    b.box(19.37,1.713,10.31,cast,[-1.191,-8.039,-.47])
    for(const s of [-1,1]){
      const x=s<0?-3.919:1.9595
      for(const z of [-3.117,3.119]){
        for(const d of [-1,1]){
          const a=x+d*2.117
          twig(b,cast,[a,-7.419,z],[x,0,z],.83,.319,7)
          b.box(2.17,.637,1.417,oxide,[a,-6.891,z])
          l.box(1.91,.133,1.437,ember,[a,-6.819,z])
        }
        b.cyl(.917,.917,.371,iron,[x,0,z],up,13)
      }
      b.box(6.31,.917,1.171,cast,[x,-4.317,3.31])
      rod(b,[x,0,-5.17],[x,0,5.13],.417,iron,9)
    }
    for(let j=0;j<9;j++){
      const x=-6.719+j*1.13
      b.box(.891,.791,4.137,iron,[x,-6.211,0])
      l.box(.591,.491,.071,ember,[x,-6.211,2.097])
    }
    for(const s of [-1,1]){
      b.box(.317,4.33,4.13,coal,[.417*s,-2.173,0])
      b.box(.11,3.91,3.973,leaf,[.171*s,-2.13,0])
    }
  },{far:197,pigment:pigment(w,'foil'),emission:w.lens(light)})
  for(const s of [-1,1]){
    const r=s<0?3.919:1.9595
    w.piece('Printing drum '+s,centre,(b,l)=>{
      b.cyl(r-.041,r-.041,5.131,coal,[0,0,0],up,41)
      b.cyl(r-.231,r-.231,.271,cast,[0,0,2.613],up,37)
      for(let j=0;j<8;j++){
        const a=tau*j/8,x=Math.sin(a),y=Math.cos(a)
        b.box(.317,r-.57,.271,iron,[x*r*.5,y*r*.5,2.837],tilt(-a))
        l.ball(.109,honey,[x*(r-.491),y*(r-.491),2.991],1,6)
      }
      hoop(l,ember,0,0,2.931,r-.19,r-.19,.057,0,tau,1,41)
      const teeth=s<0?46:23
      for(let j=0;j<teeth;j++){
        const a=tau*j/teeth,x=Math.cos(a),y=Math.sin(a)
        b.box(.21,.193,4.317,s<0?iron:oxide,[x*(r-.153),y*(r-.153),0],tilt(a))
      }
      b.cyl(.57,.57,1.771,cast,[0,0,4.179],up,9)
      if(s<0){
        hoop(b,iron,0,0,4.719,r,r,.193)
        for(let j=0;j<7;j++){
          const a=j*tau/7
          rod(b,[0,0,4.719],[r*Math.cos(a),r*Math.sin(a),4.719],.171,oxide)
        }
        b.cyl(.19,.237,1.171,honey,[0,3.131,5.231],up,7)
      }
    },{far:181,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
      o.position.set(s*r,0,0)
      o.rotation.z=-s*travel(w)/r
    }})
  }
  const n=17
  w.piece('Seventeen sheets',centre.flatMap(p=>Array(n).fill(p)),(b,l)=>{
    b.box(.053,1.797,2.637,leaf,[0,0,0])
    for(const side of [-1,1]){
      b.box(.037,.159,2.137,oxide,[.031*side,.621,0])
      for(let j=0;j<7;j++){
        const z=1.79+.317*Math.sin(j*7.239)
        b.box(.041,.057,z,ink,[.031*side,.391-.171*j,1.037-z*.5])
      }
      l.box(.079,.093,2.639,ember,[0,.859*side,0])
      l.box(.079,1.713,.093,honey,[0,0,1.271*side])
    }
  },{far:171,cast:false,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:(w,o,f,i)=>{
    const j=i%n
    const start=w.seconds>=147?copies[2]:w.seconds>=99?copies[1]:copies[0]
    const t=w.seconds-start-.691*j
    if(t<=0||t>=9.217){o.scale.setScalar(0);return}
    const u=Math.max(0,t-1.13),r=Math.min(1,u*.67)
    const wave=Math.sin(.97*u+f+j*1.419)
    o.position.set(r*(1.137*u+2.37*wave+.179*u*Math.sin(j*2.31)),speed*t-.13*u*u+.61*r*wave,r*(3.917+.419*u+2.17*Math.cos(j+u)))
    o.rotation.set(r*(j+.731*u),r*(1.31+.57*Math.sin(j*2.37+u)),r*(.49+.51*wave))
    o.scale.setScalar(Math.min(1,t*3.19,(9.217-t)*.61))
  }})
  w.glow(w.offset(centre,-3.71,0,8.31),ember,19.17,w=>.71+2.93*glow(w))
  halos(w,w.offset(centre,0,1.71,3.571),ember,17.13,13.93,.47,glow)
}

function concreteBlock(w:World,pins:Pin[]){
  w.piece('One occupied window',pins,(b,l)=>{
    b.box(23.17,22.71,13.919,concrete,[0,10.673,-1.31])
    b.box(23.71,.31,14.179,white,[0,22.173,-1.31])
    for(let floor=0;floor<7;floor++){
      const y=2.171+2.93*floor
      b.box(23.19,.139,14.13,iron,[0,y+1.37,-1.31])
      for(let j=0;j<6;j++){
        const x=(j-2.5)*3.717
        const on=floor===4&&j===4
        pane(b,l,x,y,5.671,2.31,1.91,cast,on?honey:coal,on,1.513)
        if(j%3===0)b.box(.071,2.93,.117,cast,[x-1.849,y,5.731])
      }
    }
    for(const s of [-1,1]){
      const x=11.581*s
      twig(b,coal,[x,0,5.711],[x,21.913,5.711],.137,.131,7)
      for(let i=0;i<5;i++)b.box(.17,.31,13.917,cast,[x,i*4.37,-1.31])
      stem(b,iron,t=>[s*(7.31+.47*Math.sin(2.117*t)),22.131+3.919*t,1.13],.093,5)
    }
  },{far:253,pigment:pigment(w,'stone'),emission:w.lens(w=>.691+.519*glow(w))})
}

function deliveries(w:World){
  const pins=interludes(w,p=>[10.31+.5*Math.sin(p.phase),p.sign*(1.41+1.13*Math.cos(p.phase)),.631+.177*Math.cos(p.phase)])
  const axle=-.477,r=.433
  w.piece('Night cart',pins,(b,l)=>{
    b.box(2.193,.146,1.097,cast,[0,.587,0])
    b.cyl(.079,.079,1.58,iron,[axle,r,0],up,8)
    const spokes=new Strokes()
    for(const s of [-1,1]){
      const z=s*.677
      b.torus(.361,.072,coal,[axle,r,z])
      hoop(l,iron,axle,r,z,.311,.311,.029,0,tau,1.17,17)
      for(let i=0;i<7;i++){
        const a=i*tau/7
        spokes.line([axle,r,z],[axle+.317*Math.cos(a),r+.317*Math.sin(a),z],.017)
      }
      b.cyl(.119,.119,.191,oxide,[axle,r,z],up,8,1.71)
      b.box(.217,.157,.13,cast,[axle,.487,.451*s])
      b.box(.091,.531,.113,cast,[.84,.285,.417*s])
      b.box(.227,.079,.17,iron,[.84,.0395,.417*s])
      const handle:V=[-1.517,2.237,.437*s]
      twig(b,oxide,[-.957,.351,.437*s],handle,.063,.071,7,1.91)
      twig(l,iron,[-.97,.651,.481*s],[-1.433,2.173,.481*s],.023,.023,5)
      twig(b,coal,handle,[-1.911,2.253,.437*s],.087,.089,7)
      l.box(.293,.067,.037,0xd0826d,[.879,.579,.553*s])
    }
    spokes.merge(b,iron,2.37)
    twig(b,oxide,[-1.517,2.237,-.437],[-1.517,2.237,.437],.063,.063,8,1.87)

    // The thread goes all the way under the stack. The last copy is
    // tucked in on the handle side and free to peel back on the other.
    for(let i=0;i<3;i++){
      const x=.033*Math.cos(i*4.2),y=.83+i*.34
      l.box(1.741,.337,.967,i===1?0x989ba9:0xb9bec9,[x,y,0])
      for(let j=0;j<4;j++){
        const width=1.637+.091*Math.cos(i+j),h=y-.131+j*.079
        b.box(width,.021,.977,j===3?oxide:concrete,[x,h,0])
        for(const s of [-1,1])b.box(.027,.019,.89,concrete,[x+s*.871,h,0])
      }
    }
    for(const x of [-.541,.541]){
      for(const s of [-1,1])twig(b,oxide,[x,.639,s*.511],[x,1.701,s*.511],.031,.031,6,1.73)
      twig(b,oxide,[x,1.689,-.511],[x,1.689,.511],.033,.033,6,1.93)
    }
  },{cast:false,pigment:pigment(w,'foil'),emission:w.lens(w=>.181+.131*glow(w))})

  const paper=w.lens(w=>.37+.181*glow(w))
  const step=.229,n=5
  // Midpoint angles wrap each printed strip around one changing arc.
  // The chord sum places the next crest exactly on the previous edge.
  function bend(w:World,o:Object3D,f:number,j:number){
    const wind=.5-.5*Math.cos(2.171*w.t+f+.43*Math.sin(.79*w.t)+.33*travel(w))
    const turn=w.reduced?.251:.271+.93*wind+glow(w)*(.691+.53*wind)
    const da=turn/(n+1),a=j*da*.5
    const chord=step*Math.sin(a)/Math.sin(.5*da)
    o.position.set(-.541+chord*Math.cos(a),1.711+chord*Math.sin(a),0)
    o.rotation.z=(j+.5)*da
  }
  w.piece('Columns of type',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    surface(l,0xece4d5,1,1,(u,v)=>[step*u,0,(v-.5)*.93])
    const marks=new Strokes()
    for(let j=0;j<7;j++){
      const z=(j-3)*.113
      for(const y of [-.008,.008])marks.band([.024,y,z],[step-.023-.041*Math.sin(j*2.717)**6,y,z],[0,0,.034])
    }
    marks.merge(l,concrete)
  },{cast:false,emission:paper,motion:(w,o,f,i)=>bend(w,o,f,i%n)})
  w.piece('Folded masthead',pins,(_,l)=>{
    const a:V=[0,0,-.465],c:V=[.323,0,.311],d:V=[.177,0,.465]
    triangle(l,leaf,a,[.323,0,-.465],c)
    triangle(l,leaf,a,c,d)
    triangle(l,leaf,a,d,[0,0,.465])
    triangle(l,white,c,d,[.177,.049,.327])
    l.box(.091,.012,.733,oxide,[.229,0,-.039])
    l.box(.061,.012,.512,ink,[.083,0,-.144])
  },{cast:false,emission:paper,motion:(w,o,f)=>bend(w,o,f,n)})
}

export const overnightPress:Place={
  number:83,id:'joker-james-rodina',name:'The Overnight Press',accent:'#f19467',duration:181.667,
  description:'Three runs of a street press send ember-edged papers over a snowy highway toward one lit window.',
  setting:{
    light:[[0x10182b,0x495069,0x343548,0xb69787,.971,.137],[0x271928,0xb04b37,0x5a3b3f,0xf77939,.891,.131],
      [0x1b2433,0x6e5f5b,0x393746,0xd78756,.871,.217]],ground:['snow',0x666779,0xafaab7],horizon:['city',0x26243c,0x564556],
    sky:'storm',air:'snow',lamps:'mast',haze:4.731,bearing:1.23,overcast:.793,wet:.69,changes:[.193,.323,.711,.919],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(31.317,p.sign*9.71,1,-.19,p.outer?.093:-.093))
    w.assembly(plots,181)
    press(w,plots)
    yield
    concreteBlock(w,w.row((p,r)=>p.at(p.feature()?59.319:37.113,p.sign*(p.feature()?1.179:13.31),r.range(.793,1.337),-.41)))
    lines(w,w.row(p=>p.at(17.11,-p.sign*14.917,1,-.19)),21.31,7.31,cast)
    w.piece('Concrete dividers',banks(w,2),b=>{
      b.box(3.119,.31,1.119,concrete,[0,.09,0])
      b.box(3.119,.619,.591,concrete,[0,.531,0])
      b.box(3.113,.139,.619,white,[0,.91,0])
      for(const s of [-1,1])b.box(.719,.293,.617,oxide,[s*.931,.53,0])
    },{far:113})
    deliveries(w)
    mist(w,0x7f6977,.319,w=>.63-.397*glow(w))
    w.play(w=>{w.brush.sparks.value=.93-.619*glow(w)})
  },
}
