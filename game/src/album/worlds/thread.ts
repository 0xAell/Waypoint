import {Vector3} from 'three'
import type {Pin,World} from './world'

type Path=(w:World,t:number,v:Vector3)=>void

/** A moving filament is sampled only once per frame. Every lot reads
 * those same vertices. Adjacent rods share their true endpoints even
 * after a seek, avoiding a loose end at the eye of a needle. */
export function thread(w:World,name:string,pins:Pin[],path:Path,tone:number,radius:number,
  light:(w:World)=>number,n=37,far=153){
  const points=Array.from({length:n+1},()=>new Vector3())
  const delta=new Vector3(),up=new Vector3(0,1,0)
  w.play(w=>{for(let j=0;j<=n;j++)path(w,j/n,points[j])})
  w.piece(name,pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.cyl(radius,radius,1,tone,[0,0,0],undefined,6)
  },{far,margin:31,cast:false,emission:w.lens(light),motion:(w,o,_f,i)=>{
    if(light(w)<=0){o.scale.setScalar(0);return}
    const j=i%n,a=points[j],b=points[j+1]
    o.position.addVectors(a,b).multiplyScalar(.5)
    delta.subVectors(b,a)
    const length=delta.length()
    if(length<.0001){o.scale.setScalar(0);return}
    o.quaternion.setFromUnitVectors(up,delta.multiplyScalar(1/length))
    o.scale.y=length
  }})
}
