import * as T from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {banks,conifers,reeds} from '../flora'
import {hoop,leaf,loft,ring,stem,Strokes,twig} from '../forms'
import {fireGlass} from '../glaze'
import {drop} from '../ground'
import {mist} from '../mist'
import {reedDepth,reedLot,reedOffset,sunLot} from '../river-lots'
import {cleats,shingle} from '../shore'
import {escarpment} from '../stone'
import {tau,type Pin,type Place,type V,type World} from '../world'

const gold=0xffc246,hot=0xfff7a1
const shale=[0x302334,0x45313f,0x4e3a40,0x332641]
const dawn=(w:World)=>w.cue(43.77,59.57)*(1-w.cue(77.31,99.29))+
  w.cue(124.37,143.53)*(1-.63*w.cue(189.79,203.37))+.63*w.cue(206.04,215.31)
const chant=(w:World)=>w.cue(175.26,179.88)*(1-w.cue(189.4,197.44))
const lift=(w:World)=>1.47+9.17*dawn(w)+1.46*chant(w)+.371*Math.sin(.56*w.t)
const light=(w:World)=>.73+1.38*dawn(w)+.47*chant(w)+.21*w.strength

// The heavier amber curls turn in opposite directions. Work in spherical
// coordinates so the curls also follow the back of the sun on the return.
function currents(w:World,mirrors:Pin[]){
  const amber=w.lens(w=>.64+.21*light(w))
  for(const side of [1,-1]){
    w.piece((side>0?'North':'South')+' honey current',mirrors,(_,l)=>{
      for(let j=0;j<3;j++){
        const phase=j*2.83+side*.721
        const curl=(t:number,lip=0):[number,number,number]=>{
          const a=(5.62+.73*Math.cos(phase))*t
          const span=(1.17-.15*Math.sin(phase))*(1-.91*t)
          const u=tau*j/3+.41*side-span*Math.cos(a)
          const v=side*(.481+.15*Math.sin(phase)+.071*Math.sin(u*4)+.286*span*Math.sin(a)+lip)
          return [5.11*Math.sin(u)*Math.cos(v),5.11*Math.sin(v),5.11*Math.cos(u)*Math.cos(v)]
        }
        stem(l,0xc4470b,t=>curl(t),t=>.008+.093*Math.sin(Math.PI*t),35,5)
        stem(l,0xffb636,t=>curl(.13+.71*t,.025),t=>.006+.047*Math.sin(Math.PI*t),27,5,1.41)
        for(const t of [.051,.087,.143])l.ball(.023+t*.411,hot,curl(t,-.026),1,5,1.63)
      }
    },{emission:amber,motion:(w,o)=>{
      o.position.y=lift(w)
      o.rotation.set(.173,side*w.t*(side>0?.076:.061),-.241,'ZXY')
    }})
  }
}

function sun(w:World,mirrors:Pin[]){
  const melt=fireGlass(w,0xe24b09,0xffec91,w=>.47+.33*light(w))
  w.piece('Molten flecks on the little sun',mirrors,(_,l)=>{
    l.ball(5.11,0xffffff,[0,0,0],1,38,1.11)
  },{motion:(w,o)=>{o.position.y=lift(w)},emission:melt})
  currents(w,mirrors)
  w.piece('The smallest crown',mirrors,(_,l)=>{
    const rays=new Strokes()
    for(let i=0;i<104;i++){
      const a=tau*i/104
      const long=5.37+(i%13===0?1.54:i%2?.27:.54)+.13*Math.sin(i*.79)
      rays.band([Math.sin(a)*5.19,Math.cos(a)*5.19,0],[Math.sin(a)*long,Math.cos(a)*long,0],
        [.048*Math.cos(a),-.048*Math.sin(a),0],.19)
    }
    rays.merge(l,gold,.93)
    hoop(l,gold,0,0,0,5.27,5.27,.034,0,tau,1.16,61)
  },{emission:w.lens(light),motion:(w,o)=>{
    o.position.y=lift(w)
    o.rotation.z=w.t*.032
  }})
  const glare=(w:World)=>.43+.59*dawn(w)+.74*chant(w)
  halos(w,mirrors,0xffac33,41,43,.19,glare,272,lift)
  halos(w,w.offset(mirrors,0,0,6.11),0xff9b27,71,6,.097,glare,217,lift)
  for(let j=0;j<3;j++){
    w.piece('Aureoles in the chant',mirrors,(_,l)=>{
      hoop(l,hot,0,0,0,6,6,.031,0,tau,1.26,73)
    },{emission:w.lens(w=>.023+.13*dawn(w)+.96*chant(w)),motion:(w,o)=>{
      const wave=(w.t*.26+j*.333)%1
      o.position.y=lift(w)
      o.scale.setScalar(1+wave*(.327+.72*chant(w)))
      o.scale.z=.94
      o.rotation.set(.24*chant(w),.13*j,.007*w.t)
    }})
  }
}

