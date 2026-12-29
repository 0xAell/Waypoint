import * as T from 'three'
import {matte} from '../core/builder'
import {Rng,approach} from '../core/math'
import {streetCar,roadWheel} from './sheetmetal'
import {roadInput} from './iron'
import {Springs,jointAngle} from './runningGear'
import {TrafficModel} from '../world/trafficModel'
import {contact,type Colliders} from '../world/colliders'
import {resolve,type Body,type Impact} from '../world/impact'
import {softSprite} from '../world/props'
import type {BusPhysics} from '../bus/physics'
import type {Route} from '../world/route'
import {elevation,FIFTH,MADISON,half,latitude} from './line'
import {motor,Platoon,type Kind,type CarState} from './flow'
import {SideWatch} from './flank'
import {TaxiStand} from './taxiStand'
import {Crossing} from './giveWay'
import {Incident,leaveColumn,obstruction} from './incident'
import type {Signal} from './schedule'
import type {Pace} from './crossing'
import {Crosstown} from './crosstown'
import {Motorpool} from './motorpool'
import {Feeder} from './feeder'

function body(c:CarState):Body {
 const hx=c.hx??.91,hz=c.hz??(c.kind==='van'?2.28:2.14),mass=c.shuttle?7470:c.kind==='van'?2370:1490
 return {x:c.x,z:c.z,hx,hz,yaw:c.yaw,spin:0,mass,inertia:mass*(hx*hx+hz*hz)/3,surface:'car',vx:-Math.sin(c.yaw)*c.v,vz:-Math.cos(c.yaw)*c.v}
}

/** Carriageway population is independent of the visual pool. Keep the
 * nearest meshes stable through queues. Wheel matrices are batched. */
