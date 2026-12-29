import * as T from 'three'
import {bays} from '../bus/coachwork'
import type {BusModel} from '../bus/model'
import {elevation} from '../manhattan/line'
import type {Box} from '../world/colliders'
import type {Entry} from './addresses'

const sides=[-1,1]
const glass=sides.map(side=>bays(side).flatMap(span=>span.windows))
const n=64
const turn=new T.Euler(),pose=new T.Matrix4(),ride=new T.Matrix4(),plane=new T.Matrix4()
const openings=new Float32Array(4*(n+1))
const shell=Array.from({length:17},(_,i)=>{
  const s=Math.sin(Math.PI*(i/16-.5))
  const height=Math.sqrt(1-Math.abs(s)**3)
  return {x:1.258*s,h:2.731+.396*height,u:1.152*s,v:2.731+.31*height}
})
const corner=Array.from({length:8},(_,k)=>{
  const angle=k*Math.PI/14
  return {x:1.152+.103*Math.cos(angle),z:5.452+.103*Math.sin(angle)}
})
type Coach=Box&{y?:number;pitch?:number;roll?:number}
type Rig=Pick<BusModel,'body'|'stepwells'>

// A low winter sun can cross the road below the coach roof. Project the
// body onto the window in the same coordinates as the neighboring roofs.
// Light through the saloon needs a clear opening on BOTH sides of the bus.
export class CoachShade {
  readonly line=new Float32Array(3*(n+1))
  private readonly last=new T.Matrix4()
  private front=-1
  private rear=-1
  private visible=false
  constructor(private readonly e:Entry){}
  update(sun:T.Vector3,bus:Coach,rig?:Rig){
    const e=this.e
    const x=bus.x-e.x,z=bus.z-e.z
    if(sun.z<=.05||x*x+z*z>48*48)return false
    const y=(bus.y??elevation(bus.z))-e.y
    const d=x*e.nx+z*e.nz,slope=sun.x/sun.z
    if(d< -6||d>6+(y+3.61)*sun.z||Math.abs(x*e.nz-z*e.nx-d*slope)>e.width*.5+6*Math.hypot(1,slope))return false

    pose.makeRotationFromEuler(turn.set(bus.pitch??0,bus.yaw,bus.roll??0,'YXZ')).setPosition(x,y,z)
    if(rig?.body){
      const {position,quaternion,scale}=rig.body
      pose.multiply(ride.compose(position,quaternion,scale))
    }
    const scale=n/e.width
    const p=plane.set(
      scale*(e.nz-e.nx*slope),0,-scale*(e.nx+e.nz*slope),n*.5,
      -e.nx/sun.z,1,-e.nz/sun.z,0,
      e.nx,0,e.nz,0,
      0,0,0,1
    ).multiply(pose).elements
    const front=rig?.stepwells?.front??0,rear=rig?.stepwells?.rear??0
    // The waiting coach does not need a fresh projection on every frame.
    if(front===this.front&&rear===this.rear&&p.every((v,i)=>
      Math.abs(v-this.last.elements[i])<(i>=12?.002:.00036)))return this.visible
    this.last.copy(plane)
    this.front=front
    this.rear=rear

    const line=this.line
    line.fill(-1)
    for(let k=0;k<=n;k++){
      openings[4*k]=openings[4*k+2]=1e4
      openings[4*k+1]=openings[4*k+3]=-1e4
    }
    function edge(x:number,y:number,z:number,a:number,b:number,c:number,side=0){
      const u=p[2]*x+p[6]*y+p[10]*z+p[14],v=p[2]*a+p[6]*b+p[10]*c+p[14]
      if(Math.max(u,v)<=0)return
      const i=p[0]*x+p[4]*y+p[8]*z+p[12],j=p[0]*a+p[4]*b+p[8]*c+p[12]
      if(Math.abs(i-j)<1e-8)return
      const from=u>=0?i:i+(j-i)*u/(u-v)
      const to=v>=0?j:i+(j-i)*u/(u-v)
      const lo=Math.max(0,Math.ceil(Math.min(from,to))),hi=Math.min(n,Math.floor(Math.max(from,to)))
      if(lo>hi)return
      const bottom=p[1]*x+p[5]*y+p[9]*z+p[13]
      const step=(p[1]*(a-x)+p[5]*(b-y)+p[9]*(c-z))/(j-i)
      for(let k=lo;k<=hi;k++){
        const h=bottom+(k-i)*step
        if(!side)line[3*k]=Math.max(line[3*k],h)
        else{
          const q=4*k+(side>0?0:2)
          openings[q]=Math.min(openings[q],h)
          openings[q+1]=Math.max(openings[q+1],h)
        }
      }
    }
    for(let i=0;i<shell.length;i++){
      const {x,h,u,v}=shell[i]
      edge(x,h,-5.48,x,h,5.48)
      if(i)for(const s of sides){
        const other=shell[i-1]
        edge(x,h,s*5.48,other.x,other.h,s*5.48)
        edge(x,h,s*5.48,u,v,s*5.555)
        edge(u,v,s*5.555,other.u,other.v,s*5.555)
      }
    }
    // The suspension can lean a lower corner a few centimetres past the
    // silhouette of the roof, especially while kneeling at the curb.
    for(const s of sides)for(const q of sides)for(let k=0;k<corner.length;k++){
      const a=s*corner[k].x,b=q*corner[k].z
      edge(a,.32,b,a,2.74,b)
      if(k)edge(a,2.74,b,s*corner[k-1].x,2.74,q*corner[k-1].z)
    }
    // Two escape lids and the intake over the rear axle.
    const cover=(w:number,y:number,a:number,b:number)=>{
      for(const s of sides)edge(s*w,y,a,s*w,y,b)
      edge(-w,y,a,w,y,a)
      edge(-w,y,b,w,y,b)
    }
    cover(.408,3.239,-4.488,-3.365)
    cover(.387,3.239,-1.949,-1.053)
    cover(.765,3.232,1.622,3.598)
    cover(.713,3.296,1.746,3.555)

    const aperture=(x:number,z:number,u:number,v:number,a:number,b:number,face:number)=>{
      if(Math.abs(face)<.00001)return
      edge(x,a,z,u,a,v,face)
      edge(x,b,z,u,b,v,face)
      edge(x,a,z,x,b,z,face)
      edge(u,a,v,u,b,v,face)
    }
    const m=pose.elements
    const dx=e.nz*sun.x+e.nx*sun.z,dz=e.nz*sun.z-e.nx*sun.x
    const lateral=dx*m[0]+m[1]+dz*m[2],length=dx*m[8]+m[9]+dz*m[10]
    for(let i=0;i<sides.length;i++){
      const s=sides[i],x=1.255*s
      for(const [a,b,low,high] of glass[i])aperture(x,a+.017,x,b-.017,low+.021,high-.021,lateral*s)
    }
    aperture(-1.097,-5.555,1.097,-5.555,1.281,2.339,-length)
    aperture(-.927,5.555,.927,5.555,1.371,2.279,length)
    const gate=(z:number,w:number,open:number)=>{
      const half=w*open
      if(half>.01)aperture(1.255,z-half,1.255,z+half,.451,2.464,lateral)
      if(w-half>.106)for(const s of sides)
        aperture(1.255,z+s*(half+.051),1.255,z+s*(w-.051),1.209,2.351,lateral)
    }
    gate(-4.45,.574,front)
    gate(0,.676,rear)
    this.visible=false
    for(let k=0;k<=n;k++){
      if(line[3*k]<=-.12)continue
      this.visible=true
      const q=4*k
      const low=Math.max(openings[q],openings[q+2]),high=Math.min(openings[q+1],openings[q+3])
      if(high>low){
        line[3*k+1]=(low+high)*.5
        line[3*k+2]=(high-low)*.5
      }
    }
    return this.visible
  }
}
