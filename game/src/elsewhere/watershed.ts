import * as T from 'three'
import {lerp,Rng} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {greenway} from './surface'

/** The water is horizontal in each reach. A series of locks follows
 * the rise of the avenue without either flooding or tilting the pools. */
export const reservoirs=Array.from({length:20},(_,i)=>{
  const street=57+i*2
  const lo=latitude(street+2),hi=latitude(street)
  const level=Math.min(elevation(lo),elevation(hi),elevation(latitude(street+1)))-.68
  return {lo,hi,level}
})
export const farBank=(z:number)=>-175+11*Math.sin(z*.0229)+5*Math.cos(z*.039)
export const nearBank=(z:number)=>-26.3+4.14*Math.sin(z*.0317)+2.57*Math.cos(z*.049)

type Node=[x:number,y:number,planting:number]
function strips(water:boolean){
  const points:number[]=[],colour:number[]=[],indices:number[]=[]
  function row(nodes:Node[],z:number,last:boolean){
    for(const [j,[x,y,f]] of nodes.entries()){
      const a=points.length/3,b=a+nodes.length
      points.push(x,y,z)
      colour.push(f,0,0)
      if(j===nodes.length-1||last)continue
      indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  for(const {lo,hi,level} of reservoirs){
    const n=Math.ceil((hi-lo)/4.43)
    for(let k=0;k<(water?1:2);k++){
      for(let i=0;i<=n;i++){
        const z=lerp(lo,hi,i/n),a=farBank(z),b=nearBank(z)
        const foot=elevation(z)
        const high=foot+.34
        if(water){
          row([[a-.47,level,0],[b+.47,level,0]],z,i===n)
        }else if(k===0){
          row([
            [greenway[0]-.21,foot+.126,0],[greenway[0]+.4,high,1],
            [a-15,high+1.39+1.38*Math.sin(z*.041),1],
            [a-9,high+1.42,.99],[a-3.1,high+.31,1],[a-2,high,.01],
            [a,high,.01],[a+.05,level-.21,0],
          ],z,i===n)
        }else{
          row([
            [b-.05,level-.21,0],[b,high,.01],[b+.43,high,0],
            [b+1.73,foot+.29,1],[Math.min(b+2.66,-17.69),foot+.31,1],[-17.28,foot+.29,.81],
            [-16.71,foot+.259,0],[greenway[1]-.42,foot+.241,0],
            [greenway[1]+.21,foot+.121,0],
          ],z,i===n)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export const bank=()=>strips(false)
export const reservoir=()=>strips(true)

export interface Haven {
  x:number
  y:number
  z:number
  r:number
  h:number
  yaw:number
  order:number
}

export function havens(){
  const rng=new Rng(6314)
  const lilies:Haven[]=[]
  for(const [i,{lo,hi,level}] of reservoirs.entries()){
    const anchor=i%2===0,back=i%3===0
    const r=anchor?rng.range(22.9,32.7):rng.range(13.4,18.57)
    const h=anchor?rng.range(51,79):rng.range(22,44)
    const z=lerp(lo,hi,rng.range(.34,.65))
    const x=back?rng.range(-116,-93):rng.range(-79,-42-r)
    lilies.push({x,y:level,z,r,h,order:i,yaw:rng.range(-.83,.86)})
    if(!back&&i%4!==3){
      const x=-128.1,z=lerp(lo,hi,rng.range(.18,.71))
      const r=rng.range(10,17.74)
      if(lilies.some(l=>Math.hypot(l.x-x,l.z-z)<l.r+r+8))continue
      const h=rng.range(21,46)
      lilies.push({x,y:level,z,r,h,order:i,yaw:rng.range(-.73,.82)})
    }
  }
  return lilies
}
