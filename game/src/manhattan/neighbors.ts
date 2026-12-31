import type { Visitors } from '../voyage/visitors'
import type { Promenade } from '../borough/promenade'
import * as T from 'three'
import type { Rookery } from './pigeons'
import { position } from './pigeons'
import { Rng,clamp,smooth,wrapAngle } from '../core/math'
import { Local,Beat,type Hat,type Task } from '../world/footfall'
import { outfit } from '../world/nightShift'
import { Sculpt } from '../passengers/sculpt'
import { dress } from '../world/nightDress'
import { PavementShade } from '../world/pavementShade'
import type { BusPhysics } from '../bus/physics'
import { FIFTH,MADISON,elevation,latitude,half } from './line'

const coats=['#26354a','#354445','#674f4c','#497d69','#872f32','#314d7b','#24222d','#bfa385','#d5bfac','#ba6944']
const accessories=['#dfba70','#9b393e','#355677','#e2ceac','#c57653','#65737c','#5d6449']
const jobs:Task[]=['case','pack','bag','parcel','tea','basket','paper','rain']
const hair:Hat[]=['knit','hood','beret','peak','bun','curl','brim']

import {people,walk,type Pace} from './crossing'
import type {Signal} from './schedule'
function neighbor(seed:number,crossing=false){
 const rng=new Rng(6073+seed*985)
 const job=rng.pick(crossing?jobs.slice(0,4):jobs)
 const look=outfit(rng.pick(hair),rng.pick(coats),rng.pick(accessories),rng.int(0,9),rng.range(.918,1.072),rng.range(.93,1.148),{
   glasses:rng.next()<.22,beard:rng.next()<.16,long:rng.next()<.44
 })
 const edge=seed%2?1:-1
 const walking=job!=='tea'&&job!=='paper'
 const path=crossing?17.49:walking?rng.range(12,29):0
 const local=new Local(job,Beat.strip(path),look,rng.range(0,40),rng.range(.9,1.63))
 const body=new Sculpt()
 dress(body,local,1)
 const root=new T.Group()
 root.add(local.root)
 const mesh=body.bind(root)
 mesh.castShadow=false
 mesh.boundingSphere!.radius=2.6
 // Upgrade at walking distance on the same rig. The shared space used
 // for culling follows the footfall even when the coat changes, and the
 // buffer between the two distances stops a passing walker flickering.
 let portrait:typeof mesh|undefined
 const detail=(distance2:number,small:boolean)=>{
   const cutoff=small?(portrait?.visible?16:12):(portrait?.visible?23:18)
   const near=distance2<cutoff*cutoff
   if(near&&!portrait){
     const cloth=new Sculpt()
     dress(cloth,local,2)
     portrait=cloth.bind(root)
     portrait.castShadow=false
     portrait.boundingSphere=mesh.boundingSphere
   }
   mesh.visible=!near
   if(portrait)portrait.visible=near
 }
 return {local,root,mesh,detail,edge,walking,path,offset:rng.range(0,1),lane:seed%4>1?3.45:1.52}
}