function songReeds(w:World,mirrors:Pin[]){
  const reeds:Pin[]=[],rank:number[]=[]
  for(const p of mirrors)for(let i=0;i<40;i++){
    const s=(i-19.5)/20
    const z=12.6+1.79*Math.cos(s*2.479)+w.rng.range(-.5,.51)
    reeds.push(w.offset([p],s*12.63,-.71,z,1,0)[0])
    rank.push(s)
  }
  w.piece('Forty reeds of light',reeds,(b,l)=>{
    b.cyl(.111,.143,.63,0x644643,[0,.315,0],undefined,5)
    l.cyl(.044,.079,2.37,gold,[0,1.66,0],undefined,5,.77)
    l.ball(.094,hot,[0,2.87,0],[1,1.46,1],6,1.36)
  },{far:174,cast:false,emission:w.lens(light),motion:(w,o,f,i)=>{
    const wave=Math.cos(w.t*1.91-3.77*rank[i]+f*.81)
    o.scale.y=.36+(.47+.23*wave+.37*Math.abs(rank[i]))*(dawn(w)+.89*w.strength+.37)
    o.rotation.z=.029*Math.sin(f+w.t*.79)
  }})
  w.piece('Stream of honey',mirrors,(_,l)=>{
    for(let j=0;j<13;j++)stem(l,hot,t=>[(t-.5)*(2.97+.981*Math.sin(j*3.67)),-.424,4.6+j*.647+.095*Math.sin(t*7.12+j)],.041,7,4,.81)
    for(const j of [1.31,3.71,6.73])ring(l,gold,0,-.48,7.1,j*1.56,j,.031,.73,49)
  },{emission:w.lens(light),motion:(w,o)=>{o.scale.z=.97+.041*Math.sin(w.t*1.27)}})
}

// One slow bend per drop between the two big lifts. The loaded reed pauses
// at the end of its arc before it springs back. Its tangent velocity at that
// instant is zero, so the falling bead keeps the exact release longitude.
const period=117/23
const tip:V=[1.26,3.61,.72],neck=.28,waterline=.086
function bend(t:number,f:number){
  const a=t*tau/period
  const load=smooth(-1.97,0,t)*(1-smooth(0,.51,t))
  const recoil=t>0?.063*(1-Math.cos(11*t))*Math.exp(-2.7*t)*(1-smooth(1.2,2.3,t)):0
  return .056*Math.cos(a)+.061*Math.sin(f*2.17)*Math.cos(2*a)-.13*load+recoil
}

