import {Rng} from '../../../core/math'
import {halos} from '../air'
import {banks} from '../flora'
import {boulder,hoop,loft,ring,Strokes,surface,twig,type Mapping} from '../forms'
import {interludes} from '../interludes'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {escarpment} from '../stone'
import {breaker} from '../surf'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const copper=0xbd6b38,ochre=0xffb448,ruby=0xaf255e,heath=0xe71355,iron=0x3a2939,earth=0x422d35
const first=(w:World)=>1-w.cue(175.41,179.71)
const last=(w:World)=>1-w.cue(199.13,203.31)
const summer=(w:World)=>w.cue(59.73,63.97)*(1-w.cue(94.11,110.37))+w.cue(119.39,124.31)*(1-.47*w.cue(199.13,210.37))
const wave=(w:World)=>w.cue(110.13,126.31)*(1-w.cue(139.31,147.31))+w.cue(169.71,179.71)*(1-w.cue(189.51,201.13))
const brew=(w:World)=>.091+last(w)*(.63+.47*first(w)+.31*w.strength+.47*summer(w))

const wall=5.781
// Wrap a shallow elliptical channel round the wall. Only the crossing
// rises off the pot. The bright wire sits in a wider dark copper bed.
function inlay(angle:number,gilt:boolean):Mapping{
  return (u,v)=>{
    const a=v*tau
    const x=.494*(Math.sin(a)+2*Math.sin(2*a)),y=.365*(Math.cos(a)-2*Math.cos(2*a))
    const dx=.494*(Math.cos(a)+4*Math.cos(2*a)),dy=.365*(4*Math.sin(2*a)-Math.sin(a))
    const edge=(gilt?.069:.103)*Math.cos(tau*u)/Math.hypot(dx,dy)
    const theta=angle+(x+dy*edge)/wall
    const bridge=Math.min(1,Math.max(0,(Math.sin(3*a)-.15)/.41))
    const radius=wall+.008+.104*bridge+(gilt?.031+.013*Math.sin(tau*u):.036*Math.sin(tau*u))
    return [radius*Math.sin(theta),9.45+y-dx*edge,radius*Math.cos(theta)]
  }
}

function vessel(w:World,sites:Pin[]){
  w.piece('The last brewing pot',sites,(b,l)=>{
    boulder(b,0x52424a,[0,-.23,-.131],[10.691,5.59,9.61],1011,13)
    for(let j=0;j<11;j++){
      const a=j*tau/11,x=7.91*Math.cos(a),z=7.91*Math.sin(a)
      boulder(b,j%3?earth:iron,[x,1.13,z],[3.31,2.731,2.51],131+j,8)
      boulder(b,0x4d5141,[x*.93,3.37,z*.941],[3.17,1.013,2.731],771+j,9)
    }
    for(const s of [-1,1]){
      b.cyl(.379,.671,2.317,iron,[s*3.91,4.981,0],tilt(s*.171),11)
      hoop(b,iron,s*5.731,10.771,0,1.553,1.771,.319)
      hoop(l,ochre,s*5.731,10.771,.173,1.697,1.917,.049)
    }
    b.cyl(4.731,4.171,.671,iron,[0,4.791,0],undefined,23)
    ring(b,copper,0,4.871,0,4.719,4.719,.139)
    loft(b,copper,[[4.71,3.171],[5.67,4.79],[6.53,5.491],[7.93,wall],[10.519,wall],[11.39,5.391],[11.691,5.77],[12.013,5.47],
      [11.871,5.013],[11.051,4.911],[10.381,5.017]],47)
    for(const h of [7.97,10.731,11.81]){
      ring(b,iron,0,h,0,5.711,5.711,.147,1,51)
      ring(l,ochre,0,h+.171,0,5.841,5.841,.061,1,51)
    }
    l.cyl(5.119,5.11,.179,ochre,[0,11.391,0],undefined,41)
    for(let j=0;j<9;j++){
      surface(b,0x682b24,6,60,inlay(tau*j/9,false))
      surface(l,ochre,4,60,inlay(tau*j/9,true),1.19)
    }
  },{far:183,pigment:pigment(w,'foil'),emission:w.lens(brew)})
  const lip=w.offset(sites,0,11.87,0)
  vapour(w,'Heather vapour',lip,0xffb88b,8.119,11.93,.47,brew)
  w.glow(lip,ochre,19.39,w=>3.791*brew(w))
  for(const s of [-1,1]){
    const level=s<0?first:last
    const embers=w.offset(sites,2.291*s,15.481+.43*s,.71)
    w.piece(s<0?'Smaller ember':'Last ember',embers,(_,l)=>{
      surface(l,ochre,17,13,(u,v)=>{
        const r=(1-v*.513)*Math.sin(v*Math.PI)**(.63+.21*v)
        return [r*Math.sin(u*tau),3.171*v-.813,r*Math.cos(u*tau)]
      },1.731)
    },{far:171,emission:w.lens(w=>.19+1.137*level(w)),motion:(w,o,f)=>{
      const q=level(w)
      o.scale.setScalar((s<0?.719:1.31)*q)
      o.position.y=.391*Math.sin(w.t*.739+f)+2.617*(1-q)
      o.rotation.z=.149*Math.sin(w.t*.413+f+s)
    }})
    halos(w,embers,ochre,7.61,9.31,.61,level)
  }
}

