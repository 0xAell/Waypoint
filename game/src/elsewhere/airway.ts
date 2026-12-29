import {Rng,smooth} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import type {Tower} from './canopy'

const turn=15.6
const arc=turn*Math.PI*.5

/** A sky lane goes out over one cross street and returns over another.
 * Turnouts use the spaces between the second and third rows of towers. */
export function skylanes(towers:Tower[]){
  const rng=new Rng(2477)
  const routes=[]
  let next=58
  for(const t of towers){
    if(t.side!==3||t.block<next)continue
    const other=towers.find(q=>q.side===5&&q.block===t.block)!
    const gap=other.x-other.rx-t.x-t.rx
    if(gap<15.75)continue
    const east=t.x+t.rx+gap*.5,west=-27.2
    const north=latitude(t.block+1),south=latitude(t.block)
    const horizontal=east-west-2*turn
    const vertical=south-north-2*turn
    const length=2*(horizontal+vertical+2*arc)
    const level=Math.max(elevation(north),elevation(south))+rng.range(30.7,41.34)
    const speed=rng.range(8.91,10.43)
    const period=length/speed
    const phase=rng.range(0,1)
    const count=rng.int(3,5)
    routes.push({block:t.block,east,west,north,south,horizontal,vertical,length,period,phase,level,count})
    next=t.block+rng.int(2,3)
  }
  return routes
}

type Lane=ReturnType<typeof skylanes>[number]
export function airTaxi(path:Lane,vehicle:number,time:number){
  const {horizontal,vertical,length,period,east,west,north,south,count}=path
  const f=path.phase+vehicle/count+time/period
  const phase=f-Math.floor(f)
  const distance=phase*length
  const half=length*.5
  const d=distance%half
  let x=west+turn,z=north,yaw=Math.PI*.5
  const first=d-horizontal
  const second=d-horizontal-arc-vertical
  if(first<=0)x+=d
  else if(first<=arc){
    const a=first/turn
    x=east-turn+turn*Math.sin(a)
    z=north+turn-turn*Math.cos(a)
    yaw-=a
  }else if(second<=0){
    x=east;z=north+turn+first-arc;yaw=0
  }else{
    const a=second/turn
    x=east-turn+turn*Math.cos(a)
    z=south-turn+turn*Math.sin(a)
    yaw=-a
  }
  if(distance>=half){
    x=east+west-x;z=south+north-z
    yaw+=Math.PI
  }
  const bend=phase*Math.PI*4
  const y=path.level+1.64*Math.sin(bend)
  const pitch=-Math.atan(1.64*Math.PI*4*Math.cos(bend)/length)
  const turnAt=(s:number)=>smooth(-6.43,6.43,s)*smooth(-6.43,6.43,arc-s)
  const velocity=path.length/path.period
  const bank=Math.atan(velocity*velocity/(9.81*turn))
  const roll=bank*(turnAt(first)+turnAt(second)+turnAt(second+half))
  return {x,y,z,yaw,pitch,roll}
}
