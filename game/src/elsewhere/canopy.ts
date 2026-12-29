import * as T from 'three'
import {Rng,smooth} from '../core/math'
import {elevation,FIFTH,half,latitude,MADISON} from '../manhattan/line'
import {blocks} from './surface'

export const forms=['coil','flute','sail','citadel','orchid','spire'] as const
export interface Tower {
  block:number
  side:number
  seed:number
  x:number
  y:number
  z:number
  rx:number
  rz:number
  deck:number
  height:number
  floors:number
  form:number
  finish:number
}
export const frontage=(side:number)=>side===1?FIFTH+half(FIFTH)+5.74:
  side===2?MADISON-half(MADISON)-5.84:MADISON+half(MADISON)+5.68
export const facing=(side:number)=>side===2?1:-1

/** A common base datum carries the retail deck, the elevated gardens
 * and the towers. Blocks with low occupied terraces leave windows in
 * the skyline through which the higher tiers are visible from the bus. */
export function towerLots(){
  const rng=new Rng(231637),lots:Tower[]=[]
  function place(block:number,side:number,x:number,z:number,rx:number,rz:number){
    const weight=(block+side*4)%9
    const landmark=weight===1||weight===5
    const low=weight===2||weight===7
    const depth=side>3
    const deck=depth?0:[7.63,9.82,11.63,14.57][(block+side*3)%4]
    const floors=landmark?rng.int(49,depth?93:74):low?rng.int(6,15):rng.int(16,depth?66:43)
    const height=floors*rng.range(3.86,4.31)
    const form=rng.pick(landmark?[0,1,2,4,5]:low?[1,3,4]:[0,1,2,3,4,5])
    const finish=rng.int(0,6),seed=rng.int(1,33763)
    lots.push({block,side,x,z,rx,rz,y:elevation(z)+(depth?-6:.17),deck,floors,height,form,finish,seed})
  }
  for(const {i,a,b,z} of blocks()){
    for(let side=1;side<=9;side++){
      const near=side<=3
      const rx=near?rng.range(17.1,20.69):side===4?rng.range(15.8,18.89):rng.range(23,28)
      const cx=near?frontage(side)-facing(side)*rx:
        side===4?77.4+rng.range(-.53,.53):
          [251,315,-232,382,-303][side-5]+rng.range(-3.49,3.49)
      const margin=near?rng.range(4.99,6.61):rng.range(5.38,9.12)
      const offset=near?0:rng.range(-.93,.93)
      const rz=(b-a)*.5-margin
      place(i,side,cx,z+offset,rx,rz)
    }
  }
  // Leave a clear loop beyond the terminals for the aerial tramway.
  for(const sign of [-1,1]){
    for(const row of [0,1])for(let k=0;k<14;k++){
      const base=latitude(sign===1?57:97)
      place(100+k,10+row,-311+54*k+row*9,base+sign*(142+row*67),rng.range(17,26),rng.range(20,31))
    }
  }
  return lots
}

/** Polar profile of one tower. A local azimuth follows the twisting
 * structure all the way to the crown, with a bounded footprint. */
export function shell(key:number,t:number,a:number){
  const c=Math.cos,s=Math.sin
  const cap=smooth(.71,1,t)
  let angle=a,r=.93
  switch(forms[key]){
    case 'coil':
      angle+=2.14*t
      r=(.776+.138*c(3*a)+.047*c(6*a))*(1-.18*t-.23*cap)
      break
    case 'flute':
      angle-=.63*t
      r=(.829+.049*c(10*a)+.059*c(2*a))*(1-.13*s(t*6.28)-.21*cap)
      break
    case 'sail':
      r=.683+.117*c(3*a)-.18*t+.109*s(3.14*t)
      return [r*s(a)+.144*t,.94*r*c(a)+.215*t*t] as const
    case 'citadel':
      r=(1-.17*s(7.46*t)**2)/Math.pow(s(a)**6+c(a)**6,1/6)
      break
    case 'orchid':
      angle+=1.44*t
      r=(.793+.138*c(4*a))*(.89+.097*c(t*15.71)+.05*cap)
      break
    case 'spire':
      r=(.769+.143*c(3*a))*(1-.35*t-.29*cap)
      angle+=.46*t
      break
  }
  return [s(angle)*r,c(angle)*r] as const
}

/** Shared indexed glass shell with a continuous longitudinal UV seam
 * and a separately shaded crown. Heights and widths are per building. */
export function skin(key:number,bays=32,lifts=16){
  const points:number[]=[],coord:number[]=[],indices:number[]=[]
  for(let k=0;k<=lifts;k++){
    const t=k/lifts
    for(let j=0;j<=bays;j++){
      const u=j/bays,a=u*Math.PI*2
      const [x,z]=shell(key,t,a)
      const i=points.length/3
      points.push(x,t,z)
      coord.push(u,t)
      if(j===bays||k===lifts)continue
      const top=i+bays+1
      indices.push(i,i+1,top,top,i+1,top+1)
    }
  }
  const center=points.length/3
  points.push(0,1,0)
  coord.push(.5,-1)
  for(let j=0;j<=bays;j++){
    const [x,z]=shell(key,1,j/bays*Math.PI*2)
    points.push(x,1,z)
    coord.push(j/bays,-1)
    if(j<bays)indices.push(center,center+j+1,center+j+2)
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coord,2))
  g.computeVertexNormals()
  const n=g.attributes.normal,avg=new T.Vector3(),last=new T.Vector3()
  for(let k=0;k<=lifts;k++){
    const i=k*(bays+1)
    avg.fromBufferAttribute(n,i).add(last.fromBufferAttribute(n,i+bays)).normalize()
    for(const v of [i,i+bays])n.setXYZ(v,avg.x,avg.y,avg.z)
  }
  return g
}
