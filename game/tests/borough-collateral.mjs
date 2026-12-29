import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createServer} from 'vite'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {services,alignment,elevation}=await load('manhattan/line')
  const {Stroll}=await load('borough/stroll')
  const {Journal,front,collapse}=await load('borough/journal')
  const {lots}=await load('borough/addresses')
  const {BusPhysics}=await load('bus/physics')
  const {Colliders,contact}=await load('world/colliders')
  const {resolve}=await load('world/impact')
  const {addBuildings,buildings}=await load('borough/streets')
  const route=alignment(services[2]),col=new Colliders()
  addBuildings(col)
  const crash=(id,speed)=>{
    const e=lots[id].entry
    const wall=col.all.find(b=>buildings.get(b)?.bay&&buildings.get(b)?.entry===e)
    const car={x:e.x+2.17*e.nx,z:e.z+2.17*e.nz,yaw:e.yaw,hx:.88,hz:2.24,
      vx:-e.nx*speed,vz:-e.nz*speed,spin:0,mass:1470,inertia:3120}
    assert.ok(wall)
    const impact=resolve(car,contact(car,wall))
    assert.ok(impact&&impact.surface==='glass'&&impact.energy>0)
    return impact
  }
  const data=new Map()
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
  const w=new Stroll(d),dt=1/60
  assert.equal(typeof w.collateral,'function','No way to transfer non-player contact to the building')
  const alarms=[],light=[]
  let sync=0
  w.display.sync=()=>sync++
  const marks=[]
  w.display.alarm=(id,offset,point)=>{alarms.push(id);marks.push(point)}
  w.display.burst=s=>light.push(s.substance)
  w.prepare()
  assert.equal(sync,1)
  w.suspend(true)
  const hit=crash(926,6.81)
  assert.equal(w.collateral([hit],false),false)
  assert.equal(new Journal().damage(926),0)
  w.suspend(false)
  assert.equal(sync,2)
  assert.equal(w.collateral([crash(926,1)],false),false,'Light scrapes should not break a window')
  assert.equal(w.collateral([hit,crash(1280,6.85)],false),true)
  assert.equal(sync,2,'A fixed tick rebuilt the seated view')
  w.drive(dt)
  w.prepare()
  assert.equal(sync,3)
  assert.deepEqual(alarms,[926,1280],'One occupant missed the second impact')
  assert.ok(marks[0]?.x===hit.x&&marks[0]?.z===hit.z,'The alarm lost the actual point of contact')
  assert.equal(light.filter(s=>s==='glass').length,2)
  assert.equal(new Journal().damage(926)&front,front)
  assert.equal(w.collateral([hit],false),false)
  w.prepare()
  assert.equal(sync,3)
  const e=lots[926].entry
  approach(w,bus,e)
  for(let i=0;i<100&&!w.inside;i++)w.step(dt,{forward:1})
  assert.ok(w.inside)
  const before=sync,particles=light.length
  const driver=[w.x,w.y,w.z,w.yaw]
  const violent=crash(e.id,15.81)
  assert.ok(w.collateral([violent],true))
  assert.equal(sync,before+1,'On-foot scene still shows yesterday’s window')
  assert.deepEqual([w.x,w.y,w.z,w.yaw],driver)
  assert.ok(w.room.startled>2.5)
  assert.ok(w.room.impact?.x===violent.x&&w.room.impact?.z===violent.z)
  assert.equal(alarms.at(-1),e.id)
  assert.equal(light.length,particles,'Reduced motion emitted fragments')
  assert.equal(new Journal().damage(926)&collapse,collapse)
  w.home()
  for(let i=0;i<640&&!w.canBoard;i++)w.step(dt)
  assert.ok(w.canBoard,'The damage locked the player in the store')
  w.dispose()
  console.log('Two independent rigid-body car impacts, a spectator inside, no camera jump and an unobstructed exit')
}finally{delete globalThis.localStorage;await server.close()}
