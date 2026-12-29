import * as T from 'three'
import type {Hall} from './addresses'

// Clip the actual triangles of the eight built landmarks, including their
// stepped stonework. A face left behind the door would be visible both from
// the pavement and through the back of a room. Work once in hall coordinates.
export function openHall(group:T.Group,h:Hall){
  const x=h.offset,y=h.lift,z=h.front,r=h.width*.5+.004
  const box=[x-r,x+r,y-.025,y+h.height+.004,z-h.depth-.06,z+1.04]
  for(const child of group.children){
    if(!(child instanceof T.Mesh)||!child.geometry.getAttribute('color'))continue
    cut(child.geometry,box)
    if(h.well){
      const a=x+h.well.x,b=z-h.well.d,r=h.well.r+.14
      cut(child.geometry,[a-r,a+r,y+h.height-.043,y+h.well.roof+.14,b-r,b+r])
    }
  }
}

function cut(geo:T.BufferGeometry,box:number[]){
  const indices=geo.index!.array
  const attributes=['position','normal','color']
  const old=attributes.map(name=>geo.getAttribute(name).array)
  const added=attributes.map(()=>[] as number[])
  const start=old[0].length/3,next:number[]=[]
  const get=(i:number,axis:number,k=0)=>i<start?old[k][3*i+axis]:added[k][3*(i-start)+axis]
  const split=(i:number,j:number,t:number)=>{
    const id=start+added[0].length/3
    for(let k=0;k<3;k++)for(let axis=0;axis<3;axis++){
      const a=get(i,axis,k),b=get(j,axis,k)
      added[k].push(a+t*(b-a))
    }
    return id
  }
  for(let offset=0;offset<indices.length;offset+=3){
    const a=indices[offset],b=indices[offset+1],c=indices[offset+2]
    let outside=false
    for(let axis=0;axis<3;axis++){
      const p=get(a,axis),q=get(b,axis),r=get(c,axis)
      if(Math.max(p,q,r)<box[axis*2]||Math.min(p,q,r)>box[axis*2+1]){
        outside=true;break
      }
    }
    if(outside){next.push(a,b,c);continue}
    let poly=[a,b,c]
    for(let plane=0;plane<6&&poly.length;plane++){
      const axis=plane>>1,limit=box[plane],sign=plane%2?-1:1
      const inside:number[]=[],rest:number[]=[]
      for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length]
        const u=(get(p,axis)-limit)*sign,v=(get(q,axis)-limit)*sign
        if(u>=0)inside.push(p)
        else rest.push(p)
        if((u<0)!==(v<0)){
          const id=split(p,q,u/(u-v))
          inside.push(id);rest.push(id)
        }
      }
      for(let i=1;i+1<rest.length;i++)next.push(rest[0],rest[i],rest[i+1])
      poly=inside
    }
  }
  geo.setIndex(next)
  if(!added[0].length)return
  for(let k=0;k<3;k++){
    const data=new Float32Array(old[k].length+added[k].length)
    data.set(old[k]);data.set(added[k],old[k].length)
    geo.setAttribute(attributes[k],new T.BufferAttribute(data,3))
  }
}