// Five blocks around the coach, with an additional column by the next
// avenue at either end. Individual strides and blinking survive reuse.
type Subject={x:number;y:number;z:number}
type Observer=Pick<BusPhysics,'x'|'z'>&{readonly y?:number;readonly active?:boolean;readonly inside?:boolean;readonly seated?:boolean}
function notice(local:Local,p:Subject,strength:number,jolt=0){
  const dx=p.x-local.place.x,dz=p.z-local.place.z
  const yaw=wrapAngle(Math.atan2(-dx,-dz)-local.root.rotation.y)
  const gaze=smooth(2.55,1.55,Math.abs(yaw))*strength
  if(gaze<.001)return
  const pitch=Math.atan2(p.y-local.place.y-1.58,Math.hypot(dx,dz))
  const head=local.head.rotation
  const degree=local.task==='tea'?.51:1
  head.y+=degree*gaze*(clamp(yaw,-.83,.83)-head.y)
  head.x+=degree*gaze*(clamp(pitch,-.52,.46)-head.x)-.072*jolt
  head.z+=.062*gaze*Math.sin(local.seed)
  local.pupils.rotation.y=clamp(local.pupils.rotation.y+.163*gaze*(yaw-head.y),-.036,.036)
  local.eyes.scale.y*=1-.9*jolt
  local.lips.scale.y+=.52*jolt
}
export class Neighbors {
 private focus(local:Local,bus:BusPhysics,t:number,eye:Observer,visitors?:Visitors){
   // The hand is already on its way to a point on the lips. Keep that
   // contact intact while the drink is raised.
   const free=local.task==='tea'?smooth(.42,-.27,Math.sin((t+local.seed)*.74)):1
   if(!free)return
   const flock=visitors?undefined:this.birds
   const elapsed=flock?t-flock.alert-.091-.142*(.5+.5*Math.sin(local.seed)):-1
   const d2=(bus.x-local.place.x)**2+(bus.z-local.place.z)**2
   if(elapsed>0&&elapsed<2.86&&d2<33**2){
     const attention=smooth(0,.237,elapsed)*smooth(2.86,1.27,elapsed)*smooth(33**2,13**2,d2)
     const flinch=smooth(0,.064,elapsed)*smooth(.212,.076,elapsed)
     notice(local,{x:bus.x+bus.fx*4.2,y:bus.y+2.06,z:bus.z+bus.fz*4.2},free*attention,free*flinch*attention)
   }else if(this.sight&&this.glance>0&&(this.sight.x-local.place.x)**2+(this.sight.z-local.place.z)**2<19**2){
     notice(local,this.sight,free*this.glance*(.51+.41*Math.cos(local.seed)))
   }else if(eye.active&&!eye.inside&&eye.y!==undefined){
     const r2=(eye.x-local.place.x)**2+(eye.z-local.place.z)**2
     if(r2<4.9**2){
       // A quick recognition on the pavement, then back to their day.
       // Each passer-by keeps their own time. Never aim through a shop.
       const phase=local.seed+t*(.931+.164*Math.sin(local.seed))
       const attention=smooth(.089,.86,Math.cos(phase))*smooth(4.9**2,2.5**2,r2)*smooth(.11,.49,r2)
       if(attention>0)notice(local,{x:eye.x,y:eye.y+(eye.seated?1.18:1.636),z:eye.z},.722*free*attention)
     }
   }else if(flock&&d2<196&&Math.abs(bus.v)>1&&Math.cos(local.seed*2.11)>.071){
     const interest=smooth(196,23,d2)*.636*smooth(.019,.54,Math.cos(local.seed+.938*t))
     if(interest>0)notice(local,{x:bus.x+bus.fx*2.77,y:bus.y+2.16,z:bus.z+bus.fz*2.77},free*interest)
   }
 }
 birds?:Rookery
 private sight?:Subject
 private glance=0
 pavement?:Promenade
 readonly group=new T.Group()
 private readonly visible:{x:number;z:number}[]=[]
 private stamp=-Infinity
 visibleAt(t:number,park:{x:number;z:number}[]){return Math.abs(t-this.stamp)<.18?park.length?this.visible.concat(park):this.visible:[]}
 private pool=Array.from({length:42},(_,i)=>neighbor(i))
 private shade=new PavementShade(62)
 private crossing=Array.from({length:20},(_,i)=>neighbor(i+200,true))
 private crossings:{l:Signal;paths:Pace[]}[]=[]
 assign(plan:Signal[],seed:number,late:boolean){
   this.visible.length=0;this.stamp=-Infinity
   this.crossings=plan.filter(l=>!l.turn).map(l=>({l,paths:people(l,seed,late)}))
 }
 constructor(){
   this.group.add(...this.pool.map(p=>p.root),...this.crossing.map(p=>p.root),this.shade.mesh)
 }
 render(bus:BusPhysics,time:number,wet:boolean,small:boolean,reduced:boolean,late:boolean,eye:Observer=bus,visitors?:Visitors){
    this.stamp=time;this.visible.length=0
    this.glance=0
    const flock=this.birds?.rise
    if(flock&&time-flock.start<4.39&&!reduced&&!visitors){
       const a=time-flock.start
       this.sight=position(flock,0,clamp(a/4.2,0,1))
       this.glance=smooth(.06,.65,a)*smooth(4.38,2.37,a)
    }
    const middle=Math.round(58.5-eye.z/81)
    for(let i=0;i<this.pool.length;i++){
      const actor=this.pool[i]
      const {root,local,edge,path,lane}=actor
      const index=(i%5-middle%5+7)%5-2+middle
      const near=eye.x<80?FIFTH:MADISON
      let x=near+edge*(half(near)+lane)
      root.visible=false
      if(index<58||index>=97||small&&i>24||late&&i>16)continue
      const z=latitude(index+1)+(latitude(index)-latitude(index+1))*.5
      if(Math.abs(z-eye.z)>158)continue
      const course=visitors?undefined:this.pavement?.track(index,near,i,actor)
      if(course===null)continue
      const paused=course&&!course.length&&actor.walking
      local.pose(time,wet,reduced,undefined,paused?local.traverseTime-local.seed:time)
      let along=z+path*.5+((actor.offset+index*.6131)%1-.5)*(47-path)+local.place.z
      if(course){
        course.read(path?local.travel/path:0,local.place,eye.active&&!eye.inside?eye:undefined,
          Math.cos(local.root.rotation.y)>=0?1:-1)
        x=local.place.x;along=local.place.z
        local.root.rotation.y+=local.place.yaw
      }
      const dx=x-bus.x,dz=along-bus.z
      const d2=(x-eye.x)**2+(along-eye.z)**2
      if(d2>(small?85:134)**2||dx*dx+dz*dz<39&&Math.abs(dx*bus.fz-dz*bus.fx)<1.97)continue
      const y=elevation(along)+.17
      local.place.x=x;local.place.y=y;local.place.z=along
      local.root.position.set(x,y,along)
      actor.detail(d2,small)
      actor.mesh.boundingSphere!.center.set(x,y+1,along)
      if(!actor.walking||paused)local.root.rotation.y=.5*Math.PI*edge
      local.place.yaw=local.root.rotation.y
      if(!reduced)this.focus(local,bus,time,eye,visitors)
      root.visible=true;this.visible.push(local.place)
      if(d2<1700)this.shade.ground(local,d2)
    }
    for(const actor of this.crossing)actor.root.visible=false
    for(const {l,paths} of this.crossings){
      if(Math.abs(l.x-eye.x)>77||Math.abs(l.z-eye.z)>(small?78:137))continue
      for(let j=0;j<paths.length;j++){
        const {local,root,mesh,detail}=this.crossing[4*(l.street%5)+j]
        const {x,z,dir,progress,curb}=walk(l,time,paths[j])
        const dx=x-bus.x,dz=z-bus.z
        if(Math.abs(dx*bus.fz-dz*bus.fx)<1.95&&Math.abs(dx*bus.fx+dz*bus.fz)<6.58)continue
        const dry=elevation(z)+.042+.13*curb
        const y=visitors?.pedestrian(x,dry,z,dir)??dry
        local.pose(time,wet,reduced,undefined,progress*local.traverseTime-local.seed)
        local.place.x=x;local.place.y=y;local.place.z=z
        mesh.boundingSphere!.center.set(x,y+1,z)
        local.root.position.set(x,y,z);local.root.rotation.y=-dir*Math.PI/2
        if(!reduced)this.focus(local,bus,time,eye,visitors)
        root.visible=true;this.visible.push(local.place)
        const d2=(x-eye.x)**2+(z-eye.z)**2
        detail(d2,small)
        if(d2<1700)this.shade.ground(local,d2)
      }
    }
    this.shade.finish()
 }
}
