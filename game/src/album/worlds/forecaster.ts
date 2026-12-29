import * as T from 'three'
import {hoop,loft,ring,surface,triangle,twig} from './forms'
import {interludes} from './interludes'
import {across,rampDistance,tau,type Pin,type World} from './world'

const ink=0x231d35,teal=0x416571,wood=0x945341,red=0xf73936,cream=0xffdfae
const oilskin=0xffab18,ochre=0xc06719,brass=0xb17648,glass=0x81f6ff
const floor=.917,mast=-2.361,spindle=4.791
const eye=new T.Vector3(.913,3.157,0),up=new T.Vector3(0,1,0)
const upper=.447,forearm=.437

type Pilot=(time:number,craft:T.Object3D,attitude:boolean)=>void

/** Looking out across the platform from the bus, prefer a flight that
 * fits in the open pane to the right of the lamp. Where the shore bends
 * out of frame, follow the nearest flight on this bank. */
function bearings(pins:Pin[],flights:Pin[]){
  const at=new T.Vector3(),local=new T.Matrix4()
  return pins.map(p=>{
    local.copy(p.matrix).invert()
    let closest=Infinity,target=flights[0]
    for(const q of flights){
      at.setFromMatrixPosition(q.matrix).applyMatrix4(local)
      if(at.z>0)continue
      const depth=28-at.z // roughly 28 m from the glass to the platform
      const angle=Math.atan2(at.x,depth)
      if(angle>.4&&angle<.94&&Math.hypot(at.x,depth)<157){target=q;break}
      if(-at.z<41&&Math.abs(at.x)<closest){closest=Math.abs(at.x);target=q}
    }
    at.setFromMatrixPosition(target.matrix).applyMatrix4(local)
    p.matrix.multiply(local.makeRotationY(Math.atan2(-at.z,at.x)))
    return p.matrix.clone().invert().multiply(target.matrix)
  })
}

function platform(w:World,pins:Pin[]){
  w.piece('Weather station',pins,b=>{
    for(const s of [-1,1]){
      for(const x of [-2.713,.43,2.617]){
        b.cyl(.137,.197,2.37,teal,[x,-.39,s*1.083],undefined,7)
        b.cyl(.151,.151,.18,brass,[x,.47,s*1.083],undefined,7)
      }
      b.box(6.29,.231,.231,ink,[0,.671,s*1.083])
      twig(b,wood,[-2.713,.147,s*1.083],[.43,.713,s*1.083],.087,.087,5)
      twig(b,ink,[3.273,-.61,.391*s],[3.273,1.613,.391*s],.051,.051,6)
      twig(b,ink,[3.311,1.613,.391*s],[2.931,1.613,.391*s],.051,.051,6)
      twig(b,ink,[2.971,1.613,.391*s],[2.971,.89,.391*s],.051,.051,6)
    }
    for(let j=0;j<15;j++)b.box(.397,.16,2.617,j%2?wood:0xad6f4f,[(j-7)*.413,floor-.08,0])
    for(let j=0;j<5;j++)b.cyl(.039,.039,.819,ink,[3.273,-.43+.31*j,0],[Math.PI/2,0,0],6)
    // The anemometer turns on a fixed mast with a red vane below it.
    b.cyl(.071,.111,spindle-floor,teal,[mast,(spindle+floor)*.5,0],undefined,7)
    for(const h of [1.19,3.83,4.41])b.cyl(.121,.121,.147,cream,[mast,h,0],undefined,7,1.79)
    for(const s of [-1,1])twig(b,ink,[mast,2.617,0],[mast+.39,.89,s*.971],.043,.061,5)
    b.cyl(.037,.037,2.313,ink,[mast,4.13,0],across,6)
    triangle(b,red,[mast-1.17,3.86,0],[mast-.51,4.13,0],[mast-1.17,4.371,0],2.397)
    triangle(b,cream,[mast+.719,3.98,0],[mast+1.27,4.13,0],[mast+.719,4.28,0],1.91)
    b.box(.93,.59,.719,teal,[-.871,floor+.297,.131])
    b.box(.97,.13,.751,brass,[-.871,floor+.591,.131])
    hoop(b,ink,-.871,floor+.663,.131,.179,.131,.031,0,Math.PI,1,9)

    // A braced stance, rubber soles flat on the same planks.
    for(const s of [-1,1]){
      const x=.569+s*.191,z=s*.197
      b.box(.473,.129,.241,ink,[x+.079,floor+.0645,z])
      b.cyl(.131,.147,.461,teal,[x,floor+.339,z],undefined,8)
      b.cyl(.139,.139,.051,cream,[x,floor+.53,z],undefined,8,1.613)
      twig(b,ink,[x,floor+.45,z],[x+.079,1.69,z],.123,.147,8)
      twig(b,ink,[x+.079,1.66,z],[.651,2.079,s*.169],.151,.159,8)
    }
    loft(b,oilskin,[[1.713,.341,.439,.641],[1.997,.297,.381,.643],[2.49,.269,.349,.731],
      [2.631,.231,.399,.753],[2.771,.197,.23,.77]],11,0,2.319)
    b.cyl(.227,.249,.247,ochre,[.777,2.839,0],undefined,9)
    b.cyl(.26,.29,.141,red,[.793,2.877,0],undefined,11,1.91)
    ring(b,cream,.657,1.871,0,.331,.439,.039,2.173,13)
  },{cast:false})
  w.piece('Wind cups',pins,b=>{
    b.cyl(.107,.119,.391,brass,[0,.083,0],undefined,9)
    for(let j=0;j<3;j++){
      const a=j*tau/3,x=Math.sin(a),z=Math.cos(a)
      twig(b,ink,[0,0,0],[.743*x,0,.743*z],.039,.031,5)
      surface(b,j===1?red:cream,11,4,(u,v)=>{
        const angle=v*Math.PI*.5,r=.231*Math.sin(angle)
        const d=.823+r*Math.cos(u*tau),w=.21*Math.cos(angle)
        return [x*d-z*w,r*Math.sin(u*tau),z*d+x*w]
      },2.317)
    }
  },{cast:false,motion:(w,o,f)=>{
    // Integrate in cue time, then convert back to elapsed seconds so
    // shorter silent views preserve the speed as well as the timing.
    const t=w.seconds
    const gust=rampDistance((t-77.37)*4/6.82)*6.82/4-rampDistance((t-97.11)*4/5.821)*5.821/4
    o.position.set(mast,spindle,0)
    o.rotation.y=w.t*(1.61+(t>0?1.79*gust/t:0))+f
  }})
}

