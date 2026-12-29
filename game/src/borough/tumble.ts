import * as T from 'three'
import {Builder} from '../core/builder'
import {clamp,Rng} from '../core/math'
import type {Room} from './rooms'
import type {Block} from './occlusion'
import {scatter} from './scatter'

interface Chunk {
  first:number
  end:number
  x:number
  y:number
  z:number
  dx:number
  dz:number
  tilt:number
  twist:number
  roll:number
  start:number
  fall:number
  rebound:number
}
interface Motion {
  position:Float32Array
  normal:Float32Array
  chunks:Chunk[]
}
const turn=new T.Euler(0,0,0,'YXZ'),frame=new T.Matrix4()
export type Drops=ReadonlyMap<number,number>

// A single geometry covers the debris in the room. Only a new impact
// needs the short-lived source arrays. A saved game rebuilds the settled
// pose directly from the same seed and the same physical inventory.
export class Tumble {
  readonly geometry
  readonly shadows:Block[]=[]
  private motion?:Motion
  private readonly edge
  private readonly rear

  constructor(r:Room,damage:number,times?:Drops,now=0){
    const e=r.entry,b=new Builder('indexed')
    this.edge=e.width*.5-.091
    this.rear=-e.depth+.091
    const spans:{first:number;h:number;base:number;seed:number;start?:number}[]=[]
    for(const p of r.fixtures)if(damage&p.bit){
      const start=times?.get(p.bit)
      let seed=e.id*491+p.bit*89
      scatter(e,p,b,(first,h,base)=>spans.push({first:first*3,h,base,start,seed:seed++}))
    }
    const geometry=this.geometry=b.geometry()
    const a=geometry.attributes.position.array as Float32Array
    const chunks:Chunk[]=[]
    for(let j=0;j<spans.length;j++){
      const {first,h,base,start}=spans[j],end=spans[j+1]?.first??a.length
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
      for(let i=first;i<end;i+=3){
        x0=Math.min(x0,a[i]);x1=Math.max(x1,a[i])
        y0=Math.min(y0,a[i+1]);y1=Math.max(y1,a[i+1])
        z0=Math.min(z0,a[i+2]);z1=Math.max(z1,a[i+2])
      }
      const dx=clamp(0,-this.edge-x0,this.edge-x1),dy=base-y0,dz=clamp(0,this.rear-z0,-.061-z1)
      for(let i=first;i<end;i+=3){
        a[i]+=dx;a[i+1]+=dy;a[i+2]+=dz
      }
      this.shadows.push({u:(x1+x0)*.5+dx,d:-(z1+z0)*.5-dz,
        hx:(x1-x0)*.408,hz:(z1-z0)*.408,h:y1+dy})
      if(start===undefined)continue
      const rng=new Rng(spans[j].seed)
      const y=(y1+y0)*.5+dy
      const fall=Math.sqrt(Math.max(.165,h-y)/4.905)
      const rebound=fall*rng.range(.163,.284)
      chunks.push({
        first,end,x:(x1+x0)*.5+dx,y,z:(z1+z0)*.5+dz,
        dx:rng.range(-.19,.19),dz:rng.range(-.241,.112),
        tilt:rng.range(-1.243,1.242),twist:rng.range(-2.77,2.77),roll:rng.range(-.883,.89),
        start:start+rng.range(0,.043),fall,rebound,
      })
    }
    if(chunks.length){
      const position=geometry.attributes.position as T.BufferAttribute
      const normal=geometry.attributes.normal as T.BufferAttribute
      position.setUsage(T.DynamicDrawUsage)
      normal.setUsage(T.DynamicDrawUsage)
      this.motion={position:a.slice(),normal:normal.array.slice() as Float32Array,chunks}
      // Covers both the standing displays and the low settled pile.
      geometry.boundingSphere=new T.Sphere(new T.Vector3(0,e.height/2,-e.depth/2),
        Math.hypot(e.width,e.height,e.depth)*.5)
      this.tick(now)
    }
  }
  get moving(){return !!this.motion}
  tick(now:number,reduced=false){
    const m=this.motion
    if(!m)return
    const {position,normal}=this.geometry.attributes
    const a=position.array,b=normal.array
    let moving=false
    for(const p of m.chunks){
      const t=Math.max(0,now-p.start)
      const f=p.fall,r=p.rebound
      if(reduced||t>=f+2*r){
        a.set(m.position.subarray(p.first,p.end),p.first)
        b.set(m.normal.subarray(p.first,p.end),p.first)
        continue
      }
      moving=true
      // Closed-form gravity and one damped rebound keep a fast and a
      // slow render at exactly the same pose at the same duty time.
      const y=t<f?4.905*(f*f-t*t):4.905*(t-f)*(2*r+f-t)
      const spin=t<f?1-t/f:-.12*Math.sin((t-f)*Math.PI/(r*2))
      const slip=1-t/(f+2*r)
      turn.set(spin*p.tilt,spin*p.twist,spin*p.roll,'YXZ')
      const q=frame.makeRotationFromEuler(turn).elements
      const tx=p.x+slip*p.dx,ty=p.y+y,tz=p.z+slip*p.dz
      let x0=Infinity,x1=-Infinity,y0=Infinity,z0=Infinity,z1=-Infinity
      for(let i=p.first;i<p.end;i+=3){
        const x=m.position[i]-p.x,y=m.position[i+1]-p.y,z=m.position[i+2]-p.z
        const X=tx+x*q[0]+y*q[4]+z*q[8]
        const Y=ty+x*q[1]+y*q[5]+z*q[9]
        const Z=tz+x*q[2]+y*q[6]+z*q[10]
        x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y)
        z0=Math.min(z0,Z);z1=Math.max(z1,Z)
        a[i]=X;a[i+1]=Y;a[i+2]=Z
        const u=m.normal[i],v=m.normal[i+1],w=m.normal[i+2]
        b[i]=u*q[0]+v*q[4]+w*q[8]
        b[i+1]=u*q[1]+v*q[5]+w*q[9]
        b[i+2]=u*q[2]+v*q[6]+w*q[10]
      }
      const dx=clamp(0,-this.edge-x0,this.edge-x1),dy=Math.max(0,.007-y0)
      const dz=clamp(0,this.rear-z0,-.061-z1)
      if(dx||dy||dz)for(let i=p.first;i<p.end;i+=3){
        a[i]+=dx;a[i+1]+=dy;a[i+2]+=dz
      }
    }
    position.needsUpdate=true
    normal.needsUpdate=true
    if(!moving)this.motion=undefined
  }
}