function outcrop(w:World,sites:Pin[]){
  const tufts:Pin[]=[]
  for(const p of sites)for(let j=0;j<11;j++){
    const a=j*tau/11
    tufts.push(w.offset([p],7.91*.93*Math.cos(a),3.47,7.91*.941*Math.sin(a),1,1.571-a)[0])
  }
  w.piece('Heather at the lip',tufts,(b,l)=>{
    const leaves=new Strokes(),r=new Rng(47123)
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.331,z=r.range(-.53,.54)
      const h=r.range(1.61,2.47),dx=.33*x+r.range(-.14,.14)
      twig(b,0x6a693b,[x,0,z],[x+dx,h,z+.24],.043,.017,4)
      for(let j=0;j<8;j++){
        const f=.417+.081*j,side=j%2?1:-1
        const u=x+f*dx,v=h*f,d=z+f*.24
        leaves.line([u,v,d],[u+side*.217,v+.267,d+.046],.081,.04)
        if(j<2)continue
        const bx=u+.071*side,bz=d+.03*Math.sin(i+j)
        loft(l,j<5?ruby:j<7?heath:0xff7197,
          [[v,.026,.026,bx,bz],[v+.079,.091,.084,bx,bz],[v+.191,.021,.021,bx,bz]],5)
      }
    }
    leaves.merge(b,0x748549)
  },{cast:false,emission:w.lens(w=>.291+.96*summer(w)),motion:(w,o,f,i)=>{
    const open=summer(w),wind=w.t*1.43+f+i%11*1.217
    o.rotation.set(.057*Math.cos(wind),0,.091*Math.sin(wind)-.084*wave(w))
    o.scale.setScalar(.81+.19*open+.057*Math.sin(i%11*4.67))
  }})
}

