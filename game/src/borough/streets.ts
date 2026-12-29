import {rise as parkHeight,tunnel} from '../park/chart'
import {type Box,type Colliders} from '../world/colliders'
import {at,crossStreet,halls,lots,type Entry} from './addresses'
import {FIFTH,half,elevation,latitude,MADISON,width} from '../manhattan/line'
import {clamp,smooth} from '../core/math'

interface Contact { entry:Entry; edge:number; bay:boolean }
export const buildings=new WeakMap<Box,Contact>()

// The bus meets the same wall the walker sees. A person's collision test
// replaces the central frontage with the current door, panes and sills.
export function addBuildings(col:Colliders){
  for(const {outline,entry} of lots){
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length]
      const length=Math.hypot(b.x-a.x,b.z-a.z)
      if(length<.01)continue
      const nx=(b.z-a.z)/length,nz=(a.x-b.x)/length
      const wall=(start:number,end:number,bay=false)=>{
        if(end-start<.01)return
        const d=(end+start)*.5
        const panel:Box={
          x:a.x-d*nz-nx*.065,z:a.z+d*nx-nz*.065,
          hx:(end-start)*.5,hz:.065,yaw:Math.atan2(nx,nz),surface:bay?'glass':'masonry'
        }
        col.add(panel)
        buildings.set(panel,{entry,edge:i,bay})
      }
      if(i===entry.edge){
        const p=at(entry,entry.width*.5,0)
        const first=(a.x-p.x)*nz+(p.z-a.z)*nx
        wall(0,first)
        wall(first,first+entry.width,true)
        wall(first+entry.width,length)
      }else wall(0,length)
    }
  }
  landmarkDetails(col)
}

function landmarkDetails(col:Colliders){
  const add=(x:number,z:number,w:number,d:number,yaw=0)=>{
    col.add({x,z,hx:w*.5,hz:d*.5,yaw,surface:'masonry'})
  }
  const met=halls[421]
  for(const side of [-1,1]){
    for(const u of [6,9,22,25])add(met.x+2.57,met.z+side*u,2.69,2.69)
    add(met.x+7.24,met.z+side*25,13.17,4.08)
    add(met.x+8.62,met.z+side*65,10.15,31)
    const spiral=halls[283]
    add(spiral.x-.96,spiral.z+side*14.22,4.21,6.66)
    for(const i of [879,248]){
      const house=halls[i]
      add(house.x-13.47,house.z+side*14.045,.65,24.91)
      add(house.x-1.1,house.z+side*(house.north-3),2.06,8)
      for(const dx of [8.28,19.28])col.post(house.x-7.28,house.z+side*dx,.21,'timber')
    }
    const bridge=halls[728]
    add(bridge.x+5.68,bridge.z-3+side*2.42,13.11,.16)
    add(bridge.x+5.28,bridge.z+side*14.35,10.8,.71)
    const hotel=halls[1308]
    for(const t of [9,23])for(let j=0;j<10;j++){
      const a=(j+.5)*Math.PI/5
      add(hotel.x-2+Math.cos(a)*6.19,hotel.z+side*t-Math.sin(a)*6.19,4.14,.21,a+Math.PI/2)
    }
  }
  for(const p of [-1.94,5.94])col.post(halls[660].x-3.15,halls[660].z+p,.084)
  add(halls[283].x-.96,halls[283].z,4.21,6.66)
  add(halls[728].x+.53,halls[728].z-9.71,1.18,8.58)
  add(halls[728].x+.53,halls[728].z+6.71,1.18,14.58)
  add(-29,latitude(60)*.5,5.4,7)
}

export const bounds={west:-211,east:380,north:-3137,south:161}

// Use the same longitudinal grade as the pavement strips and the tyres.
// Across a kerb the eye rises over the last part of the step.
export function streetLevel(x:number,z:number){
  const n=crossStreet(z),base=elevation(z)
  const fifth=FIFTH-half(FIFTH)
  const crossing=x>=fifth||n<=59||n===65||n===79||(n===86&&x>=tunnel)||n===97
  const edge=Math.min(z>latitude(97)?Math.abs(x-302)-8:Infinity,Math.abs(x-FIFTH)-half(FIFTH),Math.abs(x-MADISON)-half(MADISON),
    crossing?Math.abs(z-latitude(n))-width(n):Infinity)
  const road=base+.02+.15*smooth(-.15,.16,edge)
  const met=halls[421],a=Math.abs(z-met.z),rise=x-met.x
  if(a<23.1&&rise>=0&&rise<13.6){
    const tread=clamp(Math.floor((13.6-rise)/.568),0,20)
    return elevation(met.z)+.439+tread*.179
  }
  if(x<fifth&&z<.8&&z>latitude(97)){
    if(a<150&&x>-42)return base+.17
    if(Math.abs(x+29)<16&&Math.abs(z-latitude(60)/2)<27.5)return elevation(latitude(60)/2)+.22
    if(x<-16.7&&(!crossing||edge>0))return parkHeight(x,z)
  }
  for(const i of [248,879]){
    const lot=halls[i]
    if(Math.abs(z-lot.z)<26.5&&x>lot.x-14.62&&x<lot.x){
      const step=elevation(lot.z)+.37
      return step+(road-step)*smooth(14.279,14.62,lot.x-x)
    }
  }
  const bridge=halls[728]
  if(Math.abs(z-bridge.z+3)<2.4&&x>bridge.x-2&&x<bridge.x+11)
    return base+.17+.48*smooth(bridge.x-2,bridge.x+.13,x)
  return road
}
