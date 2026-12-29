import * as T from 'three'
import {Builder,glow,matte} from '../core/builder'
import {smooth} from '../core/math'
import {doorFrame,elevationOf,frame} from './front'
import {windowSill} from './portico'
import {finishRoom,furnishing} from './interior'
import {lamps,openingLight,roomFinish} from './light'
import {occlusion} from './occlusion'
import {Exposure,type Outside} from './sunline'
import {glazing,reflectCoach} from './glass'
import {lettering} from './paper'
import {layOut} from './tray'
import {canopy,collapse,door,masonry,standLeft,standRight} from './journal'
import type {Room} from './rooms'
import type {Point} from './addresses'
import {streetLight,type Dusk} from './lanterns'
import {host} from './host'
import {type Winter,snowOn} from './winter'
import type {Box} from '../world/colliders'
import type {Duty} from '../manhattan/duty'
import {stand} from './stands'
import type {Stall} from './sidewalk'
import {Stock} from './stock'
import {Tumble,type Drops} from './tumble'
import {shards,splinters} from './wreckage'

export interface Conditions extends Outside {
  climate:T.Vector3
  service?:Pick<Duty,'clock'|'model'>
}

function opening(r:Room,bits:number,outside:Builder,light?:Builder){
  const e=r.entry
  frame(e,outside,bits,true,light)
  for(const p of r.leaves)if(bits&p.bit)shards(e,p,outside,bits,elevationOf(e).y)
}
function pavement(p:Stall,bits:number,outside:Builder){
  const b=new Builder('indexed')
  if(bits&p.bit){
    splinters(p.entry,p,b)
    outside.merge(b,[0,p.rise,0])
  }else{
    stand(b,p,true)
    outside.merge(b,[p.u,p.rise,-p.d])
  }
}

