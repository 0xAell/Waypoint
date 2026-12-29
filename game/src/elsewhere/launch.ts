import * as T from 'three'
import {Builder} from '../core/builder'
import {funnel} from './air'
import {positionAt,steamers} from './ferry'
import {reflect} from './film'
import {rod,type V} from './props'
import type {Site} from './site'

const snow=0xf7f3e8,cedar=0x81513c,brass=0xe6ab58,ink=0x16232c,oak=0xba8962,glass=0x365166
const port=0xff411e,starboard=0x82ffe1,bulb=0xffcf86

/** The deck flares out over a narrower waterline. Paint, boot stripe,
 * rubbing strake and rail all follow the rising sheer toward the stem. */
function planking(hull:Builder,accent:number){
  const shape=new T.Shape()
  shape.moveTo(0,11.86)
  shape.bezierCurveTo(1.76,9.53,2.72,7.16,2.72,2.98)
  shape.lineTo(2.72,-7.12)
  shape.quadraticCurveTo(2.72,-10.84,0,-10.84)
  shape.quadraticCurveTo(-2.72,-10.84,-2.72,-7.12)
  shape.lineTo(-2.72,2.98)
  shape.bezierCurveTo(-2.72,7.16,-1.76,9.53,0,11.86)
  shape.closePath()
  const board=(y:number,depth:number,width:number,paint:number)=>{
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:7})
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const z=p.getY(i),dy=y-p.getZ(i),heel=Math.max(0,1.44-dy)
      const slope=Math.max(0,(z-5.5)/6.36)
      const lifted=dy+slope*slope*.59+.19*Math.max(0,(-z-6)/4.84)
      p.setXYZ(i,p.getX(i)*(1-.053*heel)*width,lifted,z*(1-.012*heel))
    }
    geo.computeVertexNormals()
    hull.add(geo,paint)
  }
  board(.32,1.38,1,ink)
  board(.445,.126,1.003,snow)
  board(1.181,.736,1,accent)
  board(1.306,.126,1.012,ink)
  board(1.44,.135,1.01,snow)
}