export function forecaster(w:World,flights:Pin[],pilot:Pilot){
  const pins=interludes(w,p=>[17.17,p.sign*1.69,0])
  const relative=bearings(pins,flights)
  platform(w,pins)
  const craft=new T.Object3D(),axis=new T.Vector3()
  w.play(w=>pilot(w.t,craft,false))
  function aim(o:T.Object3D,i:number){
    axis.copy(craft.position).applyMatrix4(relative[i]).sub(eye)
    o.position.copy(eye)
    o.rotation.set(0,Math.atan2(-axis.z,axis.x),Math.atan2(axis.y,Math.hypot(axis.x,axis.z)),'YXZ')
  }
  w.piece('Forecast optics',pins,b=>{
    b.ball(.231,0xba6f4b,[-.159,-.039,0],[1.071,1.139,.941],10,1.49)
    b.ball(.263,oilskin,[-.279,-.051,0],[.91,1.19,1.01],11,1.93)
    b.cyl(.217,.269,.179,red,[-.157,.189,0],undefined,11,1.97)
    b.box(.327,.051,.391,ink,[.081,.139,0])
    for(const s of [-1,1]){
      b.cyl(.111,.089,.573,ink,[.269,0,.119*s],across,9)
      b.cyl(.123,.123,.071,brass,[.521,0,.119*s],across,9)
      b.cyl(.091,.091,.023,glass,[.561,0,.119*s],across,9,2.717)
      b.ball(.109,ink,[.303,-.051,s*.197],[1.173,1,1],8)
    }
  },{cast:false,motion:(_w,o,_f,i)=>aim(o,i)})

  // Solve the elbow circle for the grip on the moving binoculars. Both
  // sleeve lengths stay constant through the glider's last steep climb.
  const pairs=pins.flatMap(p=>[p,p])
  const hand=new T.Vector3(),elbow=new T.Vector3(),shoulder=new T.Vector3(),normal=new T.Vector3()
  function arm(o:T.Object3D,i:number,cuff:boolean){
    aim(o,Math.floor(i/2))
    const side=i%2?1:-1
    hand.set(.303,-.051,side*.197).applyQuaternion(o.quaternion).add(eye)
    shoulder.set(.713,2.66,side*.327)
    const d=axis.subVectors(hand,shoulder).length()
    axis.multiplyScalar(1/d)
    const along=(upper*upper-forearm*forearm+d*d)/(2*d)
    normal.set(-.217,-1,.51*side)
    normal.addScaledVector(axis,-normal.dot(axis)).normalize()
    elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(normal,Math.sqrt(Math.max(0,upper*upper-along*along)))
    o.position.copy(cuff?elbow:shoulder)
    o.quaternion.setFromUnitVectors(up,axis.subVectors(cuff?hand:elbow,o.position).normalize())
  }
  w.piece('Oilskin sleeves',pairs,b=>{
    b.ball(.151,oilskin,[0,0,0],1,8,2.19)
    b.cyl(.133,.149,upper,oilskin,[0,upper*.5,0],undefined,8,2.19)
    b.ball(.137,ochre,[0,upper,0],1,7,1.79)
  },{cast:false,motion:(_w,o,_f,i)=>arm(o,i,false)})
  w.piece('Reflective cuffs',pairs,b=>{
    b.cyl(.101,.136,forearm,oilskin,[0,forearm*.5,0],undefined,8,2.19)
    b.cyl(.127,.127,.067,cream,[0,.26,0],undefined,8,2.471)
    b.cyl(.109,.107,.053,ink,[0,.381,0],undefined,8)
  },{cast:false,motion:(_w,o,_f,i)=>arm(o,i,true)})
}