// Keep the batched window visible while assembling the live shop. The
// whole group is attached together. A turn back down the block can cancel
// the work at any yield, so the draft owns each resource as it is created.
export class Shop {
  readonly root=new T.Group()
  private readonly spares=new T.Group()
  private readonly resources:{dispose():void}[]=[]
  private clearOrder?:()=>void
  private readonly steps:Generator<void>
  update!:(t:number,eye:Point,reduced:boolean,dark?:number,height?:number)=>void
  refit!:(damage:number,starts?:Drops,now?:number)=>void
  constructor(room:Room,public bits:number,dusk:Dusk,small:boolean,bus:Box,winter?:Winter,initial?:Drops,
    private readonly conditions?:Conditions){
    this.steps=this.build(room,bits,dusk,small,bus,winter,initial)
  }
  private retain<R extends {dispose():void}>(resource:R){
    this.resources.push(resource)
    return resource
  }
  prepare(immediate:boolean){
    let stage=this.steps.next()
    while(immediate&&!stage.done)stage=this.steps.next()
    return stage.done
  }
  dispose(){
    this.steps.return(undefined)
    this.clearOrder?.()
    this.clearOrder=undefined
    this.root.removeFromParent()
    for(const group of [this.root,this.spares])group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    for(const resource of this.resources)resource.dispose()
    this.resources.length=0
  }
  private *build(r:Room,bits:number,dusk:Dusk,small:boolean,bus:Box,winter?:Winter,initial?:Drops){
    const night=dusk.value
    const e=r.entry
    const root=this.root
    root.name=e.name+' · '+e.id
    root.position.set(e.x,e.y,e.z)
    root.rotation.y=e.yaw
    const inside=new Builder('indexed'),outside=new Builder('indexed'),lit=new Builder('indexed')
    const clear=new Builder('indexed')
    const glass=this.retain(glazing(e,night,bus,small,this.conditions?.climate))
    const source=new T.Vector4()
    const finish=this.retain(streetLight(matte,e,dusk,0,source))
    const bulb=source.w
    if(winter)snowOn(finish,'display')
    yield
    const sun=new Exposure(e,this.conditions)
    const paint=this.retain(roomFinish(e,r.fixtures,bits,night,r.host,small,sun))
    yield
    const stamp=this.retain(lettering(r,bits,small))
    root.add(stamp.mesh)
    yield
    const worker=this.retain(host(r,small))
    root.add(worker.anchor)
    yield
    const dial=finishRoom(e,inside,lit)
    yield
    const stock=new Stock([inside,lit,clear])
    // Retain the lamp vertices in the same batch as the ceiling fixtures.
    // Even a room loaded with its canopy down might be repaired later.
    stock.add(canopy|masonry,()=>{
      if(bits&(canopy|masonry)){
        frame(e,new Builder('indexed'),0,true,lit)
        opening(r,bits,outside)
      }else opening(r,bits,outside,lit)
    })
    const {y}=elevationOf(e)
    const moving:{group:T.Group;side:number}[]=[]
    const panes:{pane:T.Mesh;bit:number}[]=[]
    // The weather gathers at the seals. Recess the pane just inside
    // the stiles, above the kick plate or stone sill.
    const sheet=(width:number,bottom:number)=>{
      const pane=new T.Mesh(new T.PlaneGeometry(width,y-bottom-.033),glass)
      pane.position.y=(bottom+y-.033)*.5
      return pane
    }
    for(const p of r.leaves){
      if(p.bit===door){
        for(const side of [-1,1]){
          const group=new T.Group(),panel=new Builder('indexed')
          const glazing=sheet(p.w*.5-.067,.161)
          doorFrame(panel,p.w*.5,y,side)
          group.add(panel.mesh(finish,false),glazing)
          moving.push({group,side})
          root.add(group)
        }
      }else{
        const pane=sheet(p.w-.084,windowSill(e))
        pane.position.x=p.u;root.add(pane)
        panes.push({pane,bit:p.bit})
      }
    }
    for(const p of r.outdoor){
      yield
      pavement(p,bits,outside)
    }
    let items=0
    for(const p of r.fixtures){
      yield
      items|=p.bit
      stock.add(p.bit,()=>furnishing(e,p,inside,lit,clear))
    }
    yield
    const pane=clear.empty?undefined:clear.mesh(glass,false)
    const room=inside.mesh(paint,false),light=lit.mesh(glow,false)
    const labels=(damage:number)=>{
      stamp.update(damage)
      if(r.favor==='asked'&&!(damage&r.shelf.bit)){
        this.clearOrder??=layOut(r,root,room)
      }else if(this.clearOrder){
        this.clearOrder()
        this.clearOrder=undefined
      }
    }
    stock.bind([room.geometry,light.geometry,pane?.geometry])
    if(pane)root.add(pane)
    const cladding=outside.mesh(finish)
    root.add(room,cladding,light)
    let fallen:T.Mesh|undefined
    let pile:Tumble|undefined
    let ready=false
    this.refit=(damage,starts,now=0)=>{
      const changed=this.bits^damage
      if(changed&(collapse|standLeft|standRight)){
        // A hit on the frontage can bend a jamb or scatter items from
        // an outdoor stall. Replace only that street-facing batch.
        const b=new Builder('indexed')
        opening(r,damage,b)
        for(const p of r.outdoor)pavement(p,damage,b)
        cladding.geometry.dispose()
        cladding.geometry=b.geometry()
      }
      if(!ready||changed&collapse){
        // Ray queries can still see an invisible mesh. Keep broken panes
        // off the scene graph until the player fits them back in place.
        const hang=(node:T.Object3D,bit:number)=>{
          const owner=damage&bit?this.spares:root
          if(node.parent===owner)return
          owner.add(node)
          if(owner===root)node.traverse(o=>o.layers.mask=room.layers.mask)
        }
        for(const {group} of moving)hang(group,door)
        for(const {pane,bit} of panes)hang(pane,bit)
        source.w=damage&(canopy|masonry)?0:bulb
        openingLight(paint,e,damage)
      }
      this.bits=damage
      labels(damage)
      stock.show(damage)
      const redraw=ready?changed&items:damage&items
      ready=true
      if(!redraw)return
      if(fallen){
        fallen.removeFromParent()
        fallen.geometry.dispose()
        fallen=undefined
        pile=undefined
      }
      if(items&damage){
        pile=new Tumble(r,damage,starts,now)
        fallen=new T.Mesh(pile.geometry,paint)
        fallen.name='Loose fittings'
        fallen.layers.mask=room.layers.mask
        root.add(fallen)
      }
      occlusion(e,r.fixtures,damage,r.host,lamps(e),sun.direction,small,paint.uniforms.contact.value,pile?.shadows)
      if(!pile?.moving)pile=undefined
    }
    this.refit(bits,initial)
    this.update=(time:number,eye:Point,reduced:boolean,dark=night,height?:number)=>{
      dial?.(room.geometry,this.conditions?.service?.clock??0)
      if(sun.update(dark<.64))
        occlusion(e,r.fixtures,this.bits,r.host,[],sun.direction,small,paint.uniforms.contact.value,undefined,'sun')
      paint.uniforms.parked.value=dark<.64&&sun.exposed&&sun.coach.update(sun.direction,bus,this.conditions?.service?.model)
      if(pile){
        pile.tick(time,reduced)
        if(!pile.moving)pile=undefined
      }
      worker.update(time,eye,reduced,height)
      labels(this.bits)
      reflectCoach(glass,bus)
      paint.uniforms.dark.value=glass.uniforms.dark.value=dark
      paint.uniforms.slide.value=smooth(0,1,r.open)
      paint.uniforms.setback.value=.044+r.open*.084
      for(const m of moving){
        m.group.position.x=m.side*r.leaves[0].w*(.25+.491*paint.uniforms.slide.value)
        m.group.position.z=-paint.uniforms.setback.value
      }
    }
  }
}
