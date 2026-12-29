import * as T from 'three'
import {Rng} from '../core/math'
import {Sculpt} from '../passengers/sculpt'
import {Beat,Local,type Hat} from '../world/footfall'
import {dress} from '../world/nightDress'
import {discContact,type Box} from '../world/colliders'
import {distance} from './trail'
import {streetLight,type Dusk} from './lanterns'
import {wardrobe} from './host'
import type {Point} from './addresses'
import {attention} from './attention'
import type {Contact} from './aim'
import type {Customer,Customers} from './customers'

type Detail=0|1|2
const hats:Hat[]=['curl','peak','knit','brim','bun','beret','hood']

function shopper(p:Customer,level:Detail,dusk:Dusk){
  const rng=new Rng(p.seed)
  const uniform=p.task==='porter'
  const hat=uniform?'peak':rng.pick(hats)
  const look=wardrobe(rng,hat,false,uniform)
  const actor=new Local(p.task,Beat.strip(0),look,rng.range(0,46))
  const body=new Sculpt(),anchor=new T.Group()
  anchor.name='Shopper · '+p.entry.id
  anchor.position.set(p.x,p.y,p.z)
  anchor.rotation.y=p.facing
  anchor.add(actor.root)
  dress(body,actor,level)
  const mesh=body.bind(anchor)
  mesh.material=streetLight(mesh.material,p.entry,dusk)
  mesh.castShadow=level>0
  const attend=attention(actor,p,p.facing,p.y)
  const update=(time:number,eye:Point,reduced:boolean,bus:Box,height?:number)=>{
    actor.pose(time,false,reduced)
    const risk=discContact(p.x,p.z,2.455,bus)?.depth??0
    attend(p,time,eye,reduced,height,undefined,risk)
  }
  return {anchor,actor,level,update,dispose(){
    anchor.removeFromParent()
    mesh.geometry.dispose()
    mesh.skeleton.dispose()
    mesh.material.dispose()
  }}
}

/** Guests have a stable place beside their own window, even when its
 * interior is folded into the distant street scenery. */
export class Company {
  private readonly cast=new Map<Customer,ReturnType<typeof shopper>>()
  constructor(private root:T.Group,private customers:Customers,private bus:Box,private dusk:Dusk={value:0}){}
  private remove(p:Customer){
    this.cast.get(p)?.dispose()
    this.cast.delete(p)
    p.speaking=p.startled=0
    p.impact=undefined
  }
  sync(eye:Point,small:boolean,time=0){
    const range=small?20:32
    const score=(p:Customer)=>distance(p,eye)-(this.cast.has(p)?1.43:0)
    const seen=[...this.customers.near(eye.x,eye.z,range)]
      .filter(p=>score(p)<range).sort((a,b)=>score(a)-score(b)).slice(0,small?3:5)
    for(const p of this.cast.keys())if(!seen.includes(p))this.remove(p)
    for(const p of seen){
      const old=this.cast.get(p)
      const d=distance(p,eye)
      const level=d>(old&&old.level>0?15.3:12.76)?0:small||d>(old?.level===2?6.21:4.93)?1:2
      if(old?.level===level)continue
      old?.dispose()
      const next=shopper(p,level,this.dusk)
      next.anchor.visible=this.customers.present(p,this.bus)
      if(next.anchor.visible)next.update(time,eye,false,this.bus)
      this.cast.set(p,next)
      this.root.add(next.anchor)
    }
  }
  each(visit:(p:Customer,actor:Local)=>void){
    for(const [p,view] of this.cast)if(view.anchor.visible)visit(p,view.actor)
  }
  update(time:number,dt:number,eye:Point,reduced:boolean,height?:number){
    let changed=false
    for(const [p,view] of this.cast){
      p.speaking=Math.max(0,p.speaking-dt)
      p.startled=Math.max(0,p.startled-dt)
      const show=this.customers.present(p,this.bus)
      if(show!==view.anchor.visible){changed=true;view.anchor.visible=show}
      if(view.anchor.visible)view.update(time,eye,reduced,this.bus,height)
    }
    return changed
  }
  alarm(id:number,offset=0,at?:Contact){
    for(const p of this.cast.keys())if(p.entry.id===id){
      p.startled=2.63+offset
      p.speaking=0
      p.impact=at
    }
  }
  clear(){for(const p of this.cast.keys())this.remove(p)}
}