function reedBank(w:World){
  const banks=w.assembly(w.grade(w.row(p=>reedLot(p)&&p.at(reedDepth,p.sign*reedOffset,1,-drop('river')))),284)
  const honey=w.lens(w=>.73+.37*light(w))
  let t=0
  w.play(w=>{
    const at=w.t-65.57
    t=w.reduced?-.07:at-period*Math.floor((at+2.05)/period)
  })

  // A loose fan of copper reeds behind the hooked one. Shorter tips lag
  // the wind crossing the pool. The dark lower leaves frame the reflection.
  const clump=[
    [-2.41,-.47,.74],[-1.89,-1.12,1.13],[-1.31,-.91,.78],[-.36,-1.41,.93],
    [.69,-1.18,.63],[1.47,-.88,.77],[2.14,-.27,1.01],[2.69,-.53,.56],
  ]
  const rushes=clump.flatMap(([x,z,size])=>w.offset(banks,x,0,z,size))
  w.piece('Copper seed fans',rushes,(b,l)=>{
    twig(b,0x976044,[0,-.36,0],[0,2.67,0],.083,.043)
    leaf(b,0x4b3943,[0,.09,0],[.71,1.93,.28],.13,.47,.79)
    leaf(b,0x96623e,[0,.31,0],[-.69,1.51,-.44],.21,.51,-.61)
    leaf(b,0x395354,[0,.26,0],[-.49,.83,.91],.26,.47,.31)
    loft(b,0xb76529,[[2.11,.061],[2.24,.137],[2.79,.13],[2.96,.057],[3.01,.013]],7)
    const bristles=new Strokes()
    for(let j=0;j<16;j++){
      const a=j*2.4,y=2.16+.047*j,x=Math.cos(a),z=Math.sin(a)
      bristles.line([.106*x,y,.106*z],[.217*x,y+.251,.217*z],.027,.04)
    }
    bristles.merge(l,0xffb249,.87)
    twig(l,gold,[0,2.91,0],[.041,3.24,0],.051,.007)
  },{emission:honey,cast:false,motion:(w,o,f,i)=>{
    const x=clump[Math.floor(i/banks.length)][0]
    o.rotation.z=-.103*x+(.078+.041*(w.reduced?0:chant(w)))*Math.cos(w.t*1.517-x*.73+f*.31)
    o.rotation.y=.41*Math.sin(f+w.t*.77)
  }})

  w.piece('Amber reed',banks,(b,l)=>{
    const bow=(u:number):V=>{
      const arch=Math.sin(Math.PI*u)
      return [-.91+2.17*u*u-1.11*arch,-.31+3.92*u+2.14*arch,tip[2]*u]
    }
    stem(b,0xbc7340,bow,u=>.096-.059*u,24,7)
    leaf(b,0x488078,bow(.08),[-3.41,.89,.21],.35,1.13,.73,9)
    leaf(b,0xb77a42,bow(.18),[.37,1.41,.63],.27,.93,.87,8)
    leaf(b,0x644352,bow(.07),[-.17,.43,1.71],.39,.47,.61,8)
    stem(l,gold,u=>{
      const [x,y,z]=bow(u*.71)
      return [x,y,z+.091-.039*u]
    },.021,17,4,.71)
    // Layered husks cast their own little scalloped silhouette. The
    // raised gold seams run over the amber, all the way to its pointed tip.
    const husk=(u:number)=>bow(.59+.41*u)
    const r=(u:number)=>.041+.176*Math.sin(Math.PI*u)**.77
    stem(b,0xa14b24,husk,r,17,9)
    const awns=new Strokes()
    for(let j=0;j<33;j++){
      const u=(j+.23)/34,[x,y,z]=husk(u),a=2.4*j
      const h=Math.cos(a)*r(u),d=Math.sin(a)*r(u)
      awns.line([x,y+h*.73,z+d*.73],[x+.29,y+h*1.68+.11,z+d*1.21],.043,.013)
    }
    awns.merge(l,0xffac3f,1.13)
    for(const side of [-1,1]){
      stem(l,side>0?hot:gold,u=>{
        const [x,y,z]=husk(u)
        return [x,y+side*r(u)*.41,z+r(u)]
      },u=>.013+.027*Math.sin(u*Math.PI),17,5,.91)
    }
  },{emission:honey,cast:false,motion:(_w,o,f)=>{o.rotation.z=bend(t,f)}})

  w.piece('Sun caught at the tip',banks,(_,l)=>{
    loft(l,0xffa727,[[-.17,.011],[-.137,.106],[-.037,.159],[.039,.137],[.147,.067],[neck,.009]],12)
    l.ball(.051,hot,[-.057,.011,.127],[1,1.67,.61],7,2.17)
    l.ball(.033,gold,[.071,-.081,.119],1,6,1.53)
  },{emission:honey,motion:(_w,o,f)=>{
    const size=smooth(-1.97,0,t)
    const a=bend(Math.min(0,t),f)
    const y=tip[0]*Math.sin(a)+tip[1]*Math.cos(a)-neck*size-4.905*Math.max(0,t)**2
    const mass=size*smooth(waterline-.28,waterline,y)
    o.position.set(tip[0]*Math.cos(a)-tip[1]*Math.sin(a),y,tip[2])
    o.scale.setScalar(mass)
  }})

  // Grade the whole pool, including the concentric glints. The centre
  // clears the maximum 6.6 cm wave even on a steep part of the avenue.
  const sheen=w.lens(w=>.71+.37*light(w))
  sheen.blending=T.AdditiveBlending
  sheen.transparent=true
  sheen.depthWrite=false
  w.play(()=>{sheen.opacity=.83*(1-smooth(1.39,2.83,t))})
  w.piece('Rings under the reed',banks,(_,l)=>{
    ring(l,gold,0,0,0,1,.91,.014,1,43)
    ring(l,hot,0,0,0,.76,.71,.011,.81,37)
    ring(l,gold,0,0,0,.49,.45,.009,1,31)
  },{emission:sheen,reflect:false,motion:(_w,o,f)=>{
    const a=bend(0,f)
    const height=tip[0]*Math.sin(a)+tip[1]*Math.cos(a)-neck-waterline
    const age=t-Math.sqrt(height/4.905)
    if(age<=0||t>=2.83){o.scale.setScalar(0);return}
    const radius=.071+1.74*age/(1+.43*age)
    o.position.set(tip[0]*Math.cos(a)-tip[1]*Math.sin(a),waterline,tip[2])
    o.scale.set(radius,1,radius*.68)
  }})
}

