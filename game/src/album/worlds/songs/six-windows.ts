import * as T from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {banks,conifers,orchard} from '../flora'
import {boulder,leaf,rod,surface,triangle} from '../forms'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {tilt,type Pin,type Place,type V,type World} from '../world'

const snow=0xe7f5ff,ice=0x85afe3,blue=0x344374,night=0x192947,pine=0x264d61
const cranberry=0x78323f,cedar=0x7a3931,cream=0xffdda9,gold=0xffa039
const thaw=(w:World)=>w.cue(60.881,79.781)-w.cue(112.905,127.713)
const storm=(w:World)=>.071+.931*w.cue(6.609,27.131)-.53*thaw(w)
const light=(w:World)=>.73+.39*storm(w)+.73*w.strength
const height=12.717,foot=-5.131,span=27.413,wide=19.713
const trail=(v:number)=>-6.131*Math.sin(v*4.317)
const upper=(x:number)=>height-(height+1.73)*smooth(12.919,wide,Math.abs(x))
const width=(t:number)=>3.731*t+15.982*Math.sign(t)*Math.abs(t)**5

/** Geometry is densest along the trail. The outer strips fan into
 * a pair of smooth drifts. Twelve heel and toe impressions shade
 * the ice and displace the actual surface under the cabin. */
function ground(u:number,v:number):V{
  const cross=2*u-1
  const x=width(cross)+(1-cross**4)*trail(v)
  return [x,(1-v)*upper(x)-.713*v,foot+span*v]
}

function track(x:number,z:number){
  const v=(z-foot)/span
  const step=Math.floor(v*12)
  if(step<0||step>=12)return 0
  const s=step%2?1:-1
  const dx=x-trail(v)-s*1.137
  const dz=(v*12-step-.5)*span/12
  const toe=((dx+.073*dz*s)/.673)**2+((dz+.391)/.691)**2
  const heel=(dx/.53)**4+((dz-.631)/.391)**4
  const sole=(dx/.397)**2+((dz-.113)/.617)**2
  return 1-smooth(.39,1.31,Math.min(toe,heel,sole))
}

const remaining=(t:number,i:number)=>{
  const a=30.646+1.717*i,b=112.905+1.917*i
  return 1-.527*smooth(a,a+14.731,t)-.473*smooth(b,158.48,t)
}

function powder(w:World,pins:Pin[]){
  const rows=12*19,columns=44
  w.piece('Impressions in powder',pins,b=>surface(b,snow,columns,rows,ground),{
    far:157,pigment:pigment(w,'cloth'),
  })
  const snowbank=w.site.root.getObjectByName('Impressions in powder') as T.Mesh
  const g=snowbank.geometry
  const p=g.attributes.position as T.BufferAttribute,c=g.attributes.color as T.BufferAttribute
  const n=g.attributes.normal as T.BufferAttribute
  for(const a of [p,n,c])a.setUsage(T.DynamicDrawUsage)
  const y=new Float32Array(p.count),depth=new Float32Array(p.count)
  const affected=Array.from({length:12},()=>[] as number[])
  const surfaceColour=new T.Color(snow),shade=new T.Color(blue),ink=new T.Color()
  const level=new Float32Array(12).fill(-1)
  for(let j=0;j<=rows;j++){
    const group=affected[Math.min(11,Math.floor(j/19))]
    for(let i=0;i<=columns;i++){
      const k=j*(columns+1)+i
      y[k]=p.getY(k)
      depth[k]=track(p.getX(k),p.getZ(k))
      if(depth[k]>.0001)group.push(k)
    }
  }
  w.play(w=>{
    let changed=false
    for(let i=0;i<12;i++){
      const amount=Math.fround(remaining(w.seconds,i))
      if(amount===level[i])continue
      level[i]=amount
      changed=true
      for(const k of affected[i]){
        const d=depth[k]*amount
        p.setY(k,y[k]-.419*d)
        ink.copy(surfaceColour).lerp(shade,Math.sqrt(d))
        c.setXYZ(k,ink.r,ink.g,ink.b)
      }
    }
    if(changed){
      p.needsUpdate=c.needsUpdate=true
      g.computeVertexNormals()
    }
  })
  w.piece('Windward drift',pins,b=>{
    surface(b,snow,33,11,(u,v)=>{
      const x=wide*(2*u-1)
      return [x,upper(x)-(height+2.31)*smooth(.631,1,v),foot-19.717*v]
    })
    for(const s of [-1,1]){
      for(let j=0;j<7;j++){
        const z=foot+3.713*j
        boulder(b,j%3?snow:ice,[s*(14.917+.73*Math.sin(j)),height*(1-j/7)-3.717,z],[2.317,3.93,2.713],1793+j)
      }
    }
  },{far:157,pigment:pigment(w,'snow')})
}