function passengerBoat(accent:number,night:number){
  const b=new Builder('indexed'),g=new Builder('indexed')
  planking(b,accent)
  const light=.52+night*1.16
  const cabin=0x7496b3
  b.box(3.91,2.26,14.68,snow,[0,2.57,-1.03])
  b.box(4.26,.19,15.2,cedar,[0,3.694,-1.03])
  b.box(4.34,.14,15.26,snow,[0,3.848,-1.03])
  b.box(3.954,.178,14.72,accent,[0,1.739,-1.03])
  b.box(2.82,1.97,4.72,snow,[0,4.87,3.776])
  b.box(3.26,.174,5.06,accent,[0,5.84,3.78])
  b.box(3.33,.126,5.14,snow,[0,5.983,3.78])
  b.box(2.86,1.078,4.764,glass,[0,5.041,3.776])
  b.box(2.915,.12,4.806,cedar,[0,4.454,3.776])
  for(const sign of [-1,1]){
    // Warm cabin windows with separate seats, sashes and lamp reflections.
    for(let j=0;j<10;j++){
      const z=j*1.39-7.36,x=sign*1.962
      b.box(.087,1.26,1.25,ink,[x,2.778,z])
      b.box(.096,1.137,1.14,glass,[x,2.778,z])
      b.box(.103,.067,1.191,snow,[x,3.116,z])
      b.box(.104,1.14,.052,oak,[x,2.776,z+.23])
      g.box(.112,.164,.99,bulb,[x,3.241,z],undefined,light)
      const lit=(j+sign+2)%3!==1
      g.box(.126,.818,1.073,lit?0xffb775:cabin,[x,2.649,z],undefined,lit?.081+night*.611:.118)
      g.box(.135,.808,.291,lit?0xffcd82:glass,[x,2.649,z+.35],undefined,lit?.235+night*.611:.11)
      if(j%2===0){
        const head=z-.193+.1*Math.sin(z*4)
        const shoulders=j===4?.18:.235
        b.cyl(shoulders*.54,shoulders,.342,ink,[x+sign*.059,2.37,z-.193],[head-z+.193,0,0],8)
        b.ball(.123,0x452d22,[x+sign*.057,2.646,head],[.78,1.2,1],7)
      }
    }
    for(let i=0;i<4;i++){
      b.box(.094,1.131,.103,snow,[sign*1.44,5.03,1.52+1.494*i])
      if(i<3)g.box(.036,.862,1.233,cabin,[sign*1.462,5.048,2.267+1.494*i],undefined,.32-.23*night)
      b.box(.085,1.124,.1,oak,[sign*(.157+.38*i),5.036,6.174])
    }
    if(sign===-1){
      b.cyl(.249,.18,.607,ink,[-1.497,4.771,5.39],[-.19,0,0],8)
      b.ball(.153,0x694433,[-1.505,5.196,5.338],[.81,1.26,1],7)
      b.cyl(.198,.14,.069,ink,[-1.512,5.318,5.371],undefined,8)
    }
    const lens=sign===1?port:starboard
    g.ball(.136,lens,[sign*1.597,5.705,5.88],[1,.76,1],7,2.61)
    b.box(.35,.07,.315,ink,[sign*1.6,5.589,5.88])
    b.box(.39,.32,1.14,accent,[sign*1.907,4.08,3.49])
    for(const z of [-6.49,-1.57,4.78]){
      b.torus(.34,.084,port,[sign*2.385,2.158,z],[0,Math.PI/2,0])
      b.box(.097,.167,.886,snow,[sign*2.417,2.16,z])
      b.box(.32,.083,.411,ink,[sign*2.313,1.96,z])
    }
    const run:V[]=[
      [0,2.54,-10.58],[sign*1.83,2.54,-9.88],[sign*2.43,2.45,-8.42],
      ...Array.from({length:10},(_,j):V=>[sign*2.546,2.391,-7.16+j*1.27]),
      [sign*2.396,2.388,5.84],[sign*2.111,2.459,7.09],
      [sign*1.485,2.54,8.66],[sign*.846,2.72,10.06],[0,2.861,11.42],
    ]
    for(let i=1;i<run.length;i++){
      const [x,y,z]=run[i]
      rod(b,run[i-1],run[i],.044,oak,5)
      rod(b,[x,y-.981,z],run[i],.028,snow,5)
    }
    for(let i=0;i<9;i++){
      const x=sign*1.391,z=-7.71+.91*i
      b.box(.683,.117,.467,oak,[x,4.344,z])
      b.box(.658,.782,.093,accent,[x,4.509,z-.248],[-.106,0,0])
      b.box(.083,.449,.368,ink,[x,4.131,z])
      if((i+sign+1)%4!==1)continue
      const coat=i===1?0x235179:i===3?0x54867c:i===5?0xb26829:0x3e465d
      const hat=i===5?port:brass
      b.cyl(.184,.206,.473,coat,[x,4.632,z-.013],[-.127,0,0],8)
      b.ball(.133,0xa86d50,[x,4.997,z-.043],[.99,1.21,1],7)
      b.cyl(.132,.147,.112,hat,[x,5.101,z-.037],undefined,8)
      b.cyl(.157,.149,.073,hat,[x,4.874,z-.018],undefined,8)
      for(const s of [-1,1]){
        b.box(.15,.149,.402,ink,[x+s*.091,4.458,z+.177])
        b.box(.137,.474,.158,ink,[x+s*.097,4.201,z+.379])
        rod(b,[x+s*.161,4.784,z-.052],[x+s*.194,4.512,z+.201],.073,coat,6)
      }
    }
    b.box(.046,.097,9.31,ink,[sign*1.985,4.855,-3.519])
    for(let k=0;k<9;k++)b.box(.049,1.05,.049,snow,[sign*1.985,4.412,.913-1.11*k])
  }
  for(const z of [-8.396,6.342]){
    b.box(2.88,1.195,.069,glass,[0,2.76,z])
    for(const x of [-1.319,-.511,.477,1.319])b.box(.092,1.266,.097,snow,[x,2.762,z])
  }
  // Raked funnel, whistle pipe, skylight and a mast above the wheelhouse.
  b.cyl(.632,.663,3.23,accent,[0,5.369,-1.28],[-.178,0,0],14)
  b.cyl(.673,.673,.742,ink,[0,6.689,-1.527],[-.178,0,0],14)
  b.cyl(.691,.691,.126,brass,[0,6.834,-1.554],[-.178,0,0],14)
  b.cyl(.11,.134,2.449,brass,[.629,5.151,-1.18],[-.17,0,0],7)
  b.box(1.23,.51,3.53,oak,[0,4.179,-5.176])
  b.box(1.14,.04,3.39,glass,[0,4.449,-5.176])
  b.cyl(.061,.119,2.87,ink,[0,7.3,3.96],undefined,7)
  b.cyl(.153,.172,.96,ink,[0,2.094,10.79],undefined,8)
  b.box(.39,.06,.33,ink,[0,2.584,10.79])
  b.cyl(.049,.049,2.513,cedar,[0,7.708,3.96],[0,0,Math.PI/2],6)
  g.ball(.128,bulb,[0,8.737,3.96],1,7,3.25)
  g.box(.34,.266,.26,0xffe4bc,[0,2.44,10.79],undefined,2.35)
  return [b.geometry(),g.geometry()]
}