export const littleSunGorge:Place={
  number:75,id:'solnyshko',name:'Little Sun Gorge',accent:'#ffbc57',duration:229.002,
  description:'Forty reeds catch a molten sunrise where the granite walls give way to dark water.',
  setting:{
    light:[
      [0x0f132a,0xb35040,0x433049,0xff9e57,.891,.071],
      [0x421d49,0xffac47,0x8b4844,0xffb84a,.513,.149],
      [0x241739,0xc4461d,0x79372c,0xffcc58,.697,.193],
    ],
    ground:['river',0x0f111f,0x572944],horizon:['spires',0x34243b,0x6b3b3d],
    sky:'corona',air:'motes',lamps:'copper',bearing:-.193,wet:.71,overcast:.24,haze:3.79,scale:1.7,
    changes:[.146,.288,.71,.93],
  },
  *build(w){
    const amber=new T.Color(0xffb645),violet=new T.Color(0x321d3e)
    w.play(w=>{
      const d=dawn(w)
      w.site.light.horizon.lerp(amber,.57*d)
      w.site.light.fog.lerp(violet,.71*(1-d))
      w.site.light.intensity+=.89*d
      w.brush.sparks.value=.61+d+chant(w)
    })
    const mirrors=w.row(p=>sunLot(p)&&p.at(p.outer?59:53,p.sign*11,1,0,p.outer?.19:-.19))
    sun(w,mirrors)
    yield
    songReeds(w,mirrors)
    yield
    reedBank(w)
    yield
    escarpment(w,w.row((p,r)=>p.at(r.range(22,35),-p.sign*13.91,[r.range(.77,1.12),r.range(.643,1.26),r.range(.791,1.16)])),
      shale,0xb36541,745,.32)
    escarpment(w,w.row((p,r)=>p.outer||!sunLot(p)?p.at(p.outer?89:r.range(32,51),p.sign*12.67,
      [r.range(.951,1.23),r.range(.93,p.outer?2.14:1.19),.94],0,.059):null),shale,0xad603c,614,-.29)
    yield
    const bar=banks(w,2,.71,1.47)
    shingle(w,bar,shale)
    reeds(w,bar,[0x815334,0x5f3d26,0xa57840],0xffde7a)
    conifers(w,w.row((p,r)=>p.at(r.range(13.7,17.4),-p.sign*r.range(11,22),r.range(.64,1.06),-.53)),
      [0x292933,0x43343a,0x4f4943],undefined,7.1,1.69,211)
    cleats(w,w.row(p=>p.group%3===0&&p.at(5.34,p.sign*11.17)),0xcf5233)
    mist(w,0xffd092,.21,w=>.59+.71*dawn(w),6.1)
  },
}
