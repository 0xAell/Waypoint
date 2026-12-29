import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
  const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
  const {addBuildings,streetLevel}=await server.ssrLoadModule('/src/borough/streets.ts')
  const {services,alignment,elevation,dock}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
  const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
  const col=new Colliders()
  addBuildings(col)
  for(const [label,x,z] of [
     ['Met column',-29.44,-1869.9],['Guggenheim planter',14.89,-2396.9],
     ['Breuer bridge rail',173,-1266.52],['Carlyle canopy support',164.85,-1394.14],
     ['Museum fence',16.13,-910],['Plaza statue',-29,-39.25]
  ])assert.ok(col.circle(x,z,.22),'Walked through the '+label)
  let platforms=0,halls=0
  for(const line of services){
    const route=alignment(line),bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
    const d={bus,sky:1,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
    const w=new Stroll(d)
    const run=(ticks,controls={})=>{
      for(let j=0;j<ticks;j++){
        const x=w.x,y=w.y,z=w.z
        w.step(1/60,controls,true,true)
        assert.ok(Math.hypot(w.x-x,w.z-z)<.09,'Jumped to another street')
        assert.ok(Math.abs(w.y-y)<.137,'Fell across a change in grade')
      }
    }
    const back=()=>{
      w.home()
      for(let j=0;j<1450&&w.returning;j++)run(1)
      assert.ok(!w.returning&&w.canBoard&&!w.inside,'Lost route back at '+w.place)
      w.stop()
    }
    for(const s of route.stops){
      bus.place(s,dock(route,s))
      w.start()
      assert.ok(w.canBoard&&Math.abs(w.y-streetLevel(w.x,w.z))<.03)
      run(65,{forward:1})
      run(75,{right:-1})
      run(56,{forward:1,right:-1,run:true})
      assert.ok(w.distance>2)
      w.home()
      run(2)
      run(8,{right:1})
      assert.ok(!w.returning,'Manual controls must override guided return')
      back()
      platforms++
    }
    if(line.code==='13L'){
      for(const [id,steps] of [[165,5.5],[248,17],[283,7.8],[421,19],[660,3.85],[728,12.1],[879,17],[1308,8.4]]){
        const e=lots[id].entry,p=at(e,0,-steps)
        bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
        const q=bus.toWorld(2.21,0,-4.38)
        bus.x=p.x-q.x;bus.z=p.z-q.z
        w.start()
        for(let j=0;j<60*(steps+2)&&!w.inside;j++)run(1,{forward:1})
        assert.ok(w.inside&&w.place===e.name,'Did not reach '+e.name)
        run(40,{forward:1})
        assert.ok(Math.abs(w.y-e.y)<.025)
        back()
        halls++
      }
    }
    w.dispose()
  }
  console.log('Returned to',platforms,'service platforms and walked the approaches to',halls,'landmarks')
}finally{
  await server.close()
}
