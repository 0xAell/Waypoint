import * as T from 'three'
import {east} from '../park/east'
import {PassingLamps} from '../bus/passingLamps'
import {Forecast,Skylight} from './daylight'
import {Snowpack} from './snowpack'
import {Windrows} from './windrows'
import {StreetAir} from './streetAir'
import {Squabs} from './squabs'
import {Flurry} from './flurry'
import {Sky} from '../world/sky'
import {WetRoad} from '../world/wetRoad'
import {Weather} from '../world/weather'
import {Colliders} from '../world/colliders'
import {streetscape} from './avenue'
import {pavement} from './pavement'
import {Blocks} from './architecture'
import {dressWindows} from './madison'
import {monuments} from './landmarks'
import {elevation} from './line'
import type {BusPhysics} from '../bus/physics'

import {ScreenBatches} from './prune'
import {skies} from './skies'
export {skies}
export const datum={ground:(_x:number,z:number)=>elevation(z)+.16}
type Completed<G> = G extends Generator<unknown,infer Value> ? Value : never

export class District{
 readonly scene=new T.Scene()
 readonly scenery=new T.Group()
 readonly col=new Colliders()
 readonly sky=new Sky()
 readonly batches=new ScreenBatches(this.scene,this.sky.sun)
 readonly forecast=new Forecast()
 readonly snow=new Flurry()
 readonly pigeons=new Squabs()
 readonly roadside=new StreetAir(this.sky.uniforms.field.value)
 readonly skylight=new Skylight(this.sky)
 get winter(){return this.forecast.skyIndex===3}
 // Marks contact the lane paint. The physics datum includes the adjacent curb.
 readonly weather=new Weather({ground:(_x:number,z:number)=>elevation(z)+.037})
 park!:Completed<ReturnType<typeof east>>
 readonly wet=new WetRoad()
 readonly packing=new Snowpack(this.sky.uniforms.field.value)
 private streets!:ReturnType<typeof pavement>
 passing!:PassingLamps
 private furniture!:Completed<ReturnType<typeof streetscape>>
 leaves!:Windrows
 private sights!:ReturnType<typeof monuments>
 private city!:Blocks
 private readonly blocks:{group:T.Group;z:number}[]=[]
 private point=new T.Vector3()
 light=0
 private constructor(){}
 static *assemble(){
   const district=new District()
   yield* district.build()
   return district
 }
 private *build(){
   yield 'pavement'
   this.streets=pavement(this.scene,this.wet,this.col,this.packing)
   this.passing=new PassingLamps(this.scene)
   yield 'avenue'
   this.furniture=yield* streetscape(this.scene,this.col,this.skylight.u,m=>this.batches.add(m,.7),this.passing)
   this.leaves=new Windrows(this.col.all)
   yield* dressWindows()
   yield 'landmarks'
   this.sights=monuments(this.scene)
   yield 'masonry'
   this.city=new Blocks()
   // The geometry builders above attach their batches at creation. Group
   // only the neighborhood, keeping the active coach, people and signals
   // under the same world parent when a different landscape rolls in.
   this.weather.group.add(this.snow.flakes)
   this.scenery.name='Manhattan · Fifth and Madison'
   this.scenery.add(...this.scene.children,this.skylight.shafts,this.pigeons.group,this.roadside.plumes,this.leaves.mesh)
   this.scene.add(this.scenery)
   yield 'gardens'
   this.park=yield* east(this.scenery,this.sky,this.col)
   this.packing.park(this.scenery)
   this.scene.fog=this.sky.fog
   this.scene.add(this.sky.group,this.weather.group)
   this.sky.group.traverse(o=>{if(o instanceof T.Light)o.layers.enableAll()})
   for(let i=-2;i<33;i++){
     if((i+2)%3===0)yield 'apartments'
     const group=new T.Group()
     group.name='Avenue '+i
     this.city.set(i,group)
     this.scenery.add(group);this.blocks.push({group,z:-(i+.5)*96})
   }
 }
 begin(index:number,start:number,seed:number){
   this.light=index===3?0:index
   this.forecast.start(index,start,seed)
   this.packing.load(this.winter)
   this.weather.reset()
   this.leaves.reset()
   this.pigeons.begin(seed,index,this.col)
 }
 view(x:number,z:number,_dt:number,small:boolean,reduced=false){
   const sky=this.sky
   this.skylight.update(this.forecast,this.point.set(x,elevation(z),z),small,reduced)
   this.city.evening(sky.night)
   this.streets(z);this.sights(z);this.furniture(x,z,sky.night,small)
   for(const chunk of this.blocks)chunk.group.visible=Math.abs(chunk.z-z)<(small?430:568)
 }
 update(bus:BusPhysics,dt:number,time:number,small:boolean,reduced:boolean,eye:{x:number,y:number,z:number,inside?:boolean}=bus){
   this.forecast.advance(time)
   this.leaves.step(bus,this.forecast,time,reduced)
   this.view(eye.x,eye.z,dt,small,reduced)
   this.park.update(eye.z,time,small,reduced)
   this.weather.update(dt,time,bus,skies[this.light].rain&&!eye.inside,reduced,small,eye,this.forecast.precip,this.winter&&!eye.inside)
   this.snow.update(eye,bus,time,this.winter&&!reduced&&!eye.inside?this.forecast.precip:0,small)
 }
}