function heather(w:World,fields:Pin[]){
  const r=new Rng(471117)
  w.piece('Heather banks',fields,(b,l)=>{
    boulder(b,0x485033,[0,-.29,0],[5.173,.671,2.691],471,11)
    boulder(b,earth,[-1.31,-.317,.31],[3.173,.671,2.417],311,9)
    const leaves=new Strokes(),flower=new Strokes()
    for(let i=0;i<61;i++){
      const x=r.range(-4.37,4.37),z=r.range(-1.63,1.63),h=r.range(.57,1.613),dx=r.range(-.41,.41)
      leaves.line([x,-.319,z],[x+dx,h,z],.047,.33)
      for(let j=0;j<6;j++){
        const v=.481+.101*j,s=(j%2?1:-1)
        const y=h*v
        leaves.line([x+v*dx,y,z],[x+v*dx+s*.13,y+.173,z-.073],.057,.17)
        flower.line([x+v*dx,y,z],[x+v*dx+s*.121,y+.081,z+.091],.057,1.49)
      }
    }
    leaves.merge(b,0x586636)
    flower.merge(l,ruby,1.719)
  },{far:109,cast:false,emission:w.lens(w=>.279+1.151*summer(w))})
  const bees=w.row(p=>p.at(8.79,-p.sign*11.731,1,1.417))
  w.piece('Heath bees',bees.flatMap(p=>Array(5).fill(p)),b=>{
    b.ball(.171,ochre,[0,0,0],[1.57,.941,1],7)
    b.cyl(.179,.179,.11,iron,[0,0,0],tilt(1.571),9)
    b.ball(.117,iron,[.193,.017,0],1,6)
    for(const s of [-1,1])b.ball(.119,0xf5e3cf,[0,.137,s*.119],[.71,.33,1.717],5)
  },{far:54,cast:false,margin:7,motion:(w,o,f,i)=>{
    const j=i%5,a=f+j*1.239+.97*w.t
    o.position.set((2.11+j*.63)*Math.cos(a),.919+.291*Math.sin(a*2.31),1.41*Math.sin(a))
    o.rotation.y=-a-1.571
    o.scale.setScalar(.47+.53*summer(w))
  }})
}

// Two coils of bound straw on a shelf of basalt. The last foragers
// return to different doors as the lights above the brew go out.
function apiary(w:World){
  const pins=interludes(w,p=>[16.47+.31*Math.cos(p.phase),p.sign*2.73,.17*Math.cos(p.phase)])
  const nests=[
    {x:1.58,y:1.023,r:.893,h:1.97,colour:0xd97239,awake:first},
    {x:-1.07,y:1.119,r:1.193,h:2.67,colour:0xe69c44,awake:last},
  ]
  const plank=.717,binding=0x844432
  w.piece('Heather skeps',pins,(b,l)=>{
    loft(b,iron,[[-1.27,3.891,2.37],[.031,3.37,2.19],[.391,3.71,1.87],[.59,2.97,1.53]],11)
    for(const side of [-1,1]){
      boulder(b,earth,[side*3.16,-.059,.31],[1.13,.617,1.631],483+side,7)
      for(const x of [1.39,2.37])twig(b,binding,[x*side,-.47,1.339],[x*side,.613,1.339],.143,.129,6)
    }
    for(let j=0;j<6;j++)b.box(6.13,.18,.489,0x996147,[0,plank-.09,j*.51-1.275])
    for(const {x,y,r,h,colour} of nests){
      const coils=h>2?10:8
      const radius=(t:number)=>r*Math.sqrt(1-.923*t**4)
      for(let k=0;k<coils;k++)surface(b,colour,15,3,(u,v)=>{
        const t=(k+v)/coils,a=tau*u,bulge=radius(t)*(.917+.159*Math.sin(v*Math.PI))
        return [x+bulge*Math.sin(a),plank+h*t,bulge*Math.cos(a)]
      },k%2?2.19:1.14)
      for(let j=0;j<7;j++){
        const a=tau*(j+.5)/7
        surface(b,binding,1,13,(u,t)=>{
          const q=a+(u-.5)*.081+.059*Math.sin(7*t)
          const d=1.051*radius(t)
          return [x+d*Math.sin(q),plank+h*t,d*Math.cos(q)]
        })
      }
      b.ball(r*.397,binding,[x,plank+h-.051,0],[1,.317,1],7)
      for(let k=0;k<7;k++){
        const a=k*tau/7
        twig(b,ochre,[x,plank+h-.031,0],[x+.179*Math.sin(a),plank+h+.13+.17*Math.sin(a)**2,.171*Math.cos(a)],.06,.041,4)
      }
      b.ball(.36,0x200f1d,[x,y,r],[1,.63,.46],7)
      b.box(.891,.079,.51,binding,[x,y-.193,r+.137])
      ring(b,heath,x,plank+h*.621,0,r*.94,r*.94,.053,1.41,17)
    }
    const bloom=new Strokes()
    for(let j=0;j<9;j++){
      const x=-2.691+.21*Math.sin(j),d=.44+.19*Math.cos(j)
      const h=1.641+.697*Math.sin(j*1.73)**2
      twig(b,0x515533,[x,.711,d],[x-.627,h,d-.13],.039,.019,4)
      for(let k=0;k<5;k++){
        const t=.61+.091*k,u=x-.627*t,v=.711+(h-.711)*t,z=d-.13*t
        bloom.line([u,v,z],[u+(k%2?.063:-.117),v+.17,z+.039],.059,.57)
      }
    }
    bloom.merge(l,0xff3977)
  },{cast:false,pigment:pigment(w,'wood'),emission:w.lens(w=>.351+.611*summer(w))})
  w.piece('Homeward workers',pins.flatMap(p=>[p,p]),b=>{
    b.ball(.143,ochre,[0,0,0],[1.47,1,1],7,1.91)
    b.cyl(.147,.147,.091,iron,[0,0,0],tilt(Math.PI/2),7)
    b.ball(.097,iron,[.17,0,0],1,6)
    for(const s of [-1,1])b.ball(.108,0xffe2bd,[-.03,.119,s*.091],[.91,.54,1.79],5,2.13)
  },{cast:false,motion:(w,o,f,i)=>{
    const j=i%2,{x,y,r,awake}=nests[j]
    const flight=w.reduced?.53:awake(w),season=w.reduced?.31:summer(w)
    const t=w.t*(j?1.93:2.17)+f+j
    const reach=.577+.423*season,side=j?-1:1
    const dx=side*reach*(1.17+.719*Math.sin(t)),dz=.891+.431*Math.cos(t)
    o.position.set(x+flight*dx,y+flight*reach*(1.131+.91*Math.cos(.7*t)),r+flight*dz)
    // Follow the tangent on the outward loop, then turn into the door.
    const vx=side*reach*.719*Math.cos(t)*flight-(1-flight)*dx
    const vz=-.431*Math.sin(t)*flight-(1-flight)*dz
    o.rotation.set(.179*Math.sin(7.19*t),Math.atan2(-vz,vx),-.317*Math.sin(.7*t),'YXZ')
    o.scale.setScalar(Math.min(1,flight*3.7)*(.81+.23*season))
  }})
}

