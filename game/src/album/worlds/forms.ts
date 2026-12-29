import * as T from 'three'
import {Builder} from '../../core/builder'
import {Rng} from '../../core/math'
import {rod,wire} from '../../elsewhere/props'
import {tau,type V} from './world'

export {rod,wire}
export type Color=T.ColorRepresentation
export type Curve=(t:number)=>V
export type Mapping=(u:number,v:number)=>V
export type Ring=readonly [y:number,xRadius:number,zRadius?:number,x?:number,z?:number]

/** Indexed patches for petals, roofs, sails, tapered finials, carved
 * stone, and hulls. Each surface gets a continuous set of normals. */
export function surface(b:Builder,tone:Color,n:number,m:number,point:Mapping,intensity=1){
  const count=(n+1)*(m+1)
  const p=new Float32Array(count*3)
  const indices=new Uint16Array(n*m*6)
  let off=0
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i
    p.set(point(i/n,j/m),k*3)
    if(i<n&&j<m){
      indices[off++]=k;indices[off++]=k+1;indices[off++]=k+n+1
      indices[off++]=k+n+1;indices[off++]=k+1;indices[off++]=k+n+2
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  b.add(g,tone,undefined,undefined,1,intensity)
}

export function loft(b:Builder,tone:Color,levels:readonly Ring[],sides=18,start=0,k=1){
  surface(b,tone,sides,levels.length-1,(u,v)=>{
    const row=levels[Math.round(v*(levels.length-1))]
    const a=start+tau*u
    return [(row[3]??0)+row[1]*Math.sin(a),row[0],(row[4]??0)+(row[2]??row[1])*Math.cos(a)]
  },k)
}

export function ribbon(b:Builder,tone:Color,edge1:Curve,edge2:Curve,n=17,k=1){
  surface(b,tone,n,1,(u,v)=>v?edge2(u):edge1(u),k)
}

export function triangle(b:Builder,tone:Color,a:V,c:V,d:V,k=1){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([...a,...c,...d],3))
  b.add(g,tone,undefined,undefined,1,k)
}

/** Taper between any two points without an Euler singularity. */
export function twig(b:Builder,tone:Color,a:V,c:V,r:number,s=r*.58,n=6,k=1){
  const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
  const d=Math.hypot(x,z)
  const len=Math.hypot(x,y,z)
  if(len<.00001)return
  const I=d>1e-6?z/d:1,J=d>1e-6?-x/d:0
  const nx=J*y/len,ny=(I*z-J*x)/len,nz=-I*y/len
  surface(b,tone,n,1,(u,v)=>{
    const w=v?s:r
    const ax=w*Math.cos(u*tau),ay=w*Math.sin(u*tau)
    return [a[0]+v*x+I*ax+nx*ay,a[1]+v*y+ny*ay,a[2]+v*z+J*ax+nz*ay]
  },k)
}

/** The normal frame is transported along the curve to avoid a seam at
 * near-vertical points in a bent tube. Radius may taper to a point. */
export function stem(b:Builder,tone:Color,path:Curve,r:number|((t:number)=>number),n=15,sides=6,k=1){
  const pos=new T.Vector3(),dir=new T.Vector3(),right=new T.Vector3(1,0,0),up=new T.Vector3()
  const prev=new T.Vector3()
  let size=0
  surface(b,tone,sides,n,(u,v)=>{
    if(!u){
      pos.set(...path(v))
      prev.set(...path(Math.max(0,v-.004)))
      dir.set(...path(Math.min(1,v+.004))).sub(prev).normalize()
      if(Math.abs(dir.dot(right))>.999)right.set(0,0,1)
      up.crossVectors(right,dir).normalize()
      right.crossVectors(dir,up).normalize()
      size=typeof r==='number'?r:r(v)
    }
    const a=size*Math.cos(u*tau),c=size*Math.sin(u*tau)
    return [pos.x+a*right.x+c*up.x,pos.y+a*right.y+c*up.y,pos.z+a*right.z+c*up.z]
  },k)
}

export function hoop(b:Builder,tone:Color,x:number,y:number,z:number,rx:number,ry:number,
  thickness:number,a=0,arc=tau,k=1,segments=35){
  stem(b,tone,t=>[x+rx*Math.cos(a+t*arc),y+ry*Math.sin(a+t*arc),z],thickness,segments,5,k)
}

