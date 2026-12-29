import * as T from 'three'
import type {Entry} from './addresses'

export const roomLayer=29

// A solid room has a single open face. If one frustum plane excludes
// that entire rectangle, the player cannot see any part of the street.
// Overestimate the opening so even a broken transom stays conservative.
export class Sight {
  private readonly frustum=new T.Frustum()
  private readonly pv=new T.Matrix4()
  private isolated?:T.Group
  private last?:T.PerspectiveCamera
  private mask=1

  private closed(cam:T.PerspectiveCamera,e:Entry){
    this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.pv)
    const y=e.y+.5*e.height
    for(const p of this.frustum.planes){
      const n=p.normal
      const center=n.x*e.x+n.y*y+n.z*e.z+p.constant
      const width=Math.abs(n.x*e.nz-n.z*e.nx)*e.width*.5
      const height=Math.abs(n.y)*e.height*.5
      if(center+width+height<-.124)return true
    }
    return false
  }

  private restore(){
    // Other passes may have enabled a first-person layer since frame().
    if(this.last?.layers.isEnabled(roomLayer)){
      this.last.layers.disable(roomLayer)
      this.last.layers.mask|=this.mask
    }
    this.last=undefined
  }
  frame(cam:T.PerspectiveCamera,group?:T.Group,e?:Entry){
    this.restore()
    if(!group||!e||!this.closed(cam,e))return
    if(this.isolated!==group){
      this.isolated?.traverse(o=>o.layers.disable(roomLayer))
      group.traverse(o=>o.layers.enable(roomLayer))
      this.isolated=group
    }
    this.last=cam
    this.mask=cam.layers.mask
    cam.layers.set(roomLayer)
  }
  clear(){
    this.restore()
    this.isolated?.traverse(o=>o.layers.disable(roomLayer))
    this.isolated=undefined
  }
}