export const lastBrew:Place={
  number:47,id:'vereskovyy-myod',name:'The Last Brew',accent:'#ffad66',duration:228.75,
  description:'A copper pot with nine interlaced knots holds two last amber lights above a cliff of red heather.',
  setting:{
    light:[[0x36192a,0xde6241,0x844947,0xffaf48,.71,.147],[0x2e4f54,0xff9f59,0x895745,0xffcd61,.491,.217],
      [0x191325,0x902749,0x64253e,0xf3524b,.931,.113]],ground:['sea',0x1a263d,0x4a5669],horizon:['ridge',0x272331,0x704553],
    sky:'storm',air:'embers',lamps:'bough',wet:.649,haze:4.071,bearing:1.219,changes:[.151,.279,.507,.789],
  },
  *build(w){
    const rocks=w.row(p=>p.feature()&&p.at(25.719,p.sign*13.317,1,-.241,p.outer?.239:-.239))
    w.assembly(rocks,173)
    vessel(w,rocks)
    outcrop(w,rocks)
    heather(w,banks(w,3,1.479))
    yield
    escarpment(w,w.row((p,r)=>p.at(p.outer?63:49,-p.sign*13.31,r.range(.711,1.19),-.71)),[earth,iron,0x694251],heath,471)
    breaker(w,w.row((p,r)=>p.at(28.319,-p.sign*12.731,r.range(.831,1.193),-.29)),wave,[0x202938,0x284465,0x28687e,0x84ddea])
    mist(w,0xba4751,.427,w=>.39+.631*wave(w))
    w.play(w=>{w.brush.sparks.value=brew(w)})
    apiary(w)
  },
}