export function ring(b:Builder,tone:Color,x:number,y:number,z:number,rx:number,rz:number,
  thickness:number,k=1,segments=27){
  stem(b,tone,t=>[x+rx*Math.cos(t*tau),y,z+rz*Math.sin(t*tau)],thickness,segments,5,k)
}

/** A hand-shaped leaf with a raised midrib, pointed tip and drooping
 * end. Large petals and ears of grain use the same tapered section. */
export function leaf(b:Builder,tone:Color,root:V,tip:V,width:number,lift:number,tilt=0,n=4,k=1){
  const x=tip[0]-root[0],y=tip[1]-root[1],z=tip[2]-root[2]
  const r=Math.hypot(x,z)||1
  const a=r>.0001?z/r:1,c=-x/r
  surface(b,tone,n,2,(u,v)=>{
    const w=Math.sin(u*Math.PI)
    const f=width*w*(v*2-1)
    return [root[0]+x*u+f*a,root[1]+y*u+w*lift+f*tilt-Math.abs(f)*.32,root[2]+z*u+f*c]
  },k)
}

export function boulder(b:Builder,tone:Color,at:V,rad:V,seed:number,spokes=8){
  const rng=new Rng(seed)
  const phase=rng.next()*tau
  const edges=Array.from({length:spokes},()=>rng.range(.76,1.16))
  const top=Array.from({length:spokes},()=>rng.range(.73,1.04))
  const steps=[.76,1,.79,.31,.001]
  surface(b,tone,spokes,4,(u,v)=>{
    const i=Math.round(spokes*u)%spokes
    const idx=Math.round(v*4),theta=u*tau+phase+v*.24
    const r=steps[idx]*edges[i]
    const y=[-.71,.18,.71,.91,.97][idx]
    return [at[0]+rad[0]*(r*Math.sin(theta)+v*.096),at[1]+rad[1]*y*top[i],at[2]+rad[2]*r*Math.cos(theta)]
  })
}

export function bars(b:Builder,tone:Color,a:V,c:V,r:number){
  const length=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  if(!length)return
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),
    new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize())
  const e=new T.Euler().setFromQuaternion(q)
  b.box(r,length,r,tone,[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2],[e.x,e.y,e.z])
}

/** A soft, pointed brush of needles around a branch. */
export function tuft(b:Builder,tone:Color,rng:Rng,at:V,radius:number,h:number,count=11){
  for(let j=0;j<count;j++){
    const angle=j*2.399963+at[1]
    const stem=rng.range(.41,1.14)*h
    const r=rng.range(.19,1.06)*radius
    const bend=rng.range(-.136,.281)
    const x=at[0]+r*Math.cos(angle),z=at[2]+r*Math.sin(angle)
    const width=.038+h*.071
    triangle(b,tone,[x-width,at[1],z],[x+width,at[1],z],[x+stem*bend,at[1]+stem,z+r*.28])
  }
}

/** Thin stroke clusters use one compact triangle stream, even when a
 * seed head carries several hundred separate filaments. */
export class Strokes {
  private vertices:number[]=[]
  face(a:V,b:V,c:V){
    this.vertices.push(...a,...b,...c)
  }
  band(a:V,b:V,axis:V,endScale=1){
    const [x,y,z]=axis
    const s:V=[a[0]-x,a[1]-y,a[2]-z],t:V=[a[0]+x,a[1]+y,a[2]+z]
    const u:V=[b[0]-x*endScale,b[1]-y*endScale,b[2]-z*endScale]
    const v:V=[b[0]+x*endScale,b[1]+y*endScale,b[2]+z*endScale]
    this.face(s,t,u)
    if(endScale>0)this.face(t,v,u)
  }
  line(a:V,b:V,size:number,feather=1){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const d=Math.hypot(x,y)
    const f=size/Math.max(.0001,d)
    this.band(a,b,d<.0001?[size,0,0]:[y*f,-x*f,0],feather)
    const k=size/Math.max(.0001,Math.hypot(x,z))
    if(Math.abs(x)+Math.abs(z)>.01)this.band(a,b,[z*k,0,-x*k],feather)
  }
  merge(b:Builder,color:Color,k=1){
    if(!this.vertices.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    b.add(g,color,undefined,undefined,1,k)
    this.vertices=[]
  }
}
