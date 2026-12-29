import type {Point} from './addresses'

export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

// The bus waits, so the route the driver actually walked is a valid way
// back. Discard small loops, retaining both sides of every tight corner.
export class Trail {
  private path:Point[]=[]
  reset(p:Point){this.path=[{x:p.x,z:p.z}]}
  remember(p:Point){
    const path=this.path,n=path.length
    if(distance(path[n-1],p)<.18)return
    for(let j=n-3;j>=Math.max(0,n-64);j--){
      if(distance(path[j],p)<.13){path.length=j+1;return}
    }
    path.push({x:p.x,z:p.z})
  }
  nearby(p:Point,range:number){
    const list:Point[]=[]
    for(const v of this.path.slice(-128))if(distance(p,v)<range)list.push(v)
    if(this.path.length>128&&distance(p,this.path[0])<range)list.unshift(this.path[0])
    return list
  }
  rejoin(goal:Point,via:Point[]){
    const i=this.path.lastIndexOf(goal)
    // A newly clear spot on the same step can replace the old endpoint.
    this.path.length=Math.max(0,i)
    for(let k=via.length-1;k>=0;k--)this.path.push(via[k])
  }
  next(p:Point){
    const path=this.path
    while(path.length>1&&distance(p,path[path.length-1])<.046)path.pop()
    return path[path.length-1]
  }
}