export class Fleet{
 readonly group=new T.Group()
 private layover=new Crossing()
 private rng=new Rng(640023)
 private road!:Platoon
 readonly watch=new SideWatch()
 get ranks(){return this.road.stand!}
 private passing!:Platoon
 private cross!:Crosstown
 private parked:CarState[]=[]
 private all:CarState[]=[]
 private ride=new Map<CarState,Springs>()
 private using=new Map<CarState,TrafficModel>()
 // The six route vehicles have folding doors and a destination board.
 // Keep intact ones out of the lifetime register of damaged cars.
 private feeders=new Map<CarState,TrafficModel>()
 private drift=new Map<CarState,Body>()
 readonly incident=new Incident(this.drift)
 readonly collateral:Impact[]=[]
 private readonly batches:Motorpool
 private clock=0
 get time(){return this.clock}
 readonly municipal:CarState[]=[]
 visible(c:CarState){return (this.using.get(c)??this.feeders.get(c))?.visible===true}
 private wheels:T.InstancedMesh
 private driver=new T.Object3D()
 private shadow=new T.PlaneGeometry(3.45,6.54).rotateX(-Math.PI/2)
 private pool=new T.PlaneGeometry(3.51,7.63).rotateX(-Math.PI/2)
 private shade=new T.MeshBasicMaterial({color:'#100e0d',transparent:true,depthWrite:false,map:softSprite,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,opacity:.96})
 private light=new T.MeshBasicMaterial({color:'#ffe0b5',transparent:true,depthWrite:false,map:softSprite,opacity:.15,blending:T.AdditiveBlending})
 constructor(private col:Colliders){
   this.batches=new Motorpool(this.group,this.shadow,this.shade,this.pool,this.light)
   this.wheels=new T.InstancedMesh(roadWheel(),matte,4*90)
   this.wheels.frustumCulled=false;this.wheels.count=0
   this.group.add(this.wheels)
 }
 private shell(c:CarState){
   const group=c.shuttle&&!this.drift.has(c)?this.feeders:this.using
   let mesh=group.get(c)
   if(!mesh){
     const p=new T.Mesh(this.pool,this.light),foot=new T.Mesh(this.shadow,this.shade)
     p.position.set(0,.086,-4.62);foot.position.y=.04
     if(c.shuttle)mesh=new Feeder(c.shuttle,p,foot)
     else{
       const {b,l,bumpers}=streetCar(this.rng,c.kind,c.badge)
       mesh=new TrafficModel(c.kind,b,l,p,foot,bumpers)
     }
     this.group.add(mesh);group.set(c,mesh)
   }
   return mesh
 }
 private bump(c:CarState,q:Body,impact?:Impact,struck=true){
   // Dents belong to the struck vehicle until this duty ends. Ordinary
   // travel, looking away or returning on foot must not repair them.
   if(!this.drift.has(c)){
     this.ranks.release(c,this.clock)
     leaveColumn(c,[this.road.cars,this.passing.cars,this.cross.cars,...this.cross.lines.map(line=>line.cars)])
   }
   const feeder=this.feeders.get(c)
   if(feeder){this.using.set(c,feeder);this.feeders.delete(c)}
   this.drift.set(c,q)
   const mesh=this.shell(c)
   if(impact)mesh.hit(impact,q,struck)
 }
 private release(mesh:TrafficModel){
   mesh.removeFromParent()
   if(mesh instanceof Feeder)mesh.dispose()
   mesh.traverse(part=>{
     if(part instanceof T.Mesh&&part.geometry!==this.pool&&part.geometry!==this.shadow)part.geometry.dispose()
   })
 }
 reset(r:Route,lights:Signal[],seed:number,walks:Map<Signal,Pace[]>,late=false,now=0){
  this.clock=now
  for(const mesh of this.using.values())this.release(mesh)
  this.using.clear()
  this.ride.clear()
  for(const mesh of this.feeders.values())this.release(mesh)
  this.feeders.clear()
  this.drift.clear()
  this.collateral.length=0
   this.layover.update(undefined,0)
  const rng=new Rng(seed+54)
  this.watch.clear()
  this.road=new Platoon(r,lights,seed,5.53,now)
  this.road.stand=new TaxiStand(r,lights,seed,this.col)
  this.batches.hail.reset()
  this.passing=new Platoon(r,lights,seed+9267,8.91,now)
  this.cross=new Crosstown([...walks.keys()],seed,walks,late,now)
  this.municipal.length=0
  for(const c of this.cross.cars)if(c.shuttle)this.municipal.push(c)
  this.parked=[]
  for(const x of [FIFTH,MADISON])for(let k=59;k<96;k++){
    if(x===FIFTH&&this.cross.curb.has(k))continue
    const dir=x===FIFTH?1:-1
    for(let j=0;j<4;j++){
     if(rng.next()<(x===FIFTH?.51:.25))continue
     const c=motor(2000+this.parked.length,rng.pick<Kind>(['van','car','car','car']))
     c.x=x+dir*(half(x)-1.29)+rng.range(-.081,.081)
     c.z=latitude(k)-20-j*9.61+rng.range(-1.68,1.68)
     c.yaw=dir===1?Math.PI:0
     this.parked.push(c)
    }
  }
  this.all=[...this.road.cars,...this.passing.cars,...this.cross.cars,...this.parked]
  this.all.forEach(c=>c.badge=rng.int(0,39))
 }
 private slide(c:CarState,b:Body,dt:number){
   if(!(Math.abs(b.vx)+Math.abs(b.vz)+Math.abs(b.spin)))return
   b.x+=dt*b.vx;b.z+=dt*b.vz;b.yaw+=dt*b.spin
   // Rolling resistance is independent of compass direction.
   const factor=Math.max(0,1-dt*3.8/Math.max(.001,Math.hypot(b.vx,b.vz)))
   b.vx*=factor;b.vz*=factor;b.spin=approach(b.spin,0,dt*1.59)
   for(const hit of this.col.contacts(b)){
     const strike=resolve(b,hit)
     if(strike){
       this.bump(c,b,strike,false)
       this.collateral.push(strike)
     }
   }
 }
 private shunt(){
   // Only an impact frees a road car from the lane solver. Once free it
   // can strike another car, impart momentum and deform both sets of panels.
   for(const [a,q] of this.drift)for(const c of this.all){
     if(a===c)continue
     const other=this.drift.get(c)
     const p=other??c
     const span=a.shuttle||c.shuttle?7.7:5.12
     if(Math.abs(q.x-p.x)>span||Math.abs(q.z-p.z)>span)continue
     const target=other??body(c)
     const hit=contact(q,target)
     if(!hit)continue
     const strike=resolve(q,hit,target)
     this.bump(c,target,strike)
     if(!strike)continue
     this.bump(a,q,strike,false)
     this.collateral.push(strike)
   }
   for(const [c,q] of this.drift){
     c.x=q.x;c.z=q.z;c.yaw=q.yaw
     c.v=-q.vx*Math.sin(q.yaw)-q.vz*Math.cos(q.yaw)
   }
 }
 step(bus:BusPhysics,s:number,lat:number,t:number,dt:number,walker?:{x:number,z:number},open=true,turn=0){
   this.clock=t
   this.collateral.length=0
   const person=this.incident.watch(this.layover.update(walker,dt),dt)
   this.road.step(t,dt,s,lat,bus.v,person,open,turn)
   this.passing.step(t,dt,s,lat,bus.v,person,open,turn)
   this.cross.step(t,dt,person)
   for(const c of this.all){
     let q=this.drift.get(c)
     if(q)this.slide(c,q,dt)
     if(c.speed&&!c.shuttle&&!q&&Math.abs(c.z-bus.z)<84&&Math.abs(c.x-bus.x)<84){
       let r=this.ride.get(c)
       if(!r){r=new Springs(c);this.ride.set(c,r)}
       r.step(c,dt,roadInput)
     }else this.ride.delete(c)
     const span=c.shuttle?10.6:9
     if(Math.abs((q??c).z-bus.z)>span||Math.abs((q??c).x-bus.x)>span)continue
     q??=body(c)
     const hit=contact(bus,q)
     if(!hit)continue
     const event=bus.strike(hit,q)
     this.bump(c,q,event??undefined)
   }
   if(this.drift.size)this.shunt()
   this.watch.scan(dt,bus,this.all)
 }
 // A logged recovery removes only wrecks blocking this particular coach.
 // Drivers travelling elsewhere keep seeing the damage from this shift.
 recover(bus:BusPhysics){
   let count=0
   for(const [c,q] of this.drift){
     const forward=obstruction(bus,q,bus.hx,bus.hz)
     if(forward>12&&!contact(bus,q))continue
     this.drift.delete(c)
     leaveColumn(c,[this.all,this.parked])
     const mesh=this.using.get(c)
     if(mesh){
       this.release(mesh)
       this.using.delete(c)
     }
     count++
   }
   return count
 }
 // Predict a pass, so the tyres grow loud at the physical crossing.
 // Use relative speed to avoid playing the sample alongside a stopped queue.
 approach(ear:{x:number,z:number,yaw:number},yaw:number,v:number){
   let near=0,speed=0,side=0,van=false
   const sin=Math.sin(yaw),cos=Math.cos(yaw),sx=Math.sin(ear.yaw)*v,sz=Math.cos(ear.yaw)*v
   for(const c of this.all){
     if(this.drift.has(c)||c.v<3.5)continue
     const x=c.x-ear.x,z=c.z-ear.z
     if(Math.abs(x)>34||Math.abs(z)>34)continue
     const vx=sx-Math.sin(c.yaw)*c.v,vz=sz-Math.cos(c.yaw)*c.v
     const vv=vx*vx+vz*vz
     if(vv<17.64)continue
     const t=-(x*vx+z*vz)/vv
     if(t<1.02||t>1.65)continue
     const dx=x+t*vx,dz=z+t*vz
     const gap=Math.hypot(dx,dz)
     const level=1-gap/14
     if(level<.23||level<=near)continue
     near=level;speed=Math.sqrt(vv);van=c.kind==='van'
     side=(dx*cos-dz*sin)/Math.max(1,gap)
   }
   return near?{near,speed,side,van}:null
 }
 readonly population:{car:CarState; position:CarState|Body}[]=[]
 private nearby:{x:number,z:number,yaw:number,hx?:number,hz?:number}[]=[]
 bodies(){
   this.nearby.length=0
   for(const c of this.all)this.nearby.push(this.drift.get(c)??c)
   return this.nearby
 }
 draw(bus:Pick<BusPhysics,'x'|'z'>,night:number,small:boolean,alternate=false,rain=false){
   this.group.visible=!alternate
   this.light.opacity=night*.18
   const d=(c:CarState)=>{const a=this.drift.get(c)??c;return (a.x-bus.x)**2+(a.z-bus.z)**2}
   const list=this.all.filter(c=>d(c)<(small?149:223)**2).sort((a,b)=>d(a)-d(b)).slice(0,small?29:43)
   for(let i=0;i<list.length;i++){
      const car=list[i],position=this.drift.get(car)??car
      const entry=this.population[i]
      if(entry){entry.car=car;entry.position=position}
      else this.population.push({car,position})
   }
   this.population.length=list.length
   if(alternate)return
   for(const [c,m] of this.using)m.visible=list.includes(c)
   for(const [c,m] of this.feeders)m.visible=list.includes(c)
   this.batches.begin(night,rain)
   this.wheels.count=0
   for(const c of list){
     const b=this.drift.get(c)??c
     const m=c.shuttle?this.shell(c):this.using.get(c)
     const {x,z,yaw}=b
     const cs=Math.cos(yaw),sn=Math.sin(yaw),height=elevation(z)+.037
     const grade=Math.atan2(elevation(z-cs*2)-elevation(z+cs*2),4)
     if(m){
       m.visible=true
       m.position.set(x,height,z)
       m.rotation.set(grade,yaw,0,'YXZ')
       if(m instanceof Feeder){m.pose(c,b!==c,this.clock,night);continue}
       m.brakes(c.braking||b!==c)
     }else if(!this.batches.put(c,height,grade,this.clock,d(c),this.ride.get(c))) continue
     const wheel=this.driver
     for(const a of [-.815,.815])for(const h of [-1.35,1.35]){
       const tx=x+cs*a+sn*h,tz=z-sn*a+cs*h
       wheel.position.set(tx,elevation(tz)+.35+roadInput(tx,tz),tz)
       wheel.rotation.set(b===c?Math.sign(a)*c.roll:0,yaw+(a<0?Math.PI:0)+(h<0?jointAngle(c.spin,a):0),0,'YXZ')
       wheel.updateMatrix()
       this.wheels.setMatrixAt(this.wheels.count++,wheel.matrix)
     }
   }
   this.batches.finish(bus,this.clock)
   this.wheels.instanceMatrix.needsUpdate=true
 }
}
