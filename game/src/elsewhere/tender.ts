import * as T from 'three'
import {reflect} from './film'
import {marine} from './marine'
import type {Site} from './site'
import {sampler,skiff} from './skiff'
import {course,sounding,transects,type Transect} from './sounding'
import type {impacts} from './wash'

type Hits=ReturnType<typeof impacts>

/** The stern does not follow the bow around a tight turn. Retain its
 * trail in world coordinates so it can bend independently of the hull. */
function churn(hits:Hits,q:Transect,p:ReturnType<typeof sounding>,t:number){
  hits.launch.value.set(p.x,p.z,Math.sin(p.yaw),Math.cos(p.yaw))
  hits.basket.value.set(p.head.x,p.head.z,p.wet,1)
  for(const [i,s] of hits.track.value.entries()){
    const past=i===0?p:course(q,t-i*.717)
    s.set(past.x-2.678*Math.sin(past.yaw),past.z-2.678*Math.cos(past.yaw),past.speed*.336,i/6)
  }
}

export function* tenders(site:Site,stations:Parameters<typeof transects>[0],hits:Hits){
  const lines=transects(stations)
  const paint=marine(site,true)
  const fleet:T.InstancedMesh[]=[]
  function batch(name:string,g:T.BufferGeometry,m:T.Material=paint){
    const mesh=reflect(new T.InstancedMesh(g,m,lines.length))
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.visible=false
    mesh.receiveShadow=true
    site.root.add(mesh)
    fleet.push(mesh)
    return mesh
  }
  const launch=skiff()
  const hull=batch('Science catamarans',launch.hull)
  const lamps=batch('Launch lights',launch.lamps,site.lit)
  yield
  const rig=sampler()
  const wire=batch('Sampling wire',rig.wire)
  const drum=batch('Survey winches',rig.drum)
  const cage=batch('Sounding cages',rig.cage)
  const body=new T.Matrix4(),pose=new T.Matrix4(),turn=new T.Matrix4()
  site.move.push(()=>{
    let count=0,closest=139
    hits.launch.value.set(0,0,0,0)
    for(const q of lines){
      const d=Math.hypot(site.focus.x-q.cx,site.focus.z-q.mill.z)
      if(d>(site.small?137:209))continue
      const p=sounding(q,site.time)
      const {head,rope}=p
      if(d<closest){
        closest=d
        churn(hits,q,p,site.time)
      }
      body.makeRotationFromEuler(p.tilt).setPosition(p.x,p.y,p.z)
      hull.setMatrixAt(count,body)
      lamps.setMatrixAt(count,body)
      pose.makeScale(1,rope,1).setPosition(head.x,head.y-rope*.5,head.z)
      wire.setMatrixAt(count,pose)
      pose.copy(body).multiply(turn.makeRotationX(rope/.143)).setPosition(head)
      drum.setMatrixAt(count,pose)
      pose.makeRotationY(p.yaw).setPosition(head.x,head.y-rope,head.z)
      cage.setMatrixAt(count,pose)
      count++
    }
    for(const mesh of fleet){
      mesh.count=count
      mesh.visible=count>0
      mesh.instanceMatrix.needsUpdate=true
    }
  })
}