// A pair of instanced draws supplies both sides of the lake and the
// reflected view. Only vessels inside the view range disturb the water.
// More distant launches may be fogged out without leaving a wake.
export function launches(site:Site,level:number,trains:readonly (readonly number[])[]){
  const [boat,light]=passengerBoat(0xc43220,site.light.dark)
  const hulls=reflect(new T.InstancedMesh(boat,site.paint,steamers.length))
  const lamps=reflect(new T.InstancedMesh(light,site.lit,steamers.length))
  hulls.name='Vesper passenger launches'
  lamps.name='Saloon and masthead lights'
  hulls.frustumCulled=lamps.frustumCulled=false
  const transform=new T.Matrix4(),q=new T.Euler()
  const tints=[0xffeddb,0xffffff,0xd8efff,0xffead4,0xffffed].map(v=>new T.Color(v))
  hulls.setColorAt(0,tints[0])
  const traffic=Array.from({length:3},()=>new T.Vector4(0,1e5,0,0))
  site.root.add(hulls,lamps)
  site.move.push(()=>{
    let count=0
    for(const [i,offset] of steamers.entries()){
      const {x,z,dx,dz}=positionAt(site.time,offset)
      if(Math.abs(z-site.focus.z)>570)continue
      let h=0,pitch=0,roll=0
      for(const [u,v,k,f,a] of trains){
        const wave=(x*u+z*v)*k+site.time*f
        h+=.18*a*Math.sin(wave)
        pitch-=(dx*u+dz*v)*.044*a*k*Math.cos(wave)
        roll+=(dz*u-dx*v)*.16*a*k*Math.cos(wave)
      }
      q.set(pitch,Math.atan2(dx,dz),roll,'YXZ')
      transform.makeRotationFromEuler(q).setPosition(x,level+h,z)
      hulls.setMatrixAt(count,transform)
      hulls.setColorAt(count,tints[i])
      lamps.setMatrixAt(count,transform)
      if(count<traffic.length)traffic[count].set(x,z,dx,dz)
      count++
    }
    for(let j=count;j<traffic.length;j++)traffic[j].set(0,1e5,0,0)
    for(const m of [hulls,lamps]){
      m.visible=count>0
      m.count=count
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  })
  funnel(site,hulls)
  return traffic
}
