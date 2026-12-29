import {Rng} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {blocks} from './surface'

export type Kind='tower'|'hotel'|'flat'|'terrace'|'theatre'|'gallery'|'loft'
export type Side=1|2|3|4|5
export interface Plot{
  block:number
  side:Side
  kind:Kind
  x:number
  y:number
  z:number
  yaw:number
  front:number
  width:number
  depth:number
  floors:number
  seed:number
  finish:number
}

const spires=[93,85,79,71,62]
const screens=[95,90,82,76,69,63,59]
const galleries=[92,88,83,77,73,68,64,60]
function use(i:number,side:Side,unit:number,count:number,rng:Rng):Kind{
  if(side===1&&galleries.includes(i))return 'gallery'
  if(side===(i%2?3:2)&&screens.includes(i)&&unit===0)return 'theatre'
  if(unit===count-1&&spires.includes(i)&&side===(i%3?1:2))return 'tower'
  if(side===1)return rng.pick(['flat','flat','hotel','terrace'])
  if(side>3)return rng.pick(['flat','loft','hotel','loft'])
  return rng.pick(['flat','flat','hotel','terrace','terrace','loft'])
}

const height:Record<Kind,[number,number]>={
  tower:[24,39],hotel:[11,20],flat:[6,14],terrace:[3,5],
  theatre:[4,7],gallery:[4,6],loft:[6,12],
}
const finishes:Record<Kind,number[]>={
  tower:[2,3,4],hotel:[2,4,6],flat:[0,1,4,5],terrace:[0,1,5],
  theatre:[2,3],gallery:[2,4],loft:[0,5,6,7],
}

/** Street numbers refer to the common driving survey. The shop rows and
 * public buildings are fictional. Keep every foundation clear of the same
 * paths the driver uses in today's city, including the turns. */
export function boulevard(){
  const lots:Plot[]=[]
  const rng=new Rng(193629)
  for(const {i,a,b} of blocks())for(const side of [1,2,3,4,5] as const){
    const south=b-5.01,north=a+5.01
    const count=side===1&&galleries.includes(i)?1:side===1?rng.int(1,3):side>3?2:rng.int(2,4)
    const weights=Array.from({length:count},()=>rng.range(.86,1.14))
    let sum=weights.reduce((a,c)=>a+c,0)
    let cursor=north
    for(let j=0;j<count;j++){
      const kind=use(i,side,j,count,rng)
      const span=(south-cursor)*weights[j]/sum
      const front=side===1?FIFTH+half(FIFTH)+5.59:side===2?MADISON-half(MADISON)-5.51:
        side===3?MADISON+half(MADISON)+5.6:side===4?54.1:218.9
      const wide=kind==='tower'||kind==='gallery'
      const depth=side===4?rng.range(32,50):side===5?rng.range(53,95):rng.range(wide?31.8:18,37.65)
      const x=front+(side===2?-1:1)*depth*.5
      const z=cursor+span*.5
      const width=span-.12
      const yaw=side===2?Math.PI*.5:-Math.PI*.5
      const floors=rng.int(...height[kind])
      const seed=rng.int(1,99807)
      const finish=rng.pick(finishes[kind])
      lots.push({x,y:elevation(z)+.17,z,front,width,depth,yaw,kind,floors,side,block:i,seed,finish})
      cursor+=span
      sum-=weights[j]
    }
  }
  return lots
}