function cabin(w:World,pins:Pin[]){
  const floor=w.offset(pins,0,height,foot-.371)
  w.piece('The six windows',floor,b=>{
    b.box(20.137,6.919,10.17,cranberry,[0,2.931,-4.93])
    for(const z of [-10.017,.091])triangle(b,cedar,[-10.17,6.319,z],[10.17,6.319,z],[0,11.319,z])
    for(const s of [-1,1]){
      const angle=tilt(-.457*s)
      b.box(12.391,.617,11.717,night,[s*5.371,8.617,-4.831],angle)
      b.box(12.619,.691,11.917,snow,[s*5.371,9.171,-4.831],angle)
      for(let j=0;j<23;j++){
        const x=s*(.291+j*.49),y=11.031-.491*Math.abs(x),h=.417+.717*(.5+.5*Math.cos(j*2.113))
        b.cone(.117,h,ice,[x,y-h*.5,1.017],[Math.PI,0,0],5)
      }
      b.box(.419,6.913,10.413,night,[10*s,3.071,-4.917])
      for(let j=0;j<12;j++)b.box(8.311,.079,.179,night,[s*5.713,.131+j*.513,.239])
      for(let j=0;j<3;j++){
        const x=s*(3.13+2.571*j)
        b.box(2.217,3.717,.373,cream,[x,3.13,.331])
        b.box(.131,3.49,.231,cedar,[x,3.13,.619])
        b.box(2.113,.131,.291,cedar,[x,3.741,.617])
        b.box(2.417,.317,.917,snow,[x,1.231,.579])
      }
      b.box(.291,5.417,.179,cream,[1.391*s,2.71,.419])
      rod(b,[1.83*s,0,2.73],[1.83*s,1.317,2.73],.139,cedar)
    }
    b.box(2.517,5.13,.37,night,[0,2.617,.371])
    b.box(1.917,4.617,.31,pine,[0,2.419,.517])
    b.ball(.153,cream,[.611,2.517,.717],1,7)
    b.box(2.131,7.371,2.317,cedar,[6.917,9.719,-7.317])
    b.box(2.431,.417,2.671,night,[6.917,13.231,-7.317])
    b.box(2.613,.279,2.791,snow,[6.917,13.491,-7.317])
  },{far:157,pigment:pigment(w,'wood')})
  for(let i=0;i<6;i++){
    const x=(i<3?1:-1)*(3.13+2.571*(i%3))
    const tint=i%2?gold:cream
    const shine=(w:World)=>.631+.17*storm(w)+w.strength*(.39+.239*i)
    w.piece('Firelight '+i,floor,(_,l)=>{
      l.box(1.937,3.317,.191,tint,[x,3.131,.491])
    },{far:157,emission:w.lens(shine)})
    halos(w,w.offset(floor,x,3.17,.931),tint,6.137,7.13,.317,shine,157)
  }
  vapour(w,'Smoke over blue snow',w.offset(floor,6.917,13.519,-7.317),0xffe6dd,7.173,13.317,.47,undefined,false,157)
  w.glow(w.offset(floor,0,1.719,3.717),gold,13.919,w=>1.171*light(w))
}

export const sixWindows:Place={
  number:112,id:'elli-bez-tebya',name:'Six Windows',accent:'#87b7e9',duration:166.375,
  description:'A path climbs to six lamplit windows above a blue drift where snow slowly fills twelve footprints.',
  setting:{
    light:[[0x2f4e8a,0xbea4c4,0x707ca1,0xffb5ae,.771,.113],[0x538fb2,0xeaccaf,0xa7b3c1,0xffd9bb,.391,.217],
      [0x171d44,0x674f89,0x36386a,0x9abdf5,.931,.139]],ground:['snow',0x83a9cf,0xd6e5fa],horizon:['ridge',0x223050,0x5e7f9d],
    sky:'moon',disc:.079,air:'snow',lamps:'frost',wet:.631,haze:4.117,bearing:1.191,overcast:.39,changes:[.366,.479,.679,.883],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(45.71,p.sign*9.17,1,-.171,p.outer?.071:-.071)))
    w.assembly(sites,157)
    powder(w,sites)
    cabin(w,sites)
    yield
    const pinewood=w.row((p,r)=>!p.feature()&&p.at(31.31,-p.sign*11.137,r.range(1.171,1.931),-.171))
    conifers(w,pinewood,[pine,night,blue],snow,12.719,4.71)
    orchard(w,w.row((p,r)=>!p.feature()&&p.at(41.139,p.sign*12.931,r.range(.91,1.731),-.137)),
      night,[ice,blue,pine],gold,true)
    w.piece('Three copper leaves',banks(w,2),b=>{
      for(let j=0;j<3;j++)leaf(b,j%2?gold:cedar,[0,0,0],[.719*Math.sin(j*2.13),.319,.54*Math.cos(j*2.13)],.317,.19)
    },{far:93,motion:(w,o,f)=>{
      const v=(w.t*.119+f)%1
      o.position.set(.731*Math.sin(f+v*5.73),4.379*(1-v),.731*Math.cos(f+v*5.73))
      o.rotation.set(.731*Math.sin(v*5.917),v*8.71,v*7.137)
      o.scale.setScalar((1-w.cue(6.609,27.131))*Math.sin(v*Math.PI))
    }})
    mist(w,0xbddaf1,.391,w=>.13+.717*w.cue(79.781,85.317)*(1-w.cue(101.713,107.317)))
    w.clouds(w=>.217+.593*storm(w))
    w.play(w=>{w.brush.sparks.value=.317+1.719*storm(w)})
  },
}
