import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {services,alignment,elevation,lane}=await load('manhattan/line')
  const {Stroll}=await load('borough/stroll')
  const {BusPhysics}=await load('bus/physics')
  const {Colliders,contact}=await load('world/colliders')
  const {addBuildings}=await load('borough/streets')
  const route=alignment(services[2]),col=new Colliders()
  addBuildings(col)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
  const w=new Stroll(d),display=w.display
  let syncs=0,poses=0
  const probe=(key,tick)=>{
    const previous=display[key]
    display[key]=function(...args){
      tick()
      return previous.apply(this,args)
    }
  }
  probe('sync',()=>syncs++)
  probe('update',()=>poses++)
  const dt=1/60
  const start=performance.now()
  for(let k=0;k<3060;k++){
    const s=route.stops[13]+k*10*dt
    const q=route.offset(s,lane(route,s))
    bus.x=q.x;bus.z=q.z;bus.yaw=q.yaw;bus.v=10
    w.drive(dt)
  }
  const elapsed=performance.now()-start
  assert.equal(syncs,0,'Rebuilt display geometry without a rendered frame')
  assert.equal(poses,0,'Posed shoppers without a rendered frame')
  w.prepare()
  assert.equal(syncs,1)
  assert.equal(poses,1)
  w.prepare()
  assert.equal(syncs,1,'A second camera pass arose from an unchanged frame')
  assert.equal(poses,1)
  for(let k=0;k<90;k++)w.drive(dt)
  w.prepare()
  assert.equal(syncs,1,'Rebuilt geometry with no change of vantage point')
  assert.equal(poses,2)
  const damaged=[]
  for(const p of w.pavement.all){
    if(damaged.length>=33)break
    // Reverse out just past a stand and cross the cache boundary.
    const e=p.entry
    bus.yaw=e.yaw
    for(const away of [2.11,1.698,.24,-.031]){
      bus.x=p.x+e.nx*(bus.hz+p.hz+away)
      bus.z=p.z+e.nz*(bus.hz+p.hz+away)
      bus.v=4.46
      w.drive(dt)
    }
    assert.ok(contact(bus,p)&&w.log.damage(e.id)&p.bit,'Missed a display between rendered frames')
    damaged.push(p)
  }
  assert.equal(damaged.length,33)
  assert.equal(syncs,1)
  w.prepare()
  assert.equal(syncs,2,'Damage still absent after the next frame')
  w.suspend(true)
  w.drive(dt)
  w.prepare()
  assert.equal(syncs,2)
  assert.equal(poses,3)
  w.suspend(false)
  w.prepare()
  assert.ok(syncs>=3)
  w.dispose()
  console.log('51 unrendered seconds in',elapsed.toFixed(2),'ms,',damaged.length,'impacts sampled without a frame')
}finally{await server.close()}
