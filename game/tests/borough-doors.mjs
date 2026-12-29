import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'
import {approach as arrive} from './borough-grid.mjs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
  const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
  const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
  const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
  const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
  const route=alignment(services[2]),col=new Colliders()
  addBuildings(col)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
  const walk=new Stroll(d)
  let walked=0
  // Isolate each crossing by placing the bus outside its opening. The
  // survey test proves independent connectivity to the avenue network.
  const blocked=[]
  for(const {id,entry:e} of lots){
    arrive(walk,bus,e)
    const step=()=>{
      const x=walk.x,z=walk.z
      walk.step(1/60,{},id%2>0,id%3===0)
      const moved=Math.hypot(x-walk.x,z-walk.z)
      assert.ok(moved<=.1,'Discontinuous crossing of lot '+id)
      walked+=moved
    }
    if(walk.interact()!=='use')blocked.push([id,'door prompt'])
    else{
      for(let j=0;j<120;j++)step()
      if(!walk.inside||walk.place!==e.name)blocked.push([id,'enter'])
      walk.home()
      for(let j=0;j<120&&walk.returning;j++)step()
      if(walk.inside||walk.returning||!walk.canBoard)blocked.push([id,'return'])
    }
    walk.stop()
  }
  assert.deepEqual(blocked,[],JSON.stringify(blocked.slice(0,30)))
  walk.dispose()
  console.log(lots.length,'thresholds crossed both ways in',Math.round(walked),'metres')
}finally{
  await server.close()
}
