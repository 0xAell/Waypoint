import * as T from 'three'
import {elevation,FIFTH,half,latitude,MADISON,width} from '../manhattan/line'
import type {Place} from './atlas'

export const avenues=[FIFTH,MADISON]
export const parkRoads=[59,65,79,86,97]
export const west=FIFTH-half(FIFTH)
export const greenway=[-211,-14.04] as const
export const east=MADISON+half(MADISON)
export function shore(place:Place){
  const urban=place==='past'||place==='future'
  // Madison's live crossing traffic enters from up to eighty metres east.
  return {left:urban?-270:west-6.3,right:urban?370:252}
}

export function* blocks(){
  for(let i=57;i<97;i++){
    const n=latitude(i+1),s=latitude(i)
    const a=n+width(i+1),b=s-width(i)
    yield {i,n,s,a,b,z:(a+b)*.5}
  }
}

export const quayWidth=6.34
export const channels=[[FIFTH+half(FIFTH)+quayWidth,MADISON-half(MADISON)-quayWidth],
  [east+quayWidth,shore('tide').right-quayWidth]] as const
export const slip=5.64

/** Split both avenues and every cross street at each bend of the
 * survey profile. The same vertices carry the paint coordinates. */
export function carriageway(place:Place){
  const {left,right}=shore(place)
  const points:number[]=[],paint:number[]=[],lengths:number[]=[],indices:number[]=[]
  const tile=(l:number,r:number,a:number,b:number,dir:number,center:number,hw:number,run:number)=>{
    const j=points.length/3
    for(const x of [l,r])for(const z of [a,b]){
      points.push(x,elevation(z)+.02,z)
      paint.push(dir,center,hw,run)
      lengths.push(b-a)
    }
    indices.push(j,j+1,j+2,j+1,j+3,j+2)
  }
  for(const {i,n,s,a,b} of blocks()){
    for(const x of avenues)tile(x-half(x),x+half(x),a,b,x===FIFTH?1:-1,x,half(x),x===FIFTH?b:a)
    for(const [k,from,to] of [[i+1,n,a],[i,b,s]]){
      const extend=place==='past'&&parkRoads.includes(k)
      tile(extend?left:west,right,from,to,0,latitude(k),width(k),0)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('road',new T.Float32BufferAttribute(paint,4))
  g.setAttribute('runLength',new T.Float32BufferAttribute(lengths,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

/** The east shoulder includes all side-street queues. On the water side
 * the deck turns into a retaining face right down to the lakebed. */
export function pavement(place:Place){
  const {left,right}=shore(place)
  const points:number[]=[],indices:number[]=[],rise:number[]=[]
  type Point=[number,number,number]
  const quad=(a:Point,b:Point,c:Point,d:Point)=>{
    const i=points.length/3
    points.push(...a,...b,...c,...d)
    for(const [,y,z] of [a,b,c,d])rise.push(y-elevation(z))
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const pad=(l:number,r:number,a:number,b:number)=>{
    const A=elevation(a)+.17,B=elevation(b)+.17
    quad([l,A,a],[l,B,b],[r,A,a],[r,B,b])
    quad([l,A,a],[l,A-.25,a],[l,B,b],[l,B-.25,b])
    quad([r,B,b],[r,B-.25,b],[r,A,a],[r,A-.25,a])
    quad([r,A,a],[r,A-.25,a],[l,A,a],[l,A-.25,a])
    quad([l,B,b],[l,B-.25,b],[r,B,b],[r,B-.25,b])
  }
  const quay=(l:number,r:number,a:number,b:number,index:number)=>{
    if(place!=='tide')return pad(l,r,a,b)
    const [x1,x2]=channels[index]
    const z1=a+slip,z2=b-slip
    pad(l,x1,a,b)
    pad(x2,r,a,b)
    pad(x1,x2,a,z1)
    pad(x1,x2,z2,b)
    const head=elevation(z1)-.08,foot=elevation(z2)-.08
    quad([x1,foot,z2],[x1,0,z2],[x1,head,z1],[x1,0,z1])
    quad([x2,head,z1],[x2,0,z1],[x2,foot,z2],[x2,0,z2])
    quad([x1,head,z1],[x1,0,z1],[x2,head,z1],[x2,0,z1])
    quad([x2,foot,z2],[x2,0,z2],[x1,foot,z2],[x1,0,z2])
  }
  for(const {i,n,s,a,b} of blocks()){
    const cut=(k:number)=>place==='past'&&parkRoads.includes(k)
    const top=cut(i+1)?a:n,bottom=cut(i)?b:s
    if(place==='future'){
      pad(left,greenway[0],top,bottom)
      pad(greenway[1],west,top,bottom)
    }else pad(left,west,top,bottom)
    quay(FIFTH+half(FIFTH),MADISON-half(MADISON),a,b,0)
    quay(east,right,a,b,1)
    const A=elevation(n)-.08,B=elevation(s)-.08
    quad([left,A,n],[left,0,n],[left,B,s],[left,0,s])
    quad([right,B,s],[right,0,s],[right,A,n],[right,0,n])
  }
  for(const [z,x1,x2] of [[latitude(57),left,right],[latitude(97),right,left]]){
    quad([x1,elevation(z),z],[x1,0,z],[x2,elevation(z),z],[x2,0,z])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('rise',new T.Float32BufferAttribute(rise,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
