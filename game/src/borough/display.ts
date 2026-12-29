import * as T from 'three'
import {switches} from './front'
import {bent,fixture,type Journal} from './journal'
import {Shop,type Conditions} from './shop'
import {Winter} from './winter'
import {Room} from './rooms'
import {lots,type Point} from './addresses'
import {distance} from './trail'
import {Cladding} from './cladding'
import {Sight} from './sight'
import {Ground} from './ground'
import {Tracks} from './tracks'
import {Market} from './market'
import {Company} from './company'
import type {Customers} from './customers'
import type {Box} from '../world/colliders'
import type {Sidewalk} from './sidewalk'
import type {Spot} from './stone'
import {Fragments,type Spray} from './fragments'
import type {Contact} from './aim'
import type {Duty} from '../manhattan/duty'

interface Schedule {
  rooms:Room[]
  eye:Point
  log:Journal
  small:boolean
}

// A shop occluded by the next block costs only its batched display window.
export class Display {
  private time=0
  private readonly dusk={value:0}
  private readonly climate=new T.Vector3()
  private readonly conditions:Conditions
  private readonly forecast
  private readonly sight=new Sight()
  private debris?:Fragments
  private tracks?:Tracks
  private readonly distant=new Map<number,Room>()
  private readonly falls=new Map<number,Map<number,number>>()
  private readonly shown=new Map<Room,Shop>()
  private readonly loading=new Map<Room,Shop>()
  private schedule?:Schedule
  private readonly company
  private readonly ground
  private readonly market
  private readonly cladding
  private readonly toggle
  readonly root=new T.Group()
  readonly winter?:Winter
  constructor(scene:T.Scene,private pavement:Sidewalk,customers:Customers,private readonly bus:Box,winter=false,
    service?:Pick<Duty,'clock'|'district'|'model'>){
    this.forecast=service?.district.forecast
    this.conditions={climate:this.climate,service,solar:this.forecast?.solar,source:service?.district.sky?.sun}
    if(winter)this.winter=new Winter(scene,this.root)
    this.climate.y=winter?1:0
    this.company=new Company(this.root,customers,bus,this.dusk)
    this.ground=new Ground(this.root,pavement)
    this.market=new Market(this.root,pavement,this.winter)
    this.toggle=switches(scene)
    this.cladding=new Cladding(scene,this.root)
    this.root.name='Manhattan interiors'
    scene.add(this.root)
  }
  private discard(r:Room){
    const draft=this.loading.get(r)
    if(draft){
      draft.dispose()
      this.loading.delete(r)
      return
    }
    this.sight.clear()
    this.shown.get(r)?.dispose()
    this.shown.delete(r)
    this.toggle.get(r.entry.id)?.(false)
  }
  private mount(r:Room,view:Shop,eye:Point){
    this.loading.delete(r)
    view.update(this.time,eye,false,this.dusk.value)
    this.toggle.get(r.entry.id)?.(true)
    this.shown.set(r,view)
    this.root.add(view.root)
  }
  private stands({eye,log,small}:Schedule){
    const full=new Set<number>()
    for(const r of this.shown.keys())full.add(r.entry.id)
    this.market.sync(eye,log,small,full)
  }
  sync(near:Map<number,Room>,eye:Point,log:Journal,night:number,small:boolean,current?:Room,progressive=false){
    if(!this.toggle.size)return
    this.dusk.value=night
    this.winter?.edges.sync(eye,log,small)
    this.company.sync(eye,small,this.time)
    this.ground.sync(eye,log,small,this.company,night)
    this.cladding.sync(eye,log,small)
    const far=small?38:58
    for(const [id,r] of this.distant)if(near.has(id)||!log.damage(id)||distance(r.entry,eye)>far+5)this.distant.delete(id)
    for(const id of log.damaged()){
      const e=lots[id].entry
      if(near.has(id)||this.distant.has(id)||distance(e,eye)>far)continue
      const r=new Room(e,this.pavement.at(e))
      if(log.helped(id))r.favor='done'
      this.distant.set(id,r)
    }
    const score=(r:Room)=>r===current?-1:distance(r.entry,eye)-(this.shown.has(r)?1.36:0)
    const wanted=[...near.values(),...this.distant.values()].sort((a,b)=>score(a)-score(b)).slice(0,small?3:5)
    for(const rooms of [this.shown,this.loading])for(const r of rooms.keys())if(!wanted.includes(r))this.discard(r)
    for(const r of wanted){
      const id=r.entry.id,bits=log.damage(id)
      const starts=this.falls.get(id)
      if(starts)for(const bit of starts.keys())if(!(bits&bit))starts.delete(bit)
      const prev=this.shown.get(r)
      if(prev){
        if(prev.bits!==bits)prev.refit(bits,starts,this.time)
        continue
      }
      const waiting=this.loading.get(r)
      if(waiting&&waiting.bits!==bits)this.discard(r)
      const view=this.loading.get(r)??new Shop(r,bits,this.dusk,small||this.distant.has(id),this.bus,this.winter,starts,this.conditions)
      // Impacts, repairs and an open doorway always update immediately.
      // The other rooms can share the walk down the block.
      if(!progressive||bits||r===current||distance(r.entry,eye)<(waiting?3.84:2.24)){
        view.prepare(true)
        this.mount(r,view,eye)
      }else this.loading.set(r,view)
    }
    const plan={rooms:wanted,eye,log,small}
    this.stands(plan)
    this.schedule=this.loading.size?plan:undefined
  }
  assemble(entering?:Room){
    const plan=this.schedule
    if(!plan)return
    for(const r of plan.rooms){
      if(entering&&entering!==r)continue
      const draft=this.loading.get(r)
      if(!draft)continue
      if(!draft.prepare(!!entering))return
      this.mount(r,draft,plan.eye)
      this.stands(plan)
      if(!this.loading.size)this.schedule=undefined
      return
    }
  }
  glass(spot:Spot){return this.toggle.size>0&&this.cladding.glass(spot)}
  alarm(id:number,offset=0,at?:Contact){
    this.company.alarm(id,offset,at)
    this.distant.get(id)?.alarm(at,offset)
  }
  burst(hit:Spray){
    if(!this.toggle.size)return
    if(!this.debris)this.debris=new Fragments(this.root,this.dusk)
    this.debris.burst(hit)
  }
  // A vehicle can hit several items, or a second wall, before the next
  // draw. Preserve the original impact times across the shop handoff.
  fall(id:number,bits:number){
    if(!this.toggle.size||!(bits&(bent-fixture)))return
    const times=this.falls.get(id)??new Map<number,number>()
    for(let bit=fixture;bit<bent;bit*=2)if(bits&bit)times.set(bit,this.time)
    this.falls.set(id,times)
  }
  footfall(eye:Point,yaw:number,surface:string,room?:Room){
    if(surface==='water'||surface==='snow')this.tracks??=new Tracks(this.root)
    this.tracks?.place(this.time,eye,yaw,surface==='snow',room?.entry)
  }
  advance(dt:number,reduced:boolean){
    this.assemble()
    if(reduced)this.debris?.clear()
    else this.debris?.update(dt)
    this.time+=dt
    if(this.falls.size)for(const [id,times] of this.falls){
      for(const [bit,when] of times)if(reduced||this.time-when>1.35)times.delete(bit)
      if(!times.size)this.falls.delete(id)
    }
    this.tracks?.update(this.time)
  }
  update(dt:number,eye:Point,reduced:boolean,night?:number,height?:number){
    if(this.forecast?.skyIndex===1){
      this.climate.x=this.forecast.precip
      if(!reduced)this.climate.z+=dt
    }
    if(this.company.update(this.time,dt,eye,reduced,height))this.ground.people(this.company)
    if(night!==undefined){this.dusk.value=night;this.ground.evening(night)}
    for(const r of this.distant.values())r.startled=Math.max(0,r.startled-dt)
    for(const v of this.shown.values())v.update(this.time,eye,reduced,night,height)
  }
  frame(cam:T.PerspectiveCamera,r?:Room){
    this.sight.frame(cam,r&&this.shown.get(r)?.root,r?.entry)
  }
  clear(){
    this.sight.clear()
    this.debris?.clear()
    this.tracks?.clear()
    this.company.clear()
    this.market.clear()
    this.winter?.edges.clear()
    this.ground.clear()
    this.cladding.clear()
    this.distant.clear()
    this.falls.clear()
    this.schedule=undefined
    for(const r of this.loading.keys())this.discard(r)
    for(const r of this.shown.keys())this.discard(r)
  }
  dispose(){
    this.clear()
    this.ground.dispose()
    this.market.dispose()
    this.debris?.dispose()
    this.tracks?.dispose()
    this.winter?.dispose()
    this.root.removeFromParent()
  }
}
