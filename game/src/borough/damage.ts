import {clamp} from '../core/math'
import {contact,type Colliders} from '../world/colliders'
import type {BusPhysics} from '../bus/physics'
import {outdoors,type Sidewalk,type Stall} from './sidewalk'
import type {Customer} from './customers'
import type {Impact} from '../world/impact'
import {local,type Entry,type Point} from './addresses'
import {layout} from './arrangement'
import type {Display} from './display'
import type {Aim,Contact} from './aim'
import {elevationOf} from './awning'
import type {Spray} from './fragments'
import {bent,canopy,collapse,door,front,type Journal} from './journal'
import {fixtures,panes,type Fixture,type Leaf,type Room} from './rooms'
import {chip,type Spot} from './stone'
import {buildings,streetLevel} from './streets'

function debris(e:Entry,p:Fixture):Spray['substance']{
  if(outdoors(p)){
    switch(p.model){
      case 'post':case 'press':case 'cycle':case 'bags':case 'coffee':return 'metal'
      case 'coats':return 'fabric'
      case 'apple':return 'fruit'
      case 'books':case 'vinyl':return 'paper'
      case 'planter':case 'flowers':return 'pot'
      default:return 'wood'
    }
  }
  switch(p.part){
    case 'seat':return p.label==='stool'?'wood':'fabric'
    case 'planter':return 'pot'
    case 'desk':return e.kind==='workshop'?'metal':'wood'
    case 'table':return 'wood'
  }
  switch(layout[e.kind][p.part]){
    case 'pastry case':case 'cake stand':return 'glass'
    case 'coat rack':case 'fabric stand':case 'sewing table':case 'bench':case 'sofa':return 'fabric'
    case 'bookcase':case 'book table':case 'reading stand':case 'mail rack':
    case 'record bins':case 'record rack':case 'sorting rack':case 'parcel table':return 'paper'
    case 'tool rack':case 'workbench':case 'wheel stand':case 'baggage cart':case 'espresso bar':return 'metal'
    case 'produce rack':case 'fruit crates':return 'fruit'
    case 'flower rack':case 'flower shelf':case 'flower stand':case 'cup rack':return 'pot'
    case 'exhibit':case 'pedestal':case 'plinth':return 'brick'
    default:return 'wood'
  }
}

export interface Focus {room:Room;piece?:Fixture;panel?:Leaf;person?:boolean;customer?:Customer;broken:boolean;aim?:Aim}
export class Damage {
  private readonly impacts=new WeakSet<object>()
  private readonly close:Stall[]=[]
  private nearbyX=Infinity
  private nearbyZ=Infinity
  constructor(private readonly log:Journal,private readonly display:Display){}

  wall(col:Colliders,eye:Point,yaw:number,tilt:number,level:number){
    let nearest=1.89,best:Spot|undefined
    const s=Math.sin(yaw),c=Math.cos(yaw)
    for(const b of col.near(eye.x,eye.z,nearest)){
      const site=buildings.get(b)
      if(!site||site.bay||site.entry.landmark)continue
      const nx=Math.sin(b.yaw),nz=Math.cos(b.yaw)
      const into=nx*s+nz*c
      if(into<.21)continue
      const dx=eye.x-b.x,dz=eye.z-b.z
      const ray=(dx*nx+dz*nz-b.hz)/into
      if(ray<0||ray>nearest||Math.abs((dx-ray*s)*nz-(dz-ray*c)*nx)>b.hx)continue
      const x=eye.x-ray*s,z=eye.z-ray*c
      const height=level+1.636+Math.tan(tilt)*ray-streetLevel(x,z)
      if(height<.12||height>2.63)continue
      const id=site.entry.id
      best=chip(id,site.edge,{x,z},this.log.scars(id),height)
      nearest=ray
    }
    return best
  }
  strikeWall(spot:Spot,tier:number,reduced:boolean){
    if(spot.tier>=tier)return false
    this.log.mark(spot,tier)
    if(!reduced){
      const {x,z,nx,nz,cm,id}=spot,floor=streetLevel(x,z)
      this.display.burst({x,z,nx,nz,y:floor+spot.height*.01,floor,spread:tier*.29,
        force:.51+tier*.26,seed:cm+id+tier,substance:this.display.glass(spot)?'glass':'brick'})
    }
    return true
  }

  weakPoint(f:Focus){
    if(f.person||f.aim?.miss)return
    if(f.aim?.trim===canopy&&f.broken)return
    if(f.aim?.trim&&!f.broken){
      return {label:f.aim.trim===canopy?'fascia':'window frame',bits:f.aim.trim,glass:false}
    }
    if(f.piece)return f.broken?undefined:{label:f.piece.label,bits:f.piece.bit,glass:false}
    const p=f.panel!,r=f.room
    const damage=this.log.damage(r.entry.id)
    if(!(damage&p.bit)){
      if(p.bit===door&&r.open>.26)return
      return {label:p.bit===door?'door glass':'window',bits:p.bit,glass:true}
    }
    if(!(damage&bent))return {label:'window frame',bits:bent,glass:false}
    if(!(damage&canopy))return {label:'fascia',bits:canopy,glass:false}
    if((damage&collapse)!==collapse)return {label:'stone facing',bits:collapse,glass:false}
  }

