import * as T from 'three'
import {Builder} from '../core/builder'
import type {Box} from '../world/colliders'
import {reflect} from './film'
import type {Site} from './site'

export type V=[number,number,number]
export type Pin={matrix:T.Matrix4;box?:Box;tint?:T.Color}
export function pin(x:number,y:number,z:number,yaw=0,scale:number|V=1,tint?:T.Color,box?:Box):Pin{
  const m=new T.Matrix4().makeRotationY(yaw)
  if(scale!==1){
    const s=new T.Vector3()
    m.scale(typeof scale==='number'?s.setScalar(scale):s.set(...scale))
  }
  m.setPosition(x,y,z)
  return {matrix:m,tint,box}
}

interface Limits {
  far:number
  near?:number
  cast?:boolean
  receive?:boolean
  mirror?:boolean
  cap?:number
}

/** Refresh only the bank of visible instances. A row of trees, windows
 * or rail ties usually needs no matrix upload as the driver moves. */
export function scatter(site:Site,name:string,shape:Builder|T.BufferGeometry,material:T.Material,pins:Pin[],limits:Limits){
  const geometry=shape instanceof Builder?shape.geometry():shape
  const mesh=new T.InstancedMesh(geometry,material,Math.max(1,Math.min(limits.cap??Infinity,pins.length)))
  mesh.name=name
  mesh.castShadow=!!limits.cast
  mesh.receiveShadow=limits.receive??true
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(limits.mirror?reflect(mesh):mesh)
  let atX=-Infinity,atZ=-Infinity,wasSmall=false
  const white=new T.Color()
  const colors=pins.some(p=>p.tint)
  // Allow an initially distant batch to compile its coloured shader.
  if(colors){
    mesh.setColorAt(0,white)
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  }
  const breakable=pins.some(p=>p.box?.breakable)
  const active:Pin[]=[],order:Pin[]=[],bounds:T.Box3[]=[]
  const detail=geometry.index?.count??geometry.attributes.position.count
  const crop=detail>=96&&pins.length>=4&&!material.transparent
  let full=0,shown=0
  const arrange=(frustum?:T.Frustum)=>{
    let changed=false,tail=full
    shown=0
    for(let i=0;i<full;i++){
      const at=!frustum||frustum.intersectsBox(bounds[i])?shown++:--tail
      const p=active[i]
      if(order[at]===p)continue
      order[at]=p
      changed=true
      if(colors)mesh.setColorAt(at,p.tint??white)
      mesh.setMatrixAt(at,p.matrix)
    }
    if(!changed)return
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      if(!attr)continue
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,full*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  if(crop){
    geometry.computeBoundingBox()
    site.view.push((frustum,layers)=>{
      if(mesh.visible&&mesh.layers.test(layers))arrange(frustum)
    })
    // Keep offscreen objects in the tail for the sun. The primary view
    // and each reflection draw the prefix inside their own frustum.
    mesh.onBeforeRender=()=>{mesh.count=shown}
    mesh.onAfterRender=()=>{mesh.count=full}
  }
  const update=()=>{
    const {x,z}=site.focus
    if(!breakable&&site.small===wasSmall&&Math.abs(x-atX)+Math.abs(z-atZ)<2.3)return
    atX=x;atZ=z;wasSmall=site.small
    const k=site.small?.61:1
    const outer=(limits.far*k)**2
    const inner=((limits.near??0)*k)**2
    let count=0,changed=false
    for(const p of pins){
      const e=p.matrix.elements
      const d=(e[12]-x)**2+(e[14]-z)**2
      if(d>outer||d<inner||p.box?.disabled)continue
      if(active[count]!==p){
        changed=true
        active[count]=p
        if(crop){
          const box=bounds[count]??=new T.Box3()
          box.copy(geometry.boundingBox!).applyMatrix4(p.matrix).expandByScalar(2)
        }
      }
      if(++count===mesh.instanceMatrix.count)break
    }
    if(!changed&&full===count&&mesh.count===count)return
    mesh.count=full=count
    mesh.visible=full>0
    mesh.boundingSphere=null
    arrange()
  }
  site.move.push(update)
  return mesh
}

/** A rod in the plate builder's Y axis, fitted exactly to its two seats. */
export function rod(b:Builder,a:V,c:V,r:number,paint:T.ColorRepresentation,segments=7){
  const d=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  const len=d.length()
  if(len<.001)return
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
  const e=new T.Euler().setFromQuaternion(q)
  b.cyl(r,r,len,paint,[(a[0]+c[0])*.5,(a[1]+c[1])*.5,(a[2]+c[2])*.5],[e.x,e.y,e.z],segments)
}

/** A segmented cable with catenary-like sag. */
export function wire(b:Builder,a:V,c:V,r:number,paint:T.ColorRepresentation,sag:number,n=11){
  let p=a
  for(let i=1;i<=n;i++){
    const f=i/n
    const next:V=[a[0]+f*(c[0]-a[0]),a[1]+f*(c[1]-a[1])-4*sag*f*(1-f),a[2]+f*(c[2]-a[2])]
    rod(b,p,next,r,paint,5)
    p=next
  }
}