  strike(f:Focus,reduced:boolean){
    const r=f.room,e=r.entry,id=e.id
    const hit=this.weakPoint(f)
    if(!hit)return
    this.log.break(id,hit.bits)
    const p=f.piece,point=p??f.panel!
    const substance:Spray['substance']=hit.glass?'glass':p?debris(e,p):hit.bits===collapse?'brick':'metal'
    const floor=e.y+(p&&outdoors(p)?p.rise:0)
    const aimed=p||hit.glass||hit.bits===f.aim?.trim?f.aim?.contact:undefined
    const impact=aimed??{x:point.x,z:point.z,y:floor+(p?Math.min(p.h,1.35):hit.glass?1.39:2.28)}
    r.alarm(impact)
    if(!reduced){
      const {x,z,y}=impact
      const {nx,nz,span}=aimed?.face??{nx:e.nx,nz:e.nz,span:point.w*.499}
      const center=(point.x-x)*nz-(point.z-z)*nx
      const bounds=p||hit.glass?{
        left:center-span,right:center+span,low:floor+.032,high:floor+(p?p.h:elevationOf(e).y-.05),
      }:undefined
      this.display.burst({x,z,y,floor,bounds,nx,nz,
        spread:Math.min(2.3,2*span),force:1,substance,seed:id+hit.bits})
    }
    return substance==='glass'&&!hit.glass?{...hit,glass:true}:hit
  }

  // Lightweight pavement displays yield before the coach reaches the
  // permanent wall. Reversing away or idling against one does no work.
  displays(bus:BusPhysics,pavement:Sidewalk,reduced:boolean){
    if(bus.v*bus.v+bus.side*bus.side<1.21)return
    // A static stand's half diagonal is below 1 m. Enlarge the candidate
    // disc by the full travel allowance between queries, including turns.
    const dx=bus.x-this.nearbyX,dz=bus.z-this.nearbyZ
    if(dx*dx+dz*dz>4){
      this.nearbyX=bus.x
      this.nearbyZ=bus.z
      this.close.length=0
      const radius=Math.hypot(bus.hx,bus.hz)+3.03
      for(const p of pavement.near(bus.x,bus.z,radius)){
        if(Math.hypot(bus.x-p.x,bus.z-p.z)<=radius)this.close.push(p)
      }
    }
    if(!this.close.length)return
    const s=Math.sin(bus.yaw),c=Math.cos(bus.yaw)
    const vx=-s*bus.v+c*bus.side,vz=-c*bus.v-s*bus.side
    let struck:{id:number;where:Contact}|undefined
    for(const p of this.close){
      const e=p.entry
      if(this.log.damage(e.id)&p.bit)continue
      const hit=contact(bus,p)
      if(!hit)continue
      const speed=-vx*hit.nx-vz*hit.nz
      if(speed<1.1)continue
      this.log.break(e.id,p.bit)
      struck={id:e.id,where:{x:p.x,z:p.z,y:e.y+p.rise+p.h*.66}}
      if(!reduced)this.display.burst({...struck.where,floor:e.y+p.rise,
        nx:hit.nx,nz:hit.nz,spread:p.w,force:clamp(speed/4,.72,1.408),seed:e.id+p.bit,substance:debris(e,p)})
    }
    return struck
  }

  coach(hits:readonly Impact[],reduced:boolean){
    const changed=new Map<number,Contact>()
    for(const hit of hits){
      const site=buildings.get(hit.other)
      if(!site||hit.energy<2200||this.impacts.has(hit))continue
      this.impacts.add(hit)
      const e=site.entry,{u}=local(e,hit)
      if(!site.bay){
        const scar=chip(e.id,site.edge,hit,this.log.scars(e.id))
        if(scar){
          const tier=hit.energy>48000?3:hit.energy>14300?2:1
          if(this.strikeWall(scar,tier,reduced))changed.set(e.id,{x:scar.x,z:scar.z,y:streetLevel(scar.x,scar.z)+scar.height*.01})
          continue
        }
        // A narrow jamb is part of the entrance. A distant landmark wall
        // cannot transfer force through the whole building to the door.
        if(site.edge!==e.edge||Math.abs(u)>e.width*.5+.52)continue
      }
      const plate=panes(e).find(l=>Math.abs(u-l.u)<l.w*.5+.02)?.bit??door
      let bits=site.bay?plate:bent
      if(hit.energy>19000)bits|=front|bent
      if(hit.energy>54000)bits|=canopy
      if(hit.energy>92000)bits|=collapse
      if(hit.energy>110000&&site.bay){
        for(const p of fixtures(e))if(p.part!=='desk'&&p.d-p.hz<1.54)bits|=p.bit
      }
      const fresh=bits&~this.log.damage(e.id)
      if(!fresh)continue
      this.log.break(e.id,bits)
      changed.set(e.id,{x:hit.x,z:hit.z,y:e.y+1.18})
      if(!reduced){
        this.display.fall(e.id,fresh)
        const base={x:hit.x,z:hit.z,y:e.y+1.18,nx:hit.nx,nz:hit.nz,floor:e.y,
          spread:Math.min(e.width,2.24),force:clamp(Math.sqrt(hit.energy/44000),.7,1.68),seed:e.id+bits}
        if(fresh&front)this.display.burst({...base,substance:'glass'})
        if(fresh&(canopy|bent))this.display.burst({...base,y:e.y+2.53,spread:e.width*.85,substance:'brick'})
      }
    }
    return changed
  }
}
